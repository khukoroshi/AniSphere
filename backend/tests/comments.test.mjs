import request from "supertest";
import { describe, expect, it } from "vitest";
import env from "../src/config/env.mjs";
import { createApp } from "../src/app.mjs";
import db from "../src/config/db.mjs";
import { api, createUserAndLogin, withSession } from "./support/helpers.mjs";

const POSTS_URL = "/api/posts";
const commentsUrl = (postId) => `${POSTS_URL}/${postId}/comments`;
const commentUrl = (postId, commentId) => `${commentsUrl(postId)}/${commentId}`;

const user = (name) =>
  createUserAndLogin({ name, email: `${name}@example.com` });
const alice = () => user("alice");
const bob = () => user("bob");
const carol = () => user("carol");

const on = (app) => (app ? request(app) : api());

const makePost = async (token, content = "a post") => {
  const res = await withSession(api().post(POSTS_URL), token).send({ content });
  expect(res.status).toBe(201);
  return res.body.data.id;
};
const addComment = (token, postId, body, app) =>
  withSession(on(app).post(commentsUrl(postId)), token).send(body);
const comment = async (token, postId, content, parentCommentId) => {
  const body =
    parentCommentId === undefined ? { content } : { content, parentCommentId };
  const res = await addComment(token, postId, body);
  expect(res.status).toBe(201);
  return res.body.data.id;
};
const removeComment = (token, postId, commentId) =>
  withSession(api().delete(commentUrl(postId, commentId)), token);
const listComments = (postId, token, query = "") => {
  const req = api().get(`${commentsUrl(postId)}${query}`);
  return token ? withSession(req, token) : req;
};
const setPrivate = (token, isPrivate) =>
  withSession(api().put("/api/users/profile"), token).send({
    displayName: null,
    bio: null,
    isPrivate,
  });
const commentsCountOf = async (postId, token) => {
  const req = api().get(POSTS_URL);
  const res = await (token ? withSession(req, token) : req);
  return res.body.data.find((post) => post.id === postId).commentsCount;
};

const tops = (res) => res.body.data.map((c) => c.content);
const repliesOf = (res, index = 0) =>
  res.body.data[index].replies.map((c) => c.content);

const countComments = async () => {
  const [[{ total }]] = await db.query(
    "SELECT COUNT(*) AS total FROM post_comments",
  );
  return total;
};

// Direct inserts: much faster than 50 API calls.
const seedReplies = async (postId, userId, parentId, count) => {
  const values = Array.from({ length: count }, (_, i) => [
    postId,
    userId,
    parentId,
    `seed ${i}`,
  ]);
  await db.query(
    "INSERT INTO post_comments (post_id, user_id, parent_comment_id, content) VALUES ?",
    [values],
  );
};

const expectError = (res, status) => {
  expect(res.status).toBe(status);
  expect(res.body.status).toBe("error");
  expect(typeof res.body.message).toBe("string");
};

describe("autentikasi dan CSRF", () => {
  it("401: POST dan DELETE tanpa cookie", async () => {
    expectError(await api().post(commentsUrl(1)).send({ content: "x" }), 401);
    expectError(await api().delete(commentUrl(1, 1)), 401);
  });

  it("403: POST dan DELETE tanpa header CSRF", async () => {
    const a = await alice();
    const postId = await makePost(a.token);

    expectError(
      await withSession(api().post(commentsUrl(postId)), a.token, {
        csrf: false,
      }).send({ content: "hi" }),
      403,
    );
    expect(await countComments()).toBe(0);

    const id = await comment(a.token, postId, "hi");
    expectError(
      await withSession(api().delete(commentUrl(postId, id)), a.token, {
        csrf: false,
      }),
      403,
    );
    expect(await countComments()).toBe(1);
  });
});

