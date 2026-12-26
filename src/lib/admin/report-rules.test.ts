import assert from "node:assert/strict";
import test from "node:test";

import { checkReportStatusChange, isReportStatus } from "./report-rules.ts";

test("report statuses are restricted to the known set", () => {
  assert.equal(isReportStatus("PENDING"), true);
  assert.equal(isReportStatus("RESOLVED"), true);
  assert.equal(isReportStatus("CLOSED"), false);
  assert.equal(isReportStatus(null), false);
});

test("a report cannot be moved to the status it already has", () => {
  const check = checkReportStatusChange("PENDING", "PENDING", "");
  assert.equal(check.ok, false);
  if (!check.ok) assert.match(check.message, /already has this status/);
});

test("a report can move into review without a reason", () => {
  const check = checkReportStatusChange("PENDING", "UNDER_REVIEW", "");
  assert.equal(check.ok, true);
  if (check.ok) assert.equal(check.closing, false);
});

test("a report cannot be resolved without a reason", () => {
  const check = checkReportStatusChange("UNDER_REVIEW", "RESOLVED", "   ");
  assert.equal(check.ok, false);
  if (!check.ok) assert.match(check.message, /resolution reason/);
});

test("a report can be rejected with a recorded reason", () => {
  const check = checkReportStatusChange("UNDER_REVIEW", "REJECTED", "No violation found.");
  assert.equal(check.ok, true);
  if (check.ok) assert.equal(check.closing, true);
});
