import assert from "node:assert/strict";
import test from "node:test";

import {
  challengeStatusForAction,
  validateChallengeAction,
  validateNewChallenge,
} from "./challenge-rules.ts";

const base = {
  status: "PENDING" as const,
  inviterId: "inviter-1",
  inviteeId: "invitee-1",
  isActive: true,
};

test("a new challenge requires two distinct active players", () => {
  const result = validateNewChallenge({
    actorId: "a",
    targetId: "b",
    isActive: true,
    targetIsActive: true,
    hasPendingChallenge: false,
  });
  assert.equal(result.ok, true);
});

test("challenging yourself is rejected", () => {
  const result = validateNewChallenge({
    actorId: "a",
    targetId: "a",
    isActive: true,
    targetIsActive: true,
    hasPendingChallenge: false,
  });
  assert.equal(result.ok, false);
});

test("an inactive player cannot send a challenge", () => {
  const result = validateNewChallenge({
    actorId: "a",
    targetId: "b",
    isActive: false,
    targetIsActive: true,
    hasPendingChallenge: false,
  });
  assert.equal(result.ok, false);
});

test("a second pending challenge for the same pair is rejected", () => {
  const result = validateNewChallenge({
    actorId: "a",
    targetId: "b",
    isActive: true,
    targetIsActive: true,
    hasPendingChallenge: true,
  });
  assert.equal(result.ok, false);
});

test("only the invited player may accept or decline", () => {
  const asInviter = validateChallengeAction({
    ...base,
    action: "ACCEPT",
    actorId: "inviter-1",
  });
  assert.equal(asInviter.ok, false);

  const asInvitee = validateChallengeAction({
    ...base,
    action: "DECLINE",
    actorId: "invitee-1",
  });
  assert.equal(asInvitee.ok, true);
});

test("only the inviter may cancel", () => {
  const asInvitee = validateChallengeAction({
    ...base,
    action: "CANCEL",
    actorId: "invitee-1",
  });
  assert.equal(asInvitee.ok, false);

  const asInviter = validateChallengeAction({
    ...base,
    action: "CANCEL",
    actorId: "inviter-1",
  });
  assert.equal(asInviter.ok, true);
});

test("an answered challenge cannot be answered again", () => {
  const result = validateChallengeAction({
    ...base,
    status: "ACCEPTED",
    action: "ACCEPT",
    actorId: "invitee-1",
  });
  assert.equal(result.ok, false);
});

test("an inactive account cannot respond", () => {
  const result = validateChallengeAction({
    ...base,
    isActive: false,
    action: "ACCEPT",
    actorId: "invitee-1",
  });
  assert.equal(result.ok, false);
});

test("actions map to the expected statuses", () => {
  assert.equal(challengeStatusForAction("ACCEPT"), "ACCEPTED");
  assert.equal(challengeStatusForAction("DECLINE"), "DECLINED");
  assert.equal(challengeStatusForAction("CANCEL"), "CANCELLED");
});
