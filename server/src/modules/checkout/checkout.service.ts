import { BadRequestError } from "@badge/http-errors";
import {
  createOrderWithPoints,
  findOrderByIdempotencyKey,
} from "./checkout.repository.ts";
import { prisma } from "../../lib/prisma.ts";
import { publisher } from "../../lib/redis.ts";

export async function completeCheckout(
  userId: number,
  productId: number,
  quantity: number,
  idempotencyKey: string,
) {
  if (!idempotencyKey) {
    throw new BadRequestError("A new order needs an idempotency key");
  }

  const existingOrder = await findOrderByIdempotencyKey(idempotencyKey);

  if (existingOrder) {
    return { order: existingOrder, replayed: true };
  }

  const pointsEarned = quantity * 10;

  const order = await createOrderWithPoints(
    userId,
    productId,
    quantity,
    pointsEarned,
    idempotencyKey,
  );
  publisher.publish(
    "order.completed",
    JSON.stringify({
      orderId: order.id,
      userId,
      productId,
      quantity,
      pointsEarned,
    }),
  );

  return { order, replayed: false };
}
