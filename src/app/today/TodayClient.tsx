"use client";
// ─── Today's 10 minutes (Lingo Daily) ─────────────────────────────────────────
// 5 English words to review, then 3 chess puzzles, then the streak. Opened from the
// evening LINE link (/today?kid=<id>). Built for iPad: tap a piece then a square, or drag.
// Backend: /api/lingo/students/<id>/today/ (apps/lingo/daily.py).

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Chessboard } from "react-chessboard";
import { Flame, Lightbulb, Loader2, Puzzle, RotateCcw, Sparkles } from "lucide-react";
import SiteHeader from "@/app/components/SiteHeader";
import LineLoginButton from "@/app/components/LineLoginButton";
import { useAuth } from "@/app/components/AuthContext";
import { authHeaders } from "@/lib/auth-client";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { DEFAULT_RULES, type LingoMe } from "@/lib/lingo";
import { colorAt, targets, tryMove, type DailyPuzzle, type Today } from "@/lib/daily";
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

type Step = "words" | "puzzles" | "done";

export default function TodayClient() {
  const { locale, t } = useLanguage();
  const zh = locale === "zh";
  const { user, isLoading } = useAuth();
  const [kidId, setKidId] = useState<number | null>(null);
  const [today, setToday] = useState<Today | null | "error">(null);
  const [step, setStep] = useState<Step>("words");
  const [wordsDone, setWordsDone] = useState(0);
  const [puzzlesDone, setPuzzlesDone] = useState(0);
  const [tries, setTries] = useState(0);

  // Which child: ?kid= if this login can open it, else the first child.
  useEffect(() => {
    if (!user) return;
    api<LingoMe>("me").then((r) => {
      const kids = r.ok && r.data && Array.isArray(r.data.students) ? r.data.students : [];
      const asked = Number(new URLSearchParams(window.location.search).get("kid"));
      if (asked) setKidId(asked);
      else if (kids.length) setKidId(kids[0].id);
      else setToday("error");
    });
  }, [user]);

  useEffect(() => {
    if (kidId === null) return;
    api<Today>(`students/${kidId}/today`).then((r) => {
      if (!r.ok || !r.data) { setToday("error"); return; }
      const d = r.data;
      setToday(d);
      setWordsDone(d.progress.words_done);
      setPuzzlesDone(d.progress.puzzles_done);
      setStep(d.progress.completed ? "done" : d.words.length && d.progress.words_done < d.words.length ? "words" : "puzzles");
    });
  }, [kidId]);

  const save = useCallback(async (words: number, puzzles: number, tryCount: number) => {
    if (kidId === null) return;
    const r = await api<Today>(`students/${kidId}/today/complete`, {
      method: "POST", body: JSON.stringify({ words_done: words, puzzles_done: puzzles, puzzle_tries: tryCount }),
    });
    if (r.ok && r.data) setToday(r.data);
  }, [kidId]);

  const data = today && today !== "error" ? today : null;
  const nextPuzzle = data ? data.puzzles[Math.min(puzzlesDone, data.puzzles.length - 1)] : null;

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

        {data && (
          <>
            <Steps step={step} words={data.words.length} wordsDone={wordsDone} puzzlesDone={puzzlesDone} zh={zh} />

            {step === "words" && (
              <Practice kidId={data.student.id} name={data.student.name} zh={zh} rules={DEFAULT_RULES} words={data.words}
                limit={data.goal.words} doneLabel={zh ? "去解棋題 →" : "On to the puzzles →"}
                onAnswered={(n) => { setWordsDone(n); save(n, puzzlesDone, tries); }}
                onDone={() => setStep(puzzlesDone >= data.puzzles.length ? "done" : "puzzles")} />
            )}

            {step === "puzzles" && nextPuzzle && (
              <PuzzleCard key={nextPuzzle.id} p={nextPuzzle} n={puzzlesDone + 1} of={data.puzzles.length} zh={zh}
                onTry={() => setTries((x) => x + 1)}
                onSolved={() => {
                  const done = puzzlesDone + 1;
                  setPuzzlesDone(done);
                  save(wordsDone, done, tries);
                  if (done >= data.puzzles.length) setStep("done");
                }} />
            )}

            {step === "done" && <Done name={data.student.name} today={data} zh={zh} onWords={() => setStep("words")} />}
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

function PuzzleCard({ p, n, of, zh, onSolved, onTry }: {
  p: DailyPuzzle; n: number; of: number; zh: boolean; onSolved: () => void; onTry: () => void;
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
            <button type="button" onClick={onSolved} autoFocus
              className="rounded-xl bg-[#13223F] px-6 py-3 text-base font-bold text-white">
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
