import { describe, it, expect, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { Role } from "@prisma/client";
import app from "../src/app.js";
import prisma from "../src/lib/prisma.js";
import { signAccessToken } from "../src/lib/jwt.js";

describe("PUT /api/events/:id", () => {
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
  const laterDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

  let createdEventId: number;

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();

    const event = await prisma.event.create({
      data: {
        eventCode: "EVT-200",
        name: "Original Concert",
        venue: "Main Arena",
        category: "concert",
        dateTime: new Date(futureDate),
        ticketPrice: 50,
        seatsAvailable: 100,
      },
    });
    createdEventId = event.id;
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.$disconnect();
  });

  it("updates event details, ticket price, and date as ADMIN and returns 200", async () => {
    const res = await request(app)
      .put(`/api/events/${createdEventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Updated Concert",
        venue: "Grand Hall",
        ticketPrice: 75.5,
        dateTime: laterDate,
      });

    expect(res.status).toBe(200);
    expect(res.body.event).toBeDefined();
    expect(res.body.event.id).toBe(createdEventId);
    expect(res.body.event.name).toBe("Updated Concert");
    expect(res.body.event.venue).toBe("Grand Hall");
    expect(res.body.event.ticketPrice).toBe(75.5);
    expect(new Date(res.body.event.dateTime).toISOString()).toBe(laterDate);
  });

  it("returns 404 when the event does not exist", async () => {
    const res = await request(app)
      .put("/api/events/999999")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Does Not Exist" });

    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });

  it("rejects updating eventCode to a code already used by another event with 409", async () => {
    await prisma.event.create({
      data: {
        eventCode: "EVT-OTHER",
        name: "Other Event",
        venue: "Hall B",
        category: "sports",
        dateTime: new Date(futureDate),
        ticketPrice: 30,
        seatsAvailable: 50,
      },
    });

    const res = await request(app)
      .put(`/api/events/${createdEventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ eventCode: "EVT-OTHER" });

    expect(res.status).toBe(409);
    expect(res.body.error).toBeDefined();
  });

  it("returns 400 for invalid input (past date, negative price, invalid id, empty body)", async () => {
    const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const pastRes = await request(app)
      .put(`/api/events/${createdEventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ dateTime: pastDate });
    expect(pastRes.status).toBe(400);
    expect(pastRes.body.error).toBeDefined();

    const negPriceRes = await request(app)
      .put(`/api/events/${createdEventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ticketPrice: -5 });
    expect(negPriceRes.status).toBe(400);
    expect(negPriceRes.body.error).toBeDefined();

    const badIdRes = await request(app)
      .put("/api/events/not-a-number")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Valid Name" });
    expect(badIdRes.status).toBe(400);
    expect(badIdRes.body.error).toBeDefined();

    const emptyBodyRes = await request(app)
      .put(`/api/events/${createdEventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({});
    expect(emptyBodyRes.status).toBe(400);
    expect(emptyBodyRes.body.error).toBeDefined();
  });

  it("rejects unauthenticated requests with 401", async () => {
    const res = await request(app)
      .put(`/api/events/${createdEventId}`)
      .send({ name: "No Auth" });

    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
  });

  it("rejects non-admin (USER) requests with 403", async () => {
    const res = await request(app)
      .put(`/api/events/${createdEventId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ name: "Not Admin" });

    expect(res.status).toBe(403);
    expect(res.body.error).toBeDefined();
  });
});
