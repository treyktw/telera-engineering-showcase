# HOS Engine

Standalone TypeScript engine for hours-of-service computation.

Included pieces:

- Duty-status event normalization, including 49 CFR 395 Appendix A record
  status: only `active` records count, so a carrier-proposed edit
  (`inactive_change_requested`) cannot change a driver's hours until the driver
  accepts it.
- 11-hour drive, 14-hour duty-window, 30-minute break (on-duty-not-driving
  counts as the break), 60/7 and 70/8 cycle, and 34-hour restart calculations.
- Sleeper-berth split (7/3 and 8/2 pairings), the adverse-driving extension,
  the 150-air-mile short-haul break exemption, and the 16-hour short-haul
  window, each applied only when the caller asserts the qualifying facts.
- Cross-clamped display clocks: `drivingRemainingMs` never shows more drive
  time than the duty window or cycle allows; `drivingLimitRemainingMs` keeps
  the raw 11-hour clock so callers can tell which limit is actually binding.
- Home-terminal time zones (`time-zone.ts`): log days, recap distribution, and
  cycle windows use the driver's IANA home-terminal zone instead of UTC, with
  DST-correct local midnights (a spring-forward day is 23 hours, not 24).
- Route HOS projection (`project-route-hos.ts`): walks a planned route's
  per-section drive times against the driver's remaining clocks and inserts
  30-minute breaks, optional fuel stops, and 10-hour overnight resets at
  section boundaries. Returns a legality verdict (`legal` / `warning` /
  `illegal`) and an HOS-aware ETA. It is an estimate for planning, not a
  certification; `computeHos` stays the authority for actual duty state.
- Recap derivation and violation derivation.

## Example

```ts
import { computeHos, projectHosAlongRoute } from "./src";

const { snapshot } = computeHos({
  events,
  recapDays: [],
  config: { cycleRule: "70_8", reminderLeadSeconds: 1800, homeTerminalTimezone: "America/Chicago" },
  asOf: Date.now(),
});

const plan = projectHosAlongRoute({
  drivingRemainingSeconds: snapshot.drivingRemainingMs / 1000,
  dutyWindowRemainingSeconds: snapshot.dutyWindowRemainingMs / 1000,
  breakRequiredInSeconds: snapshot.breakRequiredInMs === null ? null : snapshot.breakRequiredInMs / 1000,
  cycleRemainingSeconds: snapshot.cycleRemainingMs / 1000,
  sectionDurationsSeconds: [3 * 3600, 4 * 3600, 5 * 3600],
});
// plan.insertions -> [{ type: "break", ... }, { type: "overnight", ... }]
```

## Tests

72 Vitest tests across 6 files:

- `compute-hos.test.ts`, `edge-cases.test.ts`: core clocks, boundaries, and
  malformed or overlapping timelines.
- `fmcsa-scenarios.test.ts` with `tests/fixtures/fmcsa-property-carrying.ts`:
  property-carrying scenarios for 49 CFR 395.3 and the 395.1 exceptions (split
  sleeper, 34-hour restart, adverse driving, short haul, 16-hour window),
  written as synthetic timeline facts rather than implementation-specific
  unit cases.
- `time-zone.test.ts`: home-terminal day boundaries, DST transitions, and
  recap distribution.
- `record-status.test.ts`: Appendix A record status and edit acceptance.
- `project-route-hos.test.ts`: break, fuel, and overnight insertion along a
  route and the legality verdicts.

The production package also has a fixture-parity test against a sibling Rust
port of this engine. That crate is not part of this repository, so the test
was left out here.

Run:

```bash
pnpm install
pnpm test
pnpm typecheck
```
