import { Event, Prisma } from "@prisma/client";
import prisma from "../lib/prisma.js";
import { AppError } from "../errors/AppError.js";
import {
  CreateEventInput,
  UpdateEventInput,
  EventListFilter,
} from "../validators/event.validator.js";

export type PublicEvent = Omit<Event, "createdAt" | "updatedAt">;

const PUBLIC_EVENT_SELECT = {
  id: true,
  eventCode: true,
  name: true,
  venue: true,
  category: true,
  dateTime: true,
  ticketPrice: true,
  seatsAvailable: true,
} as const;

/**
 * Creates a new event after verifying that its eventCode is unique.
 */
export async function createEvent(input: CreateEventInput): Promise<Event> {
  const existing = await prisma.event.findUnique({
    where: { eventCode: input.eventCode },
  });

  if (existing) {
    throw new AppError(409, "Event code already exists");
  }

  return prisma.event.create({
    data: input,
  });
}

/**
 * Updates an existing event's details, ensuring existence and unique eventCode.
 */
export async function updateEvent(
  id: number,
  input: UpdateEventInput
): Promise<Event> {
  const existing = await prisma.event.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new AppError(404, "Event not found");
  }

  if (input.eventCode && input.eventCode !== existing.eventCode) {
    const codeOwner = await prisma.event.findUnique({
      where: { eventCode: input.eventCode },
    });
    if (codeOwner) {
      throw new AppError(409, "Event code already exists");
    }
  }

  return prisma.event.update({
    where: { id },
    data: input,
  });
}

/**
 * Deletes an event and all of its associated bookings atomically in a transaction
 * so no orphaned booking records remain.
 */
export async function deleteEvent(id: number): Promise<void> {
  const existing = await prisma.event.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new AppError(404, "Event not found");
  }

  await prisma.$transaction(async (tx) => {
    await tx.booking.deleteMany({
      where: { eventId: id },
    });
    await tx.event.delete({
      where: { id },
    });
  });
}

/**
 * Lists and searches events with optional filters, returning only public fields.
 */
export async function listEvents(
  filter: EventListFilter
): Promise<PublicEvent[]> {
  const where: Prisma.EventWhereInput = {};

  if (filter.name) {
    where.name = { contains: filter.name };
  }
  if (filter.venue) {
    where.venue = { contains: filter.venue };
  }
  if (filter.category) {
    where.category = { contains: filter.category };
  }

  const dateFilter: Prisma.DateTimeFilter = {};
  if (filter.upcoming) {
    const now = new Date();
    dateFilter.gte =
      filter.startDate && filter.startDate > now ? filter.startDate : now;
  } else if (filter.startDate) {
    dateFilter.gte = filter.startDate;
  }
  if (filter.endDate) {
    dateFilter.lte = filter.endDate;
  }
  if (dateFilter.gte !== undefined || dateFilter.lte !== undefined) {
    where.dateTime = dateFilter;
  }

  if (filter.minPrice !== undefined || filter.maxPrice !== undefined) {
    where.ticketPrice = {
      ...(filter.minPrice !== undefined ? { gte: filter.minPrice } : {}),
      ...(filter.maxPrice !== undefined ? { lte: filter.maxPrice } : {}),
    };
  }

  return prisma.event.findMany({
    where,
    select: PUBLIC_EVENT_SELECT,
    orderBy: { dateTime: "asc" },
  });
}

/**
 * Retrieves public details for a single event by ID.
 */
export async function getEventById(id: number): Promise<PublicEvent> {
  const event = await prisma.event.findUnique({
    where: { id },
    select: PUBLIC_EVENT_SELECT,
  });

  if (!event) {
    throw new AppError(404, "Event not found");
  }

  return event;
}

/**
 * Atomically adds seats to an existing event without modifying existing bookings.
 */
export async function addSeatsToEvent(
  id: number,
  seats: number
): Promise<PublicEvent> {
  const existing = await prisma.event.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError(404, "Event not found");
  }

  return prisma.event.update({
    where: { id },
    data: {
      seatsAvailable: {
        increment: seats,
      },
    },
    select: PUBLIC_EVENT_SELECT,
  });
}
