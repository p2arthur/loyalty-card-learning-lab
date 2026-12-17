import express from "express";
import cors from "cors";
import { createProxyMiddleware } from "http-proxy-middleware";
import { config } from "./config.ts";
import { logRequest } from "./middleware/request-logger.ts";
import { homeRouter } from "./aggregators/home.routes.ts";
import { errorHandler } from "./middleware/error-handler.ts";
import { rateLimiter } from "./middleware/rate-limiter.ts";

const app = express();

app.use(cors({ origin: "http://localhost:5173" }));
app.use(logRequest);
app.use(rateLimiter);

app.use(
  createProxyMiddleware({
    target: config.SERVER_URL,
    pathFilter: ["/products", "/login", "/checkout"],
    on: {
      proxyReq: (proxyReq, req, res) => {
        proxyReq.setHeader("x-internal-key", config.INTERNAL_API_KEY);

        if (typeof res.locals.requestId === "string") {
          proxyReq.setHeader("x-request-id", res.locals.requestId);
        }
      },
    },
  }),
);

app.use("/home", homeRouter);

app.use(errorHandler);

app.listen(config.GATEWAY_PORT, () => {
  console.log(`Gateway listening on port ${config.GATEWAY_PORT}`);
});
