/**
 * Pure rules for report moderation. Kept free of I/O so the status workflow
 * can be unit tested directly.
 */

export const REPORT_STATUSES = ["PENDING", "UNDER_REVIEW", "RESOLVED", "REJECTED"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const REPORT_CATEGORIES = [
  "INCORRECT_MATCH_RESULT",
  "SUSPICIOUS_MATCH_ACTIVITY",
  "INAPPROPRIATE_PROFILE",
  "TOURNAMENT_DISPUTE",
  "OTHER",
] as const;
export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

export const REPORT_TARGET_TYPES = ["MATCH", "PLAYER", "TOURNAMENT", "PLATFORM"] as const;
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

export function isReportStatus(value: unknown): value is ReportStatus {
  return typeof value === "string" && (REPORT_STATUSES as readonly string[]).includes(value);
}

export type ReportStatusCheck =
  | { ok: true; closing: boolean }
  | { ok: false; message: string };

/**
 * Validates a report status transition. A report must actually change status
 * and a closed report always needs a recorded resolution reason.
 */
export function checkReportStatusChange(
  currentStatus: ReportStatus,
  nextStatus: ReportStatus,
  reason: string,
): ReportStatusCheck {
  if (currentStatus === nextStatus) {
    return { ok: false, message: "The report already has this status." };
  }

  const closing = nextStatus === "RESOLVED" || nextStatus === "REJECTED";
  if (closing && !reason.trim()) {
    return { ok: false, message: "Record a resolution reason before closing this report." };
  }

  return { ok: true, closing };
}
