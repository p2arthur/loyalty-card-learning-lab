import type { ErrorRequestHandler } from "express";
import { HttpError } from "@badge/http-errors";

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (err instanceof HttpError) {
    res.status(err.statusCode).json({ error: err.message });

    return;
  }

  console.log();

  res.status(500).json({ error: "Internal server error" });
};
