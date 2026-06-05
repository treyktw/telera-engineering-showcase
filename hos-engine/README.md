# HOS Engine

Standalone TypeScript engine for hours-of-service computation.

Included pieces:

- Duty-status event normalization.
- 11-hour drive, 14-hour duty-window, 30-minute break, and cycle calculations.
- Recap derivation.
- Violation derivation.
- Focused Vitest coverage for normal and edge-case timelines.

Run:

```bash
pnpm install
pnpm test
pnpm typecheck
```
