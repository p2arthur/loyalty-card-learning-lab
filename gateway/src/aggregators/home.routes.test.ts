import { describe, it, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import { createHomeRouter } from "./home.routes.ts";
import { errorHandler } from "../middleware/error-handler.ts";
import type { ProductSummary } from "@badge/contracts";

const mockProducts: ProductSummary[] = [
  { id: 1, productName: "Skate Shoes", productQuantity: 100 },
];

describe("GET /home timeout resilience", () => {
  const fakeUpstream = http.createServer((req, res) => {
    if (req.url === "/products") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify(mockProducts));
      return;
    }

    if (req.url?.startsWith("/loyalty")) {
      const timer = setTimeout(() => {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ userId: 1 }));
      }, 2000);
      req.on("close", () => clearTimeout(timer));
      return;
    }

    res.writeHead(404).end();
  });

  fakeUpstream.listen(0);

  const upstreamPort = (fakeUpstream.address() as AddressInfo).port;

  const app = express();
  app.use(
    "/home",
    createHomeRouter({
      internalApiKey: "test-key",
      serverUrl: `http://127.0.0.1:${upstreamPort}`,
      loyaltyTimeoutMs: 200,
    }),
  );

  app.use(errorHandler);

  const gatewayServer = app.listen(0);
  const gatewayPort = (gatewayServer.address() as AddressInfo).port;

  after(() => {
    gatewayServer.close();
    fakeUpstream.close();
  });

  it("returns products and loyaltyData: null when /loyalty times out", async () => {
    const start = performance.now();
    const res = await fetch(`http://127.0.0.1:${gatewayPort}/home`);
    const elapsedTime = performance.now() - start;
    const body = (await res.json()) as {
      products: ProductSummary[];
      loyaltyData: unknown | null;
    };

    assert.equal(res.status, 200);
    assert.deepEqual(body.products, mockProducts);
    assert.equal(body.loyaltyData, null);
    assert.ok(
      elapsedTime >= 180 && elapsedTime < 500,
      `Expected timeout ~200ms, got ${elapsedTime}ms`,
    );
  });
});
