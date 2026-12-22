import express, { type Response, type Request } from "express";
import type { LoginResponse } from "@badge/contracts";
import { BadRequestError } from "@badge/http-errors";
import { parseDto } from "../../utils/parse-dto.ts";
import { loginSchema, registerSchema } from "./login.dto.ts";
import { created, ok } from "../../utils/http-responses.ts";
import { loginUser, registerUser } from "./login.services.ts";

export const loginRouter = express.Router();

loginRouter.post("/", async (req, res: Response<LoginResponse>) => {
  const { email, password } = parseDto(loginSchema, req.body);

  const result = await loginUser(email, password);
  ok(res, { result, message: "Login successfull" });
});

loginRouter.post("/register", async (req, res) => {
  const { email, name, password } = parseDto(registerSchema, req.body);

  const result = await registerUser(email, name, password);

  created(res, result);
});
