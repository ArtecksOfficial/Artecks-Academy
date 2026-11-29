"use client";
// ─── Coach rules (non-circumvention) ─────────────────────────────────────
// The text comes from the backend (GET /api/academy/coach/agreement/) so it is
// the same everywhere and its version is what the coach accepts.
// - <AgreementPoints>: page 1, the rules.
// - <AgreementConsequences>: page 2, what happens each time: warning 1, final
//   warning 2, then removed permanently.
// - <AgreementGate>: a blocking two-page prompt for existing coaches who haven't
//   accepted the current version yet; accepting calls POST /api/coach/agreement.

import { useCallback, useEffect, useState } from "react";
import { authHeaders } from "@/lib/auth-client";

export interface AgreementStep { title: string; text: string }
export interface Agreement {
  version: string; months: number; points_en: string[]; points_zh: string[];
  every_time_en?: string; every_time_zh?: string;
  steps_en?: AgreementStep[]; steps_zh?: AgreementStep[]; max_warnings?: number;
}

export function useAgreement() {
  const [agreement, setAgreement] = useState<Agreement | null>(null);
  const load = useCallback(() => {
    fetch("/api/coach/agreement", { headers: authHeaders(), cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null)).then((d) => d && setAgreement(d)).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);
  return { agreement, setAgreement, reload: load };
}

export function AgreementPoints({ agreement, zh }: { agreement: Agreement | null; zh: boolean }) {
  if (!agreement) return <p className="text-xs text-gray-400">…</p>;
  const points = zh ? agreement.points_zh : agreement.points_en;
  return (
    <ol className="list-decimal pl-5 flex flex-col gap-1.5 text-xs text-gray-700 leading-relaxed">
      {points.map((p) => <li key={p}>{p}</li>)}
    </ol>
  );
}

const STEP_STYLES = [
  "border-amber-200 bg-amber-50 text-amber-900",
  "border-orange-300 bg-orange-50 text-orange-900",
  "border-red-300 bg-red-50 text-red-900",
];

export function AgreementConsequences({ agreement, zh }: { agreement: Agreement | null; zh: boolean }) {
  if (!agreement) return <p className="text-xs text-gray-400">…</p>;
  const steps = (zh ? agreement.steps_zh : agreement.steps_en) ?? [];
  const everyTime = zh ? agreement.every_time_zh : agreement.every_time_en;
  return (
    <div className="flex flex-col gap-2.5">
      <ol className="flex flex-col gap-2">
        {steps.map((s, i) => (
          <li key={s.title} className={`rounded-xl border px-4 py-3 ${STEP_STYLES[Math.min(i, STEP_STYLES.length - 1)]}`}>
            <p className="text-xs font-black">{s.title}</p>
            <p className="mt-0.5 text-xs leading-relaxed">{s.text}</p>
          </li>
        ))}
      </ol>
      {everyTime && <p className="text-xs text-gray-700 leading-relaxed">{everyTime}</p>}
    </div>
  );
}

export function AgreementGate({ zh, onAccepted }: { zh: boolean; onAccepted: () => void }) {
  const { agreement, setAgreement } = useAgreement();
  const [page, setPage] = useState<1 | 2>(1);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function accept() {
    if (!agreement) return;
    setBusy(true); setErr(null);
    const r = await fetch("/api/coach/agreement", {
      method: "POST", headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ version: agreement.version }),
    }).catch(() => null);
    setBusy(false);
    if (r?.ok) { onAccepted(); return; }
    const body = r ? await r.json().catch(() => ({})) : {};
    if (r?.status === 409 && body.agreement) {
      // The wording changed while the page was open: show the new text and ask again.
      setAgreement(body.agreement); setAgree(false); setPage(1);
      setErr(zh ? "規範剛更新，請再閱讀一次。" : "The rules were just updated. Please read them again.");
      return;
    }
    setErr(zh ? "無法送出，請再試一次。" : "Couldn't save that. Please try again.");
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="coach-agreement-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-3xl bg-white p-6 sm:p-8 shadow-xl flex flex-col gap-4">
        <p className="text-[11px] font-bold uppercase tracking-wide text-gray-400">
          {zh ? `第 ${page} 頁，共 2 頁` : `Page ${page} of 2`}
        </p>
        {page === 1 ? (
          <>
            <h2 id="coach-agreement-title" className="text-lg font-black text-[#13223F]">
              {zh ? "Artecks Academy 老師規範" : "Artecks Academy coach rules"}
            </h2>
            <p className="text-sm text-gray-600">
              {zh ? "所有老師都必須遵守以下規範。" : "All coaches must follow these rules."}
            </p>
            <AgreementPoints agreement={agreement} zh={zh} />
            {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
            <button type="button" onClick={() => setPage(2)} disabled={!agreement}
              className="self-start rounded-xl bg-[#13223F] px-6 py-3 text-sm font-black text-white disabled:opacity-50">
              {zh ? "下一頁：違規後果" : "Next: if a coach breaks the rules"}
            </button>
          </>
        ) : (
          <>
            <h2 id="coach-agreement-title" className="text-lg font-black text-[#13223F]">
              {zh ? "違反規範的後果" : "If a coach breaks these rules"}
            </h2>
            <p className="text-sm text-gray-600">
              {zh ? "兩次警告，第三次永久移除。" : "Two warnings. The third time, the coach is removed permanently."}
            </p>
            <AgreementConsequences agreement={agreement} zh={zh} />
            <label className="flex items-start gap-3 text-sm text-gray-800">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 w-4 h-4 accent-[#13223F]" />
              <span>{zh ? "我同意遵守 Artecks Academy 老師規範。" : "I agree to follow the Artecks Academy coach rules."}</span>
            </label>
            {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setPage(1)}
                className="rounded-xl border border-gray-300 px-5 py-3 text-sm font-bold text-gray-700">
                {zh ? "上一頁" : "Back"}
              </button>
              <button type="button" onClick={accept} disabled={!agree || busy || !agreement}
                className="rounded-xl bg-[#C49A4A] px-6 py-3 text-sm font-black text-[#0E1E3A] disabled:opacity-50">
                {busy ? "…" : zh ? "同意並繼續" : "Agree and continue"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
