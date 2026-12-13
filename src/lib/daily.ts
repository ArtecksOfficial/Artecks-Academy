// "Today's 10 minutes" (Lingo Daily): types and the puzzle checker for /today.
// Backend: /api/lingo/students/<id>/today/ (apps/lingo/daily.py).
import { Chess } from "chess.js";
import type { LingoWord } from "./lingo.ts";

export interface DailyPuzzle {
  id: string;
  fen: string;
  to_move: "white" | "black";
  theme: "mate1" | "mate2" | "hanging" | "fork" | "skewer";
  topic: string;
  solution: string[]; // UCI, the kid's move first, then the reply, then the kid's next move…
  hint_en: string;
  hint_zh: string;
}

export interface DailyStreak { current: number; longest: number; grace_days: number; grace_days_used: number; done_today: boolean }

export interface Today {
  student: { id: number; name: string };
  day: string;
  day_number: number;
  track: "beginner" | "early_intermediate";
  words: LingoWord[];
  puzzles: DailyPuzzle[];
  progress: { started: boolean; words_goal: number; words_done: number; puzzles_done: number; completed: boolean };
  streak: DailyStreak;
  goal: { words: number; puzzles: number };
}

export type Step = "start" | "words" | "puzzles" | "done";

/** Where a child picks up: Start, then words left, then puzzles left, then done. Reopening resumes here. */
export function stepFor(t: Pick<Today, "progress" | "puzzles">): Step {
  const p = t.progress;
  if (!p.started) return "start";
  if (p.completed) return "done";
  if (p.words_done < p.words_goal) return "words";
  if (p.puzzles_done < t.puzzles.length) return "puzzles";
  return "done";
}

export type MoveResult =
  | { kind: "illegal" }
  | { kind: "wrong"; fen: string }                    // legal but not the answer: board goes back
  | { kind: "reply"; fen: string; reply: string; afterReply: string; ply: number } // right; the other side answers
  | { kind: "solved"; fen: string };

const isMate = (t: DailyPuzzle["theme"]) => t === "mate1" || t === "mate2";

/**
 * Checks the kid's move at ``ply`` (0, 2, 4… in the solution) from ``fen``.
 * Mate puzzles accept any move that mates on the last step, since some positions have two.
 */
export function tryMove(p: DailyPuzzle, ply: number, fen: string, from: string, to: string): MoveResult {
  const game = new Chess(fen);
  const expected = p.solution[ply];
  if (!expected) return { kind: "illegal" };
  const piece = game.get(from as never);
  const promotes = piece?.type === "p" && (to[1] === "8" || to[1] === "1");
  let move;
  try {
    move = game.move({ from, to, promotion: promotes ? (expected.length === 5 ? expected[4] : "q") : undefined });
  } catch {
    return { kind: "illegal" };
  }
  if (!move) return { kind: "illegal" };
  const last = ply === p.solution.length - 1;
  const uci = from + to + (move.promotion ?? "");
  const right = uci === expected || (from + to === expected.slice(0, 4) && !move.promotion)
    || (last && isMate(p.theme) && game.isCheckmate());
  if (!right) return { kind: "wrong", fen };
  if (last) return { kind: "solved", fen: game.fen() };
  const after = game.fen();
  const reply = p.solution[ply + 1];
  game.move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] });
  return { kind: "reply", fen: after, reply, afterReply: game.fen(), ply: ply + 2 };
}

/** The squares a piece on ``square`` can move to (for tap-to-move highlights). */
export function targets(fen: string, square: string): string[] {
  try {
    return new Chess(fen).moves({ square: square as never, verbose: true }).map((m) => m.to);
  } catch {
    return [];
  }
}

/** Whose piece is on ``square`` in ``fen``: "w", "b" or null. */
export function colorAt(fen: string, square: string): "w" | "b" | null {
  return new Chess(fen).get(square as never)?.color ?? null;
}