describe("POST /api/posts/:id/comments", () => {
  it("201: membuat komentar dan mengembalikan bentuk Comment", async () => {
    const a = await alice();
    const b = await bob();
    const postId = await makePost(a.token);

    const res = await addComment(b.token, postId, { content: "  Nice  " });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe("success");
    expect(Object.keys(res.body.data).sort()).toEqual([
      "author",
      "canDelete",
      "content",
      "createdAt",
      "id",
      "isOwner",
      "parentCommentId",
      "postId",
      "replies",
    ]);
    expect(res.body.data).toMatchObject({
      postId,
      parentCommentId: null,
      content: "Nice",
      author: { username: "bob", displayName: "bob", accent: "default" },
      isOwner: true,
      canDelete: true,
      replies: [],
    });
    expect(new Date(res.body.data.createdAt).toISOString()).toBe(
      res.body.data.createdAt,
    );
    expect(JSON.stringify(res.body)).not.toContain("bob@example.com");
    expect(await countComments()).toBe(1);
  });

  it("teks disimpan apa adanya (plain text)", async () => {
    const a = await alice();
    const postId = await makePost(a.token);
    const text = "<b>bold</b>\nbaris kedua";

    const res = await addComment(a.token, postId, { content: text });

    expect(res.status).toBe(201);
    expect(res.body.data.content).toBe(text);
  });

  it("batas 500 karakter: 500 diterima, 501 ditolak", async () => {
    const a = await alice();
    const postId = await makePost(a.token);

    expect(
      (await addComment(a.token, postId, { content: "a".repeat(500) })).status,
    ).toBe(201);
    expectError(
      await addComment(a.token, postId, { content: "a".repeat(501) }),
      400,
    );
    expect(await countComments()).toBe(1);
  });

  it.each([
    ["kosong", { content: "" }],
    ["spasi saja", { content: "  \n " }],
    ["bukan teks", { content: 123 }],
    ["tanpa content", {}],
    ["field tidak dikenal", { content: "hi", extra: 1 }],
    ["parentCommentId teks", { content: "hi", parentCommentId: "5" }],
    ["parentCommentId nol", { content: "hi", parentCommentId: 0 }],
    ["parentCommentId desimal", { content: "hi", parentCommentId: 1.5 }],
    ["parentCommentId null", { content: "hi", parentCommentId: null }],
    [
      "parentCommentId terlalu besar",
      { content: "hi", parentCommentId: 4294967296 },
    ],
  ])("400: %s", async (_label, body) => {
    const a = await alice();
    const postId = await makePost(a.token);

    expectError(await addComment(a.token, postId, body), 400);
    expect(await countComments()).toBe(0);
  });

  it.each(["abc", "0", "-1", "1.5", "007", "4294967296"])(
    "400: id post tidak valid (%s)",
    async (bad) => {
      const a = await alice();
      expectError(await addComment(a.token, bad, { content: "hi" }), 400);
    },
  );

  it("404: post tidak ada", async () => {
    const a = await alice();
    expectError(await addComment(a.token, 424242, { content: "hi" }), 404);
  });

  it("404: post dari profil privat orang lain; pemilik tetap boleh", async () => {
    const a = await alice();
    const b = await bob();
    const postId = await makePost(a.token);
    await setPrivate(a.token, true);

    expectError(await addComment(b.token, postId, { content: "hi" }), 404);
    expect(
      (await addComment(a.token, postId, { content: "mine" })).status,
    ).toBe(201);
    expect(await countComments()).toBe(1);
  });
});

