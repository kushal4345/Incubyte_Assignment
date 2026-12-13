import { Request, Response, NextFunction } from "express";
import {
  parseEventId,
  validateCreateEventInput,
  validateUpdateEventInput,
  validateEventQuery,
  validateAddSeatsInput,
} from "../validators/event.validator.js";
import {
  createEvent,
  updateEvent,
  deleteEvent,
  listEvents,
  getEventById,
  addSeatsToEvent,
} from "../services/event.service.js";

/**
 * Handles POST /api/events requests (Admin only).
 */
export async function createEventHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = validateCreateEventInput(req.body);
    const event = await createEvent(input);
    res.status(201).json({ event });
  } catch (error) {
    next(error);
  }
}

/**
 * Handles PUT /api/events/:id requests (Admin only).
 */
export async function updateEventHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = parseEventId(req.params.id);
    const input = validateUpdateEventInput(req.body);
    const event = await updateEvent(id, input);
    res.status(200).json({ event });
  } catch (error) {
    next(error);
  }
}

/**
 * Handles DELETE /api/events/:id requests (Admin only).
 */
export async function deleteEventHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = parseEventId(req.params.id);
    await deleteEvent(id);
    res.status(200).json({ message: "Event deleted successfully" });
  } catch (error) {
    next(error);
  }
}

/**
 * Handles GET /api/events and GET /api/events/search (public).
 */
export async function listEventsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const filter = validateEventQuery(req.query);
    const events = await listEvents(filter);
    res.status(200).json({ events });
  } catch (error) {
    next(error);
  }
}

/**
 * Handles GET /api/events/:id (public).
 */
export async function getEventByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = parseEventId(req.params.id);
    const event = await getEventById(id);
    res.status(200).json({ event });
  } catch (error) {
    next(error);
  }
}

/**
 * Handles POST /api/events/:id/add-seats requests (Admin only).
 */
export async function addSeatsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = parseEventId(req.params.id);
    const seats = validateAddSeatsInput(req.body);
    const event = await addSeatsToEvent(id, seats);
    res.status(200).json({ event });
  } catch (error) {
    next(error);
  }
}
