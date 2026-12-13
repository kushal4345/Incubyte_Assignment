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

export type UpdateEventInput = Partial<CreateEventInput>;

export interface EventListFilter {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  minPrice?: number;
  maxPrice?: number;
  upcoming: boolean;
}

function requireNonEmptyString(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new AppError(400, `${fieldName} is required`);
  }
  return value.trim();
}

function parseFutureDate(value: unknown): Date {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new AppError(400, "Event date and time is required");
  }

  const dateTime = new Date(value);
  if (Number.isNaN(dateTime.getTime())) {
    throw new AppError(400, "Event date and time must be a valid date");
  }
  if (dateTime.getTime() <= Date.now()) {
    throw new AppError(400, "Event date and time must be in the future");
  }

  return dateTime;
}

function parseTicketPrice(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new AppError(400, "Ticket price must be a non-negative number");
  }
  return value;
}

function parseSeatsAvailable(value: unknown, minSeats: number): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < minSeats) {
    throw new AppError(
      400,
      `Seats available must be a whole number of at least ${minSeats}`
    );
  }
  return value;
}

/**
 * Parses and validates a positive integer route ID parameter.
 */
export function parseEventId(rawId: unknown): number {
  const id = Number(rawId);
  if (typeof rawId !== "string" || !Number.isInteger(id) || id <= 0) {
    throw new AppError(400, "Invalid event ID");
  }
  return id;
}

/**
 * Validates and normalizes input for creating a new event.
 */
export function validateCreateEventInput(body: unknown): CreateEventInput {
  if (!body || typeof body !== "object") {
    throw new AppError(400, "Request body must be a JSON object");
  }

  const data = body as Record<string, unknown>;

  return {
    eventCode: requireNonEmptyString(data.eventCode, "Event code"),
    name: requireNonEmptyString(data.name, "Event name"),
    venue: requireNonEmptyString(data.venue, "Venue"),
    category: requireNonEmptyString(data.category, "Category"),
    dateTime: parseFutureDate(data.dateTime),
    ticketPrice: parseTicketPrice(data.ticketPrice),
    seatsAvailable: parseSeatsAvailable(data.seatsAvailable, 1),
  };
}

/**
 * Validates and normalizes partial or full input for updating an existing event.
 */
export function validateUpdateEventInput(body: unknown): UpdateEventInput {
  if (!body || typeof body !== "object") {
    throw new AppError(400, "Request body must be a JSON object");
  }

  const data = body as Record<string, unknown>;
  const updates: UpdateEventInput = {};

  if (data.eventCode !== undefined) {
    updates.eventCode = requireNonEmptyString(data.eventCode, "Event code");
  }
  if (data.name !== undefined) {
    updates.name = requireNonEmptyString(data.name, "Event name");
  }
  if (data.venue !== undefined) {
    updates.venue = requireNonEmptyString(data.venue, "Venue");
  }
  if (data.category !== undefined) {
    updates.category = requireNonEmptyString(data.category, "Category");
  }
  if (data.dateTime !== undefined) {
    updates.dateTime = parseFutureDate(data.dateTime);
  }
  if (data.ticketPrice !== undefined) {
    updates.ticketPrice = parseTicketPrice(data.ticketPrice);
  }
  if (data.seatsAvailable !== undefined) {
    updates.seatsAvailable = parseSeatsAvailable(data.seatsAvailable, 0);
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError(400, "At least one field must be provided to update");
  }

  return updates;
}

function parseOptionalQueryString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function parseOptionalQueryDate(value: unknown, label: string): Date | undefined {
  const raw = parseOptionalQueryString(value);
  if (!raw) return undefined;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(400, `Invalid ${label} date`);
  }
  return parsed;
}

function parseOptionalQueryNumber(
  value: unknown,
  label: string
): number | undefined {
  const raw = parseOptionalQueryString(value);
  if (!raw) return undefined;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) {
    throw new AppError(400, `${label} must be a non-negative number`);
  }
  return num;
}

/**
 * Validates and normalizes query parameters for listing and searching events.
 */
export function validateEventQuery(query: unknown): EventListFilter {
  const q = (query && typeof query === "object" ? query : {}) as Record<
    string,
    unknown
  >;

  const upcoming = q.upcoming === "false" ? false : true;

  return {
    name: parseOptionalQueryString(q.name),
    venue: parseOptionalQueryString(q.venue),
    category: parseOptionalQueryString(q.category),
    startDate: parseOptionalQueryDate(q.startDate, "startDate"),
    endDate: parseOptionalQueryDate(q.endDate, "endDate"),
    minPrice: parseOptionalQueryNumber(q.minPrice, "minPrice"),
    maxPrice: parseOptionalQueryNumber(q.maxPrice, "maxPrice"),
    upcoming,
  };
}

/**
 * Validates and extracts the positive integer seat count for adding seats.
 */
export function validateAddSeatsInput(body: unknown): number {
  if (!body || typeof body !== "object") {
    throw new AppError(400, "Request body must be a JSON object");
  }

  const { seats } = body as Record<string, unknown>;
  if (typeof seats !== "number" || !Number.isInteger(seats) || seats < 1) {
    throw new AppError(400, "Seats must be a positive whole number");
  }

  return seats;
}
