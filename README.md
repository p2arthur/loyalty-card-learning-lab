# Badge Loyalty App

A hands-on backend architecture & full-stack loyalty-card system built with **Node.js 22**, **TypeScript**, **Express 5**, **PostgreSQL 18 + Prisma 6**, and **Redis**.

## Architecture

```mermaid
flowchart LR
    Client["Client (:5173)"] -->|HTTP| GW["API Gateway (:3000)"]
    subgraph Gateway["gateway/ (Edge & Resilience)"]
        direction TB
        Log["SRE Request Logger (x-request-id, status, ms)"]
        RL["Distributed Token Bucket (Redis Lua, fail-open)"]
        Cache["Cache-Aside GET /products (TTL 60s, fail-open)"]
        Agg["GET /home Aggregator (Promise.allSettled + AbortSignal.timeout)"]
        Proxy["Reverse Proxy (/login, /checkout)"]
    end
    GW -->|"x-internal-key + x-request-id"| Server["Modular Monolith (:3001)"]
    GW <--> Redis[("Redis (:6379)")]
    subgraph Monolith["server/ (Modular Monolith)"]
        direction TB
        Guard["GatewayCheck + Zod DTOs + HttpError Handler"]
        Mods["modules/ (products, loyalty, checkout, login, notifications)"]
        Repo["routes -> service -> repository"]
    end
    Server <--> PG[("PostgreSQL 18 (Prisma 6)")]
    Server <--> Redis
```

## Implemented Backend Patterns

- **API Gateway Offloading & Aggregation (`gateway/`):** CORS, correlation IDs (`x-request-id`), `x-internal-key` backend isolation, shared `@badge/http-errors` + `@badge/contracts`, and `GET /home` parallel aggregation with graceful degradation.
- **Caching & Distributed Concurrency (`Redis`):**
  - **Cache-Aside** on public `GET /products` (`cache:${req.originalUrl}`, 60s TTL, `x-cache: HIT | MISS`, errors never cached, fail-open fallback).
  - **Stateless Distributed Token Bucket** executed atomically via a **Redis Lua script (`EVAL`)** to prevent multi-instance TOCTOU race conditions, returning `429` + `Retry-After`.
- **Resilience & Observability:**
  - Google SRE request logging (`performance.now()` + `res.on("finish")`) capturing latency, status code, and cache hits.
  - Bounded outbound `fetch` calls with `AbortSignal.timeout()` and an automated `node:test` regression test (`gateway/src/aggregators/home.routes.test.ts`).
- **Transactional Persistence & Eventing (`server/`):**
  - **PostgreSQL 18 + Prisma 6** with `User`, `Product` (`priceCents` integer money), `Order`, and an append-only `PointsTransactions` audit ledger.
  - **ACID Checkout + Stripe-Style Idempotency Keys (`POST /checkout`):** `prisma.$transaction` atomically creates the order, inserts the points ledger entry, increments `User.totalPoints`, and decrements `Product.productQuantity`, while `Order.idempotencyKey @unique` replays `200 OK` on retries instead of double-charging.
  - **Async Notifications:** Redis Pub/Sub (`order.completed`) decouples non-critical background notifications from the synchronous checkout transaction.

---

## Measured Performance & Resilience Benchmarks

All numbers below were measured locally against this repository's running gateway, server, Redis, and PostgreSQL 18 instances.

### 1. PostgreSQL Query Tuning (`EXPLAIN ANALYZE` on `"Order"`)

Query: `EXPLAIN ANALYZE SELECT * FROM "Order" WHERE "userId" = 1;` (~1,000,000 rows in `"Order"`).

| Metric | Before (`Parallel Seq Scan`) | After (`Index Scan` via `@@index([userId])`) | Improvement |
| --- | --- | --- | --- |
| **Execution Time** | `33.746 ms` | **`0.047 ms`** | **~718× faster** |
| **Buffers Read** | `11,364` pages (~90 MB) | **`4` pages** (32 KB) | **~2,841× less I/O** |
| **Rows Discarded** | ~1,000,000 | **`0`** | Zero wasted scan |

### 2. Gateway Redis Cache-Aside (`GET /products`)

Measured via `gateway/src/middleware/request-logger.ts` (`performance.now()`):

| Request | Path | Status | Cache | Duration |
| --- | --- | --- | --- | --- |
| Cold upstream fetch | `GET /products` | `200` | `MISS` | `13.60 ms` |
| Warm upstream fetch | `GET /products?id=999` | `404` | `MISS` | `2.55 ms` |
| Redis edge hit | `GET /products` | `200` | **`HIT`** | **`1.11 ms`** |

### 3. Timeout Resilience & Regression Testing (`GET /home`)

- **Chaos drill:** Injecting a `5,000 ms` hang into `/loyalty` degraded `GET /home?userId=1` cleanly to `200 OK` with `loyaltyData: null` at the `500 ms` `AbortSignal.timeout`.
- **Automated regression test (`npm test -w gateway`):** Built with Node 22's native `node:test` + Dependency Injection (`createHomeRouter`), passing in `214.74 ms` (200 ms injected timeout against a 2,000 ms hanging fake upstream).

---

## Running Locally

Prerequisites: **Node.js 22+**, **Redis** (`redis://localhost:6379`), and **PostgreSQL 18** (`badge_loyalty` database).

```bash
# 1. Install dependencies
npm install

# 2. Apply Prisma migrations & seed Postgres
npm exec -w server -- prisma migrate dev
node --env-file=server/.env server/prisma/seed.ts

# 3. Start backend server (:3001) and API gateway (:3000)
npm run dev -w server
npm run dev -w gateway

# 4. Run gateway tests & typechecks
npm test -w gateway
npm run typecheck -w gateway
npm run typecheck -w server
```
