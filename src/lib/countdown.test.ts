import test from "node:test";
import assert from "node:assert/strict";
import { dayLabel, lastDay, timeLeft } from "./countdown.ts";

const END = "2027-01-11T00:00:00+08:00";

test("counts down to midnight in Taiwan", () => {
  assert.deepEqual(timeLeft(END, Date.parse("2027-01-08T21:58:57+08:00")), { days: 2, hours: 2, minutes: 1, seconds: 3 });
  assert.deepEqual(timeLeft(END, Date.parse("2027-01-10T23:59:59+08:00")), { days: 0, hours: 0, minutes: 0, seconds: 1 });
});

test("nothing is left at the deadline, after it, or without a real date", () => {
  assert.equal(timeLeft(END, Date.parse(END)), null);
  assert.equal(timeLeft(END, Date.parse(END) + 5000), null);
  assert.equal(timeLeft("soon", 0), null);
});

test("shows the last day to claim, not the day after", () => {
  assert.equal(lastDay(END, false), "January 10");
  assert.equal(lastDay(END, true), "1/10（日）");
  assert.equal(dayLabel(new Date("2027-01-25T00:00:00+08:00"), true), "1/25（一）");
});
