import { prisma } from "../../lib/prisma.ts";

export async function getUserLoyaltyPointsById(userId: number) {
  const userLoyaltyPoints = prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, totalPoints: true },
  });

  return userLoyaltyPoints;
}

export async function updateUserLoyaltyPointsById(
  userId: number,
  pointsAmount: number,
) {
  await prisma.user.update({
    where: { id: Number(userId) },
    data: { totalPoints: { increment: pointsAmount } },
  });
}
