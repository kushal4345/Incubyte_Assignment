import { AppError } from "../errors/AppError.js";

export interface CreateBookingInput {
  eventId: number;
  tickets: number;
}

function parsePositiveInteger(value: unknown, errorMessage: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1) {
    throw new AppError(400, errorMessage);
  }
  return value;
}

/**
 * Validates the request body for POST /api/bookings.
 */
export function validateCreateBookingBody(body: unknown): CreateBookingInput {
  if (!body || typeof body !== "object") {
    throw new AppError(400, "Request body must be a JSON object");
  }

  const { eventId, tickets } = body as Record<string, unknown>;

  return {
    eventId: parsePositiveInteger(eventId, "A valid eventId is required"),
    tickets: parsePositiveInteger(
      tickets,
      "Ticket count must be a whole number of at least 1"
    ),
  };
}

/**
 * Validates the request body for POST /api/events/:id/book.
 */
export function validateBookEventBody(body: unknown): number {
  if (!body || typeof body !== "object") {
    throw new AppError(400, "Request body must be a JSON object");
  }

  const { tickets } = body as Record<string, unknown>;

  return parsePositiveInteger(
    tickets,
    "Ticket count must be a whole number of at least 1"
  );
}
