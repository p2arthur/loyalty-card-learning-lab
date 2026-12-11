import type { RequestHandler } from "express";
import { config } from "../config.ts";
import { TooManyRequestsError } from "@badge/http-errors";

interface Bucket {
  tokens: number;
  lastRefil: number;
}
const buckets = new Map<string, Bucket>();

export const rateLimiter: RequestHandler = (req, res, next) => {
  const ip = req.ip ?? "unknown";
  const now = Date.now();

  const capacity = Number(config.BUCKET_LIMIT);
  const refilRate = Number(config.REFIL_RATE);

  let bucket = buckets.get(ip);

  if (!bucket) {
    bucket = { tokens: capacity, lastRefil: now };
    buckets.set(ip, bucket);
  }

  const elapsedSeconds = (now - bucket.lastRefil) / 1000;
  bucket.tokens = Math.min(
    capacity,
    bucket.tokens + elapsedSeconds * refilRate,
  );
  bucket.lastRefil = now;

  if (bucket.tokens < 1) {
    const retryAfter = Math.ceil(
      (1 - bucket.tokens) / Number(config.REFIL_RATE),
    );
    res.setHeader("Retry-After", String(retryAfter));
    throw new TooManyRequestsError(`Too many requests`);
  }
  bucket.tokens -= 1;
  next();
};
