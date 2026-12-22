# Milestone 3, Step 03: API Gateway — Offloading, Aggregation, Error Handling, and Rate Limiting

**Date:** 2026-12-10  
**Status:** Core gateway implementation complete and typechecked; live edge-case checks and server-side error/validation wiring next.  
**Related reusable guide:** [API gateways, error boundaries, and token bucket rate limiting](../../concepts/software-engineering/05-api-gateway-and-edge-resilience.md)

---

## 1. Objective and Architecture Overview

Build a hands-on Express API Gateway in front of the existing backend to practice **gateway offloading**, **gateway aggregation**, **centralized HTTP error handling**, and **token bucket rate limiting**, while keeping the core backend as a modular monolith.

```mermaid
flowchart LR
    Client["Client (:5173)"] -->|"HTTP"| GW["API Gateway (:3000)"]
    subgraph Gateway["Gateway Responsibilities (Offloading + Aggregation)"]
        direction TB
        CORS["CORS (localhost:5173)"]
        Log["Request Logger + x-request-id"]
        RL["Token Bucket Rate Limiter (429 + Retry-After)"]
        Proxy["http-proxy-middleware (/products, /login)"]
        Agg["GET /home Aggregator (Promise.allSettled)"]
        Err["Central errorHandler (HttpError -> JSON)"]
        CORS --> Log --> RL --> Proxy
        RL --> Agg
        Proxy --> Err
        Agg --> Err
    end
    GW -->|"x-internal-key + x-request-id"| Server["Core Server (:3001)"]
    subgraph Monolith["Modular Monolith (server/)"]
        direction TB
        Guard["GatewayCheck (401 without x-internal-key)"]
        Prod["/products"]
        Loy["/loyalty"]
        Login["/login"]
        Guard --> Prod
        Guard --> Loy
        Guard --> Login
    end
```

---

## 2. What You Built (File-by-File Map)

| Workspace / File | Responsibility |
| --- | --- |
| `gateway/src/config.ts` | Fail-fast environment config using `requireEnv()` so missing vars crash at startup and TypeScript narrows values to `string`. |
| `gateway/src/middleware/request-logger.ts` | Generates a correlation ID (`crypto.randomUUID()`), stores it on `res.locals.requestId`, returns `x-request-id` to the client, and logs `[id] METHOD /path`. |
| `gateway/src/middleware/rate-limiter.ts` | Lazy **Token Bucket** rate limiter (`BUCKET_LIMIT=5`, `REFIL_RATE=1/sec`), sets `Retry-After`, and throws `TooManyRequestsError` (`429`). |
| `gateway/src/aggregators/home.routes.ts` | Mounted at `/home`; calls `/products` and `/loyalty?userId=...` in parallel via `Promise.allSettled`, fails fast (`502 BadGatewayError`) if products fail, and degrades gracefully (`loyaltyData: null`) if loyalty fails. |
| `gateway/src/middleware/error-handler.ts` | 4-parameter Express `ErrorRequestHandler` mounted at the bottom of `gateway/src/index.ts`; maps `HttpError` subclasses to `{ error: message }` and unexpected errors to generic `500`. |
| `gateway/src/index.ts` | Wires CORS, `logRequest`, `rateLimiter`, `http-proxy-middleware` (`pathFilter: ["/products", "/login"]`, `on.proxyReq` injecting `x-internal-key` & `x-request-id`), `homeRouter`, and `errorHandler`. |
| `packages/http-errors/index.ts` | Shared runtime workspace package (`@badge/http-errors`) exporting `HttpError`, `BadRequestError` (`400`), `UnauthorizedError` (`401`), `NotFoundError` (`404`), `TooManyRequestsError` (`429`), and `BadGatewayError` (`502`). |
| `packages/contracts/src/index.ts` | Added `LoyaltyData` and `UserData` shared types. |
| `server/src/config.ts` | Centralized server env config (`SERVER_PORT`, `INTERNAL_API_KEY`) separated from `server/src/index.ts`. |
| `server/src/middleware/gateway-check.ts` | Rejects direct requests to `:3001` missing the matching `x-internal-key` header (`401`). |
| `server/src/modules/loyalty/loyalty.routes.ts` | `GET /loyalty?userId=...` backed by `server/mock-data/users.json`; returns a single `UserData` or `404`. |

