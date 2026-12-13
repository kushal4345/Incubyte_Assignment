import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/AppError.js";
import { parseEventId } from "../validators/event.validator.js";
import {
  validateCreateBookingBody,
  validateBookEventBody,
} from "../validators/booking.validator.js";
import {
  createBooking,
  getUserBookings,
  cancelBooking,
} from "../services/booking.service.js";

function requireUserId(req: Request): number {
  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }
  return req.user.id;
}

/**
 * Handles POST /api/bookings requests.
 */
export async function createBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = requireUserId(req);
    const { eventId, tickets } = validateCreateBookingBody(req.body);
    const booking = await createBooking(userId, eventId, tickets);
    res.status(201).json({ booking });
  } catch (error) {
    next(error);
  }
}

/**
 * Handles POST /api/events/:id/book requests.
 */
export async function bookEventHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = requireUserId(req);
    const eventId = parseEventId(req.params.id);
    const tickets = validateBookEventBody(req.body);
    const booking = await createBooking(userId, eventId, tickets);
    res.status(201).json({ booking });
  } catch (error) {
    next(error);
  }
}

/**
 * Handles GET /api/bookings/my and GET /api/bookings/me requests.
 */
export async function getMyBookingsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = requireUserId(req);
    const bookings = await getUserBookings(userId);
    res.status(200).json({ bookings });
  } catch (error) {
    next(error);
  }
}

/**
 * Handles DELETE /api/bookings/:id and POST /api/bookings/:id/cancel requests.
 */
export async function cancelBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = requireUserId(req);
    const bookingId = parseEventId(req.params.id);
    const booking = await cancelBooking(userId, bookingId);
    res.status(200).json({ booking });
  } catch (error) {
    next(error);
  }
}
