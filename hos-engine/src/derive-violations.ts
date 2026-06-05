import type { HosSnapshot, HosViolation, DutyStatus } from "./types";
import {
  DRIVING_LIMIT_MS,
  DUTY_WINDOW_MS,
  BREAK_REQUIRED_AFTER_MS,
} from "./constants";

export type Segment = { status: DutyStatus; start: number; end: number };

export function deriveViolations(
  snapshot: HosSnapshot,
  segments: Segment[],
  asOf: number,
): HosViolation[] {
  const violations: HosViolation[] = [];

  // 11h driving violation
  if (snapshot.drivingAccumulatedMs > DRIVING_LIMIT_MS) {
    const overageStart = findDrivingOverageStart(segments, DRIVING_LIMIT_MS);
    violations.push({
      rule: "driving_11h",
      severity: "violation",
      startedAt: overageStart ?? asOf,
      message: `Exceeded 11-hour driving limit by ${Math.round((snapshot.drivingAccumulatedMs - DRIVING_LIMIT_MS) / 60000)} minutes`,
    });
  }

  // 14h duty window violation
  if (snapshot.shiftStartedAt !== null) {
    const windowElapsed = asOf - snapshot.shiftStartedAt;
    if (windowElapsed > DUTY_WINDOW_MS) {
      violations.push({
        rule: "duty_window_14h",
        severity: "violation",
        startedAt: snapshot.shiftStartedAt + DUTY_WINDOW_MS,
        message: `Exceeded 14-hour duty window by ${Math.round((windowElapsed - DUTY_WINDOW_MS) / 60000)} minutes`,
      });
    }
  }

  // 30-min break violation (8h cumulative driving without break)
  if (snapshot.breakRequiredInMs !== null && snapshot.breakRequiredInMs <= 0) {
    violations.push({
      rule: "break_30min",
      severity: "violation",
      startedAt:
        findDrivingOverageStart(segments, BREAK_REQUIRED_AFTER_MS) ?? asOf,
      message:
        "Required 30-minute break not taken after 8 hours of cumulative driving",
    });
  }

  // Cycle violation (checked via snapshot)
  if (snapshot.cycleRemainingMs <= 0) {
    violations.push({
      rule: "cycle_limit",
      severity: "violation",
      startedAt: asOf,
      message: "Exceeded cycle hours limit",
    });
  }

  return violations;
}

function findDrivingOverageStart(
  segments: Segment[],
  limitMs: number,
): number | null {
  let accumulated = 0;
  for (const seg of segments) {
    if (seg.status === "driving") {
      const duration = seg.end - seg.start;
      if (accumulated + duration > limitMs) {
        // Overage started within this segment
        return seg.start + (limitMs - accumulated);
      }
      accumulated += duration;
    }
  }
  return null;
}
