import { Event } from "@prisma/client";
import prisma from "../lib/prisma.js";
import { AppError } from "../errors/AppError.js";
import { CreateEventInput } from "../validators/event.validator.js";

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
