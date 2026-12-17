import { z } from "zod";
import { BadRequestError } from "@badge/http-errors";

export function parseDto<T extends z.ZodType>(
  schema: T,
  input: unknown,
): z.infer<T> {
  const result = schema.safeParse(input);

  if (!result.success) {
    const message = result.error.issues.map((issue) => issue.message).join();
    throw new BadRequestError(message);
  }
  return result.data;
}
