# Routing Engine Extract

Standalone TypeScript domain logic from a truck-routing service.

Included pieces:

- Truck profile normalization and stable hashing.
- Routing policy presets.
- Route request validation and normalization.
- Route cache-key bucketing.
- Facility/route issue fingerprinting.
- HERE-vs-Google corridor reconciliation logic.

Excluded pieces:

- Provider clients.
- Auth and service HTTP routes.
- Persistence, queueing, and deployment config.
- Private operational rules outside the routing domain.

Run:

```bash
pnpm install
pnpm test
pnpm typecheck
```
