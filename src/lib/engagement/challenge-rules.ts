export type ChallengeStatus = "PENDING" | "ACCEPTED" | "DECLINED" | "CANCELLED";

export type ChallengeAction = "ACCEPT" | "DECLINE" | "CANCEL";

export type ChallengeRuleResult = { ok: true } | { ok: false; error: string };

const ACTION_TARGET: Record<ChallengeAction, ChallengeStatus> = {
  ACCEPT: "ACCEPTED",
  DECLINE: "DECLINED",
  CANCEL: "CANCELLED",
};

/**
 * Only the invited player may accept or decline a challenge, and only the
 * inviter may cancel one. A challenge can only move out of the pending state
 * once.
 */
export function validateChallengeAction(input: {
  action: ChallengeAction;
  status: ChallengeStatus;
  actorId: string;
  inviterId: string;
  inviteeId: string;
  isActive: boolean;
}): ChallengeRuleResult {
  if (!input.isActive) {
    return { ok: false, error: "Your account cannot respond to challenges right now." };
  }

  if (input.status !== "PENDING") {
    return { ok: false, error: "This challenge has already been answered." };
  }

  if (input.action === "CANCEL") {
    if (input.actorId !== input.inviterId) {
      return { ok: false, error: "Only the player who sent the challenge can cancel it." };
    }
    return { ok: true };
  }

  if (input.actorId !== input.inviteeId) {
    return { ok: false, error: "Only the challenged player can answer this challenge." };
  }

  return { ok: true };
}

export function challengeStatusForAction(action: ChallengeAction): ChallengeStatus {
  return ACTION_TARGET[action];
}

/**
 * A pending challenge blocks another challenge for the same ordered pair so a
 * player cannot be flooded with duplicate requests.
 */
export function validateNewChallenge(input: {
  actorId: string;
  targetId: string;
  isActive: boolean;
  targetIsActive: boolean;
  hasPendingChallenge: boolean;
}): ChallengeRuleResult {
  if (!input.isActive) {
    return { ok: false, error: "Your account cannot send challenges right now." };
  }

  if (!input.targetIsActive) {
    return { ok: false, error: "That player is not available for challenges." };
  }

  if (input.actorId === input.targetId) {
    return { ok: false, error: "You cannot challenge yourself." };
  }

  if (input.hasPendingChallenge) {
    return { ok: false, error: "There is already a pending challenge between you." };
  }

  return { ok: true };
}
