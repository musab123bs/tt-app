import assert from "node:assert/strict";
import test from "node:test";

import { validateFollowRequest, validateUnfollowRequest } from "./follow-rules.ts";

const active = { id: "player-1", status: "ACTIVE", deletedAt: null };

test("an active player may follow another active player", () => {
  const result = validateFollowRequest(active, { ...active, id: "player-2" }, false);
  assert.equal(result.ok, true);
});

test("self follow is rejected", () => {
  const result = validateFollowRequest(active, active, false);
  assert.equal(result.ok, false);
});

test("duplicate follows are rejected", () => {
  const result = validateFollowRequest(active, { ...active, id: "player-2" }, true);
  assert.equal(result.ok, false);
});

test("suspended, restricted and deleted accounts cannot follow", () => {
  for (const status of ["SUSPENDED", "RESTRICTED", "DELETED"]) {
    const result = validateFollowRequest({ ...active, status }, { ...active, id: "player-2" }, false);
    assert.equal(result.ok, false, `expected ${status} to be blocked`);
  }
});

test("deleted accounts cannot be followed", () => {
  const result = validateFollowRequest(active, { ...active, id: "player-2", deletedAt: new Date() }, false);
  assert.equal(result.ok, false);
});

test("unfollow requires an existing follow", () => {
  const result = validateUnfollowRequest(active, { ...active, id: "player-2" }, false);
  assert.equal(result.ok, false);
});

test("unfollow succeeds for an existing follow", () => {
  const result = validateUnfollowRequest(active, { ...active, id: "player-2" }, true);
  assert.equal(result.ok, true);
});
