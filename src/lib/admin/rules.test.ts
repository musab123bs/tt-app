import assert from "node:assert/strict";
import test from "node:test";

import {
  guardAdminTargetAction,
  isAdminAccount,
  isAssignableRole,
} from "./rules.ts";

test("only an active super admin can enter the admin console", () => {
  assert.equal(isAdminAccount({ role: "SUPER_ADMIN", status: "ACTIVE" }), true);
  assert.equal(isAdminAccount({ role: "PLAYER", status: "ACTIVE" }), false);
  assert.equal(isAdminAccount({ role: "ADMIN", status: "ACTIVE" }), false);
  assert.equal(isAdminAccount({ role: "SUPER_ADMIN", status: "SUSPENDED" }), false);
  assert.equal(isAdminAccount({ role: "SUPER_ADMIN", status: "RESTRICTED" }), false);
  assert.equal(isAdminAccount({ role: "SUPER_ADMIN", status: "DELETED" }), false);
  assert.equal(isAdminAccount({ role: "SUPER_ADMIN", status: "ACTIVE", deletedAt: new Date() }), false);
  assert.equal(isAdminAccount(null), false);
  assert.equal(isAdminAccount(undefined), false);
});

test("only known roles can be assigned", () => {
  assert.equal(isAssignableRole("PLAYER"), true);
  assert.equal(isAssignableRole("SUPER_ADMIN"), true);
  assert.equal(isAssignableRole("ROOT"), false);
  assert.equal(isAssignableRole(""), false);
  assert.equal(isAssignableRole(undefined), false);
  assert.equal(isAssignableRole(42), false);
});

test("an admin cannot act on their own account", () => {
  const guard = guardAdminTargetAction("admin-1", { id: "admin-1", role: "PLAYER" }, { action: "suspend" });
  assert.equal(guard.allowed, false);
  if (!guard.allowed) {
    assert.equal(guard.status, 400);
    assert.match(guard.message, /your own account/);
  }
});

test("a super admin target is protected from modification", () => {
  const guard = guardAdminTargetAction("admin-1", { id: "admin-2", role: "SUPER_ADMIN" }, { action: "suspend" });
  assert.equal(guard.allowed, false);
  if (!guard.allowed) {
    assert.equal(guard.status, 403);
  }
});

test("deleted accounts cannot be moderated further", () => {
  const guard = guardAdminTargetAction("admin-1", { id: "admin-2", role: "PLAYER", deletedAt: new Date() }, { action: "delete" });
  assert.equal(guard.allowed, false);
  if (!guard.allowed) {
    assert.equal(guard.status, 400);
  }
});

test("moderating another active account is allowed", () => {
  const guard = guardAdminTargetAction("admin-1", { id: "admin-2", role: "PLAYER", status: "ACTIVE" }, { action: "suspend" });
  assert.equal(guard.allowed, true);
});

test("self actions can be explicitly allowed for non destructive flows", () => {
  const guard = guardAdminTargetAction("admin-1", { id: "admin-1", role: "PLAYER" }, { action: "reactivate", allowSelf: true });
  assert.equal(guard.allowed, true);
});
