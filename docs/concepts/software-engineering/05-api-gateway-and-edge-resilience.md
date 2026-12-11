# API gateways, error boundaries, and token bucket rate limiting

## Purpose

An **API gateway** sits between external clients (browsers, mobile apps, partners) and one or more backend services. It solves two recurring problems:

1. **Offloading:** centralizing cross-cutting edge concerns (CORS, request logging, correlation IDs, authentication, rate limiting) so backend modules do not duplicate them.
2. **Aggregation:** letting a client make one job-oriented request while the gateway fans out to multiple backend endpoints in parallel and combines the result.

Alongside the gateway, **typed HTTP errors** and **rate limiting** keep failure behavior predictable under both bugs and traffic spikes. Prerequisites: basic HTTP methods/status codes, Express middleware order, and `async`/`await`.

## Mental model and distinctions

- **Gateway vs. backend trust boundary:** CORS is enforced only by browsers, never by scripts or server-to-server traffic. Keeping backends unreachable directly requires network isolation, a shared secret header, or mTLS—not CORS.
- **Reverse proxy vs. aggregator:**
  - *Reverse-proxy middleware* streams pass-through routes (headers, query params, status codes, bodies) without re-implementing HTTP forwarding.
  - *Aggregation handlers* use `fetch()` (or an HTTP client) to call multiple endpoints in parallel, parse responses, and apply partial-failure rules.
  - One gateway commonly combines both.
- **Correlation IDs (`x-request-id`):** Travel in *both* directions—forwarded to downstream services for log matching, and returned to clients so user-reported failures can be traced across every layer.
- **Fail-fast (`Promise.all`) vs. graceful degradation (`Promise.allSettled`):**
  - Use fail-fast when partial data breaks the operation's invariant (e.g., charging a card or finalizing a booking).
  - Use graceful degradation when optional panels can fall back to `null` while keeping core browsing available.
- **Expected HTTP errors vs. unexpected crashes:** Domain/edge errors (`400`, `401`, `404`, `429`, `502`) are modeled as `HttpError` subclasses and mapped cleanly to JSON. Unexpected exceptions (`TypeError`, DB driver crashes) must log internally and return a generic `500` so internals never leak.
- **Token Bucket rate limiting:** Allows short bursts up to `capacity` while enforcing a steady long-term `refillRate`. Refills are computed lazily on each request from `(now - lastRefill) / 1000`, capped at `capacity`.

## How to apply it

1. **Define the edge pipeline order** in your gateway:
   `CORS → Correlation ID & Logging → Rate Limiter → Pass-through Proxies & Aggregator Routes → Central 4-arg Error Handler`.
2. **Validate configuration at startup** (fail-fast `requireEnv()` helper) so missing URLs or secrets crash immediately instead of failing per request.
3. **Choose partial-failure rules per endpoint**, not globally: ask "if dependency B is down, is this screen still useful?"
4. **Return actionable `429` responses:** include a `Retry-After` header telling clients how many seconds to wait.
5. **Plan for horizontal scale:** an in-memory `Map` works for a single gateway process, but multiple instances behind a load balancer require a shared store (e.g., Redis with an atomic Lua script) so limits are enforced globally.

## Worked example outside the demo

Consider an **online concert ticketing app** (`Client → Gateway → Events Service + Recommendations Service`):

- **Illustrative policy:** `GET /event-page/:id` aggregates event seat availability (critical) and "similar shows" recommendations (optional).
  - The gateway calls both in parallel using `Promise.allSettled`.
  - If `Events` times out, the gateway throws `BadGatewayError` (`502`)—there is no page without the event.
  - If `Recommendations` fails, the gateway returns `200` with `{ event, recommendations: [] }`.
- **Rate limiting on ticket checkout:** `capacity = 5`, `refillRate = 1` token/sec per user. If a scalper bot fires 6 instant requests, the 6th hits `tokens < 1`, gets `Retry-After: 1`, and receives `429 Too Many Requests` from the central error handler before ever touching the booking database.
- **Complication:** When the team scales the gateway from 1 to 4 replicas before a major tour drop, an in-memory `Map` lets each bot send `4 × 5 = 20` burst requests. Moving the bucket state to Redis restores the exact `5`-token cap across all 4 replicas.

## Common mistakes

- **Mounting Express error middleware too early or with 3 parameters:** Express inspects `fn.length === 4` and walks middleware top-to-bottom. Mounting `errorHandler` before routes or omitting `_next` silently disables error catching.
- **Forgetting Express strips mount prefixes:** `app.use("/orders", proxy)` strips `/orders` from `req.url` before forwarding, causing upstream `404`s unless `pathFilter` or `pathRewrite` is used.
- **Forgetting `await` on `response.json()`:** Passing a pending `Promise` into `res.json(...)` serializes it as `{}`.
- **Mutating nothing in rate-limit math:** Writing `bucket.tokens - 1;` instead of `bucket.tokens -= 1;`, or mixing milliseconds (`Date.now()`) with seconds.
- **Relying on CORS for backend security:** Non-browser clients ignore CORS completely.

## Transfer exercise

Design the gateway routing, error handling, and rate-limiting rules for a **ride-sharing rider home screen** (`GET /rider-home`) that aggregates:
1. Nearby available drivers (`Drivers` service)
2. Active promo codes (`Promos` service)

**Deliverables & success criteria:**
- State which upstream failure should return `502` vs. degrade gracefully to an empty list, and justify why.
- Choose `Promise.all` or `Promise.allSettled` and explain how each failure path reaches the client.
- Explain what breaks if you scale from 1 to 5 gateway instances with an in-memory Token Bucket, and name the architectural fix.

## References and connections

- [Express Error Handling](https://expressjs.com/en/guide/error-handling.html) — middleware ordering and the 4-argument `(err, req, res, next)` signature.
- [MDN: CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS) — browser-enforced origin checks vs. server authentication.
- [MDN: `Promise.allSettled()`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/allSettled) — inspecting per-promise outcomes for graceful degradation.
- [MDN: `429 Too Many Requests` & `Retry-After`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429) — standard rate-limit signaling.
- Related guides: [System boundaries, ownership, and trust](../product-engineering/08-boundaries-ownership-and-trust.md), [API contracts and module boundaries](02-api-contracts-and-module-boundaries.md), [System design interview patterns](04-system-design-interview-patterns.md).
- Project step where this arose: [Milestone 3, Step 03: API Gateway](../../learning/milestone-03-system-boundaries-and-api-contract/03-api-gateway-offloading-aggregation-and-resilience.md).
- Status: Core concepts practiced in the gateway demo; Redis-backed distributed rate limiting and caching extend beyond current implementation.
