import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import env from "../src/config/env.mjs";
import { createApp } from "../src/app.mjs";
import db from "../src/config/db.mjs";
import { api, createUserAndLogin, withSession } from "./support/helpers.mjs";
import { stubAniListDetail } from "./support/anilist.mjs";

const LIST_URL = "/api/posts";
const FOLLOWING_URL = "/api/posts/following";
const postUrl = (id) => `${LIST_URL}/${id}`;
const likeUrl = (id) => `${postUrl(id)}/like`;

const alice = () =>
  createUserAndLogin({ name: "alice", email: "alice@example.com" });
const bob = () => createUserAndLogin({ name: "bob", email: "bob@example.com" });
const carol = () =>
  createUserAndLogin({ name: "carol", email: "carol@example.com" });

const on = (app) => (app ? request(app) : api());
const create = (token, body, app) =>
  withSession(on(app).post(LIST_URL), token).send(body);
const remove = (token, id) => withSession(api().delete(postUrl(id)), token);
const like = (token, id, app) => withSession(on(app).post(likeUrl(id)), token);
const unlike = (token, id, app) =>
  withSession(on(app).delete(likeUrl(id)), token);
const feed = (token, query = "") => {
  const req = api().get(`${LIST_URL}${query}`);
  return token ? withSession(req, token) : req;
};
const followingFeed = (token, query = "") =>
  withSession(api().get(`${FOLLOWING_URL}${query}`), token);
const userPosts = (username, token, query = "") => {
  const req = api().get(`/api/users/${username}/posts${query}`);
  return token ? withSession(req, token) : req;
};
const setPrivate = (token, isPrivate) =>
  withSession(api().put("/api/users/profile"), token).send({
    displayName: null,
    bio: null,
    isPrivate,
  });
const follow = (token, username) =>
  withSession(api().post(`/api/users/${username}/follow`), token);
const unfollow = (token, username) =>
  withSession(api().delete(`/api/users/${username}/follow`), token);

const contents = (res) => res.body.data.map((post) => post.content);

const countPosts = async () => {
  const [[{ total }]] = await db.query("SELECT COUNT(*) AS total FROM posts");
  return total;
};
const countLikes = async () => {
  const [[{ total }]] = await db.query(
    "SELECT COUNT(*) AS total FROM post_likes",
  );
  return total;
};

const expectError = (res, status) => {
  expect(res.status).toBe(status);
  expect(res.body.status).toBe("error");
  expect(typeof res.body.message).toBe("string");
};

// Sequential on purpose: newest-first order depends on insertion order.
const makePosts = async (token, texts) => {
  const ids = [];
  for (const content of texts) {
    const res = await create(token, { content });
    expect(res.status).toBe(201);
    ids.push(res.body.data.id);
  }
  return ids;
};

let anilist;
beforeEach(() => {
  anilist = stubAniListDetail();
});

describe("autentikasi dan CSRF", () => {
  it("401: POST, DELETE, like, unlike, dan following tanpa cookie", async () => {
    expectError(await api().post(LIST_URL).send({ content: "x" }), 401);
    expectError(await api().delete(postUrl(1)), 401);
    expectError(await api().post(likeUrl(1)), 401);
    expectError(await api().delete(likeUrl(1)), 401);
    expectError(await api().get(FOLLOWING_URL), 401);
  });

  it("403: POST, DELETE, dan like tanpa header CSRF", async () => {
    const a = await alice();

    const res = await withSession(api().post(LIST_URL), a.token, {
      csrf: false,
    }).send({ content: "hello" });
    expectError(res, 403);
    expect(await countPosts()).toBe(0);

    const [id] = await makePosts(a.token, ["hello"]);
    expectError(
      await withSession(api().delete(postUrl(id)), a.token, { csrf: false }),
      403,
    );
    expectError(
      await withSession(api().post(likeUrl(id)), a.token, { csrf: false }),
      403,
    );
    expect(await countPosts()).toBe(1);
    expect(await countLikes()).toBe(0);
  });
});

