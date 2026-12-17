import { createClient } from "redis";
import { config } from "../config.ts";

export const publisher = createClient({ url: config.REDIS_URL });
export const subscriber = publisher.duplicate();

export async function connectRedis() {
  await publisher.connect();
  await subscriber.connect();
  console.log(`Redis connected on ${config.REDIS_URL}`);
}
