import type { RequestHandler } from "express";

export const logRequest: RequestHandler = (req, res, next) => {
  const start = performance.now();
  const requestId = crypto.randomUUID();
  res.locals.requestId = requestId;
  res.setHeader("x-request-id", requestId);
  res.on("finish", () => {
    const durationMs = (performance.now() - start).toFixed(2);
    const cache = res.getHeader("x-cache");
    console.log(
      `[${requestId}] ${req.method} - ${req.originalUrl} ${res.statusCode} ${durationMs}ms${cache ? ` (${cache})` : ""}`,
    );
  });

  next();
};
