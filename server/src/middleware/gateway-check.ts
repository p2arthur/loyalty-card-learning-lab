import type { RequestHandler } from "express";
import { config } from "../config.ts";

export const GatewayCheck: RequestHandler = (req, res, next) => {
  const { headers } = req;

  const internal_key = headers["x-internal-key"];

  if (internal_key !== config.INTERNAL_API_KEY) {
    console.log("Wrong key");
    res.status(401).send();
  } else {
    next();
  }
};
