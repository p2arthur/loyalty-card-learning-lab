import express, { type Response, type Request } from "express";
import type { LoginResponse } from "@badge/contracts";
import { BadRequestError } from "@badge/http-errors";
import { parseDto } from "../../utils/parse-dto.ts";
import { loginSchema } from "./login.dto.ts";
import { ok } from "../../utils/http-responses.ts";

export const loginRouter = express.Router();

loginRouter.post("/", (req, res: Response<LoginResponse>) => {
  const { email, password } = parseDto(loginSchema, req.body);

  const payload: LoginResponse = { message: "Thanks for login" };
  ok(res, { message: "Thanks for login in" });
});
