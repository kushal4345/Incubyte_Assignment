import { describe, it, expect, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { Role } from "@prisma/client";
import app from "../src/app.js";
import prisma from "../src/lib/prisma.js";
import { signAccessToken } from "../src/lib/jwt.js";

describe("DELETE /api/events/:id", () => {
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

  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  let createdEventId: number;

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const event = await prisma.event.create({
      data: {
        eventCode: "EVT-DEL-1",
        name: "Event To Delete",
        venue: "Main Hall",
        category: "theatre",
        dateTime: futureDate,
        ticketPrice: 40,
        seatsAvailable: 80,
      },
    });
    createdEventId = event.id;
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it("deletes an event successfully as ADMIN and returns 200", async () => {
    const res = await request(app)
      .delete(`/api/events/${createdEventId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toBeDefined();

    const deleted = await prisma.event.findUnique({
      where: { id: createdEventId },
    });
    expect(deleted).toBeNull();
  });

  it("safely deletes associated bookings when deleting an event without leaving orphans", async () => {
    const user = await prisma.user.create({
      data: {
        name: "Attendee",
        email: "attendee@example.com",
        passwordHash: "hashed",
        role: Role.USER,
      },
    });

    await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: createdEventId,
        tickets: 2,
        unitPrice: 40,
        totalPrice: 80,
      },
    });

    const res = await request(app)
      .delete(`/api/events/${createdEventId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);

    const remainingBookings = await prisma.booking.findMany({
      where: { eventId: createdEventId },
    });
    expect(remainingBookings).toHaveLength(0);
  });

  it("returns 404 when the event does not exist", async () => {
    const res = await request(app)
      .delete("/api/events/999999")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });

  it("returns 400 for an invalid event ID", async () => {
    const res = await request(app)
      .delete("/api/events/invalid-id")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it("rejects unauthenticated requests with 401", async () => {
    const res = await request(app).delete(`/api/events/${createdEventId}`);

    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
  });

  it("rejects non-admin (USER) requests with 403", async () => {
    const res = await request(app)
      .delete(`/api/events/${createdEventId}`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(res.status).toBe(403);
    expect(res.body.error).toBeDefined();
  });
});
