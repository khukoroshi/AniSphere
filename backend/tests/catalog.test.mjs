import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./support/helpers.mjs";
import { clearCacheForTests } from "../src/integrations/anilist/index.mjs";

const CATALOG = "/api/catalog/anime";
const CACHE_TTL_MS = 5 * 60 * 1000;

let fetchMock;

// Fresh cache and a fresh fetch mock for every test. Supertest talks to the
// app over a local socket, so this mock only intercepts calls to AniList.
beforeEach(() => {
  clearCacheForTests();
  fetchMock = vi.fn(async () => {
    throw new Error("Panggilan AniList belum di-mock di tes ini.");
  });
  vi.stubGlobal("fetch", fetchMock);
});

const expectError = (res, status) => {
  expect(res.status).toBe(status);
  expect(res.body.status).toBe("error");
  expect(typeof res.body.message).toBe("string");
};

const jsonResponse = (body, { status = 200, headers = {} } = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });

const media = (id, overrides = {}) => ({
  id,
  title: {
    romaji: `Romaji ${id}`,
    english: `English ${id}`,
    native: `Native ${id}`,
  },
  episodes: 12,
  format: "TV",
  status: "FINISHED",
  averageScore: 85,
  coverImage: { large: `https://img.example.com/${id}.jpg` },
  ...overrides,
});

// A new Response per call, because a body can only be read once.
const mockPage = (items = [media(1)], hasNextPage = false) =>
  fetchMock.mockImplementation(async () =>
    jsonResponse({
      data: { Page: { pageInfo: { hasNextPage }, media: items } },
    }),
  );

const mockDetail = (detail) =>
  fetchMock.mockImplementation(async () =>
    jsonResponse({ data: { Media: detail } }),
  );

// The GraphQL payload (query + variables) sent to AniList in call n.
const sent = (n = 0) => JSON.parse(fetchMock.mock.calls[n][1].body);

