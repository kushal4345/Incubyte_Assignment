import jwt, { SignOptions } from "jsonwebtoken";
import { Role } from "@prisma/client";

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: Role;
}

function getJwtSecret(): string {
  return process.env.JWT_SECRET || "dev-secret-change-in-production";
}

function getJwtExpiresIn(): SignOptions["expiresIn"] {
  return (process.env.JWT_EXPIRES_IN || "1d") as SignOptions["expiresIn"];
}

/**
 * Signs a JWT access token containing the user's identity and role.
 */
export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(
    { email: payload.email, role: payload.role },
    getJwtSecret(),
    {
      subject: payload.sub,
      expiresIn: getJwtExpiresIn(),
    }
  );
}

/**
 * Verifies a JWT access token and returns its decoded payload.
 */
export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, getJwtSecret()) as jwt.JwtPayload;
  return {
    sub: String(decoded.sub),
    email: String(decoded.email),
    role: decoded.role as Role,
  };
}
