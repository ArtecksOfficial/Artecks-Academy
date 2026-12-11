import { test } from "node:test";
import assert from "node:assert/strict";
import { statLines, MIN_LESSONS_SHOWN } from "./coach-stats.ts";

const base = { teaching_since: "2026-12", from_price_twd: 1200 };

test("small lesson and student counts stay hidden, 'since' still shows", () => {
  const lines = statLines({ ...base, lessons_taught: 3, students_taught: 4 }, false);
  assert.deepEqual(lines, ["Teaching on Artecks since Dec 2026"]);
});

test("counts show from the threshold", () => {
  const lines = statLines({ ...base, lessons_taught: MIN_LESSONS_SHOWN, students_taught: 6 }, false);
  assert.deepEqual(lines, [
    `${MIN_LESSONS_SHOWN} lessons taught on Artecks`, "6 students taught", "Teaching on Artecks since Dec 2026",
  ]);
});
