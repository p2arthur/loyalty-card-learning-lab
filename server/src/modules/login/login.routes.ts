import express, { type Response, type Request } from "express";
import type { LoginResponse } from "@badge/contracts";
import { loginSuccess, missingCredentials } from "./login.responses.ts";

export const loginRouter = express.Router();

loginRouter.post("/", (req, res: Response<LoginResponse>) => {
  const email: unknown = req.body?.email;
  const password: unknown = req.body?.password;

  if (
    typeof email !== "string" ||
    email.trim() === "" ||
    typeof password !== "string" ||
    password.trim() === ""
  ) {
    res.status(missingCredentials.status).json(missingCredentials.body);
    return;
  }

  const payload: LoginResponse = { message: "Thanks for login" };
  res.status(loginSuccess.status).json(loginSuccess.body);
});