describe("balasan", () => {
  it("201: balasan memuat parentCommentId dan muncul di replies", async () => {
    const a = await alice();
    const b = await bob();
    const postId = await makePost(a.token);
    const top = await comment(a.token, postId, "top");

    const res = await addComment(b.token, postId, {
      content: "reply",
      parentCommentId: top,
    });

    expect(res.status).toBe(201);
    expect(res.body.data.parentCommentId).toBe(top);
    expect(res.body.data.replies).toEqual([]);
    const list = await listComments(postId);
    expect(repliesOf(list)).toEqual(["reply"]);
  });

  it("400: membalas sebuah balasan", async () => {
    const a = await alice();
    const postId = await makePost(a.token);
    const top = await comment(a.token, postId, "top");
    const reply = await comment(a.token, postId, "reply", top);

    expectError(
      await addComment(a.token, postId, {
        content: "nested",
        parentCommentId: reply,
      }),
      400,
    );
    expect(await countComments()).toBe(2);
  });

  it("400: induk dari post lain", async () => {
    const a = await alice();
    const post1 = await makePost(a.token, "one");
    const post2 = await makePost(a.token, "two");
    const top = await comment(a.token, post1, "top");

    expectError(
      await addComment(a.token, post2, { content: "x", parentCommentId: top }),
      400,
    );
    expect(await countComments()).toBe(1);
  });

  it("404: induk tidak ada, atau komentar penulis privat orang lain", async () => {
    const a = await alice();
    const b = await bob();
    const postId = await makePost(a.token);
    const hidden = await comment(b.token, postId, "bob top");
    await setPrivate(b.token, true);

    expectError(
      await addComment(a.token, postId, {
        content: "x",
        parentCommentId: 424242,
      }),
      404,
    );
    expectError(
      await addComment(a.token, postId, {
        content: "x",
        parentCommentId: hidden,
      }),
      404,
    );
  });

  it("409: komentar ke-51 sebagai balasan", async () => {
    const a = await alice();
    const postId = await makePost(a.token);
    const top = await comment(a.token, postId, "top");
    await seedReplies(postId, a.user.id, top, 50);

    const res = await addComment(a.token, postId, {
      content: "one too many",
      parentCommentId: top,
    });

    expectError(res, 409);
    expect(await countComments()).toBe(51);
  });

  it("serentak: 5 balasan paralel saat sisa 2 = 2 sukses, 3 ditolak 409", async () => {
    const a = await alice();
    const b = await bob();
    const postId = await makePost(a.token);
    const top = await comment(a.token, postId, "top");
    await seedReplies(postId, a.user.id, top, 48);

    const results = await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        addComment(b.token, postId, {
          content: `race ${i}`,
          parentCommentId: top,
        }),
      ),
    );

    const statuses = results.map((res) => res.status).sort();
    expect(statuses).toEqual([201, 201, 409, 409, 409]);
    expect(await countComments()).toBe(51); // 1 top + 50 replies
  });
});