describe("POST /api/posts", () => {
  it("201: membuat post dan mengembalikan bentuk Post", async () => {
    const a = await alice();

    const res = await create(a.token, { content: "  Hello world  " });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe("success");
    expect(Object.keys(res.body.data).sort()).toEqual([
      "anime",
      "author",
      "commentsCount",
      "content",
      "createdAt",
      "id",
      "isOwner",
      "likedByMe",
      "likesCount",
    ]);
    expect(res.body.data).toMatchObject({
      content: "Hello world",
      author: { username: "alice", displayName: "alice", accent: "default" },
      anime: null,
      likesCount: 0,
      likedByMe: false,
      isOwner: true,
      commentsCount: 0,
    });
    expect(new Date(res.body.data.createdAt).toISOString()).toBe(
      res.body.data.createdAt,
    );
    expect(JSON.stringify(res.body)).not.toContain("alice@example.com");
    expect(await countPosts()).toBe(1);
    expect(anilist.calls).toEqual([]);
  });

  it("teks disimpan apa adanya (plain text, tanpa pengubahan HTML)", async () => {
    const a = await alice();
    const text = "<script>alert(1)</script>\nbaris kedua";

    const res = await create(a.token, { content: text });

    expect(res.status).toBe(201);
    expect(res.body.data.content).toBe(text);
  });

  it("batas 1000 karakter: 1000 diterima, 1001 ditolak", async () => {
    const a = await alice();

    expect((await create(a.token, { content: "a".repeat(1000) })).status).toBe(
      201,
    );
    expectError(await create(a.token, { content: "a".repeat(1001) }), 400);
    expect(await countPosts()).toBe(1);
  });

  it.each([
    ["kosong", { content: "" }],
    ["spasi saja", { content: "   \n  " }],
    ["bukan teks", { content: 123 }],
    ["tanpa content", {}],
    ["field tidak dikenal", { content: "hi", extra: 1 }],
    ["animeExternalId teks", { content: "hi", animeExternalId: "5" }],
    ["animeExternalId nol", { content: "hi", animeExternalId: 0 }],
    ["animeExternalId desimal", { content: "hi", animeExternalId: 1.5 }],
    [
      "animeExternalId terlalu besar",
      { content: "hi", animeExternalId: 2147483648 },
    ],
    ["animeExternalId null", { content: "hi", animeExternalId: null }],
  ])("400: %s", async (_label, body) => {
    const a = await alice();

    expectError(await create(a.token, body), 400);
    expect(await countPosts()).toBe(0);
    expect(anilist.calls).toEqual([]);
  });

  it("menautkan anime baru: AniList sekali, katalog terisi", async () => {
    const a = await alice();

    const res = await create(a.token, {
      content: "Great show",
      animeExternalId: 1535,
    });

    expect(res.status).toBe(201);
    expect(res.body.data.anime).toEqual({
      externalId: 1535,
      title: "Romaji 1535",
      imgUrl: "https://img.example.com/1535-large.jpg",
      type: "TV",
    });
    expect(anilist.calls).toEqual([1535]);
  });

  it("katalog sudah ada dan segar: AniList tidak dipanggil", async () => {
    const a = await alice();
    await db.query(
      `INSERT INTO anime_catalog
         (external_id, source, title, total_episodes, anim_type, synced_at)
       VALUES (777, 'anilist', 'Seeded', 12, 'TV', NOW())`,
    );

    const res = await create(a.token, { content: "hi", animeExternalId: 777 });

    expect(res.status).toBe(201);
    expect(res.body.data.anime.title).toBe("Seeded");
    expect(anilist.calls).toEqual([]);
  });

  it("404: anime tidak ada di AniList, post tidak dibuat", async () => {
    const a = await alice();
    anilist.set(999, "not-found");

    expectError(
      await create(a.token, { content: "hi", animeExternalId: 999 }),
      404,
    );
    expect(await countPosts()).toBe(0);
  });

  it("502: AniList tidak bisa dihubungi, post tidak dibuat", async () => {
    const a = await alice();
    anilist.set(1535, "down");

    expectError(
      await create(a.token, { content: "hi", animeExternalId: 1535 }),
      502,
    );
    expect(await countPosts()).toBe(0);
  });

  it("504: AniList timeout, post tidak dibuat", async () => {
    const a = await alice();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new DOMException("The operation timed out.", "TimeoutError");
      }),
    );

    expectError(
      await create(a.token, { content: "hi", animeExternalId: 1535 }),
      504,
    );
    expect(await countPosts()).toBe(0);
  });
});

