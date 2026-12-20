import request from "supertest";
import { describe, expect, it } from "vitest";
import env from "../src/config/env.mjs";
import { createApp } from "../src/app.mjs";
import db from "../src/config/db.mjs";
import { api, createUserAndLogin, withSession } from "./support/helpers.mjs";

const LIST = "/api/users";
const list = (query = {}, app) =>
  (app ? request(app) : api()).get(LIST).query(query);
const names = (res) => res.body.data.map((u) => u.username);

const expectError = (res, status) => {
  expect(res.status).toBe(status);
  expect(res.body.status).toBe("error");
  expect(typeof res.body.message).toBe("string");
};

// Seeds straight into the test database (no bcrypt, fast). Returns the user id.
let seq = 0;
const seedUser = async (
  name,
  { displayName = null, isPrivate = false, avatarUrl = null, createdAt } = {},
) => {
  const [result] = await db.query("CALL sp_insert_user(?, ?, ?)", [
    name,
    `seed${seq++}@example.com`,
    "hash-bebas",
  ]);
  const id = result[0][0].us_id;
  if (displayName !== null || isPrivate || avatarUrl !== null) {
    await db.query(
      `INSERT INTO user_profiles (user_id, display_name, is_private, avatar_url)
       VALUES (?, ?, ?, ?)`,
      [id, displayName, isPrivate, avatarUrl],
    );
  }
  if (createdAt) {
    await db.query("UPDATE users SET us_created_at = ? WHERE us_id = ?", [
      createdAt,
      id,
    ]);
  }
  return id;
};

// Followers are PRIVATE users so they never show up in the list themselves.
const addFollowers = async (targetId, count) => {
  for (let i = 0; i < count; i++) {
    const fanId = await seedUser(`fan${targetId}x${i}`, { isPrivate: true });
    await db.query(
      "INSERT INTO follows (follower_id, following_id) VALUES (?, ?)",
      [fanId, targetId],
    );
  }
};

describe("GET /api/users: bentuk dan q kosong", () => {
  it("200 untuk tamu: semua pengguna publik, hanya data publik", async () => {
    await seedUser("naruto", {
      displayName: "Naruto U.",
      avatarUrl: "https://img.example.com/a.png",
    });
    await seedUser("sasuke"); // no profile row = public

    const res = await list();

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("success");
    expect(res.body.results).toBe(2);
    expect(res.body.meta).toEqual({ page: 1, limit: 24, hasNextPage: false });
    const naruto = res.body.data.find((u) => u.username === "naruto");
    const sasuke = res.body.data.find((u) => u.username === "sasuke");
    expect(Object.keys(naruto).sort()).toEqual([
      "avatarUrl",
      "displayName",
      "followersCount",
      "username",
    ]);
    expect(naruto).toEqual({
      username: "naruto",
      displayName: "Naruto U.",
      avatarUrl: "https://img.example.com/a.png",
      followersCount: 0,
    });
    expect(sasuke).toEqual({
      username: "sasuke",
      displayName: "sasuke",
      avatarUrl: null,
      followersCount: 0,
    });
    expect(JSON.stringify(res.body)).not.toMatch(
      /us_id|"email"|password|@example\.com/i,
    );
  });

  it("q kosong atau hanya spasi sama dengan tanpa q", async () => {
    await seedUser("naruto");
    await seedUser("sasuke");

    expect(names(await list({ q: "" }))).toHaveLength(2);
    expect(names(await list({ q: "   " }))).toHaveLength(2);
  });

  it("daftar kosong: 200, data [], hasNextPage false", async () => {
    const res = await list();
    expect(res.status).toBe(200);
    expect(res.body.results).toBe(0);
    expect(res.body.data).toEqual([]);
    expect(res.body.meta.hasNextPage).toBe(false);
  });

  it("GET /users/:username tetap berfungsi (tidak bentrok)", async () => {
    await seedUser("naruto");
    const res = await api().get("/api/users/naruto");
    expect(res.status).toBe(200);
    expect(res.body.data.username).toBe("naruto");
  });
});