describe("GET /api/posts/:id/comments", () => {
  it("tamu boleh: kosong = results 0 dan meta default", async () => {
    const a = await alice();
    const postId = await makePost(a.token);

    const res = await listComments(postId);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("success");
    expect(res.body.results).toBe(0);
    expect(res.body.data).toEqual([]);
    expect(res.body.meta).toEqual({ page: 1, limit: 20, hasNextPage: false });
  });

  it("terlama dulu; balasan di dalam replies, juga terlama dulu", async () => {
    const a = await alice();
    const b = await bob();
    const postId = await makePost(a.token);
    const first = await comment(a.token, postId, "first");
    await comment(b.token, postId, "second");
    await comment(b.token, postId, "r1", first);
    await comment(a.token, postId, "r2", first);

    const res = await listComments(postId);

    expect(tops(res)).toEqual(["first", "second"]);
    expect(repliesOf(res, 0)).toEqual(["r1", "r2"]);
    expect(repliesOf(res, 1)).toEqual([]);
    expect(res.body.data[0].replies[0].parentCommentId).toBe(first);
  });

  it("isOwner dan canDelete mengikuti pemanggil dan pemilik post", async () => {
    const a = await alice(); // post owner
    const b = await bob();
    const c = await carol();
    const postId = await makePost(a.token);
    await comment(b.token, postId, "by bob");

    const asGuest = (await listComments(postId)).body.data[0];
    expect(asGuest).toMatchObject({ isOwner: false, canDelete: false });

    const asBob = (await listComments(postId, b.token)).body.data[0];
    expect(asBob).toMatchObject({ isOwner: true, canDelete: true });

    const asAlice = (await listComments(postId, a.token)).body.data[0];
    expect(asAlice).toMatchObject({ isOwner: false, canDelete: true });

    const asCarol = (await listComments(postId, c.token)).body.data[0];
    expect(asCarol).toMatchObject({ isOwner: false, canDelete: false });
  });

  it("paginasi hanya menghitung komentar utama", async () => {
    const a = await alice();
    const postId = await makePost(a.token);
    const c1 = await comment(a.token, postId, "c1");
    await comment(a.token, postId, "c2");
    await comment(a.token, postId, "c3");
    await comment(a.token, postId, "r1", c1);

    const first = await listComments(postId, undefined, "?page=1&limit=2");
    expect(tops(first)).toEqual(["c1", "c2"]);
    expect(repliesOf(first, 0)).toEqual(["r1"]);
    expect(first.body.meta).toEqual({ page: 1, limit: 2, hasNextPage: true });

    const last = await listComments(postId, undefined, "?page=2&limit=2");
    expect(tops(last)).toEqual(["c3"]);
    expect(last.body.meta.hasNextPage).toBe(false);

    const beyond = await listComments(postId, undefined, "?page=3&limit=2");
    expect(beyond.body.data).toEqual([]);
  });

  it.each([
    "?limit=0",
    "?limit=51",
    "?limit=abc",
    "?limit=",
    "?limit=1&limit=2",
    "?page=0",
    "?page=1001",
    "?foo=bar",
  ])("400: query tidak valid (%s)", async (query) => {
    const a = await alice();
    const postId = await makePost(a.token);
    expectError(await listComments(postId, undefined, query), 400);
  });

  it("404: post tidak ada atau milik profil privat orang lain", async () => {
    const a = await alice();
    const b = await bob();
    const postId = await makePost(a.token);
    await comment(a.token, postId, "hi");
    await setPrivate(a.token, true);

    expectError(await listComments(424242), 404);
    expectError(await listComments(postId), 404);
    expectError(await listComments(postId, b.token), 404);
    expect((await listComments(postId, a.token)).status).toBe(200);
  });

  it("400: id post tidak valid", async () => {
    expectError(await listComments("abc"), 400);
  });

  it("komentar penulis privat hanya terlihat olehnya; balasan di bawahnya ikut hilang", async () => {
    const a = await alice();
    const b = await bob();
    const c = await carol();
    const postId = await makePost(a.token);
    const bobTop = await comment(b.token, postId, "bob top");
    await comment(c.token, postId, "carol reply", bobTop);
    await comment(a.token, postId, "alice top");
    await setPrivate(b.token, true);

    expect(tops(await listComments(postId))).toEqual(["alice top"]);
    expect(tops(await listComments(postId, a.token))).toEqual(["alice top"]);
    expect(tops(await listComments(postId, c.token))).toEqual(["alice top"]);

    const asBob = await listComments(postId, b.token);
    expect(tops(asBob)).toEqual(["bob top", "alice top"]);
    expect(repliesOf(asBob, 0)).toEqual(["carol reply"]);

    await setPrivate(b.token, false);
    const again = await listComments(postId);
    expect(tops(again)).toEqual(["bob top", "alice top"]);
    expect(repliesOf(again, 0)).toEqual(["carol reply"]);
  });

  it("balasan penulis privat di bawah komentar publik hanya terlihat olehnya", async () => {
    const a = await alice();
    const b = await bob();
    const c = await carol();
    const postId = await makePost(a.token);
    const top = await comment(b.token, postId, "bob top");
    await comment(c.token, postId, "carol reply", top);
    await setPrivate(c.token, true);

    expect(repliesOf(await listComments(postId))).toEqual([]);
    expect(repliesOf(await listComments(postId, b.token))).toEqual([]);
    expect(repliesOf(await listComments(postId, c.token))).toEqual([
      "carol reply",
    ]);
  });
});

