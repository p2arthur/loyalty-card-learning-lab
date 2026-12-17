import { z } from "zod";

export const productsSchema = z.object({
  id: z.coerce
    .number()
    .int()
    .positive("Product id must be a positive number")
    .optional(),
});

export type ProductDto = z.infer<typeof productsSchema>;
