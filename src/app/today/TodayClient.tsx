"use client";
// ─── Today's 10 minutes (Lingo Daily) ─────────────────────────────────────────
// 5 English words to review, then 3 chess puzzles, then the streak. Opened from the
// evening LINE link (/today?kid=<id>). Works on any phone, tablet or computer: tap a piece then a square, or drag.
// Backend: /api/lingo/students/<id>/today/ (apps/lingo/daily.py).

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Chessboard } from "react-chessboard";
import { Flame, Lightbulb, Loader2, Puzzle, RotateCcw, Sparkles } from "lucide-react";
import SiteHeader from "@/app/components/SiteHeader";
import LineLoginButton from "@/app/components/LineLoginButton";
import { useAuth } from "@/app/components/AuthContext";
import { authHeaders } from "@/lib/auth-client";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { DEFAULT_RULES, type LingoMe } from "@/lib/lingo";
import { colorAt, stepFor, targets, tryMove, type DailyPuzzle, type Step, type Today } from "@/lib/daily";
import { Practice } from "@/app/words/WordsClient";

const card = "rounded-3xl bg-white border border-[#E2DDD2] p-5 sm:p-6 shadow-sm";

async function api<T>(path: string, init?: RequestInit): Promise<{ ok: boolean; status: number; data: T | null }> {
  const r = await fetch(`/api/lingo/${path}`, {
    cache: "no-store",
    ...init,
    headers: { "Content-Type": "application/json", ...authHeaders(), ...(init?.headers ?? {}) },
  }).catch(() => null);
  if (!r) return { ok: false, status: 0, data: null };
  return { ok: r.ok, status: r.status, data: (await r.json().catch(() => null)) as T | null };
}

