import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";
import prisma from "../lib/prisma.js";
import { AppError } from "../errors/AppError.js";
import { RegisterInput } from "../validators/auth.validator.js";

const BCRYPT_SALT_ROUNDS = 10;

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
}

/**
 * Registers a new user with a hashed password and always assigns the USER role.
 */
export async function registerUser(input: RegisterInput): Promise<PublicUser> {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (existingUser) {
    throw new AppError(409, "Email is already registered");
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      role: Role.USER,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });

  return user;
}
