import type { Request, Response, NextFunction } from "express";
import { User, type UserRole } from "../models/user.model";
import { AppError } from "../utils/app-error";
import { verifyAccessToken } from "../utils/jwt";

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  status: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      throw AppError.unauthorized("Missing or invalid Authorization header");
    }

    const token = header.slice("Bearer ".length).trim();
    if (!token) {
      throw AppError.unauthorized("Missing access token");
    }

    const payload = verifyAccessToken(token);
    const user = await User.findByPk(payload.sub, {
      attributes: ["id", "name", "email", "role", "status"],
    });

    if (!user) {
      throw AppError.unauthorized("User account no longer exists");
    }
    if (user.status !== "approved") {
      throw AppError.forbidden("Account is not approved");
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    };
    next();
  } catch (err) {
    if (err instanceof AppError) {
      next(err);
      return;
    }
    next(AppError.unauthorized("Invalid or expired access token"));
  }
}

export function authorize(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(AppError.unauthorized());
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(AppError.forbidden(`Requires one of roles: ${allowedRoles.join(", ")}`));
      return;
    }
    next();
  };
}

