import { NextFunction, Request, Response } from "express";
import { ZodTypeAny } from "zod";

export interface ValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

export interface ValidatedData {
  body?: unknown;
  query?: unknown;
  params?: unknown;
}

/**
 * Validates request body, query, and params against strict Zod schemas.
 * Stores validated objects in `res.locals.validated` and updates `req.body` when present.
 */
export function validate(schemas: ValidationSchemas) {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const validated: ValidatedData = {};

      if (schemas.body) {
        const parsedBody = await schemas.body.parseAsync(req.body);
        req.body = parsedBody;
        validated.body = parsedBody;
      }

      if (schemas.query) {
        validated.query = await schemas.query.parseAsync(req.query);
      }

      if (schemas.params) {
        validated.params = await schemas.params.parseAsync(req.params);
      }

      res.locals.validated = validated;
      next();
    } catch (err) {
      next(err);
    }
  };
}
