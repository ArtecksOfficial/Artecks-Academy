"use client";
// ─── Coach rules (non-circumvention) ─────────────────────────────────────
// The text comes from the backend (GET /api/academy/coach/agreement/) so it is
// the same everywhere and its version is what the coach accepts.
// - <AgreementPoints>: the points, used on the sign-up form.
// - <AgreementGate>: a blocking prompt for existing coaches who haven't accepted
//   the current version yet; accepting calls POST /api/coach/agreement.

import { useCallback, useEffect, useState } from "react";
import { authHeaders } from "@/lib/auth-client";

export interface Agreement {
  version: string; months: number; points_en: string[]; points_zh: string[];
  consequences_en?: string[]; consequences_zh?: string[];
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
  const consequences = (zh ? agreement.consequences_zh : agreement.consequences_en) ?? [];
  return (
    <div className="flex flex-col gap-3">
      <ol className="list-decimal pl-5 flex flex-col gap-1.5 text-xs text-gray-700 leading-relaxed">
        {points.map((p) => <li key={p}>{p}</li>)}
      </ol>
      {consequences.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <p className="text-xs font-black text-red-800">{zh ? "違反規範的後果：" : "If a coach breaks these rules:"}</p>
          <ul className="mt-1.5 list-disc pl-5 flex flex-col gap-1 text-xs text-red-900 leading-relaxed">
            {consequences.map((c) => <li key={c}>{c}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

export function AgreementGate({ zh, onAccepted }: { zh: boolean; onAccepted: () => void }) {
  const { agreement, setAgreement } = useAgreement();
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
      setAgreement(body.agreement); setAgree(false);
      setErr(zh ? "規範剛更新，請再閱讀一次。" : "The rules were just updated. Please read them again.");
      return;
    }
    setErr(zh ? "無法送出，請再試一次。" : "Couldn't save that. Please try again.");
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="coach-agreement-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-3xl bg-white p-6 sm:p-8 shadow-xl flex flex-col gap-4">
        <h2 id="coach-agreement-title" className="text-lg font-black text-[#13223F]">
          {zh ? "Artecks Academy 老師規範" : "Artecks Academy coach rules"}
        </h2>
        <p className="text-sm text-gray-600">
          {zh ? "所有老師都必須遵守以下規範，同意後才能繼續使用教練專區。" : "All coaches must follow these rules. Agree to them to continue to the coach dashboard."}
        </p>
        <AgreementPoints agreement={agreement} zh={zh} />
        <label className="flex items-start gap-3 text-sm text-gray-800">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 w-4 h-4 accent-[#13223F]" />
          <span>{zh ? "我同意遵守 Artecks Academy 老師規範。" : "I agree to follow the Artecks Academy coach rules."}</span>
        </label>
        {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
        <button type="button" onClick={accept} disabled={!agree || busy || !agreement}
          className="self-start rounded-xl bg-[#C49A4A] px-6 py-3 text-sm font-black text-[#0E1E3A] disabled:opacity-50">
          {busy ? "…" : zh ? "同意並繼續" : "Agree and continue"}
        </button>
      </div>
    </div>
  );
}
