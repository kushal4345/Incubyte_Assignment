import { describe, it, expect, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { Role } from "@prisma/client";
import app from "../src/app.js";
import prisma from "../src/lib/prisma.js";
import { signAccessToken } from "../src/lib/jwt.js";

describe("POST /api/events", () => {
  const adminToken = signAccessToken({
    sub: "1",
    email: "admin@example.com",
    role: Role.ADMIN,
  });

  const userToken = signAccessToken({
    sub: "2",
    email: "user@example.com",
    role: Role.USER,
  });

  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const validEventPayload = {
    eventCode: "EVT-101",
    name: "Tech Conference 2027",
    venue: "Convention Center",
    category: "conference",
    dateTime: futureDate,
    ticketPrice: 99.5,
    seatsAvailable: 150,
  };

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.$disconnect();
  });

  it("creates an event successfully as an ADMIN and returns 201", async () => {
    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(validEventPayload);

    expect(res.status).toBe(201);
    expect(res.body.event).toBeDefined();
    expect(res.body.event.id).toBeTypeOf("number");
    expect(res.body.event.eventCode).toBe("EVT-101");
    expect(res.body.event.name).toBe("Tech Conference 2027");
    expect(res.body.event.venue).toBe("Convention Center");
    expect(res.body.event.category).toBe("conference");
    expect(res.body.event.ticketPrice).toBe(99.5);
    expect(res.body.event.seatsAvailable).toBe(150);
  });

  it("rejects duplicate eventCode with 409", async () => {
    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(validEventPayload);

    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validEventPayload,
        name: "Another Event",
      });

    expect(res.status).toBe(409);
    expect(res.body.error).toBeDefined();
  });

  it("rejects invalid input (missing fields, past date, invalid price/seats) with 400", async () => {
    const missingName = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...validEventPayload, name: "   " });
    expect(missingName.status).toBe(400);
    expect(missingName.body.error).toBeDefined();

    const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const pastEvent = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...validEventPayload, eventCode: "EVT-PAST", dateTime: pastDate });
    expect(pastEvent.status).toBe(400);
    expect(pastEvent.body.error).toBeDefined();

    const negativePrice = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...validEventPayload, eventCode: "EVT-NEG", ticketPrice: -10 });
    expect(negativePrice.status).toBe(400);
    expect(negativePrice.body.error).toBeDefined();

    const invalidSeats = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...validEventPayload, eventCode: "EVT-SEATS", seatsAvailable: 0 });
    expect(invalidSeats.status).toBe(400);
    expect(invalidSeats.body.error).toBeDefined();
  });

  it("rejects unauthenticated requests with 401", async () => {
    const res = await request(app)
      .post("/api/events")
      .send(validEventPayload);

    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
  });

  it("rejects non-admin (USER) requests with 403", async () => {
    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${userToken}`)
      .send(validEventPayload);

    expect(res.status).toBe(403);
    expect(res.body.error).toBeDefined();
  });
});
