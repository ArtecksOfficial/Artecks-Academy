import assert from "node:assert/strict";
import test from "node:test";
import { timesByDay } from "./lesson-times.ts";

const at = (d: string, h: string) => ({ start: `2026-12-${d}T${h}:00+08:00`, end: `2026-12-${d}T23:00:00+08:00` });

test("open and taken times share a day, in order, and only open ones can be picked", () => {
  const m = timesByDay([at("30", "17:00"), at("26", "09:00")], [at("30", "16:30")]);
  assert.deepEqual([...m.keys()], ["2026-12-26", "2026-12-30"]);
  assert.deepEqual(m.get("2026-12-30")!.map((s) => [s.start.slice(11, 16), s.taken]), [["16:30", true], ["17:00", false]]);
});

test("a day with only chess lessons still shows", () => {
  assert.deepEqual([...timesByDay([], [at("31", "16:30")]).keys()], ["2026-12-31"]);
});

test("days are Taipei days, and an older server without taken times still works", () => {
  assert.deepEqual([...timesByDay([{ start: "2026-12-25T17:00:00Z", end: "2026-12-25T18:00:00Z" }]).keys()], ["2026-12-26"]);
});
