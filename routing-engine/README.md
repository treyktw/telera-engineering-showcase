# Routing Engine Extract

Standalone TypeScript domain logic from a truck-routing service.

Included pieces:

- Truck profile normalization and stable hashing.
- Routing policy presets.
- Route request validation and normalization (now including restricted-bridge
  and restricted-road avoidance preferences).
- Route cache-key bucketing.
- Facility/route issue fingerprinting.
- HERE-vs-Google corridor reconciliation logic.
- HERE notice-code classification (`here-notice-codes.ts`): maps HERE Routing
  v8's stable notice `code`s (`heightRestriction`, `violatedVehicleRestriction`,
  ...) to notice kinds, stripping the `violated` prefix and flagging it so
  severity can escalate. Keying off the code instead of scanning free text
  matters: a low-bridge notice whose text never says "height" used to fall
  through to advisory and could let a critical truck route pass. The text
  heuristic remains only as a fallback for unmapped codes.
- HERE section-signal normalization (`here-notices.ts`): notices, span
  notices, no-through restrictions, routing zones, and truck road types become
  one deduped, severity-sorted notice list per candidate. Pulled out of the
  provider client so it is testable without HTTP.
- Crowdsourced hazard scoring (`hazard-scoring.ts`, `geo.ts`): driver-reported
  issues (low bridge, no-truck road, bad dock approach, ...) within 80 m of a
  candidate's decoded geometry become `crowdsourced_hazard` notices. By design
  they can only `warn` or be `advisory`, never `critical`: crowd reports
  downrank a candidate but never block a route the way an authoritative HERE
  restriction does.
- Candidate evaluation and ranking (`candidate-ranking.ts`): any critical
  notice rejects a candidate; eligible candidates are ordered by critical,
  warning, then advisory counts, then duration, distance, and provider order.
  Also computes the padded bounding box used to look up nearby reported issues.

Excluded pieces:

- Provider HTTP clients (request building, API keys, fetch, error mapping).
- The route service's cache, persistence, request dedupe, and issue-store
  lookup; only its pure ranking and hazard-merge decisions are included.
- Auth and service HTTP routes.
- Queueing and deployment config.
- Private operational rules outside the routing domain.

## Tests

36 Vitest tests across 10 files, covering cache keys, presets, truck
profiles, issue fingerprints, corridor reconciliation, notice-code
classification, HERE signal normalization, geometry helpers, hazard scoring,
and candidate ranking (safe alternative beats a critically restricted primary,
all-critical rejects everything, a crowd hazard downranks without blocking).

Run:

```bash
pnpm install
pnpm test
pnpm typecheck
```
