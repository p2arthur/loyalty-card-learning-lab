import type { RequestHandler } from "express";
import { config } from "../config.ts";
import { UnauthorizedError } from "@badge/http-errors";
import { jwtVerify } from "jose";

export const requireAuth: RequestHandler = async (req, res, next) => {
  const secret = new TextEncoder().encode(config.JWT_SECRET);

  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    throw new UnauthorizedError("Missing bearer token");
  }

  const token = authHeader?.slice("Bearer ".length);
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });

    const userId = Number(payload.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedError("Invalid token");
    }
    res.locals.userId = userId;
  } catch (error) {
    throw new UnauthorizedError("invalid or expired token");
  }

  next();
};
