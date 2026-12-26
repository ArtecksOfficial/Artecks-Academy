import { test } from "node:test";
import assert from "node:assert/strict";
import { bioFor, levelLabel, pick, yearsLabel } from "./coach-profile.ts";

test("text falls back to the other language", () => {
  assert.equal(pick("Hi", "嗨", true), "嗨");
  assert.equal(pick("Hi", " ", true), "Hi");
  assert.equal(pick("", "嗨", false), "嗨");
});

test("years only say what is known", () => {
  const y = (start_year: number | null, end_year: number | null, is_current = false) => ({ start_year, end_year, is_current });
  assert.equal(yearsLabel(y(2021, null, true), false), "2021 – now");
  assert.equal(yearsLabel(y(null, null, true), true), "目前");
  assert.equal(yearsLabel(y(2015, 2019), false), "2015 – 2019");
  assert.equal(yearsLabel(y(2019, 2019), false), "2019");
  assert.equal(yearsLabel(y(2020, null), true), "2020 年起");
  assert.equal(yearsLabel(y(null, null), false), "");
});

test("a two-language bio shows the reader's language", () => {
  const both = "Hi, I teach chess at a 補習班.\r\n\r\n我教西洋棋和 AI。";
  assert.equal(bioFor(both, false), "Hi, I teach chess at a 補習班.");
  assert.equal(bioFor(both, true), "我教西洋棋和 AI。");
  assert.equal(bioFor("Only English.\n\nTwo parts.", true), "Only English.\n\nTwo parts.");
  assert.equal(bioFor(undefined, true), "");
});

test("a language without a level shows no level", () => {
  assert.equal(levelLabel("", false), "");
  assert.equal(levelLabel("native", true), "母語");
});
