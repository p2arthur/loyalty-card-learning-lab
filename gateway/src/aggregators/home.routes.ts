import express from "express";
import { config } from "../config.ts";
import { BadGatewayError } from "@badge/http-errors";

export const homeRouter = express.Router();

homeRouter.get("/", async (req, res) => {
  const { userId } = req.query;

  const headers: Record<string, string> = {
    "x-internal-key": config.INTERNAL_API_KEY,
  };

  if (typeof res.locals.requestId === "string") {
    headers["x-request-id"] = res.locals.requestId;
  }

  const [productResult, loyaltyResult] = await Promise.allSettled([
    fetch(`${config.SERVER_URL}/products`, { headers }),
    fetch(`${config.SERVER_URL}/loyalty?userId=${userId}`, { headers }),
  ]);

  if (productResult.status === "rejected" || !productResult.value.ok) {
    throw new BadGatewayError("Products service unavailable");
  }

  const products = await productResult.value.json();
  let loyaltyData = null;

  if (loyaltyResult.status === "fulfilled" && loyaltyResult.value.ok) {
    loyaltyData = await loyaltyResult.value.json();
  }

  res.json({ products, loyaltyData });
});
