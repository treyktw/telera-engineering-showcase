# Telera Engineering Showcase

Curated engineering extracts from a private trucking operations platform. This
repository is intentionally not a full product: it excludes customer data,
billing, auth, provider clients, deployment config, queues, database schemas, and
private SaaS workflows.

## What is included

- `hos-engine/` - TypeScript hours-of-service normalization, recap, and
  violation computation.
- `routing-engine/` - TypeScript truck-aware route request normalization,
  cache-key stability, policy presets, route issue fingerprinting, and
  route-corridor reconciliation.
- `pdf-extractor-benchmark/` - Python and Rust PDF text extraction paths for
  comparing implementation tradeoffs and runtime speed.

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
