import { describe, it, expect, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { Role } from "@prisma/client";
import app from "../src/app.js";
import prisma from "../src/lib/prisma.js";
import { signAccessToken } from "../src/lib/jwt.js";

describe("POST /api/events/:id/add-seats", () => {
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
        eventCode: "EVT-SEATS-1",
        name: "Annual Tech Expo",
        venue: "Expo Center",
        category: "conference",
        dateTime: futureDate,
        ticketPrice: 75,
        seatsAvailable: 100,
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

  it("adds seats to an existing event as ADMIN without changing existing bookings", async () => {
    const user = await prisma.user.create({
      data: {
        name: "Existing Booker",
        email: "booker@example.com",
        passwordHash: "hashed",
        role: Role.USER,
      },
    });

    const booking = await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: createdEventId,
        tickets: 3,
        unitPrice: 75,
        totalPrice: 225,
      },
    });

    const res = await request(app)
      .post(`/api/events/${createdEventId}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.event).toBeDefined();
    expect(res.body.event.id).toBe(createdEventId);
    expect(res.body.event.seatsAvailable).toBe(150);

    const unchangedBooking = await prisma.booking.findUnique({
      where: { id: booking.id },
    });
    expect(unchangedBooking?.tickets).toBe(3);
    expect(unchangedBooking?.totalPrice).toBe(225);
  });

  it("returns 404 when the event does not exist", async () => {
    const res = await request(app)
      .post("/api/events/999999/add-seats")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 25 });

    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });

  it("returns 400 for invalid seat quantity or invalid event ID", async () => {
    const zeroSeats = await request(app)
      .post(`/api/events/${createdEventId}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 0 });
    expect(zeroSeats.status).toBe(400);
    expect(zeroSeats.body.error).toBeDefined();

    const negativeSeats = await request(app)
      .post(`/api/events/${createdEventId}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: -10 });
    expect(negativeSeats.status).toBe(400);

    const floatSeats = await request(app)
      .post(`/api/events/${createdEventId}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 5.5 });
    expect(floatSeats.status).toBe(400);

    const missingSeats = await request(app)
      .post(`/api/events/${createdEventId}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({});
    expect(missingSeats.status).toBe(400);

    const badId = await request(app)
      .post("/api/events/abc/add-seats")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 10 });
    expect(badId.status).toBe(400);
  });

  it("rejects unauthenticated requests with 401", async () => {
    const res = await request(app)
      .post(`/api/events/${createdEventId}/add-seats`)
      .send({ seats: 20 });

    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
  });

  it("rejects non-admin (USER) requests with 403", async () => {
    const res = await request(app)
      .post(`/api/events/${createdEventId}/add-seats`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ seats: 20 });

    expect(res.status).toBe(403);
    expect(res.body.error).toBeDefined();
  });
});
