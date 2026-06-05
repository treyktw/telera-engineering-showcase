import type { DutyStatus, RecapDay } from "./types";

export type Segment = { status: DutyStatus; start: number; end: number };

/**
 * Derive per-day recap from segments. Merges with existing recapDays
 * for days not covered by current segments.
 */
export function deriveRecap(
  segments: Segment[],
  _asOf: number,
  existingRecap: RecapDay[] = [],
): RecapDay[] {
  const dayMap = new Map<string, RecapDay>();

  // Seed from existing recap
  for (const day of existingRecap) {
    dayMap.set(day.date, { ...day });
  }

  // Distribute segments across calendar days (UTC)
  for (const seg of segments) {
    let cursor = seg.start;
    while (cursor < seg.end) {
      const dayStr = new Date(cursor).toISOString().slice(0, 10);
      const dayStartMs = Date.UTC(
        Number.parseInt(dayStr.slice(0, 4)),
        Number.parseInt(dayStr.slice(5, 7)) - 1,
        Number.parseInt(dayStr.slice(8, 10)),
      );
      const dayEnd = dayStartMs + 86_400_000;
      const segEnd = Math.min(seg.end, dayEnd);
      const durationSec = (segEnd - cursor) / 1000;

      if (!dayMap.has(dayStr)) {
        dayMap.set(dayStr, {
          date: dayStr,
          onDutySeconds: 0,
          drivingSeconds: 0,
          offDutySeconds: 0,
          sleeperSeconds: 0,
        });
      }

      const day = dayMap.get(dayStr);
      if (!day) throw Error("Day Not Found"); // Should never happen
      switch (seg.status) {
        case "driving":
          day.drivingSeconds += durationSec;
          break;
        case "on_duty_not_driving":
          day.onDutySeconds += durationSec;
          break;
        case "off_duty":
          day.offDutySeconds += durationSec;
          break;
        case "sleeper_berth":
          day.sleeperSeconds += durationSec;
          break;
      }

      cursor = segEnd;
    }
  }

  return Array.from(dayMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date),
  );
}
