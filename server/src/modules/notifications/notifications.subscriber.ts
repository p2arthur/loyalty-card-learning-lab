import { subscriber } from "../../lib/redis.ts";

export async function registerNotificationSubscriber() {
  try {
    await subscriber.subscribe("order.completed", (message) => {
      JSON.parse(message);
      console.log(message);
    });
  } catch (error) {
    console.warn("No notification for this user");
  }
}
