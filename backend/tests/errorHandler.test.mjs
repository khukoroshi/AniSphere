import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import env from "../src/config/env.mjs";
import { api } from "./support/helpers.mjs";
import { clearCacheForTests } from "../src/integrations/anilist/index.mjs";

const CATALOG = "/api/catalog/anime";
const GENERIC = "Internal server error";
const ORIGINAL_NODE_ENV = env.nodeEnv;

let fetchMock;
let errorSpy;

const jsonResponse = (body, { status = 200, headers = {} } = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });

// AniList answers 200 but without Page: the service hits a real TypeError
// ("Cannot read properties of undefined (reading 'pageInfo')").
const mockUnexpectedFailure = () =>
  fetchMock.mockImplementation(async () => jsonResponse({ data: {} }));

const loggedText = () => errorSpy.mock.calls.flat().join("\n");

beforeEach(() => {
  clearCacheForTests();
  fetchMock = vi.fn(async () => {
    throw new Error("Panggilan AniList belum di-mock di tes ini.");
  });
  vi.stubGlobal("fetch", fetchMock);
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  env.nodeEnv = ORIGINAL_NODE_ENV;
  errorSpy.mockRestore();
});

describe("500 tak terduga di production", () => {
  beforeEach(() => {
    env.nodeEnv = "production";
    mockUnexpectedFailure();
  });

  it("500: message generik, tanpa stack atau detail lain", async () => {
    const res = await api().get(CATALOG);

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ status: "error", message: GENERIC });
  });

  it("log server memuat method, path, dan stack, tanpa query, cookie, atau token", async () => {
    const res = await api()
      .get(CATALOG)
      .query({ q: "naruto" })
      .set("Cookie", "access_token=SECRET_TOKEN_VALUE");

    expect(res.status).toBe(500);
    expect(errorSpy).toHaveBeenCalledTimes(1);

    const log = loggedText();
    expect(log).toContain("GET");
    expect(log).toContain(CATALOG);
    expect(log).toContain("pageInfo"); // from the real stack
    expect(log).not.toContain("naruto");
    expect(log).not.toContain("SECRET_TOKEN_VALUE");
  });
});

describe("500 tak terduga di luar production", () => {
  beforeEach(mockUnexpectedFailure);

  it("test: message asli tetap dikirim, tanpa stack", async () => {
    env.nodeEnv = "test";

    const res = await api().get(CATALOG);

    expect(res.status).toBe(500);
    expect(res.body.status).toBe("error");
    expect(res.body.message).toContain("pageInfo");
    expect(res.body).not.toHaveProperty("stack");
  });

  it("development: message asli dan stack dikirim", async () => {
    env.nodeEnv = "development";

    const res = await api().get(CATALOG);

    expect(res.status).toBe(500);
    expect(res.body.message).toContain("pageInfo");
    expect(typeof res.body.stack).toBe("string");
  });
});

describe("pesan yang disengaja tidak berubah di production", () => {
  beforeEach(() => {
    env.nodeEnv = "production";
  });

  it("400: validasi, tanpa log server", async () => {
    const res = await api().get(CATALOG).query({ page: "11" });

    expect(res.status).toBe(400);
    expect(res.body.status).toBe("error");
    expect(res.body.message).toContain("The top list is limited to 10 pages");
    expect(res.body).not.toHaveProperty("stack");
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("404: rute tidak ada", async () => {
    const res = await api().get("/api/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Route /api/does-not-exist not found");
  });

  it("429: AniList membatasi", async () => {
    fetchMock.mockImplementation(async () =>
      jsonResponse({}, { status: 429, headers: { "Retry-After": "7" } }),
    );

    const res = await api().get(CATALOG);

    expect(res.status).toBe(429);
    expect(res.body.message).toBe(
      "AniList rate limit reached. Try again in 7 seconds",
    );
  });

  it("502: AniList tidak bisa dihubungi", async () => {
    // default fetchMock throws a plain Error
    const res = await api().get(CATALOG);

    expect(res.status).toBe(502);
    expect(res.body).toEqual({
      status: "error",
      message: "Could not reach AniList",
    });
  });

  it("502: AniList membalas status gagal", async () => {
    fetchMock.mockImplementation(async () => jsonResponse({}, { status: 503 }));

    const res = await api().get(CATALOG);

    expect(res.status).toBe(502);
    expect(res.body.message).toBe(
      "AniList returned an error (503). Try again later",
    );
  });

  it("504: AniList timeout", async () => {
    fetchMock.mockImplementation(async () => {
      const error = new Error("timed out");
      error.name = "TimeoutError";
      throw error;
    });

    const res = await api().get(CATALOG);

    expect(res.status).toBe(504);
    expect(res.body).toEqual({
      status: "error",
      message: "AniList request timed out",
    });
  });
});
