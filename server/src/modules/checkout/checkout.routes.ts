import express from "express";
import type { OrderCompletedEvent } from "@badge/contracts";
import { publisher } from "../../lib/redis.ts";
import { parseDto } from "../../utils/parse-dto.ts";
import { checkoutSchema, idempotencyHeaderSchema } from "./checkout.dto.ts";
import { created, ok } from "../../utils/http-responses.ts";
import { completeCheckout } from "./checkout.service.ts";
import { BadRequestError, UnauthorizedError } from "@badge/http-errors";

export const checkoutRouter = express.Router();

checkoutRouter.post("/", async (req, res) => {
  const { "idempotency-key": idempotencyKey } = parseDto(
    idempotencyHeaderSchema,
    req.headers,
  );
  if (!idempotencyKey)
    throw new BadRequestError("An order need an idempotency key");
  const { productId, quantity } = parseDto(checkoutSchema, req.body);

  const userId = Number(req.headers["x-user-id"]);

  if (!Number.isInteger(userId) || userId <= 0) {
    throw new UnauthorizedError("Missing authenticated user");
  }
  const result = await completeCheckout(
    userId,
    productId,
    quantity,
    String(idempotencyKey),
  );

  result.replayed ? ok(res, result) : created(res, result);
});
