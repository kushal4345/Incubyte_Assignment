import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("Error Handling", () => {
  it("returns 400 JSON when request body contains malformed JSON", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send("{ invalid json");

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});
