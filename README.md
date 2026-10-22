# Telera Engineering Showcase

Curated engineering extracts from a private trucking operations platform. This
repository is intentionally not a full product: it excludes customer data,
billing, auth, provider clients, deployment config, queues, database schemas, and
private SaaS workflows.

## What is included

- `hos-engine/` - TypeScript hours-of-service normalization, recap, and
  violation computation, with home-terminal time zones, sleeper-berth split
  and short-haul exceptions, and route HOS projection (where breaks and
  overnight resets fall along a planned route). 72 tests.
- `routing-engine/` - TypeScript truck-aware route request normalization,
  cache-key stability, policy presets, route issue fingerprinting,
  route-corridor reconciliation, HERE notice-code classification,
  crowdsourced hazard scoring against candidate geometry, and candidate
  ranking. 36 tests.
- `pdf-extractor-benchmark/` - Python and Rust PDF text extraction paths for
  comparing implementation tradeoffs and runtime speed.

## Recent updates

Synced from the production source in October 2026:

- **Route HOS projection**: `projectHosAlongRoute` inserts 30-minute breaks,
  optional fuel stops, and 10-hour resets at route section boundaries and
  returns a legality verdict and an HOS-aware ETA.
- **Home-terminal time zones**: log days, recaps, and cycle windows follow the
  driver's IANA zone, DST included.
- **FMCSA scenario fixtures**: synthetic property-carrying timelines for 49
  CFR 395.3 and the 395.1 exceptions, plus Appendix A record-status handling.
- **Hazard scoring**: driver-reported issues near a candidate route's
  geometry downrank it without ever blocking it.
- **Notice codes**: HERE notices are classified by their stable code, with the
  text heuristic only as a fallback.

## Quick Start

```bash
pnpm install
pnpm test
pnpm typecheck
```

For the PDF benchmark, add a sanitized local fixture:

```bash
cp /path/to/safe-sample.pdf pdf-extractor-benchmark/fixtures/sample.pdf
pnpm bench:pdf
```

The Rust extractor requires PDFium at runtime. Set `PDFIUM_DYNAMIC_LIB_PATH` if
PDFium is not discoverable on your system.

## Publication Safety

Before publishing publicly:

```bash
rg -n "secret|token|password|api[_-]?key|customer|email|phone|convex|stripe|aws|s3|database|redis|rabbitmq" .
gitleaks detect --no-git
```

Use only synthetic or explicitly approved PDF fixtures.