describe("DELETE /api/posts/:id", () => {
  it("200: pemilik menghapus post beserta like-nya", async () => {
    const a = await alice();
    const b = await bob();
    const [id] = await makePosts(a.token, ["bye"]);
    await like(b.token, id);
    expect(await countLikes()).toBe(1);

    const res = await remove(a.token, id);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ id, deleted: true });
    expect(await countPosts()).toBe(0);
    expect(await countLikes()).toBe(0);
  });

  it("403: post publik milik orang lain tidak bisa dihapus", async () => {
    const a = await alice();
    const b = await bob();
    const [id] = await makePosts(a.token, ["mine"]);

    expectError(await remove(b.token, id), 403);
    expect(await countPosts()).toBe(1);
  });

  it("404: post tidak ada, atau milik profil privat orang lain", async () => {
    const a = await alice();
    const b = await bob();
    const [id] = await makePosts(a.token, ["secret"]);
    await setPrivate(a.token, true);

    expectError(await remove(b.token, 424242), 404);
    expectError(await remove(b.token, id), 404);
    expect(await countPosts()).toBe(1);
  });

  it("pemilik profil privat tetap bisa menghapus post sendiri", async () => {
    const a = await alice();
    const [id] = await makePosts(a.token, ["mine"]);
    await setPrivate(a.token, true);

    expect((await remove(a.token, id)).status).toBe(200);
  });

  it.each(["abc", "0", "-1", "1.5", "007", "4294967296"])(
    "400: id tidak valid (%s)",
    async (bad) => {
      const a = await alice();
      expectError(await remove(a.token, bad), 400);
    },
  );
});

describe("like dan unlike", () => {
  it("200: like mengembalikan { postId, isLiked, likesCount }", async () => {
    const a = await alice();
    const b = await bob();
    const [id] = await makePosts(a.token, ["hi"]);

    const res = await like(b.token, id);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ postId: id, isLiked: true, likesCount: 1 });
  });

  it("idempotent: like dua kali tetap satu baris", async () => {
    const a = await alice();
    const b = await bob();
    const [id] = await makePosts(a.token, ["hi"]);

    expect((await like(b.token, id)).status).toBe(200);
    const again = await like(b.token, id);

    expect(again.status).toBe(200);
    expect(again.body.data.likesCount).toBe(1);
    expect(await countLikes()).toBe(1);
  });

  it("serentak: 5 like paralel dari satu user = semua 200, satu baris", async () => {
    const a = await alice();
    const b = await bob();
    const [id] = await makePosts(a.token, ["hi"]);

    const results = await Promise.all(
      Array.from({ length: 5 }, () => like(b.token, id)),
    );

    results.forEach((res) => expect(res.status).toBe(200));
    expect(await countLikes()).toBe(1);
  });

  it("unlike idempotent, termasuk saat belum pernah like", async () => {
    const a = await alice();
    const b = await bob();
    const [id] = await makePosts(a.token, ["hi"]);
    await like(b.token, id);

    const first = await unlike(b.token, id);
    expect(first.status).toBe(200);
    expect(first.body.data).toEqual({
      postId: id,
      isLiked: false,
      likesCount: 0,
    });

    expect((await unlike(b.token, id)).status).toBe(200);
    expect(await countLikes()).toBe(0);
  });

  it("jumlah like menghitung semua user; menyukai post sendiri boleh", async () => {
    const a = await alice();
    const b = await bob();
    const [id] = await makePosts(a.token, ["hi"]);

    await like(a.token, id);
    const res = await like(b.token, id);

    expect(res.body.data.likesCount).toBe(2);
  });

  it("404: post tidak ada", async () => {
    const a = await alice();
    expectError(await like(a.token, 424242), 404);
    expectError(await unlike(a.token, 424242), 404);
  });

  it("404: post dari profil privat orang lain (like dan unlike)", async () => {
    const a = await alice();
    const b = await bob();
    const [id] = await makePosts(a.token, ["secret"]);
    await setPrivate(a.token, true);

    expectError(await like(b.token, id), 404);
    expectError(await unlike(b.token, id), 404);
    expect(await countLikes()).toBe(0);
  });

  it("400: id tidak valid", async () => {
    const a = await alice();
    expectError(await like(a.token, "abc"), 400);
    expectError(await unlike(a.token, "0"), 400);
  });
});

