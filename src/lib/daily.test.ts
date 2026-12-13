import { test } from "node:test";
import assert from "node:assert/strict";
import { colorAt, targets, tryMove, type DailyPuzzle } from "./daily.ts";

const mate1: DailyPuzzle = {
  id: "b1-2", fen: "6k1/5ppp/8/8/4P3/P6Q/3P4/4K3 w - - 0 1", to_move: "white", theme: "mate1", topic: "mates",
  solution: ["h3c8"], hint_en: "", hint_zh: "",
};
const fork: DailyPuzzle = {
  id: "b1-3", fen: "8/p7/4p3/2N5/2Pr1P2/8/5P2/k6K w - - 0 1", to_move: "white", theme: "fork", topic: "fork",
  solution: ["c5b3", "a1b2", "b3d4"], hint_en: "", hint_zh: "",
};

test("mate in one: the answer solves it, a wrong move resets, an illegal move is refused", () => {
  assert.equal(tryMove(mate1, 0, mate1.fen, "h3", "c8").kind, "solved");
  const wrong = tryMove(mate1, 0, mate1.fen, "h3", "h4");
  assert.equal(wrong.kind, "wrong");
  assert.equal(tryMove(mate1, 0, mate1.fen, "h3", "a1").kind, "illegal");
});

test("fork: right move gets the reply, then the capture solves it", () => {
  const r = tryMove(fork, 0, fork.fen, "c5", "b3");
  assert.equal(r.kind, "reply");
  if (r.kind !== "reply") return;
  assert.equal(r.reply, "a1b2");
  assert.equal(colorAt(r.afterReply, "b2"), "b");
  assert.equal(tryMove(fork, r.ply, r.afterReply, "b3", "d4").kind, "solved");
  assert.equal(tryMove(fork, r.ply, r.afterReply, "b3", "c1").kind, "wrong");
});

test("targets lists where a piece can go", () => {
  assert.ok(targets(mate1.fen, "h3").includes("c8"));
  assert.deepEqual(targets(mate1.fen, "e5"), []);
});

test("stepFor resumes where the child left off", async () => {
  const { stepFor } = await import("./daily.ts");
  const t = (p: Partial<{ started: boolean; words_goal: number; words_done: number; puzzles_done: number; completed: boolean }>) =>
    stepFor({ puzzles: [mate1, fork, mate1], progress: { started: true, words_goal: 5, words_done: 0, puzzles_done: 0, completed: false, ...p } });
  assert.equal(t({ started: false }), "start");
  assert.equal(t({ words_done: 3 }), "words");          // reopened mid-way: 2 words still to do
  assert.equal(t({ words_done: 5 }), "puzzles");
  assert.equal(t({ words_done: 5, puzzles_done: 2 }), "puzzles");
  assert.equal(t({ words_goal: 0 }), "puzzles");         // no words due today
  assert.equal(t({ completed: true, words_done: 2 }), "done");
});
