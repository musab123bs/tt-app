import assert from "node:assert/strict";
import test from "node:test";

import { checkRestriction, evaluateRestriction } from "./moderation-rules.ts";

test("an active account has no restrictions", () => {
  const restriction = evaluateRestriction({ status: "ACTIVE" });
  assert.equal(restriction.status, "ACTIVE");
  assert.equal(restriction.restricted, false);
  assert.deepEqual(checkRestriction(restriction, "Creating a match"), { allowed: true });
});

test("a suspended account is blocked from protected activities", () => {
  const until = new Date("2099-12-01T00:00:00.000Z");
  const restriction = evaluateRestriction({ status: "SUSPENDED", suspendedUntil: until, suspensionReason: "Rule violation" });

  assert.equal(restriction.status, "SUSPENDED");
  assert.equal(restriction.restricted, false);

  const check = checkRestriction(restriction, "Creating a match");
  assert.equal(check.allowed, false);
  assert.match(check.reason ?? "", /suspended/);
  assert.match(check.reason ?? "", /Creating a match/);
});

test("a restricted account is blocked from protected activities", () => {
  const restriction = evaluateRestriction({ status: "RESTRICTED" });
  assert.equal(restriction.restricted, true);

  const check = checkRestriction(restriction, "Registering for a tournament");
  assert.equal(check.allowed, false);
  assert.match(check.reason ?? "", /restricted/);
});

test("an expired suspension no longer blocks the account", () => {
  const past = new Date("2020-01-01T00:00:00.000Z");
  const restriction = evaluateRestriction({ status: "SUSPENDED", suspendedUntil: past });

  assert.equal(restriction.status, "ACTIVE");
  assert.equal(restriction.suspendedUntil, null);
  assert.equal(checkRestriction(restriction, "Creating a match").allowed, true);
});

test("a deleted account is always blocked", () => {
  const restriction = evaluateRestriction({ status: "DELETED", deletedAt: new Date() });
  const check = checkRestriction(restriction, "Creating a match");
  assert.equal(check.allowed, false);
  assert.match(check.reason ?? "", /deleted/);
});

test("a missing account is blocked", () => {
  const check = checkRestriction(null, "Creating a match");
  assert.equal(check.allowed, false);
  assert.match(check.reason ?? "", /not found/);
});
