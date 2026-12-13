import { describe, it, expect, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { Role } from "@prisma/client";
import app from "../src/app.js";
import prisma from "../src/lib/prisma.js";
import { signAccessToken } from "../src/lib/jwt.js";

describe("GET /api/bookings/my", () => {
  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  let aliceId: number;
  let aliceToken: string;
  let bobToken: string;
  let carolToken: string;
  let eventId: number;

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const alice = await prisma.user.create({
      data: {
        name: "Alice",
        email: "alice.my@example.com",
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
        email: "bob.my@example.com",
        passwordHash: "hashed",
        role: Role.USER,
      },
    });
    bobToken = signAccessToken({
      sub: String(bob.id),
      email: bob.email,
      role: bob.role,
    });

    const carol = await prisma.user.create({
      data: {
        name: "Carol",
        email: "carol.my@example.com",
        passwordHash: "hashed",
        role: Role.USER,
      },
    });
    carolToken = signAccessToken({
      sub: String(carol.id),
      email: carol.email,
      role: carol.role,
    });

    const event = await prisma.event.create({
      data: {
        eventCode: "EVT-MY-1",
        name: "Indie Rock Night",
        venue: "City Arena",
        category: "concert",
        dateTime: futureDate,
        ticketPrice: 45,
        seatsAvailable: 100,
      },
    });
    eventId = event.id;

    // Alice books 2 tickets
    await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ eventId, tickets: 2 });

    // Bob books 4 tickets
    await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${bobToken}`)
      .send({ eventId, tickets: 4 });
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it("retrieves the authenticated user's bookings with event details, quantity, price, status, and date", async () => {
    const res = await request(app)
      .get("/api/bookings/my")
      .set("Authorization", `Bearer ${aliceToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.bookings)).toBe(true);
    expect(res.body.bookings).toHaveLength(1);

    const booking = res.body.bookings[0];
    expect(booking.userId).toBe(aliceId);
    expect(booking.tickets).toBe(2);
    expect(booking.unitPrice).toBe(45);
    expect(booking.totalPrice).toBe(90);
    expect(booking.status).toBe("CONFIRMED");
    expect(booking.bookedAt).toBeDefined();
    expect(booking.event).toEqual({
      id: eventId,
      eventCode: "EVT-MY-1",
      name: "Indie Rock Night",
      venue: "City Arena",
      category: "concert",
      dateTime: futureDate.toISOString(),
      ticketPrice: 45,
      seatsAvailable: 94,
    });
  });

  it("also supports GET /api/bookings/me", async () => {
    const res = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${aliceToken}`);

    expect(res.status).toBe(200);
    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0].userId).toBe(aliceId);
  });

  it("returns an empty list when the user has no bookings", async () => {
    const res = await request(app)
      .get("/api/bookings/my")
      .set("Authorization", `Bearer ${carolToken}`);

    expect(res.status).toBe(200);
    expect(res.body.bookings).toEqual([]);
  });

  it("ensures users cannot see another user's bookings", async () => {
    const bobRes = await request(app)
      .get("/api/bookings/my")
      .set("Authorization", `Bearer ${bobToken}`);

    expect(bobRes.status).toBe(200);
    expect(bobRes.body.bookings).toHaveLength(1);
    expect(bobRes.body.bookings[0].tickets).toBe(4);
    expect(bobRes.body.bookings[0].userId).not.toBe(aliceId);
  });

  it("rejects unauthenticated requests with 401", async () => {
    const res = await request(app).get("/api/bookings/my");

    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
  });
});
