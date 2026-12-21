import { describe, expect, it } from "vitest";
import db from "../src/config/db.mjs";
import {
  api,
  createUserAndLogin,
  defaultCredentials,
  withSession,
} from "./support/helpers.mjs";

const AVATAR = "https://res.example.com/v1/avatar.png";
const LOGIN_KEYS = ["avatarUrl", "email", "id", "name"];
const PROFILE_KEYS = ["avatarUrl", "email", "exp", "iat", "id", "name"];

const login = () =>
  api().post("/api/auth/login").send({
    email: defaultCredentials.email,
    password: defaultCredentials.password,
  });
const profile = (token) => withSession(api().get("/api/auth/profile"), token);

const expectAvatar = async (token, avatarUrl) => {
  const loggedIn = await login();
  const session = await profile(token);

  expect(loggedIn.status).toBe(200);
  expect(session.status).toBe(200);
  expect(Object.keys(loggedIn.body.data.user).sort()).toEqual(LOGIN_KEYS);
  expect(Object.keys(session.body.data.userInfo).sort()).toEqual(PROFILE_KEYS);
  expect(loggedIn.body.data.user.avatarUrl).toBe(avatarUrl);
  expect(session.body.data.userInfo.avatarUrl).toBe(avatarUrl);
};

describe("avatarUrl pada data sesi", () => {
  it("register: avatarUrl null", async () => {
    const res = await api().post("/api/auth/register").send(defaultCredentials);

    expect(res.status).toBe(201);
    expect(res.body.data.avatarUrl).toBeNull();
  });

  it("null bila belum ada baris profil", async () => {
    const { token } = await createUserAndLogin();
    await expectAvatar(token, null);
  });

  it("null bila profil ada tanpa avatar; data profil lain tidak ikut", async () => {
    const { user, token } = await createUserAndLogin();
    await db.query(
      "INSERT INTO user_profiles (user_id, bio, banner_url) VALUES (?, ?, ?)",
      [user.id, "private bio", "https://res.example.com/banner.png"],
    );

    await expectAvatar(token, null);
  });

  it("URL setelah avatar ada, juga untuk sesi yang sudah berjalan", async () => {
    const { user, token } = await createUserAndLogin();
    await db.query(
      "INSERT INTO user_profiles (user_id, avatar_url) VALUES (?, ?)",
      [user.id, AVATAR],
    );

    await expectAvatar(token, AVATAR);
  });
});
