export const MATCH_FORMATS = [3, 5, 7] as const;

export type MatchFormat = (typeof MATCH_FORMATS)[number];

/** Matches scheduled more than this far in the future are rejected. */
export const MAX_SCHEDULE_DAYS_AHEAD = 365;

/**
 * Matches cannot be scheduled further in the past than this grace window.
 * A small grace keeps the flow usable when a player is logging the match
 * they just finished, while still blocking accidental stale dates.
 */
export const MAX_SCHEDULE_MINUTES_IN_PAST = 60;

export type MatchCreationInput = {
  actorId: string;
  opponentId: string;
  matchType?: "SINGLES" | "DOUBLES";
  partnerId?: string | null;
  opponentPartnerId?: string | null;
  bestOf: number;
  scheduledAt: string;
};

export type MatchCreationCheck = { ok: true } | { ok: false; error: string };

export function isMatchFormat(value: unknown): value is MatchFormat {
  return typeof value === "number" && (MATCH_FORMATS as readonly number[]).includes(value);
}

export function requiredGamesForBestOf(bestOf: number): number {
  return Math.floor(bestOf / 2) + 1;
}

/**
 * Validates a match creation request without touching the database. Every
 * rule here is enforced on the server so a crafted request cannot bypass it.
 */
export function validateMatchCreation(
  input: MatchCreationInput,
  now: Date = new Date(),
): MatchCreationCheck {
  if (!input.actorId || !input.opponentId) {
    return { ok: false, error: "Choose an opponent to continue." };
  }

  if (input.actorId === input.opponentId) {
    return { ok: false, error: "You cannot create a match against yourself." };
  }

  const matchType = input.matchType ?? "SINGLES";

  if (matchType === "DOUBLES") {
    const partnerId = input.partnerId?.trim() ?? "";
    const opponentPartnerId = input.opponentPartnerId?.trim() ?? "";

    if (!partnerId || !opponentPartnerId) {
      return { ok: false, error: "Choose a partner and an opposing player for this doubles match." };
    }

    const players = [input.actorId, partnerId, input.opponentId, opponentPartnerId];
    if (new Set(players).size !== players.length) {
      return { ok: false, error: "Every player in a doubles match must be different." };
    }
  }

  if (!isMatchFormat(input.bestOf)) {
    return { ok: false, error: "Choose a valid match format." };
  }

  const scheduledAt = new Date(input.scheduledAt);
  if (Number.isNaN(scheduledAt.getTime())) {
    return { ok: false, error: "Choose a valid match date and time." };
  }

  const minutesInPast = (now.getTime() - scheduledAt.getTime()) / 60_000;
  if (minutesInPast > MAX_SCHEDULE_MINUTES_IN_PAST) {
    return { ok: false, error: "The match date and time cannot be in the past." };
  }

  const daysAhead = (scheduledAt.getTime() - now.getTime()) / 86_400_000;
  if (daysAhead > MAX_SCHEDULE_DAYS_AHEAD) {
    return { ok: false, error: "The match date and time cannot be more than a year ahead." };
  }

  return { ok: true };
}
