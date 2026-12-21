import express, { type Response } from "express";
import type { UserData } from "@badge/contracts";
import { NotFoundError } from "@badge/http-errors";
import { prisma } from "../../lib/prisma.ts";
import { parseDto } from "../../utils/parse-dto.ts";
import { loyaltySchema } from "./loyalty.dto.ts";
import { getUserLoyaltyPointsById } from "./loyalty.repository.ts";

export const loyaltyRouter = express.Router();

loyaltyRouter.get("/", async (req, res): Promise<Response<UserData>> => {
  const { userId } = parseDto(loyaltySchema, req.query);
  const userData = await getUserLoyaltyPointsById(userId);

  console.log("User Data", userData);

  if (!userData) {
    throw new NotFoundError("User not found");
  }

  return res.json(userData);
});
