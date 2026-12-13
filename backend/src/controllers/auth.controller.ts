import { Request, Response, NextFunction } from "express";
import { validateRegisterInput } from "../validators/auth.validator.js";
import { registerUser } from "../services/auth.service.js";

/**
 * Handles POST /api/auth/register requests.
 */
export async function registerHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = validateRegisterInput(req.body);
    const user = await registerUser(input);
    res.status(201).json({ user });
  } catch (error) {
    next(error);
  }
}
