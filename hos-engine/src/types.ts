export type DutyStatus =
  | "off_duty"
  | "sleeper_berth"
  | "driving"
  | "on_duty_not_driving";

export type CycleRule = "60_7" | "70_8";

export type EventSource = "driver" | "auto" | "admin_edit";

export type ViolationSeverity = "warning" | "violation";

export type AlertType = "approaching_limit";

export type DutyEvent = {
  id: string;
  driverId: string;
  status: DutyStatus;
  startedAt: number; // epoch ms
  endedAt?: number;
  location?: { lat: number; lng: number; label?: string };
  source: EventSource;
  editOf?: string; // ID of superseded event
};

export type HosConfig = {
  cycleRule: CycleRule;
  reminderLeadSeconds: number; // seconds before limit to fire alerts
};

export type RecapDay = {
  date: string; // YYYY-MM-DD
  onDutySeconds: number;
  drivingSeconds: number;
  offDutySeconds: number;
  sleeperSeconds: number;
};

export type HosSnapshot = {
  hosVersion: "v1";
  currentStatus: DutyStatus;
  currentStatusSince: number;
  drivingRemainingMs: number;
  dutyWindowRemainingMs: number;
  breakRequiredInMs: number | null; // null if break not yet required
  cycleRemainingMs: number;
  shiftStartedAt: number | null;
  onDutyAccumulatedMs: number;
  drivingAccumulatedMs: number;
  lastResetAt: number | null;
};

export type HosViolation = {
  rule: string;
  severity: ViolationSeverity;
  startedAt: number;
  message: string;
};

export type HosAlert = {
  type: AlertType;
  rule: string;
  remainingMs: number;
  message: string;
};

export type ComputeHosInput = {
  events: DutyEvent[];
  config: HosConfig;
  asOf: number; // epoch ms
  recapDays?: RecapDay[];
};

export type ComputeHosResult = {
  snapshot: HosSnapshot;
  violations: HosViolation[];
  alerts: HosAlert[];
  recap: RecapDay[];
};
