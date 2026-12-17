import express from "express";
import { GatewayCheck } from "./middleware/gateway-check.ts";
import { productsRouter } from "./modules/products/products.routes.ts";
import { loginRouter } from "./modules/login/login.routes.ts";
import { loyaltyRouter } from "./modules/loyalty/loyalty.routes.ts";
import { errorHandler } from "./middleware/error-handler.ts";
import { config } from "./config.ts";
import { connectRedis } from "./lib/redis.ts";
import { checkoutRouter } from "./modules/checkout/checkout.routes.ts";
import { registerLoyaltySubscriber } from "./modules/loyalty/loyalty.subscriber.ts";
import { registerNotificationSubscriber } from "./modules/notifications/notifications.subscriber.ts";

const app = express();
app.use(GatewayCheck);

app.use(express.json());
app.use("/products", productsRouter);
app.use("/loyalty", loyaltyRouter);
app.use("/login", loginRouter);
app.use("/checkout", checkoutRouter);

app.use(errorHandler);

await connectRedis();
await registerLoyaltySubscriber();
await registerNotificationSubscriber();
app.listen(config.SERVER_PORT, () =>
  console.log(`Listening on port ${config.SERVER_PORT}`),
);
