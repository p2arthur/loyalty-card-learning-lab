import express, { type Response } from "express";
import type { UserData } from "@badge/contracts";
import allUsers from "../../../mock-data/users.json" with { type: "json" };

export const loyaltyRouter = express.Router();

const users: UserData[] = allUsers;

loyaltyRouter.get("/", (req, res): Response<UserData> => {
  const { userId } = req.query;
  console.log("User id", userId);

  console.log("Users", users);

  const userData = users.find((user) => user.userId == Number(userId));
  console.log("User Data", userData);

  if (!userData) return res.status(404).json({ error: "User not found" });

  return res.json(userData);
});