export default function TodayClient() {
  const { locale, t } = useLanguage();
  const zh = locale === "zh";
  const { user, isLoading } = useAuth();
  const [kidId, setKidId] = useState<number | null>(null);
  const [today, setToday] = useState<Today | null | "error" | "nokid">(null);
  const [step, setStep] = useState<Step>("start");
  const [busy, setBusy] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  // Progress not yet confirmed by the server (resent with the next save, so nothing is lost offline).
  const pending = useRef({ words_add: 0, puzzles_done: 0, puzzle_tries: 0 });

  // Which child: ?kid= if this login can open it, else the first child.
  useEffect(() => {
    if (!user) return;
    api<LingoMe>("me").then((r) => {
      const kids = r.ok && r.data && Array.isArray(r.data.students) ? r.data.students : [];
      const asked = Number(new URLSearchParams(window.location.search).get("kid"));
      if (asked) setKidId(asked);
      else if (kids.length) setKidId(kids[0].id);
      else setToday(r.ok ? "nokid" : "error");
    });
  }, [user]);

  // Which puzzle is on screen. It only moves on when the child taps Next, so the 🎉 stays up after a save.
  const [current, setCurrent] = useState(0);
  const show = useCallback((d: Today) => {
    setToday(d);
    setStep(stepFor(d));
    setCurrent(Math.min(d.progress.puzzles_done, Math.max(d.puzzles.length - 1, 0)));
  }, []);

  useEffect(() => {
    if (kidId === null) return;
    api<Today>(`students/${kidId}/today`).then((r) => (r.ok && r.data ? show(r.data) : setToday("error")));
  }, [kidId, show]);

  const start = async () => {
    if (kidId === null) return;
    setBusy(true);
    const r = await api<Today>(`students/${kidId}/today/start`, { method: "POST" });
    setBusy(false);
    if (r.ok && r.data) { setSaveFailed(false); show(r.data); } else setSaveFailed(true);
  };

  /** Saves progress for the day the child started. Saves run one at a time, so a review is never counted twice. */
  const chain = useRef<Promise<Today | null>>(Promise.resolve(null));
  const save = useCallback((add: Partial<typeof pending.current>): Promise<Today | null> => {
    const p = pending.current;
    p.words_add += add.words_add ?? 0;
    p.puzzles_done = Math.max(p.puzzles_done, add.puzzles_done ?? 0);
    p.puzzle_tries = Math.max(p.puzzle_tries, add.puzzle_tries ?? 0);
    chain.current = chain.current.then(async () => {
      if (kidId === null || !today || today === "error" || today === "nokid") return null;
      const body = { day: today.day, ...p, words_add: Math.min(p.words_add, 5) };
      const r = await api<Today>(`students/${kidId}/today/complete`, { method: "POST", body: JSON.stringify(body) });
      if (!r.ok || !r.data) { setSaveFailed(true); return null; }
      p.words_add -= body.words_add;
      setSaveFailed(false);
      setToday(r.data);
      return r.data;
    });
    return chain.current;
  }, [kidId, today]);

  const data = today && today !== "error" && today !== "nokid" ? today : null;
  const [triesTotal, setTriesTotal] = useState(0);
  const [solvedHere, setSolvedHere] = useState(0);
  const puzzlesDone = Math.max(data?.progress.puzzles_done ?? 0, solvedHere);
  const nextPuzzle = data ? data.puzzles[current] ?? null : null;
  const wordsLeft = data ? Math.max(data.progress.words_goal - data.progress.words_done, 0) : 0;

  const [wordsRound, setWordsRound] = useState(0);
  const finishStep = async (from: Step) => {
    // Decide the next screen from the server's answer, so "Done" only shows when the day really counted.
    setBusy(true);
    const d = (await save({})) ?? (data as Today);
    setBusy(false);
    const solved = Math.max(d.progress.puzzles_done, solvedHere);
    let next = stepFor({ ...d, progress: { ...d.progress, puzzles_done: solved } });
    // "Stop for now" on words: go on to the puzzles; the done screen asks for the rest of the words.
    if (from === "words" && next === "words") next = solved < d.puzzles.length ? "puzzles" : "done";
    setStep(next);
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F6F4EF" }}>
      <SiteHeader />
      <main className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-serif-tc text-2xl sm:text-3xl font-black text-[#13223F] tracking-tight">
            {zh ? "今天的 10 分鐘" : "Today's 10 minutes"}
          </h1>
          {data && <StreakBadge n={data.streak.current} zh={zh} />}
        </div>

        {!user && !isLoading && (
          <section className={`${card} flex flex-col gap-3 max-w-md`}>
            <p className="text-sm text-gray-600">{zh ? "請先登入，再開始今天的挑戰。" : "Log in to start today's challenge."}</p>
            <LineLoginButton next={typeof window !== "undefined" ? window.location.pathname + window.location.search : "/today"} label={t("pkgLoginLine")} />
            <Link href="/login?next=/today" className="text-center text-sm font-bold text-[#A07C34]">{t("pkgLoginEmail")}</Link>
          </section>
        )}

        {user && today === null && <Loader2 className="animate-spin text-gray-300" size={24} />}
        {today === "error" && (
          <section className={card}>
            <p className="text-sm text-gray-600">
              {zh ? "現在打不開今天的挑戰，請稍後再試，或在 LINE 告訴我們。" : "Today's challenge won't open right now. Please try again later, or tell us on LINE."}
            </p>
          </section>
        )}

        {today === "nokid" && (
          <section className={`${card} flex flex-col gap-3 max-w-md`}>
            <p className="text-sm text-gray-600">
              {zh ? "這個帳號還沒有孩子。請先新增孩子，再開始今天的挑戰。" : "There's no child on this account yet. Add your child first, then start today's challenge."}
            </p>
            <Link href="/settings" className="text-sm font-bold text-[#A07C34]">{zh ? "新增孩子 →" : "Add a child →"}</Link>
          </section>
        )}

        {saveFailed && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
            <span>{zh ? "還沒存到，請確認網路。進度會保留在這台裝置上。" : "Not saved yet. Check your internet. Your progress is kept on this device."}</span>
            <button type="button" onClick={() => (step === "start" ? start() : save({}))} className="shrink-0 rounded-lg bg-amber-800 px-3 py-1.5 text-white">
              {zh ? "再試一次" : "Try again"}
            </button>
          </div>
        )}

        {data && (
          <>
            {step !== "start" && <Steps step={step} words={data.progress.words_goal} wordsDone={data.progress.words_done} puzzlesDone={puzzlesDone} zh={zh} />}

            {step === "start" && (
              <section className={`${card} text-center flex flex-col items-center gap-3`}>
                <p className="text-lg font-black text-[#13223F]">{zh ? `${data.student.name}，準備好了嗎？` : `Ready, ${data.student.name}?`}</p>
                <p className="text-sm text-gray-600">
                  {zh ? "英文單字 ＋ 3 題西洋棋謎題，大約 10 分鐘。" : "English words + 3 chess puzzles, about 10 minutes."}
                </p>
                <button type="button" onClick={start} disabled={busy}
                  className="rounded-xl bg-[#13223F] px-8 py-3.5 text-lg font-black text-white disabled:opacity-50">
                  {busy ? <Loader2 className="animate-spin" size={20} /> : (zh ? "開始 ▶" : "Start ▶")}
                </button>
              </section>
            )}

            {step === "words" && (
              <Practice key={`w-${wordsRound}`} kidId={data.student.id} name={data.student.name} zh={zh}
                rules={DEFAULT_RULES} words={data.words} limit={wordsLeft}
                doneLabel={zh ? "去解棋題 →" : "On to the puzzles →"}
                onAnswered={() => { save({ words_add: 1 }); }}
                onDone={() => finishStep("words")} />
            )}

            {step === "puzzles" && nextPuzzle && (
              <PuzzleCard key={nextPuzzle.id} p={nextPuzzle} n={current + 1} of={data.puzzles.length} zh={zh} busy={busy}
                onTry={() => setTriesTotal((x) => x + 1)}
                onSolved={() => {
                  // Save the moment it's solved, not when the button is tapped.
                  const done = Math.max(puzzlesDone, current + 1);
                  setSolvedHere(done);
                  save({ puzzles_done: done, puzzle_tries: triesTotal });
                }}
                onNext={() => { setCurrent((c) => Math.min(c + 1, data.puzzles.length - 1)); finishStep("puzzles"); }} />
            )}

            {step === "done" && <Done name={data.student.name} today={data} zh={zh} onWords={() => { setWordsRound((n) => n + 1); setStep("words"); }} />}
          </>
        )}
      </main>
    </div>
  );
}

