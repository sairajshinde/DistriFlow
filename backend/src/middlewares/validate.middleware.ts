import type { Request, Response, NextFunction } from "express";
import type { ZodTypeAny } from "zod";
import { AppError } from "../utils/app-error";

interface ValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

export function validate(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (schemas.body) {
        const result = schemas.body.safeParse(req.body);
        if (!result.success) {
          throw AppError.badRequest("Validation failed", result.error.flatten().fieldErrors);
        }
        req.body = result.data;
      }
      if (schemas.query) {
        const result = schemas.query.safeParse(req.query);
        if (!result.success) {
          throw AppError.badRequest("Invalid query parameters", result.error.flatten().fieldErrors);
        }
        req.query = result.data as Request["query"];
      }
      if (schemas.params) {
        const result = schemas.params.safeParse(req.params);
        if (!result.success) {
          throw AppError.badRequest("Invalid URL parameters", result.error.flatten().fieldErrors);
        }
        req.params = result.data as Request["params"];
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

