import { Event } from "@prisma/client";
import prisma from "../lib/prisma.js";
import { AppError } from "../errors/AppError.js";
import {
  CreateEventInput,
  UpdateEventInput,
} from "../validators/event.validator.js";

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