describe("GET /api/catalog/anime: validasi query", () => {
  it.each([
    ["page 0", { page: "0" }],
    ["page 201", { page: "201" }],
    ["page bukan angka", { page: "abc" }],
    ["page 201 walau ada q", { q: "naruto", page: "201" }],
    ["Filter is not valid", { filter: "bogus" }],
    ["parameter asing", { foo: "bar" }],
    ["q lebih dari 100 karakter", { q: "x".repeat(101) }],
  ])("400: %s", async (_label, query) => {
    const res = await api().get(CATALOG).query(query);

    expectError(res, 400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("400: pesan untuk filter tidak valid", async () => {
    const res = await api().get(CATALOG).query({ filter: "bogus" });

    expectError(res, 400);
    expect(res.body.message).toContain("Filter is not valid");
  });

  it("400: daftar top (tanpa q) page 11 ditolak", async () => {
    const res = await api().get(CATALOG).query({ page: "11" });

    expectError(res, 400);
    expect(res.body.message).toContain("The top list is limited to 10 pages");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("400: q kosong dianggap daftar top, page 11 ditolak", async () => {
    const res = await api().get(CATALOG).query({ q: "", page: "11" });

    expectError(res, 400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("200: daftar top page 10 diterima", async () => {
    mockPage();

    const res = await api().get(CATALOG).query({ page: "10" });

    expect(res.status).toBe(200);
  });

  it("200: dengan q, page 11 diterima", async () => {
    mockPage();

    const res = await api().get(CATALOG).query({ q: "naruto", page: "11" });

    expect(res.status).toBe(200);
    expect(res.body.meta.page).toBe(11);
  });

  it("200: q tepat 100 karakter diterima", async () => {
    mockPage();

    const res = await api()
      .get(CATALOG)
      .query({ q: "x".repeat(100) });

    expect(res.status).toBe(200);
  });
});

describe("GET /api/catalog/anime: respons sukses", () => {
  it("200: data array apa adanya dan meta { page, perPage, hasNextPage }", async () => {
    const items = [media(1), media(2, { format: "MOVIE", episodes: 1 })];
    mockPage(items, false);

    const res = await api().get(CATALOG);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("success");
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data).toEqual(items);
    expect(res.body.data[0]).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        title: {
          romaji: expect.any(String),
          english: expect.any(String),
          native: expect.any(String),
        },
        episodes: expect.any(Number),
        format: expect.any(String),
        status: expect.any(String),
        averageScore: expect.any(Number),
        coverImage: { large: expect.any(String) },
      }),
    );
    expect(res.body.meta).toEqual({ page: 1, perPage: 48, hasNextPage: false });
  });

  it("200: page diteruskan ke AniList dan ke meta, perPage 48", async () => {
    mockPage();

    const res = await api().get(CATALOG).query({ page: "3" });

    expect(res.body.meta.page).toBe(3);
    expect(sent().variables).toMatchObject({ page: 3, perPage: 48 });
  });

  it.each([
    ["pencarian", { q: "naruto" }, true],
    ["pencarian", { q: "naruto" }, false],
    ["daftar top", {}, true],
    ["daftar top", {}, false],
  ])(
    "200: hasNextPage mengikuti AniList (%s, %j, %s)",
    async (_label, query, flag) => {
      mockPage([media(1)], flag);

      const res = await api().get(CATALOG).query(query);

      expect(res.status).toBe(200);
      expect(res.body.meta.hasNextPage).toBe(flag);
    },
  );
});

describe("GET /api/catalog/anime: pemetaan filter ke AniList", () => {
  it.each([
    ["all", { sort: ["SCORE_DESC"] }],
    ["airing", { status: "RELEASING", sort: ["SCORE_DESC"] }],
    ["upcoming", { status: "NOT_YET_RELEASED", sort: ["POPULARITY_DESC"] }],
    ["tv", { format: "TV", sort: ["SCORE_DESC"] }],
    ["movie", { format: "MOVIE", sort: ["SCORE_DESC"] }],
    ["ova", { format: "OVA", sort: ["SCORE_DESC"] }],
    ["ona", { format: "ONA", sort: ["SCORE_DESC"] }],
    ["special", { format: "SPECIAL", sort: ["SCORE_DESC"] }],
    ["popular", { sort: ["POPULARITY_DESC"] }],
    ["favorited", { sort: ["FAVOURITES_DESC"] }],
  ])("filter %s mengirim variabel yang benar", async (filter, expected) => {
    mockPage();

    const res = await api().get(CATALOG).query({ filter });

    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const { variables } = sent();
    expect(variables.sort).toEqual(expected.sort);
    expect(variables.status).toBe(expected.status);
    expect(variables.format).toBe(expected.format);
    expect(variables.search).toBeUndefined();
  });

  it("tanpa filter sama dengan filter all", async () => {
    mockPage();

    await api().get(CATALOG);

    const { variables } = sent();
    expect(variables.sort).toEqual(["SCORE_DESC"]);
    expect(variables.status).toBeUndefined();
    expect(variables.format).toBeUndefined();
  });

  it("daftar top mengecualikan konten dewasa", async () => {
    mockPage();

    await api().get(CATALOG).query({ filter: "tv" });

    expect(sent().query).toMatch(/isAdult:\s*false/);
  });

  it("pencarian (q) juga mengecualikan konten dewasa", async () => {
    mockPage();

    await api().get(CATALOG).query({ q: "naruto" });

    expect(sent().query).toMatch(/isAdult:\s*false/);
  });

  it("jika q ada, filter diabaikan", async () => {
    mockPage();

    const res = await api()
      .get(CATALOG)
      .query({ q: "naruto", filter: "airing" });

    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const { variables } = sent();
    expect(variables.search).toBe("naruto");
    expect(variables.status).toBeUndefined();
    expect(variables.format).toBeUndefined();
    expect(variables.sort).toBeUndefined();
  });
});

describe("GET /api/catalog/anime: cache", () => {
  it("request yang sama dua kali memanggil AniList sekali", async () => {
    mockPage([media(1)]);

    const first = await api().get(CATALOG).query({ filter: "tv", page: "2" });
    const second = await api().get(CATALOG).query({ filter: "tv", page: "2" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(second.body).toEqual(first.body);
  });

  it("page berbeda memanggil AniList lagi", async () => {
    mockPage();

    await api().get(CATALOG).query({ page: "1" });
    await api().get(CATALOG).query({ page: "2" });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("filter berbeda memanggil AniList lagi", async () => {
    mockPage();

    await api().get(CATALOG).query({ filter: "tv" });
    await api().get(CATALOG).query({ filter: "movie" });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("q berbeda memanggil AniList lagi", async () => {
    mockPage();

    await api().get(CATALOG).query({ q: "naruto" });
    await api().get(CATALOG).query({ q: "bleach" });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("q beda huruf besar/kecil memakai cache yang sama", async () => {
    mockPage();

    await api().get(CATALOG).query({ q: "Naruto" });
    await api().get(CATALOG).query({ q: "naruto" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("detail anime yang sama dua kali memanggil AniList sekali", async () => {
    mockDetail({ id: 1535, title: { romaji: "Death Note" } });

    await api().get(`${CATALOG}/1535`);
    await api().get(`${CATALOG}/1535`);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("cache kedaluwarsa setelah 5 menit", async () => {
    mockPage();
    const start = Date.now();
    const nowSpy = vi.spyOn(Date, "now");

    try {
      await api().get(CATALOG);
      expect(fetchMock).toHaveBeenCalledTimes(1);

      nowSpy.mockReturnValue(start + CACHE_TTL_MS + 1000);
      await api().get(CATALOG);

      expect(fetchMock).toHaveBeenCalledTimes(2);
    } finally {
      nowSpy.mockRestore();
    }
  });
});

describe("error dari AniList", () => {
  const endpoints = [
    ["pencarian", () => api().get(CATALOG).query({ q: "naruto" })],
    ["daftar top", () => api().get(CATALOG)],
    ["detail", () => api().get(`${CATALOG}/1535`)],
  ];

  describe.each(endpoints)("%s", (_name, call) => {
    it("429 dari AniList menjadi 429", async () => {
      fetchMock.mockImplementation(async () =>
        jsonResponse(
          { errors: [{ message: "Too Many Requests." }] },
          { status: 429, headers: { "Retry-After": "30" } },
        ),
      );

      expectError(await call(), 429);
    });

    it("gangguan jaringan menjadi 502", async () => {
      fetchMock.mockRejectedValue(new TypeError("fetch failed"));

      expectError(await call(), 502);
    });

    it("timeout menjadi 504 (disimulasikan, tanpa menunggu 10 detik)", async () => {
      fetchMock.mockRejectedValue(
        new DOMException("The operation timed out.", "TimeoutError"),
      );

      expectError(await call(), 504);
    });

    it("status gagal 500 dari AniList menjadi 502", async () => {
      fetchMock.mockImplementation(async () =>
        jsonResponse(
          { errors: [{ message: "Internal Server Error" }] },
          { status: 500 },
        ),
      );

      expectError(await call(), 502);
    });

    it("503 dengan body bukan JSON menjadi 502", async () => {
      fetchMock.mockImplementation(
        async () => new Response("<html>Bad Gateway</html>", { status: 503 }),
      );

      expectError(await call(), 502);
    });
  });

  it("429 memuat waktu tunggu dari Retry-After", async () => {
    fetchMock.mockImplementation(async () =>
      jsonResponse(
        { errors: [{ message: "Too Many Requests." }] },
        { status: 429, headers: { "Retry-After": "30" } },
      ),
    );

    const res = await api().get(CATALOG).query({ q: "naruto" });

    expectError(res, 429);
    expect(res.body.message).toContain("30");
  });

  it.each([
    ["pencarian", () => api().get(CATALOG).query({ q: "naruto" })],
    ["daftar top", () => api().get(CATALOG)],
  ])("404 dari AniList pada %s menjadi 502", async (_name, call) => {
    fetchMock.mockImplementation(async () =>
      jsonResponse(
        { errors: [{ message: "Not Found.", status: 404 }] },
        { status: 404 },
      ),
    );

    expectError(await call(), 502);
  });
});

describe("GET /api/catalog/anime/:id", () => {
  it.each(["abc", "0", "-1"])(
    "400: id %s tidak valid, AniList tidak dipanggil",
    async (id) => {
      const res = await api().get(`${CATALOG}/${id}`);

      expectError(res, 400);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("404: anime tidak ditemukan di AniList", async () => {
    fetchMock.mockImplementation(async () =>
      jsonResponse(
        {
          data: { Media: null },
          errors: [{ message: "Not Found.", status: 404 }],
        },
        { status: 404 },
      ),
    );

    const res = await api().get(`${CATALOG}/999999999`);

    expectError(res, 404);
  });

  it("200: detail sukses diteruskan apa adanya, id dikirim sebagai angka", async () => {
    const detail = {
      id: 1535,
      title: {
        romaji: "Death Note",
        english: "Death Note",
        native: "デスノート",
      },
      description: "<p>Deskripsi</p>",
      episodes: 37,
      genres: ["Mystery", "Thriller"],
    };
    mockDetail(detail);

    const res = await api().get(`${CATALOG}/1535`);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("success");
    expect(res.body.data).toEqual({ ...detail, relations: [] });
    expect(sent().variables.id).toBe(1535);
  });
});

describe("GET /api/catalog/anime/:id: relations", () => {
  const relationNode = (id, overrides = {}) => ({
    id,
    type: "ANIME",
    format: "TV",
    title: { romaji: `Romaji ${id}`, english: null, native: null },
    coverImage: { large: `https://img.example.com/${id}.jpg` },
    status: "FINISHED",
    seasonYear: 2010,
    startDate: { year: 2010 },
    ...overrides,
  });

  const edge = (id, relationType, nodeOverrides) => ({
    relationType,
    node: relationNode(id, nodeOverrides),
  });

  const mockRelations = (edges) =>
    mockDetail({
      id: 1535,
      title: { romaji: "Death Note" },
      relations: { edges },
    });

  const getRelations = async () => {
    const res = await api().get(`${CATALOG}/1535`);
    expect(res.status).toBe(200);
    return res.body.data.relations;
  };

  it("query ke AniList meminta relations", async () => {
    mockRelations([]);

    await api().get(`${CATALOG}/1535`);

    expect(sent().query).toMatch(/relations\s*\{/);
    expect(sent().query).toMatch(/relationType/);
    expect(sent().query).toMatch(/relations[\s\S]*startDate\s*\{\s*year\s*\}/);
  });

  it("anime tanpa relasi: relations []", async () => {
    mockRelations([]);

    expect(await getRelations()).toEqual([]);
  });

  it("AniList tidak mengirim field relations: tetap []", async () => {
    mockDetail({ id: 1535, title: { romaji: "Death Note" } });

    expect(await getRelations()).toEqual([]);
  });

  it("relations null dari AniList: tetap []", async () => {
    mockDetail({ id: 1535, title: { romaji: "Death Note" }, relations: null });

    expect(await getRelations()).toEqual([]);
  });

  it("bentuk item sesuai kontrak", async () => {
    mockRelations([edge(2, "SEQUEL")]);

    expect(await getRelations()).toEqual([
      {
        externalId: 2,
        type: "ANIME",
        title: "Romaji 2",
        relationType: "SEQUEL",
        format: "TV",
        coverImage: { large: "https://img.example.com/2.jpg" },
        status: "FINISHED",
        seasonYear: 2010,
        startYear: 2010,
      },
    ]);
  });

  it("field kosong menjadi null", async () => {
    mockRelations([
      edge(3, "SEQUEL", {
        format: null,
        coverImage: null,
        status: null,
        seasonYear: null,
        startDate: null,
      }),
      edge(4, "SEQUEL", {
        coverImage: { large: null },
        startDate: { year: null },
      }),
    ]);

    const [first, second] = await getRelations();

    expect(first).toMatchObject({
      format: null,
      coverImage: null,
      status: null,
      seasonYear: null,
      startYear: null,
    });
    expect(second.coverImage).toBeNull();
    expect(second.startYear).toBeNull();
  });

  it("judul: romaji, lalu english, lalu native, lalu Unknown", async () => {
    mockRelations([
      edge(1, "SEQUEL", { title: { romaji: "R", english: "E", native: "N" } }),
      edge(2, "SEQUEL", { title: { romaji: null, english: "E", native: "N" } }),
      edge(3, "SEQUEL", {
        title: { romaji: null, english: null, native: "N" },
      }),
      edge(4, "SEQUEL", {
        title: { romaji: null, english: null, native: null },
      }),
    ]);

    const titles = (await getRelations()).map((r) => r.title);

    expect(titles).toEqual(["R", "E", "N", "Unknown"]);
  });

  it("node MANGA dan NOVEL ikut, type dan format dikirim apa adanya", async () => {
    mockRelations([
      edge(10, "ADAPTATION", {
        type: "MANGA",
        format: "MANGA",
        seasonYear: null,
        startDate: { year: 2003 },
      }),
      edge(12, "ADAPTATION", { type: "MANGA", format: "NOVEL" }),
      edge(13, "ADAPTATION", { type: "MANGA", format: "ONE_SHOT" }),
    ]);

    const relations = await getRelations();

    expect(relations.map((r) => [r.externalId, r.type, r.format])).toEqual([
      [10, "MANGA", "MANGA"],
      [12, "MANGA", "NOVEL"],
      [13, "MANGA", "ONE_SHOT"],
    ]);
    expect(relations[0]).toMatchObject({ seasonYear: null, startYear: 2003 });
  });

  it("node dengan type selain ANIME dan MANGA dibuang", async () => {
    mockRelations([edge(20, "OTHER", { type: "GAME" }), edge(21, "SEQUEL")]);

    expect((await getRelations()).map((r) => r.externalId)).toEqual([21]);
  });

  it("edge tanpa node atau tanpa id dibuang", async () => {
    mockRelations([
      { relationType: "SEQUEL", node: null },
      { relationType: "SEQUEL", node: { type: "ANIME" } },
      edge(5, "SEQUEL"),
    ]);

    expect((await getRelations()).map((r) => r.externalId)).toEqual([5]);
  });

  it("urutan: PREQUEL, SEQUEL, PARENT, ADAPTATION, SIDE_STORY, SPIN_OFF, ALTERNATIVE, lainnya", async () => {
    mockRelations([
      edge(1, "OTHER"),
      edge(2, "CHARACTER"),
      edge(3, "ALTERNATIVE"),
      edge(4, "SPIN_OFF"),
      edge(5, "SIDE_STORY"),
      edge(6, "ADAPTATION", { type: "MANGA", format: "MANGA" }),
      edge(7, "PARENT"),
      edge(8, "SEQUEL"),
      edge(9, "SEQUEL"),
      edge(10, "PREQUEL"),
    ]);

    const relations = await getRelations();

    // Dalam satu kelompok, urutan dari AniList dipertahankan (8 sebelum 9, 1 sebelum 2).
    expect(relations.map((r) => r.externalId)).toEqual([
      10, 8, 9, 7, 6, 5, 4, 3, 1, 2,
    ]);
    expect(relations.map((r) => r.relationType)).toEqual([
      "PREQUEL",
      "SEQUEL",
      "SEQUEL",
      "PARENT",
      "ADAPTATION",
      "SIDE_STORY",
      "SPIN_OFF",
      "ALTERNATIVE",
      "OTHER",
      "CHARACTER",
    ]);
  });

  it("dalam satu kelompok: ANIME dulu, lalu MANGA, sisanya urutan AniList", async () => {
    mockRelations([
      edge(1, "ADAPTATION", { type: "MANGA", format: "MANGA" }),
      edge(2, "ADAPTATION", { type: "MANGA", format: "NOVEL" }),
      edge(3, "ADAPTATION"),
      edge(4, "ADAPTATION", { type: "MANGA", format: "ONE_SHOT" }),
    ]);

    expect((await getRelations()).map((r) => r.externalId)).toEqual([
      3, 1, 2, 4,
    ]);
  });

  it("maksimal 30 item; node tak dikenal tidak memakan jatah", async () => {
    const unknown = [100, 101, 102, 103, 104].map((id) =>
      edge(id, "OTHER", { type: "GAME" }),
    );
    const anime = Array.from({ length: 35 }, (_, i) => edge(i + 1, "SEQUEL"));
    mockRelations([...unknown, ...anime]);

    const relations = await getRelations();

    expect(relations).toHaveLength(30);
    expect(relations.map((r) => r.externalId)).toEqual(
      Array.from({ length: 30 }, (_, i) => i + 1),
    );
  });

  it("pemotongan 30 dilakukan setelah pengurutan (PREQUEL tidak terpotong)", async () => {
    const others = Array.from({ length: 30 }, (_, i) => edge(i + 1, "OTHER"));
    mockRelations([...others, edge(99, "PREQUEL")]);

    const relations = await getRelations();

    expect(relations).toHaveLength(30);
    expect(relations[0].externalId).toBe(99);
  });

  it("saat melewati batas 30, MANGA terpotong lebih dulu daripada ANIME sekelompok", async () => {
    const manga = [200, 201, 202].map((id) =>
      edge(id, "SEQUEL", { type: "MANGA", format: "MANGA" }),
    );
    const anime = Array.from({ length: 30 }, (_, i) => edge(i + 1, "SEQUEL"));
    mockRelations([...manga, ...anime]);

    const relations = await getRelations();

    expect(relations).toHaveLength(30);
    expect(relations.every((r) => r.type === "ANIME")).toBe(true);
  });

  it("field detail lain tidak berubah", async () => {
    mockDetail({
      id: 1535,
      title: { romaji: "Death Note" },
      episodes: 37,
      relations: { edges: [edge(2, "SEQUEL")] },
    });

    const res = await api().get(`${CATALOG}/1535`);

    expect(res.body.data).toMatchObject({
      id: 1535,
      title: { romaji: "Death Note" },
      episodes: 37,
    });
    expect(res.body.data.relations).toHaveLength(1);
  });
});
