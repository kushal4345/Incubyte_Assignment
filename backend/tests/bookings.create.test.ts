import { describe, it, expect, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { Role } from "@prisma/client";
import app from "../src/app.js";
import prisma from "../src/lib/prisma.js";
import { signAccessToken } from "../src/lib/jwt.js";

describe("Ticket Booking (POST /api/bookings & POST /api/events/:id/book)", () => {
  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);

  let userId: number;
  let userToken: string;
  let secondUserToken: string;
  let upcomingEventId: number;
  let pastEventId: number;

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const user1 = await prisma.user.create({
      data: {
        name: "Alice Booker",
        email: "alice.booker@example.com",
        passwordHash: "hashed",
        role: Role.USER,
      },
    });
    userId = user1.id;
    userToken = signAccessToken({
      sub: String(user1.id),
      email: user1.email,
      role: user1.role,
    });

    const user2 = await prisma.user.create({
      data: {
        name: "Bob Booker",
        email: "bob.booker@example.com",
        passwordHash: "hashed",
        role: Role.USER,
      },
    });
    secondUserToken = signAccessToken({
      sub: String(user2.id),
      email: user2.email,
      role: user2.role,
    });

    const upcoming = await prisma.event.create({
      data: {
        eventCode: "EVT-BOOK-1",
        name: "Live Symphony",
        venue: "Concert Hall",
        category: "concert",
        dateTime: futureDate,
        ticketPrice: 50,
        seatsAvailable: 10,
      },
    });
    upcomingEventId = upcoming.id;

    const past = await prisma.event.create({
      data: {
        eventCode: "EVT-PAST-1",
        name: "Past Show",
        venue: "Old Theater",
        category: "theatre",
        dateTime: pastDate,
        ticketPrice: 40,
        seatsAvailable: 20,
      },
    });
    pastEventId = past.id;
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it("books tickets successfully via POST /api/bookings, decrements seats, and preserves price", async () => {
    const res = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ eventId: upcomingEventId, tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body.booking).toBeDefined();
    expect(res.body.booking.userId).toBe(userId);
    expect(res.body.booking.eventId).toBe(upcomingEventId);
    expect(res.body.booking.tickets).toBe(3);
    expect(res.body.booking.unitPrice).toBe(50);
    expect(res.body.booking.totalPrice).toBe(150);
    expect(res.body.booking.status).toBe("CONFIRMED");
    expect(res.body.booking.bookedAt).toBeDefined();

    const updatedEvent = await prisma.event.findUnique({
      where: { id: upcomingEventId },
    });
    expect(updatedEvent?.seatsAvailable).toBe(7);

    // Future event price change must not affect existing booking
    await prisma.event.update({
      where: { id: upcomingEventId },
      data: { ticketPrice: 99 },
    });

    const storedBooking = await prisma.booking.findUnique({
      where: { id: res.body.booking.id },
    });
    expect(storedBooking?.unitPrice).toBe(50);
    expect(storedBooking?.totalPrice).toBe(150);
  });

  it("also supports booking via POST /api/events/:id/book", async () => {
    const res = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body.booking.tickets).toBe(2);
    expect(res.body.booking.totalPrice).toBe(100);

    const updatedEvent = await prisma.event.findUnique({
      where: { id: upcomingEventId },
    });
    expect(updatedEvent?.seatsAvailable).toBe(8);
  });

  it("rejects booking when seats are insufficient without changing seatsAvailable", async () => {
    const res = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ eventId: upcomingEventId, tickets: 11 });

    expect(res.status).toBe(409);
    expect(res.body.error).toBeDefined();

    const event = await prisma.event.findUnique({
      where: { id: upcomingEventId },
    });
    expect(event?.seatsAvailable).toBe(10);
  });

  it("prevents overbooking during concurrent booking requests", async () => {
    const [res1, res2] = await Promise.all([
      request(app)
        .post("/api/bookings")
        .set("Authorization", `Bearer ${userToken}`)
        .send({ eventId: upcomingEventId, tickets: 6 }),
      request(app)
        .post("/api/bookings")
        .set("Authorization", `Bearer ${secondUserToken}`)
        .send({ eventId: upcomingEventId, tickets: 6 }),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([201, 409]);

    const event = await prisma.event.findUnique({
      where: { id: upcomingEventId },
    });
    expect(event?.seatsAvailable).toBe(4);
  });

  it("handles a burst of 5 concurrent booking requests without overbooking", async () => {
    const responses = await Promise.all(
      Array.from({ length: 5 }, (_, idx) =>
        request(app)
          .post("/api/bookings")
          .set("Authorization", `Bearer ${idx % 2 === 0 ? userToken : secondUserToken}`)
          .send({ eventId: upcomingEventId, tickets: 3 })
      )
    );

    const createdCount = responses.filter((r) => r.status === 201).length;
    const conflictCount = responses.filter((r) => r.status === 409).length;

    expect(createdCount).toBe(3);
    expect(conflictCount).toBe(2);

    const event = await prisma.event.findUnique({
      where: { id: upcomingEventId },
    });
    expect(event?.seatsAvailable).toBe(1);
  });

  it("rejects invalid ticket quantities (0, negative, decimal, missing) with 400", async () => {
    for (const invalidTickets of [0, -2, 1.5, "2", undefined]) {
      const res = await request(app)
        .post("/api/bookings")
        .set("Authorization", `Bearer ${userToken}`)
        .send({ eventId: upcomingEventId, tickets: invalidTickets });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    }

    const event = await prisma.event.findUnique({
      where: { id: upcomingEventId },
    });
    expect(event?.seatsAvailable).toBe(10);
  });

  it("rejects booking a past event with 400", async () => {
    const res = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ eventId: pastEventId, tickets: 2 });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();

    const pastEvent = await prisma.event.findUnique({
      where: { id: pastEventId },
    });
    expect(pastEvent?.seatsAvailable).toBe(20);
  });

  it("rejects unauthenticated booking requests with 401", async () => {
    const res = await request(app)
      .post("/api/bookings")
      .send({ eventId: upcomingEventId, tickets: 2 });

    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
  });
});
