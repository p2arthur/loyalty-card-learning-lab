import type { RequestHandler } from "express";
import { config } from "../config.ts";
import { redisClient } from "../lib/redis.ts";
import { TooManyRequestsError } from "@badge/http-errors";

export const rateLimiter: RequestHandler = async (req, res, next) => {
  const ip = req.ip ?? "unknown";
  const now = Date.now();
  const { requestId } = req.headers;

  const capacity = Number(config.BUCKET_LIMIT);
  const refilRate = Number(config.REFIL_RATE);

  const key = `ratelimit:${ip}`;

  let requestAllowed: number;
  let requestRetryAfter: number;
  try {
    const [allowed, retryAfter] = (await redisClient.eval(TOKEN_BUCKET_SCRIPT, {
      keys: [key],
      arguments: [String(capacity), String(refilRate), String(now)],
    })) as [number, number];

    requestAllowed = allowed;
    requestRetryAfter = retryAfter;
  } catch (error) {
    console.warn("Rate limiter unavailable", error);
    next();
    return;
  }
  if (requestAllowed === 0) {
    res.setHeader("Retry-after", String(requestRetryAfter));
    throw new TooManyRequestsError("Too many requests");
  }
  next();
};

const TOKEN_BUCKET_SCRIPT = `
  local key = KEYS[1]
  local capacity = tonumber(ARGV[1])
  local refill_rate = tonumber(ARGV[2])
  local now = tonumber(ARGV[3])

  local data = redis.call("HMGET", key, "tokens", "lastRefil")
  local tokens = tonumber(data[1])
  local last_refil = tonumber(data[2])

  if not tokens then
    tokens = capacity
    last_refil = now
  end

  local elapsed = math.max(0, (now - last_refil) / 1000)
  tokens = math.min(capacity, tokens + elapsed * refill_rate)
  last_refil = now

  if tokens < 1 then
    local retry_after = math.ceil((1 - tokens) / refill_rate)
    return { 0, retry_after }
  end

  tokens = tokens - 1
  local ttl_seconds = math.max(1, math.ceil(capacity / refill_rate))
  redis.call("HSET", key, "tokens", tokens, "lastRefil", last_refil)
  redis.call("EXPIRE", key, ttl_seconds)

  return { 1, 0 }
`;
