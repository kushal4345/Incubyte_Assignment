import { describe, it, expect, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { Role } from "@prisma/client";
import app from "../src/app.js";
import prisma from "../src/lib/prisma.js";
import { signAccessToken } from "../src/lib/jwt.js";

describe("Booking Cancellation (DELETE /api/bookings/:id & POST /api/bookings/:id/cancel)", () => {
  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pastDate = new Date(Date.now() - 60 * 60 * 1000);

  let aliceId: number;
  let aliceToken: string;
  let bobToken: string;
  let upcomingEventId: number;
  let aliceBookingId: number;
  let startedEventBookingId: number;

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const alice = await prisma.user.create({
      data: {
        name: "Alice",
        email: "alice.cancel@example.com",
        passwordHash: "hashed",
        role: Role.USER,
      },
    });
    aliceId = alice.id;
    aliceToken = signAccessToken({
      sub: String(alice.id),
      email: alice.email,
      role: alice.role,
    });

    const bob = await prisma.user.create({
      data: {
        name: "Bob",
        email: "bob.cancel@example.com",
        passwordHash: "hashed",
        role: Role.USER,
      },
    });
    bobToken = signAccessToken({
      sub: String(bob.id),
      email: bob.email,
      role: bob.role,
    });

    const upcomingEvent = await prisma.event.create({
      data: {
        eventCode: "EVT-CAN-1",
        name: "Symphony Gala",
        venue: "Grand Hall",
        category: "concert",
        dateTime: futureDate,
        ticketPrice: 100,
        seatsAvailable: 50,
      },
    });
    upcomingEventId = upcomingEvent.id;

    // Book 3 tickets for Alice (seatsAvailable becomes 47)
    const bookRes = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ eventId: upcomingEventId, tickets: 3 });
    aliceBookingId = bookRes.body.booking.id;

    // Create a started event with an existing confirmed booking
    const startedEvent = await prisma.event.create({
      data: {
        eventCode: "EVT-STARTED-1",
        name: "Already Started Event",
        venue: "Old Hall",
        category: "theatre",
        dateTime: pastDate,
        ticketPrice: 40,
        seatsAvailable: 10,
      },
    });
    const startedBooking = await prisma.booking.create({
      data: {
        userId: aliceId,
        eventId: startedEvent.id,
        tickets: 2,
        unitPrice: 40,
        totalPrice: 80,
      },
    });
    startedEventBookingId = startedBooking.id;
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it("cancels a booking via DELETE /api/bookings/:id and restores seats atomically", async () => {
    const res = await request(app)
      .delete(`/api/bookings/${aliceBookingId}`)
      .set("Authorization", `Bearer ${aliceToken}`);

    expect(res.status).toBe(200);
    expect(res.body.booking).toBeDefined();
    expect(res.body.booking.id).toBe(aliceBookingId);
    expect(res.body.booking.status).toBe("CANCELLED");

    const updatedEvent = await prisma.event.findUnique({
      where: { id: upcomingEventId },
    });
    expect(updatedEvent?.seatsAvailable).toBe(50);
  });

  it("also supports cancellation via POST /api/bookings/:id/cancel", async () => {
    const res = await request(app)
      .post(`/api/bookings/${aliceBookingId}/cancel`)
      .set("Authorization", `Bearer ${aliceToken}`);

    expect(res.status).toBe(200);
    expect(res.body.booking.status).toBe("CANCELLED");

    const updatedEvent = await prisma.event.findUnique({
      where: { id: upcomingEventId },
    });
    expect(updatedEvent?.seatsAvailable).toBe(50);
  });

  it("returns 404 when the booking does not exist", async () => {
    const res = await request(app)
      .delete("/api/bookings/999999")
      .set("Authorization", `Bearer ${aliceToken}`);

    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });

  it("forbids cancelling another user's booking with 403", async () => {
    const res = await request(app)
      .delete(`/api/bookings/${aliceBookingId}`)
      .set("Authorization", `Bearer ${bobToken}`);

    expect(res.status).toBe(403);
    expect(res.body.error).toBeDefined();

    const booking = await prisma.booking.findUnique({
      where: { id: aliceBookingId },
    });
    expect(booking?.status).toBe("CONFIRMED");

    const event = await prisma.event.findUnique({
      where: { id: upcomingEventId },
    });
    expect(event?.seatsAvailable).toBe(47);
  });

  it("rejects cancelling an already cancelled booking with 400 and does not double-restore seats", async () => {
    await request(app)
      .delete(`/api/bookings/${aliceBookingId}`)
      .set("Authorization", `Bearer ${aliceToken}`);

    const secondRes = await request(app)
      .delete(`/api/bookings/${aliceBookingId}`)
      .set("Authorization", `Bearer ${aliceToken}`);

    expect(secondRes.status).toBe(400);
    expect(secondRes.body.error).toBeDefined();

    const event = await prisma.event.findUnique({
      where: { id: upcomingEventId },
    });
    expect(event?.seatsAvailable).toBe(50);
  });

  it("prevents double seat restoration during concurrent cancellation requests", async () => {
    const [res1, res2] = await Promise.all([
      request(app)
        .delete(`/api/bookings/${aliceBookingId}`)
        .set("Authorization", `Bearer ${aliceToken}`),
      request(app)
        .delete(`/api/bookings/${aliceBookingId}`)
        .set("Authorization", `Bearer ${aliceToken}`),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([200, 400]);

    const event = await prisma.event.findUnique({
      where: { id: upcomingEventId },
    });
    expect(event?.seatsAvailable).toBe(50);
  });

  it("rejects cancelling a booking after the event has started with 400", async () => {
    const res = await request(app)
      .delete(`/api/bookings/${startedEventBookingId}`)
      .set("Authorization", `Bearer ${aliceToken}`);

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();

    const booking = await prisma.booking.findUnique({
      where: { id: startedEventBookingId },
    });
    expect(booking?.status).toBe("CONFIRMED");
  });

  it("rejects unauthenticated cancellation requests with 401", async () => {
    const res = await request(app).delete(`/api/bookings/${aliceBookingId}`);

    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
  });
});
