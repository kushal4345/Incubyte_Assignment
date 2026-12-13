import { Request, Response, NextFunction } from "express";
import { Role } from "@prisma/client";
import { AppError } from "../errors/AppError.js";

/**
 * Restricts route access to users whose role is in allowedRoles.
 * Must be used after the authenticate middleware.
 */
export function authorizeRoles(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, "Authentication required"));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new AppError(403, "Forbidden: insufficient permissions"));
      return;
    }

    next();
  };
}