describe("GET /api/posts", () => {
  it("tamu boleh: kosong = results 0 dan meta default", async () => {
    const res = await feed();

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("success");
    expect(res.body.results).toBe(0);
    expect(res.body.data).toEqual([]);
    expect(res.body.meta).toEqual({ page: 1, limit: 20, hasNextPage: false });
  });

  it("terbaru dulu; tamu: likedByMe dan isOwner false", async () => {
    const a = await alice();
    await makePosts(a.token, ["one", "two", "three"]);

    const res = await feed();

    expect(contents(res)).toEqual(["three", "two", "one"]);
    res.body.data.forEach((post) => {
      expect(post.likedByMe).toBe(false);
      expect(post.isOwner).toBe(false);
    });
  });

  it("likedByMe dan isOwner mengikuti pemanggil, likesCount semua user", async () => {
    const a = await alice();
    const b = await bob();
    const [id] = await makePosts(a.token, ["hi"]);
    await like(b.token, id);
    await like(a.token, id);

    const asBob = (await feed(b.token)).body.data[0];
    expect(asBob).toMatchObject({
      likesCount: 2,
      likedByMe: true,
      isOwner: false,
    });

    const asAlice = (await feed(a.token)).body.data[0];
    expect(asAlice).toMatchObject({
      likesCount: 2,
      likedByMe: true,
      isOwner: true,
    });
  });

  it("post profil privat disembunyikan dari tamu dan user lain, bukan dari pemilik", async () => {
    const a = await alice();
    const b = await bob();
    await makePosts(a.token, ["alice private"]);
    await makePosts(b.token, ["bob public"]);
    await setPrivate(a.token, true);

    expect(contents(await feed())).toEqual(["bob public"]);
    expect(contents(await feed(b.token))).toEqual(["bob public"]);
    expect(contents(await feed(a.token))).toEqual([
      "bob public",
      "alice private",
    ]);
  });

  it("menjadi privat langsung menyembunyikan post lama; publik lagi memunculkannya", async () => {
    const a = await alice();
    await makePosts(a.token, ["old post"]);
    expect(contents(await feed())).toEqual(["old post"]);

    await setPrivate(a.token, true);
    expect(contents(await feed())).toEqual([]);

    await setPrivate(a.token, false);
    expect(contents(await feed())).toEqual(["old post"]);
  });

  it("memuat anime tertaut", async () => {
    const a = await alice();
    await create(a.token, { content: "linked", animeExternalId: 1535 });

    const res = await feed();

    expect(res.body.data[0].anime).toMatchObject({
      externalId: 1535,
      title: "Romaji 1535",
    });
  });

  it("paginasi: page dan limit, hasNextPage", async () => {
    const a = await alice();
    await makePosts(a.token, ["p1", "p2", "p3", "p4", "p5"]);

    const first = await feed(undefined, "?page=1&limit=2");
    expect(contents(first)).toEqual(["p5", "p4"]);
    expect(first.body.meta).toEqual({ page: 1, limit: 2, hasNextPage: true });

    const last = await feed(undefined, "?page=3&limit=2");
    expect(contents(last)).toEqual(["p1"]);
    expect(last.body.meta.hasNextPage).toBe(false);

    const beyond = await feed(undefined, "?page=4&limit=2");
    expect(beyond.body.data).toEqual([]);
    expect(beyond.body.meta.hasNextPage).toBe(false);
  });

  it("limit 50 diterima", async () => {
    const res = await feed(undefined, "?limit=50");
    expect(res.status).toBe(200);
    expect(res.body.meta.limit).toBe(50);
  });

  it.each([
    "?limit=0",
    "?limit=51",
    "?limit=abc",
    "?limit=1.5",
    "?limit=-1",
    "?limit=",
    "?limit=1&limit=2",
    "?page=0",
    "?page=1001",
    "?page=abc",
    "?foo=bar",
  ])("400: query tidak valid (%s)", async (query) => {
    expectError(await feed(undefined, query), 400);
  });
});

