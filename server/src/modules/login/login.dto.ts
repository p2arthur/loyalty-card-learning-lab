import { email, z } from "zod";

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().trim().min(1, "Password is required"),
});

export const registerSchema = z.object({
  email: z.email(),
  name: z.string().trim().min(1),
  password: z.string().min(8),
});

export type LoginDto = z.infer<typeof loginSchema>;
