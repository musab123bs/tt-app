export type FollowActor = {
  id: string;
  status: string;
  deletedAt?: Date | null;
};

export type FollowTarget = {
  id: string;
  status: string;
  deletedAt?: Date | null;
};

export type FollowRuleResult = { ok: true } | { ok: false; error: string };

const ACTIVE = "ACTIVE";

function isActive(account: { status: string; deletedAt?: Date | null }) {
  return account.status === ACTIVE && !account.deletedAt;
}

export function validateFollowRequest(
  follower: FollowActor,
  target: FollowTarget,
  existingFollow: boolean,
): FollowRuleResult {
  if (!isActive(follower)) {
    return { ok: false, error: "Your account cannot follow players right now." };
  }

  if (!isActive(target)) {
    return { ok: false, error: "That player is not available for follow requests." };
  }

  if (follower.id === target.id) {
    return { ok: false, error: "You cannot follow yourself." };
  }

  if (existingFollow) {
    return { ok: false, error: "You already follow this player." };
  }

  return { ok: true };
}

export function validateUnfollowRequest(
  follower: FollowActor,
  target: FollowTarget,
  existingFollow: boolean,
): FollowRuleResult {
  if (follower.id === target.id) {
    return { ok: false, error: "You cannot follow yourself." };
  }

  if (!existingFollow) {
    return { ok: false, error: "You do not follow this player." };
  }

  return { ok: true };
}