describe("DELETE /api/posts/:id/comments/:commentId", () => {
  it("200: penulis menghapus komentarnya, balasan ikut terhapus", async () => {
    const a = await alice();
    const b = await bob();
    const postId = await makePost(a.token);
    const top = await comment(b.token, postId, "top");
    await comment(a.token, postId, "r1", top);
    await comment(a.token, postId, "r2", top);

    const res = await removeComment(b.token, postId, top);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ id: top, deleted: true });
    expect(await countComments()).toBe(0);
  });

  it("200: pemilik post menghapus komentar orang lain", async () => {
    const a = await alice();
    const b = await bob();
    const postId = await makePost(a.token);
    const id = await comment(b.token, postId, "spam");

    expect((await removeComment(a.token, postId, id)).status).toBe(200);
    expect(await countComments()).toBe(0);
  });

  it("200: penulis menghapus balasan saja, komentar induk tetap", async () => {
    const a = await alice();
    const postId = await makePost(a.token);
    const top = await comment(a.token, postId, "top");
    const reply = await comment(a.token, postId, "reply", top);

    expect((await removeComment(a.token, postId, reply)).status).toBe(200);
    expect(tops(await listComments(postId))).toEqual(["top"]);
    expect(repliesOf(await listComments(postId))).toEqual([]);
  });

  it("403: pihak ketiga tidak bisa menghapus", async () => {
    const a = await alice();
    const b = await bob();
    const c = await carol();
    const postId = await makePost(a.token);
    const id = await comment(b.token, postId, "bob");

    expectError(await removeComment(c.token, postId, id), 403);
    expect(await countComments()).toBe(1);
  });

  it("404: komentar tidak ada, dari post lain, atau tersembunyi", async () => {
    const a = await alice();
    const b = await bob();
    const post1 = await makePost(a.token, "one");
    const post2 = await makePost(a.token, "two");
    const id = await comment(b.token, post1, "bob");
    const hidden = await comment(b.token, post1, "bob 2");
    await setPrivate(b.token, true);

    expectError(await removeComment(a.token, post1, 424242), 404);
    expectError(await removeComment(b.token, post2, id), 404);
    expectError(await removeComment(a.token, post1, hidden), 404); // owner cannot see it
    expect(await countComments()).toBe(2);
  });

  it("404: post tidak terlihat; 400: id tidak valid", async () => {
    const a = await alice();
    const b = await bob();
    const postId = await makePost(a.token);
    const id = await comment(a.token, postId, "mine");
    await setPrivate(a.token, true);

    expectError(await removeComment(b.token, postId, id), 404);
    expectError(await removeComment(a.token, "abc", id), 400);
    expectError(await removeComment(a.token, postId, "0"), 400);
    expectError(await removeComment(a.token, postId, "4294967296"), 400);
  });

  it("menghapus post ikut menghapus komentarnya", async () => {
    const a = await alice();
    const postId = await makePost(a.token);
    const top = await comment(a.token, postId, "top");
    await comment(a.token, postId, "reply", top);

    const res = await withSession(
      api().delete(`${POSTS_URL}/${postId}`),
      a.token,
    );

    expect(res.status).toBe(200);
    expect(await countComments()).toBe(0);
  });
});

describe("commentsCount pada objek Post", () => {
  it("post baru = 0; menghitung komentar utama dan balasan", async () => {
    const a = await alice();
    const b = await bob();
    const postId = await makePost(a.token);
    expect(await commentsCountOf(postId)).toBe(0);

    const top = await comment(b.token, postId, "top");
    await comment(a.token, postId, "reply", top);
    await comment(a.token, postId, "top 2");

    expect(await commentsCountOf(postId)).toBe(3);
    expect(await commentsCountOf(postId, b.token)).toBe(3);
  });

  it("hanya yang terlihat pemanggil: penulis privat dan balasan di bawahnya tidak dihitung", async () => {
    const a = await alice();
    const b = await bob();
    const c = await carol();
    const postId = await makePost(a.token);
    const bobTop = await comment(b.token, postId, "bob top");
    await comment(c.token, postId, "carol reply", bobTop);
    await comment(a.token, postId, "alice top");
    await setPrivate(b.token, true);

    expect(await commentsCountOf(postId)).toBe(1);
    expect(await commentsCountOf(postId, c.token)).toBe(1);
    expect(await commentsCountOf(postId, b.token)).toBe(3);
  });

  it("berkurang setelah komentar dihapus (balasan ikut dihitung)", async () => {
    const a = await alice();
    const postId = await makePost(a.token);
    const top = await comment(a.token, postId, "top");
    await comment(a.token, postId, "r1", top);
    expect(await commentsCountOf(postId)).toBe(2);

    await removeComment(a.token, postId, top);

    expect(await commentsCountOf(postId)).toBe(0);
  });
});

describe("komentar: pembatas laju", () => {
  it("429 pada komentar ke-3, per user", async () => {
    const app = createApp({
      rateLimit: {
        enabled: true,
        limits: {
          ...env.rateLimit.limits,
          createComment: { limit: 2, windowMs: 15 * 60 * 1000 },
        },
      },
    });
    const a = await alice();
    const b = await bob();
    const postId = await makePost(a.token);

    expect(
      (await addComment(a.token, postId, { content: "1" }, app)).status,
    ).toBe(201);
    expect(
      (await addComment(a.token, postId, { content: "2" }, app)).status,
    ).toBe(201);

    const blocked = await addComment(a.token, postId, { content: "3" }, app);
    expectError(blocked, 429);
    expect(blocked.body.message).toContain("comment creation requests");
    expect(Number(blocked.headers["retry-after"])).toBeGreaterThan(0);

    expect(
      (await addComment(b.token, postId, { content: "ok" }, app)).status,
    ).toBe(201);
  });
});
