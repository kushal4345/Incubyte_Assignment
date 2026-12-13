import { describe, it, expect, beforeEach, afterAll } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import prisma from "../src/lib/prisma.js";

describe("GET /api/events", () => {
  const now = Date.now();
  const pastDate = new Date(now - 3 * 24 * 60 * 60 * 1000);
  const soonDate = new Date(now + 2 * 24 * 60 * 60 * 1000);
  const laterDate = new Date(now + 10 * 24 * 60 * 60 * 1000);

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();

    await prisma.event.createMany({
      data: [
        {
          eventCode: "EVT-PAST",
          name: "Past Jazz Night",
          venue: "Old Club",
          category: "concert",
          dateTime: pastDate,
          ticketPrice: 30,
          seatsAvailable: 20,
        },
        {
          eventCode: "EVT-ROCK",
          name: "Rock Music Festival",
          venue: "City Stadium",
          category: "concert",
          dateTime: laterDate,
          ticketPrice: 120,
          seatsAvailable: 500,
        },
        {
          eventCode: "EVT-TECH",
          name: "TypeScript Summit",
          venue: "Tech Hub",
          category: "conference",
          dateTime: soonDate,
          ticketPrice: 60,
          seatsAvailable: 100,
        },
      ],
    });
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.$disconnect();
  });

  it("is publicly accessible and lists upcoming events with only relevant fields", async () => {
    const res = await request(app).get("/api/events");

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.events)).toBe(true);
    expect(res.body.events).toHaveLength(2);

    // Ordered by dateTime ascending (soonDate before laterDate)
    expect(res.body.events[0].eventCode).toBe("EVT-TECH");
    expect(res.body.events[1].eventCode).toBe("EVT-ROCK");

    const first = res.body.events[0];
    expect(first).toEqual({
      id: expect.any(Number),
      eventCode: "EVT-TECH",
      name: "TypeScript Summit",
      venue: "Tech Hub",
      category: "conference",
      dateTime: soonDate.toISOString(),
      ticketPrice: 60,
      seatsAvailable: 100,
    });
    expect(first.createdAt).toBeUndefined();
    expect(first.updatedAt).toBeUndefined();
  });

  it("searches events by name", async () => {
    const res = await request(app).get("/api/events").query({ name: "Rock" });

    expect(res.status).toBe(200);
    expect(res.body.events).toHaveLength(1);
    expect(res.body.events[0].eventCode).toBe("EVT-ROCK");
  });

  it("filters events by category and price range", async () => {
    const res = await request(app)
      .get("/api/events")
      .query({ category: "conference", maxPrice: "80" });

    expect(res.status).toBe(200);
    expect(res.body.events).toHaveLength(1);
    expect(res.body.events[0].eventCode).toBe("EVT-TECH");
  });

  it("filters upcoming events when upcoming=true and excludes past events", async () => {
    const res = await request(app)
      .get("/api/events")
      .query({ upcoming: "true" });

    expect(res.status).toBe(200);
    const codes = res.body.events.map((e: { eventCode: string }) => e.eventCode);
    expect(codes).not.toContain("EVT-PAST");
    expect(codes).toEqual(["EVT-TECH", "EVT-ROCK"]);
  });

  it("returns an empty array when no events match", async () => {
    const res = await request(app)
      .get("/api/events")
      .query({ name: "NonExistentShow" });

    expect(res.status).toBe(200);
    expect(res.body.events).toEqual([]);
  });

  it("returns 400 for invalid numeric or date query filters", async () => {
    const badPrice = await request(app)
      .get("/api/events")
      .query({ minPrice: "abc" });
    expect(badPrice.status).toBe(400);
    expect(badPrice.body.error).toBeDefined();

    const badDate = await request(app)
      .get("/api/events")
      .query({ startDate: "not-a-date" });
    expect(badDate.status).toBe(400);
    expect(badDate.body.error).toBeDefined();
  });
});
