import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import env from "../src/config/env.mjs";
import { createApp } from "../src/app.mjs";
import AppError from "../src/utils/appError.mjs";
import { api, createUserAndLogin, withSession } from "./support/helpers.mjs";

// No internet: the whole Cloudinary integration is replaced.
const cloud = vi.hoisted(() => ({
  configured: true,
  upload: vi.fn(),
  destroy: vi.fn(),
}));
vi.mock("../src/integrations/cloudinary/index.mjs", () => ({
  isCloudinaryConfigured: () => cloud.configured,
  uploadProfileImage: (args) => cloud.upload(args),
  deleteProfileImage: (args) => cloud.destroy(args),
}));

const MB = 1024 * 1024;
const HEADS = {
  png: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  jpeg: Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
  webp: Buffer.concat([
    Buffer.from("RIFF"),
    Buffer.alloc(4),
    Buffer.from("WEBP"),
  ]),
};
const image = (type = "png", size = 64) =>
  Buffer.concat([
    HEADS[type],
    Buffer.alloc(Math.max(0, size - HEADS[type].length)),
  ]);

const url = (kind) => `/api/users/profile/${kind}`;
const on = (app) => (app ? request(app) : api());
const upload = (token, kind, file, { field = "file", app } = {}) => {
  const req = withSession(on(app).put(url(kind)), token);
  return file
    ? req.attach(field, file, { filename: "x.png", contentType: "image/png" })
    : req;
};
const remove = (token, kind) => withSession(api().delete(url(kind)), token);
const owner = () =>
  createUserAndLogin({ name: "otaku", email: "otaku@example.com" });
const getProfile = async () => (await api().get("/api/users/otaku")).body.data;

const expectError = (res, status) => {
  expect(res.status).toBe(status);
  expect(res.body.status).toBe("error");
  expect(typeof res.body.message).toBe("string");
};

let version;
beforeEach(() => {
  version = 0;
  cloud.configured = true;
  cloud.upload.mockReset().mockImplementation(async ({ userId, kind }) => ({
    url: `https://res.example.com/v${++version}/${kind}-${userId}.png`,
  }));
  cloud.destroy.mockReset().mockResolvedValue(undefined);
});

describe("autentikasi dan CSRF", () => {
  it("401 tanpa login, 403 tanpa CSRF; Cloudinary tidak dipanggil", async () => {
    expectError(
      await api().put(url("avatar")).attach("file", image(), "x.png"),
      401,
    );
    expectError(await api().delete(url("banner")), 401);

    const { token } = await owner();
    const noCsrf = await withSession(api().put(url("avatar")), token, {
      csrf: false,
    }).attach("file", image(), "x.png");
    expectError(noCsrf, 403);
    expect(cloud.upload).not.toHaveBeenCalled();
  });
});

describe.each(["avatar", "banner"])("PUT /api/users/profile/%s", (kind) => {
  const key = `${kind}Url`;

  it("200: unggah, URL muncul di profil, profil dibuat bila belum ada", async () => {
    const { user, token } = await owner();

    const res = await upload(token, kind, image("jpeg"));

    expect(res.status).toBe(200);
    expect(res.body.data[key]).toBe(
      `https://res.example.com/v1/${kind}-${user.id}.png`,
    );
    expect(res.body.data.isSelf).toBe(true);
    expect(cloud.upload).toHaveBeenCalledWith(
      expect.objectContaining({ userId: user.id, kind }),
    );
    expect((await getProfile())[key]).toBe(res.body.data[key]);
  });

  it("menerima PNG, JPG, dan WebP; unggahan kedua menimpa URL lama", async () => {
    const { token } = await owner();
    for (const type of ["png", "jpeg", "webp"]) {
      expect((await upload(token, kind, image(type))).status).toBe(200);
    }
    expect((await getProfile())[key]).toContain("/v3/");
  });

  it("PUT /users/profile tidak menghapus gambar", async () => {
    const { token } = await owner();
    await upload(token, kind, image());

    await withSession(api().put("/api/users/profile"), token).send({
      displayName: "Si Otaku",
      bio: null,
      isPrivate: false,
    });

    expect((await getProfile())[key]).not.toBeNull();
  });

  it("400: isi bukan JPG/PNG/WebP walau nama dan Content-Type mengaku PNG", async () => {
    const { token } = await owner();
    const gif = Buffer.from("GIF89a-not-allowed");

    expectError(await upload(token, kind, gif), 400);
    expectError(await upload(token, kind, Buffer.alloc(0)), 400);
    expect(cloud.upload).not.toHaveBeenCalled();
  });

  it("400: tanpa file, atau nama field salah", async () => {
    const { token } = await owner();
    expectError(await upload(token, kind, null), 400);
    expectError(await upload(token, kind, image(), { field: "image" }), 400);
    expect(cloud.upload).not.toHaveBeenCalled();
  });

  it("503: Cloudinary belum dikonfigurasi", async () => {
    const { token } = await owner();
    cloud.configured = false;

    expectError(await upload(token, kind, image()), 503);
    expect(cloud.upload).not.toHaveBeenCalled();
  });

  it("502: Cloudinary gagal, URL di database tidak berubah", async () => {
    const { token } = await owner();
    await upload(token, kind, image());
    const before = (await getProfile())[key];
    cloud.upload.mockRejectedValueOnce(
      new AppError("Image service failed", 502),
    );

    expectError(await upload(token, kind, image()), 502);
    expect((await getProfile())[key]).toBe(before);
  });

  it("DELETE 200: menghapus di Cloudinary dan mengosongkan URL", async () => {
    const { user, token } = await owner();
    await upload(token, kind, image());

    const res = await remove(token, kind);

    expect(res.status).toBe(200);
    expect(res.body.data[key]).toBeNull();
    expect(cloud.destroy).toHaveBeenCalledWith({ userId: user.id, kind });
    expect((await getProfile())[key]).toBeNull();
  });

  it("DELETE idempotent: tanpa gambar tetap 200, Cloudinary tidak dipanggil (juga saat belum dikonfigurasi)", async () => {
    const { token } = await owner();
    cloud.configured = false;

    const res = await remove(token, kind);

    expect(res.status).toBe(200);
    expect(res.body.data[key]).toBeNull();
    expect(cloud.destroy).not.toHaveBeenCalled();
  });

  it("DELETE 502: Cloudinary gagal, URL tetap tersimpan (bisa dicoba lagi)", async () => {
    const { token } = await owner();
    await upload(token, kind, image());
    const before = (await getProfile())[key];
    cloud.destroy.mockRejectedValueOnce(
      new AppError("Image service failed", 502),
    );

    expectError(await remove(token, kind), 502);
    expect((await getProfile())[key]).toBe(before);
  });

  it("DELETE 503: ada gambar tetapi Cloudinary belum dikonfigurasi", async () => {
    const { token } = await owner();
    await upload(token, kind, image());
    cloud.configured = false;

    expectError(await remove(token, kind), 503);
    expect(cloud.destroy).not.toHaveBeenCalled();
  });
});

