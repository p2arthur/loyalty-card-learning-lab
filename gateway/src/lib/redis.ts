import { createClient } from "redis";
import { config } from "../config.ts";

export const redisClient = createClient({ url: config.REDIS_URL });

export async function connectRedis() {
  await redisClient.connect();
  redisClient.on("error", (err) => console.warn("Redis error", err.message));
  console.log(`Connected with redis server at ${config.REDIS_URL}`);
}
