import assert from "node:assert/strict";
import test from "node:test";

import { formatDateInput, normalizeDateInput } from "./date-input.ts";

test("a stored date formats as the value a date input expects", () => {
  assert.equal(formatDateInput(new Date("1995-07-20T00:00:00.000Z")), "1995-07-20");
});

test("a missing or invalid date formats as null", () => {
  assert.equal(formatDateInput(null), null);
  assert.equal(formatDateInput(undefined), null);
  assert.equal(formatDateInput("not-a-date"), null);
});

test("an ISO timestamp is trimmed to the calendar day", () => {
  assert.equal(formatDateInput("1995-07-20T00:00:00.000Z"), "1995-07-20");
});

test("normalising keeps a plain date unchanged so the day never shifts", () => {
  assert.equal(normalizeDateInput("1995-07-20"), "1995-07-20");
});

test("normalising converts an ISO timestamp to a plain date", () => {
  assert.equal(normalizeDateInput("1995-07-20T00:00:00.000Z"), "1995-07-20");
});

test("normalising empty values returns null", () => {
  assert.equal(normalizeDateInput(null), null);
  assert.equal(normalizeDateInput(""), null);
  assert.equal(normalizeDateInput("   "), null);
});