describe("GET /api/posts/following", () => {
  it("hanya post yang diikuti plus milik sendiri, terbaru dulu", async () => {
    const a = await alice();
    const b = await bob();
    const c = await carol();
    await makePosts(a.token, ["alice 1"]);
    await makePosts(b.token, ["bob 1"]);
    await makePosts(c.token, ["carol 1"]);
    await makePosts(a.token, ["alice 2"]);
    await follow(a.token, "bob");

    const res = await followingFeed(a.token);

    expect(res.status).toBe(200);
    expect(contents(res)).toEqual(["alice 2", "bob 1", "alice 1"]);
    expect(res.body.meta).toEqual({ page: 1, limit: 20, hasNextPage: false });
  });

  it("berhenti mengikuti: post orang itu hilang dari Following", async () => {
    const a = await alice();
    const b = await bob();
    await makePosts(b.token, ["bob 1"]);
    await follow(a.token, "bob");
    expect(contents(await followingFeed(a.token))).toEqual(["bob 1"]);

    await unfollow(a.token, "bob");

    expect(contents(await followingFeed(a.token))).toEqual([]);
  });

  it("yang diikuti menjadi privat: post disembunyikan (pengikut tidak melihat)", async () => {
    const a = await alice();
    const b = await bob();
    await makePosts(b.token, ["bob 1"]);
    await follow(a.token, "bob");
    await setPrivate(b.token, true);

    expect(contents(await followingFeed(a.token))).toEqual([]);
    expect(contents(await followingFeed(b.token))).toEqual(["bob 1"]);
  });

  it("paginasi dan 400 untuk query tidak valid", async () => {
    const a = await alice();
    await makePosts(a.token, ["p1", "p2", "p3"]);

    const res = await followingFeed(a.token, "?limit=2");
    expect(contents(res)).toEqual(["p3", "p2"]);
    expect(res.body.meta.hasNextPage).toBe(true);

    expectError(await followingFeed(a.token, "?limit=0"), 400);
  });
});

describe("GET /api/users/:username/posts", () => {
  it("profil publik: tamu boleh, terbaru dulu, hanya post penulis itu", async () => {
    const a = await alice();
    const b = await bob();
    await makePosts(a.token, ["a1", "a2"]);
    await makePosts(b.token, ["b1"]);

    const res = await userPosts("alice");

    expect(res.status).toBe(200);
    expect(res.body.results).toBe(2);
    expect(contents(res)).toEqual(["a2", "a1"]);
    expect(res.body.meta).toEqual({ page: 1, limit: 20, hasNextPage: false });
  });

  it("profil privat: 403 untuk tamu, user lain, dan pengikut; 200 untuk pemilik", async () => {
    const a = await alice();
    const b = await bob();
    await makePosts(a.token, ["secret"]);
    await setPrivate(a.token, true);
    await follow(b.token, "alice");

    expectError(await userPosts("alice"), 403);
    expectError(await userPosts("alice", b.token), 403);

    const own = await userPosts("alice", a.token);
    expect(own.status).toBe(200);
    expect(contents(own)).toEqual(["secret"]);
    expect(own.body.data[0].isOwner).toBe(true);
  });

  it("404: pengguna tidak ada; 400: username atau query tidak valid", async () => {
    expectError(await userPosts("ghost"), 404);
    expectError(await userPosts("ab"), 400);
    await alice();
    expectError(await userPosts("alice", undefined, "?limit=0"), 400);
  });

  it("paginasi", async () => {
    const a = await alice();
    await makePosts(a.token, ["p1", "p2", "p3"]);

    const res = await userPosts("alice", undefined, "?page=2&limit=2");

    expect(contents(res)).toEqual(["p1"]);
    expect(res.body.meta).toEqual({ page: 2, limit: 2, hasNextPage: false });
  });
});

describe("post: pembatas laju", () => {
  const limitedApp = (limits) =>
    createApp({
      rateLimit: {
        enabled: true,
        limits: { ...env.rateLimit.limits, ...limits },
      },
    });

  it("429 pada pembuatan post ke-3, per user", async () => {
    const app = limitedApp({
      createPost: { limit: 2, windowMs: 15 * 60 * 1000 },
    });
    const a = await alice();
    const b = await bob();

    expect((await create(a.token, { content: "1" }, app)).status).toBe(201);
    expect((await create(a.token, { content: "2" }, app)).status).toBe(201);

    const blocked = await create(a.token, { content: "3" }, app);
    expectError(blocked, 429);
    expect(blocked.body.message).toContain("post creation requests");
    expect(Number(blocked.headers["retry-after"])).toBeGreaterThan(0);

    expect((await create(b.token, { content: "ok" }, app)).status).toBe(201);
  });

  it("429: like dan unlike dihitung bersama", async () => {
    const app = limitedApp({
      postLike: { limit: 2, windowMs: 15 * 60 * 1000 },
    });
    const a = await alice();
    const b = await bob();
    const [id] = await makePosts(a.token, ["hi"]);

    expect((await like(b.token, id, app)).status).toBe(200);
    expect((await unlike(b.token, id, app)).status).toBe(200);

    const blocked = await like(b.token, id, app);
    expectError(blocked, 429);
    expect(blocked.body.message).toContain("post like requests");
  });
});
