import { describe, it, expect, beforeEach, afterAll } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import app from "../src/app.js";
import prisma from "../src/lib/prisma.js";

describe("POST /api/auth/register", () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it("registers a new user and returns 201 without passwordHash", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Alice Johnson",
      email: "alice@example.com",
      password: "Password123!",
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.id).toBeTypeOf("number");
    expect(res.body.user.name).toBe("Alice Johnson");
    expect(res.body.user.email).toBe("alice@example.com");
    expect(res.body.user.role).toBe("USER");
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.user.password).toBeUndefined();
  });

  it("always assigns USER role even if ADMIN role is requested", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Bob Smith",
      email: "bob@example.com",
      password: "Password123!",
      role: "ADMIN",
    });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("USER");

    const dbUser = await prisma.user.findUnique({
      where: { email: "bob@example.com" },
    });
    expect(dbUser?.role).toBe("USER");
  });

  it("hashes the password using bcrypt before storing in the database", async () => {
    const plainPassword = "SuperSecretPassword99";

    const res = await request(app).post("/api/auth/register").send({
      name: "Charlie",
      email: "charlie@example.com",
      password: plainPassword,
    });

    expect(res.status).toBe(201);

    const dbUser = await prisma.user.findUnique({
      where: { email: "charlie@example.com" },
    });
    expect(dbUser).not.toBeNull();
    expect(dbUser!.passwordHash).not.toBe(plainPassword);
    const isMatch = await bcrypt.compare(plainPassword, dbUser!.passwordHash);
    expect(isMatch).toBe(true);
  });

  it("rejects duplicate email with 409", async () => {
    await request(app).post("/api/auth/register").send({
      name: "First User",
      email: "dup@example.com",
      password: "Password123!",
    });

    const res = await request(app).post("/api/auth/register").send({
      name: "Second User",
      email: "DUP@example.com",
      password: "Password123!",
    });

    expect(res.status).toBe(409);
    expect(res.body.error).toBeDefined();
  });

  it("returns 400 for invalid input (missing name, invalid email, short password)", async () => {
    const missingName = await request(app).post("/api/auth/register").send({
      name: "   ",
      email: "valid@example.com",
      password: "Password123!",
    });
    expect(missingName.status).toBe(400);
    expect(missingName.body.error).toBeDefined();

    const invalidEmail = await request(app).post("/api/auth/register").send({
      name: "Valid Name",
      email: "not-an-email",
      password: "Password123!",
    });
    expect(invalidEmail.status).toBe(400);
    expect(invalidEmail.body.error).toBeDefined();

    const shortPassword = await request(app).post("/api/auth/register").send({
      name: "Valid Name",
      email: "valid2@example.com",
      password: "123",
    });
    expect(shortPassword.status).toBe(400);
    expect(shortPassword.body.error).toBeDefined();
  });
});
