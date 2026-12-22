import express from "express";
import cors from "cors";
import { createProxyMiddleware } from "http-proxy-middleware";
import { config } from "./config.ts";
import { logRequest } from "./middleware/request-logger.ts";
import { createHomeRouter } from "./aggregators/home.routes.ts";
import { errorHandler } from "./middleware/error-handler.ts";
import { rateLimiter } from "./middleware/rate-limiter.ts";
import { connectRedis } from "./lib/redis.ts";
import { productsRouter } from "./modules/products/products.routes.ts";
import { requireAuth } from "./middleware/require-auth.ts";

const app = express();

app.use(cors({ origin: "http://localhost:5173" }));
app.use(logRequest);
app.use(rateLimiter);

app.use("/checkout", requireAuth);
app.use(
  createProxyMiddleware({
    target: config.SERVER_URL,
    pathFilter: ["/login", "/checkout"],
    on: {
      proxyReq: (proxyReq, req, res) => {
        proxyReq.removeHeader("x-user-id");
        if (typeof res.locals.userId === "number") {
          proxyReq.setHeader("x-user-id", String(res.locals.userId));
        }
        proxyReq.setHeader("x-internal-key", config.INTERNAL_API_KEY);

        if (typeof res.locals.requestId === "string") {
          proxyReq.setHeader("x-request-id", res.locals.requestId);
        }
      },
    },
  }),
);

app.use(
  "/home",
  requireAuth,
  createHomeRouter({
    internalApiKey: config.INTERNAL_API_KEY,
    serverUrl: config.SERVER_URL,
    loyaltyTimeoutMs: 500,
  }),
);
app.use("/products", productsRouter);
app.use(errorHandler);

await connectRedis();

app.listen(config.GATEWAY_PORT, () => {
  console.log(`Gateway listening on port ${config.GATEWAY_PORT}`);
});
