import assert from "node:assert/strict";
import test from "node:test";
import { escapeRegex, parseDateRange } from "../services/eventDiscovery.js";

test("event search terms are treated as literal text", () => {
  const expression = new RegExp(escapeRegex("art (club)+"));
  assert.equal(expression.test("art (club)+"), true);
  assert.equal(expression.test("art clubbb"), false);
});

test("event date filters include the full end date", () => {
  assert.deepEqual(parseDateRange("2026-03-04", "2026-03-06"), {
    $gte: new Date("2026-03-04T00:00:00.000Z"),
    $lt: new Date("2026-03-07T00:00:00.000Z"),
  });
});

test("event date filters reject invalid or reversed dates", () => {
  assert.throws(() => parseDateRange("2026-02-30", undefined), /invalid/);
  assert.throws(() => parseDateRange("2026-03-07", "2026-03-06"), /must not be after/);
});