function StreakBadge({ n, zh }: { n: number; zh: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#E2DDD2] px-3 py-1.5 text-sm font-black text-[#13223F]">
      <Flame size={18} className={n > 0 ? "text-orange-500" : "text-gray-300"} />
      {n} {zh ? "天" : n === 1 ? "day" : "days"}
    </span>
  );
}

function Steps({ step, words, wordsDone, puzzlesDone, zh }: { step: Step; words: number; wordsDone: number; puzzlesDone: number; zh: boolean }) {
  const items = [
    ...(words ? [{ key: "words", label: zh ? `單字 ${Math.min(wordsDone, words)}/${words}` : `Words ${Math.min(wordsDone, words)}/${words}` }] : []),
    { key: "puzzles", label: zh ? `棋題 ${puzzlesDone}/3` : `Puzzles ${puzzlesDone}/3` },
    { key: "done", label: zh ? "完成" : "Done" },
  ];
  return (
    <ol className="flex gap-2 text-xs font-bold">
      {items.map((it) => (
        <li key={it.key} className={`rounded-full px-3 py-1 ${it.key === step ? "bg-[#13223F] text-white" : "bg-white text-gray-500 border border-[#E2DDD2]"}`}>{it.label}</li>
      ))}
    </ol>
  );
}

function PuzzleCard({ p, n, of, zh, busy, onSolved, onNext, onTry }: {
  p: DailyPuzzle; n: number; of: number; zh: boolean; busy: boolean; onSolved: () => void; onNext: () => void; onTry: () => void;
}) {
  const [fen, setFen] = useState(p.fen);
  const [ply, setPly] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState<"wrong" | "good" | "solved" | null>(null);
  const [wrong, setWrong] = useState(0);
  const [hint, setHint] = useState(false);
  const me = p.to_move === "white" ? "w" : "b";
  const solved = note === "solved";

  const play = (from: string, to: string): boolean => {
    if (solved) return false;
    const r = tryMove(p, ply, fen, from, to);
    setPicked(null);
    if (r.kind === "illegal") return false;
    onTry();
    if (r.kind === "wrong") {
      setWrong((w) => w + 1);
      setNote("wrong");
      setFen(r.fen);
      return false;
    }
    if (r.kind === "solved") {
      setFen(r.fen);
      setNote("solved");
      onSolved();
      return true;
    }
    setFen(r.fen);
    setNote("good");
    setTimeout(() => { setFen(r.afterReply); setPly(r.ply); }, 600);
    return true;
  };

  const squareStyles = useMemo(() => {
    const s: Record<string, React.CSSProperties> = {};
    if (picked) {
      s[picked] = { background: "rgba(196,154,74,0.55)" };
      for (const sq of targets(fen, picked)) s[sq] = { background: "radial-gradient(circle, rgba(19,34,63,0.35) 22%, transparent 24%)" };
    }
    if (hint || wrong >= 2) {
      const from = p.solution[ply]?.slice(0, 2);
      if (from && !picked) s[from] = { boxShadow: "inset 0 0 0 4px #C49A4A" };
    }
    return s;
  }, [picked, fen, hint, wrong, p.solution, ply]);

  const onSquareClick = ({ square }: { square: string }) => {
    if (solved) return;
    if (picked && picked !== square && targets(fen, picked).includes(square)) { play(picked, square); return; }
    setPicked(colorAt(fen, square) === me ? square : null);
  };

  const youPlay = p.to_move === "white" ? (zh ? "你是白方" : "You play White") : (zh ? "你是黑方" : "You play Black");

  return (
    <section className={`${card} flex flex-col gap-4`}>
      <div className="flex items-center justify-between text-sm font-bold text-gray-600">
        <span className="inline-flex items-center gap-1.5"><Puzzle size={16} className="text-[#C49A4A]" /> {zh ? `第 ${n} / ${of} 題` : `Puzzle ${n} of ${of}`}</span>
        <span>{youPlay}</span>
      </div>
      <p className="text-lg font-black text-[#13223F]">{p.hint_en}</p>
      {zh && <p className="-mt-3 text-sm text-gray-500">{p.hint_zh}</p>}

      <div className="mx-auto w-full max-w-[min(88vw,560px,calc(100dvh-320px))] touch-none select-none">
        <Chessboard options={{
          id: p.id,
          position: fen,
          boardOrientation: p.to_move,
          squareStyles,
          allowDragging: !solved,
          canDragPiece: ({ piece }) => piece.pieceType.startsWith(me),
          onPieceDrop: ({ sourceSquare, targetSquare }) => (targetSquare ? play(sourceSquare, targetSquare) : false),
          onSquareClick,
          animationDurationInMs: 250,
        }} />
      </div>

      <div role="status" className="min-h-[2.5rem] text-center">
        {note === "wrong" && <p className="font-bold text-amber-700">{zh ? "差一點！再試一次 💪" : "Not quite. Try again! 💪"}</p>}
        {note === "good" && !solved && <p className="font-bold text-emerald-700">{zh ? "很好！繼續…" : "Good move! Keep going…"}</p>}
        {solved && (
          <div className="flex flex-col items-center gap-2">
            <p className="text-lg font-black text-emerald-700">{zh ? "答對了！🎉" : "You got it! 🎉"}</p>
            <button type="button" onClick={onNext} autoFocus disabled={busy}
              className="rounded-xl bg-[#13223F] px-6 py-3 text-base font-bold text-white disabled:opacity-50">
              {n < of ? (zh ? "下一題 →" : "Next puzzle →") : (zh ? "完成今天的挑戰" : "Finish today")}
            </button>
          </div>
        )}
      </div>

      {!solved && (
        <div className="flex justify-center gap-3 text-sm font-bold">
          <button type="button" onClick={() => setHint(true)} className="inline-flex items-center gap-1 text-[#A07C34]">
            <Lightbulb size={16} /> {zh ? "提示" : "Hint"}
          </button>
          <button type="button" onClick={() => { setFen(p.fen); setPly(0); setPicked(null); setNote(null); }}
            className="inline-flex items-center gap-1 text-gray-500">
            <RotateCcw size={16} /> {zh ? "重來" : "Start over"}
          </button>
        </div>
      )}
    </section>
  );
}

