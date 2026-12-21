import express from "express";
import { redisClient } from "../../lib/redis.ts";
import { config } from "../../config.ts";

export const productsRouter = express.Router();

productsRouter.get("/", async (req, res) => {
  const cacheKey = `cache:${req.originalUrl}`;

  try {
    const cached = await redisClient.get(cacheKey);
    if (cached !== null) {
      res.setHeader("x-cache", "HIT");
      res.type("application/json").send(cached);
      return;
    }
  } catch (error) {
    console.warn("Products cache is down");
  }

  const headers: Record<string, string> = {
    "x-internal-key": config.INTERNAL_API_KEY,
  };

  if (typeof res.locals.requestId === "string") {
    headers["x-request-id"] = res.locals.requestId;
  }

  const upstream = await fetch(`${config.SERVER_URL}${req.originalUrl}`, {
    headers,
    signal: AbortSignal.timeout(2000),
  });

  const body = await upstream.text();

  if (upstream.ok) {
    try {
      await redisClient.set(cacheKey, body, {
        expiration: { type: "EX", value: 60 },
      });
    } catch (error) {
      console.warn("Redis cache is down");
    }
  }
  res.setHeader("x-cache", "MISS");
  res.status(upstream.status).type("application/json").send(body);
});
