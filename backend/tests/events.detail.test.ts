import { describe, it, expect, beforeEach, afterAll } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import prisma from "../src/lib/prisma.js";

describe("GET /api/events/:id", () => {
  const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  let createdEventId: number;

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();

    const event = await prisma.event.create({
      data: {
        eventCode: "EVT-DET-1",
        name: "Championship Finals",
        venue: "National Stadium",
        category: "sports",
        dateTime: futureDate,
        ticketPrice: 149.99,
        seatsAvailable: 320,
      },
    });
    createdEventId = event.id;
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.$disconnect();
  });

  it("retrieves an existing event publicly without exposing internal timestamps", async () => {
    const res = await request(app).get(`/api/events/${createdEventId}`);

    expect(res.status).toBe(200);
    expect(res.body.event).toEqual({
      id: createdEventId,
      eventCode: "EVT-DET-1",
      name: "Championship Finals",
      venue: "National Stadium",
      category: "sports",
      dateTime: futureDate.toISOString(),
      ticketPrice: 149.99,
      seatsAvailable: 320,
    });
    expect(res.body.event.createdAt).toBeUndefined();
    expect(res.body.event.updatedAt).toBeUndefined();
  });

  it("returns 400 for an invalid event ID", async () => {
    const res = await request(app).get("/api/events/not-a-number");
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();

    const zeroRes = await request(app).get("/api/events/0");
    expect(zeroRes.status).toBe(400);
    expect(zeroRes.body.error).toBeDefined();
  });

  it("returns 404 when the event does not exist", async () => {
    const res = await request(app).get("/api/events/999999");

    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });
});
