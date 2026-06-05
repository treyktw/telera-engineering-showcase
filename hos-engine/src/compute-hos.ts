import type {
  DutyStatus,
  ComputeHosInput,
  ComputeHosResult,
  HosSnapshot,
  HosAlert,
  HosConfig,
} from "./types";
import { normalizeEvents } from "./normalize-events";
import { deriveViolations } from "./derive-violations";
import type { Segment } from "./derive-violations";
import { deriveRecap } from "./derive-recap";
import {
  DRIVING_LIMIT_MS,
  DUTY_WINDOW_MS,
  BREAK_REQUIRED_AFTER_MS,
  BREAK_MINIMUM_MS,
  RESET_MINIMUM_MS,
  CYCLE_60_7_MS,
} from "./constants";

function isOffDutyOrSleeper(status: DutyStatus): boolean {
  return status === "off_duty" || status === "sleeper_berth";
}

function isOnDuty(status: DutyStatus): boolean {
  return status === "driving" || status === "on_duty_not_driving";
}

/**
 * Find consecutive off-duty/sleeper time ending at (and including) a given segment index.
 * Walks backwards through segments.
 */
function findConsecutiveOffDuty(
  segments: Segment[],
  upToIndex: number,
): number {
  let total = 0;
  for (let i = upToIndex; i >= 0; i--) {
    if (isOffDutyOrSleeper(segments[i].status)) {
      total += segments[i].end - segments[i].start;
    } else {
      break;
    }
  }
  return total;
}

export function computeHos(input: ComputeHosInput): ComputeHosResult {
  const { config, asOf, recapDays = [] } = input;
  const events = normalizeEvents(input.events);
  const currentDate = new Date(asOf).toISOString().slice(0, 10);

  // Build time segments from events, filling gaps with off_duty
  const segments: Segment[] = [];

  for (let i = 0; i < events.length; i++) {
    const event = events[i];
    const prevEnd =
      segments.length > 0 ? segments[segments.length - 1].end : null;

    // Fill gap with implicit off_duty
    if (prevEnd !== null && event.startedAt > prevEnd) {
      segments.push({
        status: "off_duty",
        start: prevEnd,
        end: event.startedAt,
      });
    }

    const end = event.endedAt ?? asOf;
    if (end > event.startedAt) {
      segments.push({
        status: event.status,
        start: event.startedAt,
        end: Math.min(end, asOf),
      });
    }
  }

  // If no events, return safe defaults
  if (segments.length === 0) {
    return {
      snapshot: defaultSnapshot(asOf),
      violations: [],
      alerts: [],
      recap: deriveRecap([], asOf, recapDays),
    };
  }

  // Walk segments to compute state
  let shiftStartedAt: number | null = null;
  let lastResetAt: number | null = null;
  let drivingAccumulated = 0;
  let onDutyAccumulated = 0; // driving + on_duty_not_driving
  let drivingSinceBreak = 0; // for 30-min break rule

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const duration = seg.end - seg.start;

    // Check for qualifying reset (10h consecutive off-duty/sleeper)
    if (isOffDutyOrSleeper(seg.status)) {
      const consecutiveOff = findConsecutiveOffDuty(segments, i);
      if (consecutiveOff >= RESET_MINIMUM_MS) {
        // This is a qualifying reset — clear shift accumulators
        shiftStartedAt = null;
        drivingAccumulated = 0;
        onDutyAccumulated = 0;
        drivingSinceBreak = 0;
        lastResetAt = seg.end;
      } else if (consecutiveOff >= BREAK_MINIMUM_MS) {
        // Check for 30-min break (resets driving-since-break counter)
        drivingSinceBreak = 0;
      }
      continue;
    }

    // On-duty or driving
    if (shiftStartedAt === null) {
      shiftStartedAt = seg.start;
    }

    if (seg.status === "driving") {
      drivingAccumulated += duration;
      drivingSinceBreak += duration;
    }

    if (isOnDuty(seg.status)) {
      onDutyAccumulated += duration;
    }
  }

  // Determine current status from last segment
  const lastSeg = segments[segments.length - 1];
  const currentStatus = lastSeg.status;
  const currentStatusSince = lastSeg.start;

  // Calculate remaining clocks
  const drivingRemainingMs = Math.max(0, DRIVING_LIMIT_MS - drivingAccumulated);
  const dutyWindowElapsed = shiftStartedAt !== null ? asOf - shiftStartedAt : 0;
  const dutyWindowRemainingMs = Math.max(0, DUTY_WINDOW_MS - dutyWindowElapsed);

  // Break required calculation
  let breakRequiredInMs: number | null = null;
  if (drivingSinceBreak > 0) {
    const remaining = BREAK_REQUIRED_AFTER_MS - drivingSinceBreak;
    breakRequiredInMs = remaining > 0 ? remaining : 0;
  }

  // Cycle remaining from recap days
  const { cycleLimitMs, cycleDays } = getCycleLimits(config.cycleRule);
  const cycleOnDutyMs =
    computeCycleOnDuty(recapDays, cycleDays, asOf, currentDate) +
    computeCurrentDayOnDuty(segments, asOf, currentDate);
  const cycleRemainingMs = Math.max(0, cycleLimitMs - cycleOnDutyMs);

  const snapshot: HosSnapshot = {
    hosVersion: "v1",
    currentStatus,
    currentStatusSince,
    drivingRemainingMs,
    dutyWindowRemainingMs,
    breakRequiredInMs,
    cycleRemainingMs,
    shiftStartedAt,
    onDutyAccumulatedMs: onDutyAccumulated,
    drivingAccumulatedMs: drivingAccumulated,
    lastResetAt,
  };

  const violations = deriveViolations(snapshot, segments, asOf);
  const alerts = deriveAlerts(snapshot, config);
  const recap = deriveRecap(segments, asOf, recapDays);

  return { snapshot, violations, alerts, recap };
}

