import { describe, expect, it } from "vitest";
import { api } from "./support/helpers.mjs";

describe("body JSON rusak", () => {
  it("400 dengan status 'error' dan pesan generik", async () => {
    const res = await api()
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send("{bad json");

    expect(res.status).toBe(400);
    expect(res.body.status).toBe("error");
    expect(res.body.message).toBe("Request body is not valid JSON");
  });
});
