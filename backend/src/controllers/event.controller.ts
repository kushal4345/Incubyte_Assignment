import { Request, Response, NextFunction } from "express";
import { validateCreateEventInput } from "../validators/event.validator.js";
import { createEvent } from "../services/event.service.js";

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
