import { Request, Response, NextFunction } from "express";
import {
  parseEventId,
  validateCreateEventInput,
  validateUpdateEventInput,
} from "../validators/event.validator.js";
import { createEvent, updateEvent } from "../services/event.service.js";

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
