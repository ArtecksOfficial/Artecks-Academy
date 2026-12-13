import { test } from "node:test";
import assert from "node:assert/strict";
import { addedNote, topicsFor, type LessonTopic } from "./lingo.ts";

const t = (subject: string, key: string): LessonTopic => ({ subject, key, name_en: key, name_zh: key, words: [] });

test("topicsFor keeps one subject in order", () => {
  const all = [t("chess", "pieces"), t("ai", "prompts"), t("chess", "fork")];
  assert.deepEqual(topicsFor(all, "chess").map((p) => p.key), ["pieces", "fork"]);
  assert.deepEqual(topicsFor(all, "art"), []);
});

test("addedNote sums typed words and every topic", () => {
  assert.equal(addedNote([{ added: 6, skipped: 0 }, { added: 3, skipped: 2 }], false), "Added 9 words to Lingo, 2 already there.");
  assert.equal(addedNote([{ added: 1, skipped: 0 }], false), "Added 1 word to Lingo.");
  assert.equal(addedNote([{ added: 0, skipped: 6 }], true), "已加入 0 個單字，6 個已存在。");
});
