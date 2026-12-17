import { z } from "zod";

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().trim().min(1, "Password is required"),
});

export type LoginDto = z.infer<typeof loginSchema>;
