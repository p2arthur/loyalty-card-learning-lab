import type { OrderCompletedEvent } from "@badge/contracts";
import { subscriber } from "../../lib/redis.ts";
import { addPoints } from "./loyalty.service.ts";

export async function registerLoyaltySubscriber() {
  try {
    await subscriber.subscribe("order.completed", (message) => {
      JSON.parse(message);
      console.log(message);
      const event: OrderCompletedEvent = JSON.parse(message);
      const updated = addPoints(event.userId, event.pointsEarned);
      if (!updated) {
        console.warn("No user was found to add the loyalty points");
        return;
      }
    });
  } catch (error) {
    console.warn("User not found");
  }
}