---

## 3. Key Decisions, Trade-offs, and Lessons Learned

### A. CORS vs. Backend Protection (Gateway Offloading)
- **Initial misconception:** Putting CORS on both gateway and backend so the backend only accepts requests from the gateway.
- **Correction:** CORS is enforced only by **browsers**, not by `curl`, scripts, or server-to-server calls. Putting CORS on both can also cause duplicate `Access-Control-Allow-Origin` headers.
- **Decision:** Offload CORS solely to `gateway` (for `http://localhost:5173`), and protect `server` with a shared secret header (`x-internal-key`) checked by `GatewayCheck` before any routers. (In production, pair with TLS / private networking.)

### B. Reverse Proxy vs. Manual `fetch()` (Offloading + Aggregation Together)
- **Insight:** Reverse-proxy middleware (`http-proxy-middleware`) is ideal for pass-through routes (`/products`, `/login`), while aggregation routes (`/home`) require manual `fetch()` calls to merge multiple upstream JSON payloads. An Express gateway naturally uses **both**.
- **Express gotcha learned:** `app.use("/products", middleware)` strips `/products` from `req.url`. Mounting `createProxyMiddleware` at root with `pathFilter: ["/products", "/login"]` preserves the full path for `:3001`.

### C. Modular Monolith vs. Premature Microservice
- **Decision:** Learner chose to keep `loyalty` inside `server` (`:3001`) rather than spinning up a separate `:3002` service.
- **Why it works:** Keeps operations simple while still practicing parallel HTTP aggregation at the gateway. Because the client only calls `GET /home` on the gateway, extracting `loyalty` to `:3002` later requires **zero frontend changes** — only updating the gateway's config/URL.

