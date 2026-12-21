import { test } from "node:test";
import assert from "node:assert/strict";
import { oneOnOnePrice } from "./prices.ts";

test("1-on-1 costs NT$1,500 from midnight Jan 1 2027 in Taipei", () => {
  assert.equal(oneOnOnePrice(Date.parse("2026-12-31T23:59:59+08:00")), 1200);
  assert.equal(oneOnOnePrice(Date.parse("2027-01-01T00:00:00+08:00")), 1500);
});