describe("GET /api/users: pencarian q", () => {
  it("cocok sebagian pada username, tanpa membedakan huruf besar kecil", async () => {
    await seedUser("Naruto");
    await seedUser("sasuke");

    expect(names(await list({ q: "ARU" }))).toEqual(["Naruto"]);
    expect(names(await list({ q: "sasu" }))).toEqual(["sasuke"]);
  });

  it("cocok pada displayName, tanpa membedakan huruf besar kecil", async () => {
    await seedUser("abc123", { displayName: "Cool Hero" });
    await seedUser("xyz789");

    expect(names(await list({ q: "HERO" }))).toEqual(["abc123"]);
    expect(names(await list({ q: "cool h" }))).toEqual(["abc123"]);
  });

  it("username ATAU displayName: gabungan hasil", async () => {
    await seedUser("heroic"); // username matches
    await seedUser("abc123", { displayName: "The Hero" }); // displayName matches
    await seedUser("plain");

    expect(names(await list({ q: "hero" })).sort()).toEqual([
      "abc123",
      "heroic",
    ]);
  });

  it("q dipangkas spasi di awal dan akhir", async () => {
    await seedUser("naruto");
    expect(names(await list({ q: "  naruto  " }))).toEqual(["naruto"]);
  });

  it("tidak ada yang cocok: 200 dengan data []", async () => {
    await seedUser("naruto");
    const res = await list({ q: "zzz" });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  it("% adalah teks biasa, bukan pola", async () => {
    await seedUser("50%fan");
    await seedUser("fanatic");

    expect(names(await list({ q: "%" }))).toEqual(["50%fan"]);
  });

  it("_ adalah teks biasa, bukan satu karakter bebas", async () => {
    await seedUser("user_one");
    await seedUser("userxone");

    expect(names(await list({ q: "_" }))).toEqual(["user_one"]);
    expect(names(await list({ q: "r_o" }))).toEqual(["user_one"]);
  });

  it("\\ dan ' adalah teks biasa dan tidak merusak kueri", async () => {
    await seedUser("back\\slash");
    await seedUser("o'neil");
    await seedUser("plain");

    expect(names(await list({ q: "\\" }))).toEqual(["back\\slash"]);
    expect(names(await list({ q: "'" }))).toEqual(["o'neil"]);
  });

  it("karakter % dan _ juga berlaku pada displayName", async () => {
    await seedUser("abc123", { displayName: "100% Otaku" });
    await seedUser("xyz789", { displayName: "Otaku" });

    expect(names(await list({ q: "0% " }))).toEqual(["abc123"]);
  });
});

describe("GET /api/users: profil privat", () => {
  it("tidak muncul di daftar maupun pencarian (username dan displayName)", async () => {
    await seedUser("rahasia", { displayName: "Secret Hero", isPrivate: true });
    await seedUser("terbuka", { displayName: "Open Hero" });

    expect(names(await list())).toEqual(["terbuka"]);
    expect(names(await list({ q: "rahasia" }))).toEqual([]);
    expect(names(await list({ q: "secret" }))).toEqual([]);
    expect(names(await list({ q: "hero" }))).toEqual(["terbuka"]);
  });

  it("pemilik yang login juga tidak melihat dirinya sendiri", async () => {
    const { token } = await createUserAndLogin({
      name: "otaku",
      email: "otaku@example.com",
    });
    expect(names(await withSession(api().get(LIST), token))).toEqual(["otaku"]);

    await withSession(api().put("/api/users/profile"), token).send({
      displayName: null,
      bio: null,
      isPrivate: true,
    });

    const res = await withSession(api().get(LIST).query({ q: "otaku" }), token);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  it("kembali publik: muncul lagi", async () => {
    const id = await seedUser("otaku", { isPrivate: true });
    expect(names(await list())).toEqual([]);

    await db.query(
      "UPDATE user_profiles SET is_private = 0 WHERE user_id = ?",
      [id],
    );
    expect(names(await list())).toEqual(["otaku"]);
  });

  it("pengikut privat tetap dihitung di followersCount", async () => {
    const id = await seedUser("populer");
    await addFollowers(id, 2); // both followers are private users

    const res = await list();
    expect(res.body.data).toEqual([
      expect.objectContaining({ username: "populer", followersCount: 2 }),
    ]);
  });
});

describe("GET /api/users: urutan", () => {
  it("pengikut terbanyak, lalu paling baru bergabung, lalu username", async () => {
    const alpha = await seedUser("alpha", { createdAt: "2026-01-01 00:00:00" });
    const bravo = await seedUser("bravo", { createdAt: "2026-01-02 00:00:00" });
    await seedUser("charlie", { createdAt: "2026-02-01 00:00:00" });
    await seedUser("delta", { createdAt: "2026-03-01 00:00:00" });
    await seedUser("echo", { createdAt: "2026-03-01 00:00:00" }); // tie with delta
    await addFollowers(alpha, 2);
    await addFollowers(bravo, 1);

    const res = await list();

    expect(names(res)).toEqual(["alpha", "bravo", "delta", "echo", "charlie"]);
    expect(res.body.data.map((u) => u.followersCount)).toEqual([2, 1, 0, 0, 0]);
  });
});

describe("GET /api/users: paginasi", () => {
  const seedFive = async () => {
    for (const [i, letter] of ["a", "b", "c", "d", "e"].entries()) {
      await seedUser(`user-${letter}`, {
        createdAt: `2026-01-0${i + 1} 00:00:00`,
      });
    }
  };

  it("page dan limit: potongan, results, dan hasNextPage", async () => {
    await seedFive(); // newest first: e, d, c, b, a

    const p1 = await list({ page: 1, limit: 2 });
    const p2 = await list({ page: 2, limit: 2 });
    const p3 = await list({ page: 3, limit: 2 });
    const p4 = await list({ page: 4, limit: 2 });

    expect(names(p1)).toEqual(["user-e", "user-d"]);
    expect(p1.body.results).toBe(2);
    expect(p1.body.meta).toEqual({ page: 1, limit: 2, hasNextPage: true });
    expect(names(p2)).toEqual(["user-c", "user-b"]);
    expect(p2.body.meta.hasNextPage).toBe(true);
    expect(names(p3)).toEqual(["user-a"]);
    expect(p3.body.results).toBe(1);
    expect(p3.body.meta.hasNextPage).toBe(false);
    expect(p4.status).toBe(200);
    expect(p4.body.data).toEqual([]);
    expect(p4.body.meta.hasNextPage).toBe(false);
  });

  it("paginasi bekerja bersama q", async () => {
    await seedFive();
    await seedUser("lain");

    const res = await list({ q: "user-", page: 2, limit: 2 });
    expect(names(res)).toEqual(["user-c", "user-b"]);
    expect(res.body.meta.hasNextPage).toBe(true);
  });

  it("default limit 24; limit 48 diterima", async () => {
    for (let i = 0; i < 25; i++) {
      await seedUser(`bulk-${String(i).padStart(2, "0")}`);
    }

    const first = await list();
    expect(first.body.data).toHaveLength(24);
    expect(first.body.meta).toEqual({ page: 1, limit: 24, hasNextPage: true });

    const second = await list({ page: 2 });
    expect(second.body.data).toHaveLength(1);
    expect(second.body.meta.hasNextPage).toBe(false);

    const wide = await list({ limit: 48 });
    expect(wide.status).toBe(200);
    expect(wide.body.data).toHaveLength(25);
    expect(wide.body.meta.limit).toBe(48);
  });
});

describe("GET /api/users: validasi", () => {
  it.each([["0"], ["1001"], ["-1"], ["abc"], ["1.5"], [""], ["1e1"]])(
    "400: page tidak valid (%j)",
    async (value) => {
      const res = await list({ page: value });
      expectError(res, 400);
      expect(res.body.message).toBe(
        "Page must be a whole number from 1 to 1000",
      );
    },
  );

  it.each([["0"], ["49"], ["-1"], ["abc"], ["1.5"], [""], ["1e1"]])(
    "400: limit tidak valid (%j)",
    async (value) => {
      const res = await list({ limit: value });
      expectError(res, 400);
      expect(res.body.message).toBe(
        "Limit must be a whole number from 1 to 48",
      );
    },
  );

  it("400: q lebih dari 30 karakter; tepat 30 lolos; spasi tidak dihitung", async () => {
    const tooLong = await list({ q: "a".repeat(31) });
    expectError(tooLong, 400);
    expect(tooLong.body.message).toBe(
      "Search text must be at most 30 characters",
    );

    expect((await list({ q: "a".repeat(30) })).status).toBe(200);
    expect((await list({ q: `  ${"a".repeat(30)}  ` })).status).toBe(200);
  });

  it("400: parameter asing", async () => {
    const res = await list({ foo: "bar" });
    expectError(res, 400);
    expect(res.body.message).toBe("Unknown parameter: foo");
  });

  it("400: parameter diulang", async () => {
    expectError(await api().get("/api/users?q=a&q=b"), 400);
    expectError(await api().get("/api/users?page=1&page=2"), 400);
    expectError(await api().get("/api/users?limit=1&limit=2"), 400);
  });
});

describe("GET /api/users: pembatas laju", () => {
  // A fresh app has its own limiter memory, so state never leaks between tests.
  const limitedApp = () =>
    createApp({
      rateLimit: {
        enabled: true,
        limits: {
          ...env.rateLimit.limits,
          userLists: { limit: 2, windowMs: 60 * 1000 },
        },
      },
    });

  it("429 pada permintaan ke-3, dibagi dengan daftar profil lain", async () => {
    const app = limitedApp();
    await seedUser("otaku");

    expect((await list({}, app)).status).toBe(200);
    expect((await request(app).get("/api/users/otaku/anime")).status).toBe(200);

    const blocked = await list({}, app);
    expectError(blocked, 429);
    expect(blocked.body.message).toContain("profile list requests");
    expect(Number(blocked.headers["retry-after"])).toBeGreaterThan(0);
  });
});