### D. Partial-Failure Strategy: Graceful Degradation vs. Fail-Fast
- **Decision:** On `GET /home` (browsing), use **`Promise.allSettled`** for **graceful degradation**: if `products` fails, throw `502 BadGatewayError`; if `loyalty` fails (or user isn't found), still return `200` with `loyaltyData: null` so customers can browse the menu.
- **Contrast:** On **checkout**, fail-fast (or an async queue later) is preferable so points aren't silently lost. Even inside a modular monolith, endpoint-level failures (`500`, `404`, `401`) can break one route while another stays healthy.

### E. Shared `HttpError` Hierarchy + Express Error Middleware
- **Design:** `HttpError extends Error` attaches `readonly statusCode` and `this.name = new.target.name`. One `if (err instanceof HttpError)` check in `errorHandler` handles all known HTTP errors, while unknown crashes log internally and return a generic `500` (preventing information leakage).
- **Express mechanics learned:**
  1. `app.use(errorHandler)` must be mounted at the **bottom** (after all routes/proxies).
  2. Express detects error middleware by checking `fn.length === 4`, so all 4 parameters `(err, req, res, next)` must be declared even if `_next` is unused.
- **Node 22 strip-only TypeScript lessons:**
  1. Use `import type { ... }` (not `import { type ... }`) for types-only packages like `@badge/contracts` so Node erases the import completely at runtime.
  2. Avoid TypeScript constructor parameter properties (`constructor(public readonly x: number)`); declare fields explicitly on the class body.

### F. Token Bucket Rate Limiting
- **Algorithm:** Lazy refill stored per IP in `Map<string, { tokens, lastRefil }>`:
  ```ts
  const elapsedSeconds = (now - bucket.lastRefil) / 1000;
  bucket.tokens = Math.min(capacity, bucket.tokens + elapsedSeconds * refillRate);
  bucket.lastRefil = now;
  ```
- **Bugs caught and fixed:** early `return` on new IP (would hang the first request), missing assignment (`bucket.tokens - 1` vs `bucket.tokens -= 1`), milliseconds-vs-seconds guard (`lastRefil + 5`), and dividing instead of multiplying by `refillRate`.
- **Scaling deep dive (Hello Interview Phase 5):** With 3 gateway instances behind a load balancer, an in-memory `Map` allows 3× the limit (`15` req/s instead of `5`). Fix: move bucket state into **Redis** and execute read-refill-decrement atomically via a **Redis Lua script**.

---

## 4. Mapping to Interview & Industry Frameworks

### Hello Interview 5-Step System Design Delivery Framework
1. **Requirements (FR / NFR):** Browsing favors availability (graceful degradation on `/home`); checkout favors consistency; edge enforces abuse protection and backend isolation.
2. **Core Entities:** `ProductSummary`, `UserData`, `LoyaltyData` in `@badge/contracts`.
3. **API / Contract Design:** Job-oriented `GET /home`, consistent `HttpError` JSON responses (`400/401/404/429/502/500`), `Retry-After` header.
4. **High-Level Design:** `Client → API Gateway (offloading + aggregation) → Modular Monolith`.
5. **Deep Dives:** Token Bucket (in-memory `Map` → Redis + Lua script), partial failures (`Promise.allSettled` vs `Promise.all`), public vs. private caching, async queues for checkout.

### Cloud X Berry's 15 API Best Practices (Applied vs. Next)
- **Adopted:** #1 user-job API (`GET /home`), #2–#3 clear names/methods, #4 consistent status codes & safe error payloads (`HttpError` + `errorHandler`), #10 minimized contracts, #11 rate limits + `Retry-After`, #15 correlation IDs & request logging.
- **Up next:** #5 server-side input validation (`BadRequestError`), #13 safe caching (public `/products` only, never private `/loyalty`).
- **Saved for later milestones:** #6–#7 pagination/filtering, #8 idempotency keys (checkout), #9 AuthN vs AuthZ, #12 additive versioning, #14 async jobs, #15 automated contract tests & OpenAPI docs.

---

## 5. Verification Evidence and Next Steps

### Verified
- `tsc -p gateway/tsconfig.json --noEmit` — passed (0 errors, run by tutor).
- `tsc -p server/tsconfig.json --noEmit` — passed (0 errors, run by tutor).
- Live `curl` checks (run by learner):
  - `GET localhost:3000/products` → `200`, product list, `x-request-id` header.
  - `GET localhost:3001/products` (direct, no key) → `401`, no `x-request-id`.
  - `GET localhost:3000/home?userId=1` → `200`, `{ products, loyaltyData }`, CORS + `x-request-id`.
  - 6 rapid requests to `localhost:3000/products` → triggered `429 Too Many Requests`.

### Remaining / Next Tasks
1. **Wire `@badge/http-errors`, `errorHandler`, and server-side input validation** into `server/` (`loyalty.routes.ts`, `products.routes.ts`, `gateway-check.ts`, `login.routes.ts`).
2. **Learn caching with Redis:** cache public `GET /products` safely while never caching private per-user `GET /loyalty` data (and optionally move the Token Bucket store to Redis).
3. Verify the degraded path (`GET localhost:3000/home?userId=999`) and `POST localhost:3000/login` through the proxy.

---

## 6. `GET /home` End-to-End Request Lifecycle (Technical Reference — Updated 2026-12-22)

This section reflects the updated implementation (Redis Lua token bucket, HS256 JWT `requireAuth`, `AbortSignal.timeout`, Zod DTO validation, and Prisma/PostgreSQL on `:3001`).

### 30-Second Technical Summary

> `GET /home` is an authenticated **gateway aggregation endpoint**. The Express gateway offloads cross-cutting edge concerns—CORS, correlation-ID logging, distributed Redis token-bucket rate limiting, and HS256 JWT verification—before fanning out two parallel upstream HTTP calls to the modular monolith on `:3001` using `Promise.allSettled` with independent timeouts. The backend enforces a shared-secret trust boundary (`x-internal-key`), validates inputs with Zod, and queries PostgreSQL via Prisma. The aggregator applies an **asymmetric partial-failure policy**: `/products` is fail-fast (`502 Bad Gateway`), while `/loyalty` degrades gracefully to `null` so users can still browse the menu.

### Step-by-Step Trace

1. **Edge entry & observability (`CORS` → `logRequest`)**
   - `gateway/src/index.ts` applies browser origin policy via `cors` and enters `gateway/src/middleware/request-logger.ts`.
   - `logRequest` captures a monotonic start timestamp (`performance.now()`), generates a UUID correlation ID, stores it in request-scoped `res.locals.requestId`, echoes it on the `x-request-id` response header, and registers a `res.on("finish")` listener to log status code, elapsed latency, and any `x-cache` header once the response completes.

2. **Distributed rate limiting (`rateLimiter`)**
   - `gateway/src/middleware/rate-limiter.ts` keys the client by IP (`ratelimit:<ip>`) and executes a **Redis Lua script (`EVAL`)** implementing a lazy-refill token bucket.
   - Because Redis executes Lua scripts atomically on a single thread, concurrent requests across multiple gateway replicas cannot race on read-refill-decrement.
   - If tokens are exhausted, it sets `Retry-After` and throws `TooManyRequestsError` (`429`). If Redis itself is unreachable, the limiter **fails open** (logs a warning and calls `next()`) so a cache outage does not take down the API.

3. **Edge authentication (`requireAuth`)**
   - Mounted specifically on `/home` (`gateway/src/index.ts`), `gateway/src/middleware/require-auth.ts` parses the `Authorization: Bearer <token>` header, verifies the HS256 JWT signature and expiration via `jose`, validates `payload.sub` as a positive integer, and attaches the trusted identity to `res.locals.userId`. Missing or invalid tokens throw `UnauthorizedError` (`401`).

4. **Parallel upstream fan-out (`createHomeRouter`)**
   - `gateway/src/aggregators/home.routes.ts` reads `res.locals.userId`, builds internal headers (`x-internal-key` and `x-request-id`), and dispatches two concurrent upstream requests to `:3001` inside `Promise.allSettled`:
     - `GET /products` with `AbortSignal.timeout(2000)`
     - `GET /loyalty?userId=<id>` with `AbortSignal.timeout(500)`
   - *Future optimization noted by learner:* `/home` currently fetches `:3001/products` directly rather than checking the Redis product cache first.

5. **Backend trust boundary & data access (`server:3001`)**
   - Both internal requests hit `GatewayCheck` (`server/src/index.ts`) first, which rejects any request lacking the matching `x-internal-key` (`401`), ensuring `:3001` only trusts traffic from the gateway.
   - Each route handler (`server/src/modules/products/products.routes.ts`, `server/src/modules/loyalty/loyalty.routes.ts`) validates query params against a Zod DTO via `parseDto`, queries PostgreSQL through its Prisma repository, and returns JSON (or throws a typed `HttpError` such as `NotFoundError`).

6. **Asymmetric partial-failure handling & response assembly**
   - **Critical dependency (`/products`):** If the promise rejected (timeout/network error) or `!response.ok`, the aggregator throws `BadGatewayError` (`502`), which short-circuits to the centralized 4-argument Express `errorHandler`.
   - **Non-critical dependency (`/loyalty`):** If it rejects or returns non-2xx, `loyaltyData` stays `null` (**graceful degradation**).
   - The gateway sends `200 OK` with `{ products, loyaltyData }`, which triggers `res.on("finish")` in `logRequest` to emit the final latency log.

### Key Vocabulary

- **Gateway offloading:** Moving cross-cutting concerns (CORS, logging, rate limiting, JWT auth) to the edge so backend modules stay focused on domain logic.
- **Gateway aggregation (fan-out):** Collapsing multiple backend calls into one client-tailored endpoint (`GET /home`).
- **Atomic execution (Lua in Redis):** Eliminating check-then-act race conditions across horizontally scaled gateway instances.
- **Fail-open vs. fail-fast vs. graceful degradation:** `/home` uses all three—the rate limiter *fails open* on Redis errors, `/products` *fails fast* (`502`), and `/loyalty` *degrades gracefully* (`null`).
- **Trust boundary:** `x-internal-key` + `GatewayCheck` separating untrusted public traffic from internal gateway-to-server traffic.
- **Correlation ID propagation:** Passing `x-request-id` from the gateway into every downstream call so distributed logs can be traced back to one client request.
