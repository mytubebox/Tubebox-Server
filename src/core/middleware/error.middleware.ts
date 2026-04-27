import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { AppError } from "../errors/app-error.js";
import logger from "../../config/logger.js";
import { sendError, type ErrorDetail } from "../utils/response.js";

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const meta = { requestId: req.headers["x-request-id"] as string };

  if (err instanceof AppError) {
    return sendError(res, err.message, err.statusCode, [], meta);
  }

  if (err instanceof ZodError) {
    const errors: ErrorDetail[] = err.issues.map((issue) => ({
      field: issue.path.join("."),
      code: issue.code,
      message: issue.message,
    }));
    return sendError(res, "Validation Error", 400, errors, meta);
  }

  // Handle Prisma Unique Constraint Violation
  if ((err as any).code === "P2002") {
    const target = (err as any).meta?.target;
    const constraint = (err as any).meta?.constraint;
    let field = "value";

    if (Array.isArray(target)) {
      field = target.join(", ");
    } else if (typeof target === "string") {
      field = target;
    } else if (typeof constraint === "string") {
      const parts = constraint.split("_");
      if (parts.length >= 2) {
        field = parts[parts.length - 2] || "value";
      }
    }

    return sendError(
      res,
      `A record with this ${field} already exists`,
      409,
      [],
      meta
    );
  }

  // Handle Prisma Record Not Found
  if ((err as any).code === "P2025") {
    return sendError(
      res,
      (err as any).meta?.cause || "Record not found",
      404,
      [],
      meta
    );
  }

  logger.error(err.stack);

  return sendError(
    res,
    process.env.NODE_ENV === "production"
      ? "Internal Server Error"
      : err.message,
    500,
    [],
    meta
  );
};