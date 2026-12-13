import { describe, it, expect, beforeEach, afterAll } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import prisma from "../src/lib/prisma.js";

describe("POST /api/auth/login", () => {
  const testUser = {
    name: "Alice Johnson",
    email: "alice@example.com",
    password: "Password123!",
  };

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.user.deleteMany();

    await request(app).post("/api/auth/register").send(testUser);
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it("logs in successfully and returns a signed JWT access token", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "ALICE@example.com",
      password: testUser.password,
    });

    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTypeOf("string");
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe("alice@example.com");
    expect(res.body.user.role).toBe("USER");
    expect(res.body.user.passwordHash).toBeUndefined();

    const secret = process.env.JWT_SECRET || "dev-secret-change-in-production";
    const decoded = jwt.verify(res.body.accessToken, secret) as jwt.JwtPayload;
    expect(decoded.sub).toBe(String(res.body.user.id));
    expect(decoded.email).toBe("alice@example.com");
    expect(decoded.role).toBe("USER");
  });

  it("rejects incorrect password with 401", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: testUser.email,
      password: "WrongPassword123!",
    });

    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
    expect(res.body.accessToken).toBeUndefined();
  });

  it("rejects unregistered email with 401", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "nobody@example.com",
      password: testUser.password,
    });

    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
    expect(res.body.accessToken).toBeUndefined();
  });

  it("returns 400 for missing or invalid input", async () => {
    const missingEmail = await request(app).post("/api/auth/login").send({
      password: testUser.password,
    });
    expect(missingEmail.status).toBe(400);
    expect(missingEmail.body.error).toBeDefined();

    const missingPassword = await request(app).post("/api/auth/login").send({
      email: testUser.email,
    });
    expect(missingPassword.status).toBe(400);
    expect(missingPassword.body.error).toBeDefined();

    const emptyPassword = await request(app).post("/api/auth/login").send({
      email: testUser.email,
      password: "",
    });
    expect(emptyPassword.status).toBe(400);
    expect(emptyPassword.body.error).toBeDefined();
  });
});
