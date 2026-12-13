import { describe, it, expect } from "vitest";
import express, { Request, Response } from "express";
import request from "supertest";
import jwt from "jsonwebtoken";
import { Role } from "@prisma/client";
import { authenticate } from "../src/middleware/authenticate.js";
import { authorizeRoles } from "../src/middleware/authorize.js";
import { errorHandler } from "../src/middleware/errorHandler.js";
import { signAccessToken } from "../src/lib/jwt.js";

function createTestApp() {
  const testApp = express();
  testApp.use(express.json());

  testApp.get("/protected", authenticate, (req: Request, res: Response) => {
    res.status(200).json({ user: req.user });
  });

  testApp.get(
    "/admin-only",
    authenticate,
    authorizeRoles(Role.ADMIN),
    (req: Request, res: Response) => {
      res.status(200).json({ ok: true, user: req.user });
    }
  );

  testApp.use(errorHandler);
  return testApp;
}

describe("Authentication & Authorization Middleware", () => {
  const testApp = createTestApp();

  it("rejects requests with missing Authorization header with 401", async () => {
    const res = await request(testApp).get("/protected");
    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
  });

  it("rejects requests with malformed Authorization header with 401", async () => {
    const res = await request(testApp)
      .get("/protected")
      .set("Authorization", "Basic abc123");

    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
  });

  it("rejects requests with an invalid JWT token with 401", async () => {
    const res = await request(testApp)
      .get("/protected")
      .set("Authorization", "Bearer invalid.jwt.token");

    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
  });

  it("rejects requests with an expired JWT token with 401", async () => {
    const secret = process.env.JWT_SECRET || "dev-secret-change-in-production";
    const expiredToken = jwt.sign(
      { email: "user@example.com", role: Role.USER },
      secret,
      { subject: "1", expiresIn: "-1s" }
    );

    const res = await request(testApp)
      .get("/protected")
      .set("Authorization", `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
  });

  it("allows access to protected route with a valid USER token and attaches req.user", async () => {
    const token = signAccessToken({
      sub: "42",
      email: "user@example.com",
      role: Role.USER,
    });

    const res = await request(testApp)
      .get("/protected")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({
      id: 42,
      email: "user@example.com",
      role: "USER",
    });
  });

  it("forbids a USER token from accessing an ADMIN-only route with 403", async () => {
    const userToken = signAccessToken({
      sub: "42",
      email: "user@example.com",
      role: Role.USER,
    });

    const res = await request(testApp)
      .get("/admin-only")
      .set("Authorization", `Bearer ${userToken}`);

    expect(res.status).toBe(403);
    expect(res.body.error).toBeDefined();
  });

  it("allows an ADMIN token to access an ADMIN-only route with 200", async () => {
    const adminToken = signAccessToken({
      sub: "1",
      email: "admin@example.com",
      role: Role.ADMIN,
    });

    const res = await request(testApp)
      .get("/admin-only")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.user).toEqual({
      id: 1,
      email: "admin@example.com",
      role: "ADMIN",
    });
  });
});
