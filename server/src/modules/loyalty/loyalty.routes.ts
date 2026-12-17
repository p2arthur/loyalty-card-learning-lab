import express, { type Response } from "express";
import type { UserData } from "@badge/contracts";
import { NotFoundError } from "@badge/http-errors";
import { users } from "./loyalty.store.ts";
import { parseDto } from "../../utils/parse-dto.ts";
import { loyaltySchema } from "./loyalty.dto.ts";

export const loyaltyRouter = express.Router();

loyaltyRouter.get("/", (req, res): Response<UserData> => {
  const { userId } = parseDto(loyaltySchema, req.query);

  const userData = users.find((user) => user.userId == Number(userId));
  console.log("User Data", userData);

  if (!userData) {
    throw new NotFoundError("User not found");
  }

  return res.json(userData);
});
