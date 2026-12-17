import express from "express";
import type { OrderCompletedEvent } from "@badge/contracts";
import { publisher } from "../../lib/redis.ts";
import { parseDto } from "../../utils/parse-dto.ts";
import { checkoutSchema } from "./checkout.dto.ts";
import { ok } from "../../utils/http-responses.ts";

export const checkoutRouter = express.Router();

checkoutRouter.post("/", async (req, res) => {
  const { userId, productId, quantity } = parseDto(checkoutSchema, req.body);
  const orderId = crypto.randomUUID();
  const pointsEarned = quantity * 10;

  const event: OrderCompletedEvent = {
    orderId,
    userId,
    productId,
    quantity,
    pointsEarned,
  };

  await publisher.publish("order.completed", JSON.stringify(event));

  ok(res, { message: "Checkout completed" });
});
