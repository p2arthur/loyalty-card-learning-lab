import { z } from "zod";

export const loyaltySchema = z.object({
  userId: z.coerce.number().int().positive("User id must be a positive number"),
});

export type LoyaltyQueryDto = z.infer<typeof loyaltySchema>;
