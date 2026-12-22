import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import app, { createApp } from "../src/app.mjs";
import db from "../src/config/db.mjs";
import env from "../src/config/env.mjs";
import { assertProductionEnv } from "../src/config/productionEnv.mjs";
import { buildDbOptions } from "../src/config/dbOptions.mjs";
import { cleanDatabase } from "./support/db.mjs";

afterEach(() => vi.restoreAllMocks());

describe("register without stored procedure", () => {
  beforeEach(cleanDatabase);

  const user = {
    name: "Budi",
    email: "budi@example.com",
    password: "password1",
  };
  const register = (body) =>
    request(app).post("/api/auth/register").send(body);

  it("creates the user with plain SQL", async () => {
    const spy = vi.spyOn(db, "execute");
    const res = await register(user);

    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({
      us_id: expect.any(Number),
      us_name: "Budi",
      us_email: "budi@example.com",
      avatarUrl: null,
    });
    expect(spy.mock.calls.some(([sql]) => /\bCALL\b/i.test(sql))).toBe(false);
  });

  it("keeps the duplicate messages, ignoring letter case", async () => {
    await register(user);

    const sameName = await register({
      ...user,
      name: "budi",
      email: "other@example.com",
    });
    expect(sameName.status).toBe(400);
    expect(sameName.body.message).toBe("Name is already taken");

    const sameEmail = await register({ ...user, name: "Other" });
    expect(sameEmail.status).toBe(400);
    expect(sameEmail.body.message).toBe("Email is already registered");
  });
});

describe("GET /api/health", () => {
  it("answers without touching the database", async () => {
    const spies = ["query", "execute", "getConnection"].map((method) =>
      vi.spyOn(db, method),
    );
    const res = await request(app).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });

  it("is not counted by the global limiter", async () => {
    const limited = createApp({
      rateLimit: {
        enabled: true,
        limits: {
          ...env.rateLimit.limits,
          global: { limit: 1, windowMs: 60_000 },
        },
      },
    });

    for (let i = 0; i < 3; i += 1) {
      expect((await request(limited).get("/api/health")).status).toBe(200);
    }
  });
});

describe("Cache-Control", () => {
  it.each(["/api/health", "/api/anime", "/api/unknown"])(
    "is no-store on %s",
    async (url) => {
      const res = await request(app).get(url);
      expect(res.headers["cache-control"]).toBe("no-store");
    },
  );
});

describe("production env validation", () => {
  const valid = {
    NODE_ENV: "production",
    MYSQL_HOST: "db.example.com",
    MYSQL_PORT: "4000",
    MYSQL_USER: "app",
    MYSQL_PASSWORD: "secret",
    MYSQL_DATABASE: "anisphere",
    JWT_SECRET: "x".repeat(32),
    CORS_ORIGINS: "https://example.com",
    COOKIE_SECURE: "true",
  };

  it("accepts a complete configuration", () => {
    expect(() => assertProductionEnv(valid)).not.toThrow();
  });

  it.each(["MYSQL_HOST", "JWT_SECRET", "CORS_ORIGINS"])(
    "rejects an empty %s",
    (name) => {
      expect(() => assertProductionEnv({ ...valid, [name]: "" })).toThrow(name);
    },
  );

  it("rejects COOKIE_SECURE=false", () => {
    expect(() =>
      assertProductionEnv({ ...valid, COOKIE_SECURE: "false" }),
    ).toThrow("COOKIE_SECURE");
  });

  it("does nothing outside production", () => {
    expect(() => assertProductionEnv({ NODE_ENV: "development" })).not.toThrow();
  });

  it("enables verified TLS only when DB_SSL=true", () => {
    expect(buildDbOptions({}).ssl).toBeUndefined();
    expect(buildDbOptions({ DB_SSL: "true" }).ssl).toEqual({
      minVersion: "TLSv1.2",
      rejectUnauthorized: true,
    });
  });
});
