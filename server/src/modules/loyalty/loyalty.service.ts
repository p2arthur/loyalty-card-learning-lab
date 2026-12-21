import { prisma } from "../../lib/prisma.ts";
import {
  getUserLoyaltyPointsById,
  updateUserLoyaltyPointsById,
} from "./loyalty.repository.ts";

export async function addPoints(userId: number, points: number) {
  const user = await getUserLoyaltyPointsById(userId);

  if (!user) return undefined;

  await updateUserLoyaltyPointsById(userId, points);
  return user;
}
