import type { UserData } from "@badge/contracts";
import allUsers from "../../../mock-data/users.json" with { type: "json" };

export const users: UserData[] = allUsers;

export function addPoints(userId: number, points: number) {
  const user = users.find((u) => u.userId === userId);

  if (!user) return undefined;

  user.userLoyaltyPoints.totalPoints += points;
  return user;
}