function Done({ name, today, zh, onWords }: { name: string; today: Today; zh: boolean; onWords: () => void }) {
  const s = today.streak;
  if (!today.progress.completed) {
    return (
      <section className={`${card} text-center flex flex-col items-center gap-3`}>
        <p className="text-lg font-black text-[#13223F]">{zh ? "棋題完成了！還差幾個單字 📚" : "Puzzles done! A few words left 📚"}</p>
        <p className="text-sm text-gray-600">{zh ? "把今天的單字練完，連續天數就會 +1。" : "Finish today's words to add a day to your streak."}</p>
        <button type="button" onClick={onWords} className="rounded-xl bg-[#13223F] px-6 py-3 text-base font-bold text-white">
          {zh ? "練習單字 →" : "Practise words →"}
        </button>
      </section>
    );
  }
  return (
    <section className={`${card} text-center flex flex-col items-center gap-3`}>
      <Sparkles className="text-[#C49A4A]" size={36} />
      <h2 className="text-2xl font-black text-[#13223F]">{zh ? `${name}，今天完成了！` : `Done for today, ${name}!`}</h2>
      <p className="inline-flex items-center gap-2 text-lg font-black text-[#13223F]">
        <Flame className="text-orange-500" size={24} />
        {zh ? `連續 ${s.current} 天` : `${s.current}-day streak`}
      </p>
      {s.grace_days > 0 && (
        <p className="text-sm text-gray-600">
          {zh ? `你有 ${s.grace_days} 個保護日：漏掉一天，連續天數也不會歸零。` : `You have ${s.grace_days} grace day${s.grace_days === 1 ? "" : "s"}: miss one day and your streak stays.`}
        </p>
      )}
      <p className="text-sm text-gray-600">{zh ? "明天晚上會再收到新的挑戰 👋" : "A new challenge comes tomorrow evening 👋"}</p>
    </section>
  );
}