describe("batas ukuran", () => {
  it("avatar: 2 MB lolos, 2 MB + 1 byte = 413 tanpa memanggil Cloudinary", async () => {
    const { token } = await owner();

    expect((await upload(token, "avatar", image("png", 2 * MB))).status).toBe(
      200,
    );
    cloud.upload.mockClear();

    const res = await upload(token, "avatar", image("png", 2 * MB + 1));
    expectError(res, 413);
    expect(res.body.message).toBe("Avatar must be at most 2 MB");
    expect(cloud.upload).not.toHaveBeenCalled();
  });

  it("banner: 3 MB lolos (avatar tidak), 4 MB + 1 byte = 413", async () => {
    const { token } = await owner();

    expect((await upload(token, "banner", image("png", 3 * MB))).status).toBe(
      200,
    );
    expectError(await upload(token, "avatar", image("png", 3 * MB)), 413);

    const res = await upload(token, "banner", image("png", 4 * MB + 1));
    expectError(res, 413);
    expect(res.body.message).toBe("Banner must be at most 4 MB");
  });
});

describe("avatarUrl pada penulis post", () => {
  it("null bila belum ada, berisi URL setelah unggah", async () => {
    const { token } = await owner();
    const post = (content) =>
      withSession(api().post("/api/posts"), token).send({ content });
    await post("one");
    expect(
      (await api().get("/api/posts")).body.data[0].author.avatarUrl,
    ).toBeNull();

    const up = await upload(token, "avatar", image());
    await post("two");

    const feed = (await api().get("/api/posts")).body.data;
    expect(feed[0].author.avatarUrl).toBe(up.body.data.avatarUrl);
    expect(feed[1].author.avatarUrl).toBe(up.body.data.avatarUrl);
  });
});

describe("avatarUrl pada penulis komentar", () => {
  it("null bila belum ada; berisi URL (komentar utama dan balasan) setelah unggah", async () => {
    const { token } = await owner();
    const send = (path, body) =>
      withSession(api().post(path), token).send(body);

    const postId = (await send("/api/posts", { content: "post" })).body.data.id;
    const commentsPath = `/api/posts/${postId}/comments`;
    const topId = (await send(commentsPath, { content: "top" })).body.data.id;
    await send(commentsPath, { content: "reply", parentCommentId: topId });

    const before = (await api().get(commentsPath)).body.data[0];
    expect(before.author.avatarUrl).toBeNull();
    expect(before.replies[0].author.avatarUrl).toBeNull();

    const up = await upload(token, "avatar", image());

    const after = (await api().get(commentsPath)).body.data[0];
    expect(after.author.avatarUrl).toBe(up.body.data.avatarUrl);
    expect(after.replies[0].author.avatarUrl).toBe(up.body.data.avatarUrl);
  });
});

describe("pembatas laju upload", () => {
  it("429 pada permintaan ke-3 (upload dan hapus dihitung bersama), per user", async () => {
    const app = createApp({
      rateLimit: {
        enabled: true,
        limits: {
          ...env.rateLimit.limits,
          upload: { limit: 2, windowMs: 15 * 60 * 1000 },
        },
      },
    });
    const a = await owner();
    const b = await createUserAndLogin({
      name: "lain",
      email: "lain@example.com",
    });

    expect((await upload(a.token, "avatar", image(), { app })).status).toBe(
      200,
    );
    expect((await upload(a.token, "banner", image(), { app })).status).toBe(
      200,
    );

    const blocked = await upload(a.token, "avatar", image(), { app });
    expectError(blocked, 429);
    expect(blocked.body.message).toContain("image upload requests");
    expect(Number(blocked.headers["retry-after"])).toBeGreaterThan(0);

    expect((await upload(b.token, "avatar", image(), { app })).status).toBe(
      200,
    );
  });
});
