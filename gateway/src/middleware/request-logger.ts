import type { RequestHandler } from "express";

export const logRequest: RequestHandler = (req, res, next) => {
  const requestId = crypto.randomUUID();
  res.locals.requestId = requestId;
  res.setHeader("x-request-id", requestId);
  console.log(`[${requestId}] - ${req.method} ${req.path}`);
  next();
};