function defaultSnapshot(asOf: number): HosSnapshot {
  return {
    hosVersion: "v1",
    currentStatus: "off_duty",
    currentStatusSince: asOf,
    drivingRemainingMs: DRIVING_LIMIT_MS,
    dutyWindowRemainingMs: DUTY_WINDOW_MS,
    breakRequiredInMs: null,
    cycleRemainingMs: CYCLE_60_7_MS, // default
    shiftStartedAt: null,
    onDutyAccumulatedMs: 0,
    drivingAccumulatedMs: 0,
    lastResetAt: null,
  };
}

function getCycleLimits(rule: string): {
  cycleLimitMs: number;
  cycleDays: number;
} {
  if (rule === "70_8") return { cycleLimitMs: 70 * 3_600_000, cycleDays: 8 };
  return { cycleLimitMs: 60 * 3_600_000, cycleDays: 7 };
}

function computeCycleOnDuty(
  recapDays: Array<{
    date: string;
    onDutySeconds: number;
    drivingSeconds: number;
  }>,
  cycleDays: number,
  asOf: number,
  currentDate: string,
): number {
  // Sum on-duty time from recap days within the cycle window
  const cutoffDate = new Date(asOf);
  cutoffDate.setUTCDate(cutoffDate.getUTCDate() - cycleDays);
  const cutoff = cutoffDate.toISOString().slice(0, 10);

  let totalMs = 0;
  for (const day of recapDays) {
    // Current day is derived from the live event segments to avoid
    // double-counting partially materialized recap rows.
    if (day.date > cutoff && day.date < currentDate) {
      totalMs += (day.onDutySeconds + day.drivingSeconds) * 1000;
    }
  }
  return totalMs;
}

function computeCurrentDayOnDuty(
  segments: Segment[],
  asOf: number,
  currentDate: string,
): number {
  const currentDayStart = new Date(`${currentDate}T00:00:00.000Z`).getTime();
  let totalMs = 0;

  for (const segment of segments) {
    if (!isOnDuty(segment.status)) {
      continue;
    }
    const start = Math.max(segment.start, currentDayStart);
    const end = Math.min(segment.end, asOf);
    if (end > start) {
      totalMs += end - start;
    }
  }

  return totalMs;
}

function deriveAlerts(snapshot: HosSnapshot, config: HosConfig): HosAlert[] {
  const alerts: HosAlert[] = [];
  const leadMs = config.reminderLeadSeconds * 1000;

  if (
    snapshot.drivingRemainingMs > 0 &&
    snapshot.drivingRemainingMs <= leadMs
  ) {
    alerts.push({
      type: "approaching_limit",
      rule: "driving_11h",
      remainingMs: snapshot.drivingRemainingMs,
      message: `Driving limit approaching: ${Math.round(snapshot.drivingRemainingMs / 60000)} minutes remaining`,
    });
  }

  if (
    snapshot.dutyWindowRemainingMs > 0 &&
    snapshot.dutyWindowRemainingMs <= leadMs
  ) {
    alerts.push({
      type: "approaching_limit",
      rule: "duty_window_14h",
      remainingMs: snapshot.dutyWindowRemainingMs,
      message: `Duty window approaching: ${Math.round(snapshot.dutyWindowRemainingMs / 60000)} minutes remaining`,
    });
  }

  if (
    snapshot.breakRequiredInMs !== null &&
    snapshot.breakRequiredInMs > 0 &&
    snapshot.breakRequiredInMs <= leadMs
  ) {
    alerts.push({
      type: "approaching_limit",
      rule: "break_30min",
      remainingMs: snapshot.breakRequiredInMs,
      message: `Break required in ${Math.round(snapshot.breakRequiredInMs / 60000)} minutes`,
    });
  }

  if (snapshot.cycleRemainingMs > 0 && snapshot.cycleRemainingMs <= leadMs) {
    alerts.push({
      type: "approaching_limit",
      rule: "cycle_limit",
      remainingMs: snapshot.cycleRemainingMs,
      message: `Cycle limit approaching: ${Math.round(snapshot.cycleRemainingMs / 60000)} minutes remaining`,
    });
  }

  return alerts;
}
