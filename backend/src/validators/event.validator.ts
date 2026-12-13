import { AppError } from "../errors/AppError.js";

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

function requireNonEmptyString(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new AppError(400, `${fieldName} is required`);
  }
  return value.trim();
}

/**
 * Validates and normalizes input for creating a new event.
 */
export function validateCreateEventInput(body: unknown): CreateEventInput {
  if (!body || typeof body !== "object") {
    throw new AppError(400, "Request body must be a JSON object");
  }

  const data = body as Record<string, unknown>;

  const eventCode = requireNonEmptyString(data.eventCode, "Event code");
  const name = requireNonEmptyString(data.name, "Event name");
  const venue = requireNonEmptyString(data.venue, "Venue");
  const category = requireNonEmptyString(data.category, "Category");

  if (typeof data.dateTime !== "string" || data.dateTime.trim().length === 0) {
    throw new AppError(400, "Event date and time is required");
  }

  const dateTime = new Date(data.dateTime);
  if (Number.isNaN(dateTime.getTime())) {
    throw new AppError(400, "Event date and time must be a valid date");
  }
  if (dateTime.getTime() <= Date.now()) {
    throw new AppError(400, "Event date and time must be in the future");
  }

  if (
    typeof data.ticketPrice !== "number" ||
    !Number.isFinite(data.ticketPrice) ||
    data.ticketPrice < 0
  ) {
    throw new AppError(400, "Ticket price must be a non-negative number");
  }

  if (
    typeof data.seatsAvailable !== "number" ||
    !Number.isInteger(data.seatsAvailable) ||
    data.seatsAvailable < 1
  ) {
    throw new AppError(
      400,
      "Seats available must be a whole number of at least 1"
    );
  }

  return {
    eventCode,
    name,
    venue,
    category,
    dateTime,
    ticketPrice: data.ticketPrice,
    seatsAvailable: data.seatsAvailable,
  };
}
