import type { ErrorRequestHandler } from "express";
import { HttpError } from "@badge/http-errors";

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (err instanceof HttpError) {
    res.status(err.statusCode).json({ error: err.message });
  }
  console.log(err);

  res.status(500).json({ error: "Internal Server error" });
};
