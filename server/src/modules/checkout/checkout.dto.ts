import { z } from "zod";

export const checkoutSchema = z.object({
  userId: z.number().int().positive("User id must be a positive number"),
  productId: z.number().int().positive("Product id must be a positive number"),
  quantity: z.number().int().positive("Quantity must be a positive number"),
});

export type CheckoutDto = z.infer<typeof checkoutSchema>;

export const idempotencyHeaderSchema = z.object({
  "idempotency-key": z.string().trim().min(1).max(128),
});

export type IdempotencyKeyDto = z.infer<typeof idempotencyHeaderSchema>;
