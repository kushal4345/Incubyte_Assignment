import { Request, Response, NextFunction } from "express";
import {
  validateRegisterInput,
  validateLoginInput,
} from "../validators/auth.validator.js";
import { registerUser, loginUser } from "../services/auth.service.js";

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

/**
 * Handles POST /api/auth/login requests.
 */
export async function loginHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = validateLoginInput(req.body);
    const result = await loginUser(input);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}
