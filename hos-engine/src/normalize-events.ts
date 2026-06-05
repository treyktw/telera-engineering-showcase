import type { DutyEvent } from "./types";
import { SOURCE_PRIORITY } from "./constants";

/**
 * Normalize events: filter out superseded edits, sort chronologically,
 * resolve overlaps (later event wins at overlap point).
 */
export function normalizeEvents(events: DutyEvent[]): DutyEvent[] {
  // 1. Build set of superseded event IDs
  const supersededIds = new Set<string>();
  for (const e of events) {
    if (e.editOf) supersededIds.add(e.editOf);
  }

  // 2. Filter out superseded events
  const active = events.filter((e) => !supersededIds.has(e.id));

  // 3. Sort by startedAt, then by source priority (higher wins ties)
  active.sort((a, b) => {
    const timeDiff = a.startedAt - b.startedAt;
    if (timeDiff !== 0) return timeDiff;
    return (SOURCE_PRIORITY[b.source] ?? 0) - (SOURCE_PRIORITY[a.source] ?? 0);
  });

  // 4. Resolve overlaps: if event B starts before event A ends, truncate A at B's start
  const resolved: DutyEvent[] = [];
  for (let i = 0; i < active.length; i++) {
    const current = { ...active[i] };
    const next = active[i + 1];
    if (next && current.endedAt && next.startedAt < current.endedAt) {
      current.endedAt = next.startedAt;
    }
    // Skip zero-duration events after truncation
    if (current.endedAt && current.endedAt <= current.startedAt) continue;
    resolved.push(current);
  }

  return resolved;
}
