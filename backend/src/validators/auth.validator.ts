import { AppError } from "../errors/AppError.js";

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

/**
 * Validates and normalizes public user registration input.
 */
export function validateRegisterInput(body: unknown): RegisterInput {
  if (!body || typeof body !== "object") {
    throw new AppError(400, "Request body must be a JSON object");
  }

  const { name, email, password } = body as Record<string, unknown>;

  if (typeof name !== "string" || name.trim().length === 0) {
    throw new AppError(400, "Name is required");
  }

  if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    throw new AppError(400, "A valid email address is required");
  }

  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    throw new AppError(
      400,
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters long`
    );
  }

  return {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
  };
}

/**
 * Validates and normalizes user login input.
 */
export function validateLoginInput(body: unknown): LoginInput {
  if (!body || typeof body !== "object") {
    throw new AppError(400, "Request body must be a JSON object");
  }

  const { email, password } = body as Record<string, unknown>;

  if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    throw new AppError(400, "A valid email address is required");
  }

  if (typeof password !== "string" || password.length === 0) {
    throw new AppError(400, "Password is required");
  }

  return {
    email: email.trim().toLowerCase(),
    password,
  };
}
