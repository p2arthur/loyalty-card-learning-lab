import express from "express";
import { BadGatewayError } from "@badge/http-errors";

export function createHomeRouter({
  internalApiKey,
  serverUrl,
  loyaltyTimeoutMs = 500,
}: {
  internalApiKey: string;
  serverUrl: string;
  loyaltyTimeoutMs?: number;
}) {
  const homeRouter = express.Router();

  homeRouter.get("/", async (req, res) => {
    const userId = res.locals.userId ?? req.query.userId;

    const headers: Record<string, string> = {
      "x-internal-key": internalApiKey,
    };

    if (typeof res.locals.requestId === "string") {
      headers["x-request-id"] = res.locals.requestId;
    }

    const [productResult, loyaltyResult] = await Promise.allSettled([
      fetch(`${serverUrl}/products`, {
        headers,
        signal: AbortSignal.timeout(2000),
      }),
      fetch(`${serverUrl}/loyalty?userId=${userId}`, {
        headers,
        signal: AbortSignal.timeout(loyaltyTimeoutMs),
      }),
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
  return homeRouter;
}
