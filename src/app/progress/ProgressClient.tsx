"use client";
// ─── My kids' XP — a family sees only its own children ───────────────────────
// Replaced the public leaderboard (owner, Dec 21 2026). Children are never ranked or listed to others.

import { coinRule, type CoinDeal } from "@/lib/coins";
import CoinIcon from "@/app/components/CoinIcon";
import SiteHeader from "@/app/components/SiteHeader";
import AuthButton from "@/app/components/AuthButton";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { useAuth } from "@/app/components/AuthContext";
import { authHeaders } from "@/lib/auth-client";
import LineLoginButton from "@/app/components/LineLoginButton";
import { DEFAULT_RULES, type LingoRules } from "@/lib/lingo";

interface Rules { coin_deal?: CoinDeal | null; lesson_xp: number; arena_xp?: { participation: number; win: number; podium: number[] }; effort_xp?: number; chess_daily_xp_cap?: number }
interface Kid {
  id: number; first_name: string; last_name?: string; nickname: string; leaderboard_opt_in: boolean;
  age: number; age_group: string; display_name: string; xp_month: number; xp_total: number;
}

const input = "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#C49A4A]";

export default function ProgressClient() {
  const { t, locale } = useLanguage();
  const zh = locale !== "en";
  const { user, isLoading } = useAuth();
  const [rules, setRules] = useState<Rules | null>(null);
  const [kids, setKids] = useState<Kid[] | null>(null);
  // English-word XP: the backend's Lingo rules when signed in, else the defaults.
  const [wordXp, setWordXp] = useState<LingoRules>(DEFAULT_RULES);
  useEffect(() => {
    if (!user) return;
    fetch("/api/lingo/me", { headers: authHeaders() }).then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.rules && typeof d.rules.remembered_xp === "number") setWordXp(d.rules); }).catch(() => {});
  }, [user]);

  useEffect(() => {
    fetch("/api/xp-rules").then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (typeof d?.lesson_xp === "number") setRules(d); }).catch(() => {});
  }, []);

  const loadKids = useCallback(() => {
    fetch("/api/students", { headers: authHeaders() })
      .then((r) => (r.ok ? r.json() : [])).then((d) => setKids(Array.isArray(d) ? d : [])).catch(() => setKids([]));
  }, []);
  useEffect(() => { if (user) loadKids(); }, [user, loadKids]);

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F6F4EF" }}>
      <SiteHeader />

      <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 flex flex-col gap-5">
        <div>
          <h1 className="font-serif-tc text-3xl sm:text-4xl font-black text-gray-900 tracking-tight inline-flex items-center gap-3">
            <CoinIcon className="h-9 w-9" /> {t("lbTitle")}
          </h1>
          <p className="text-sm sm:text-base text-gray-600 mt-3 leading-relaxed">{t("lbSub")}</p>
          <p className="mt-3 inline-block rounded-full bg-amber-100 text-amber-800 text-xs font-bold px-3 py-1.5">🎁 {coinRule(rules?.coin_deal, zh)}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-5 items-start">
        <section className="rounded-3xl bg-white border border-gray-200 p-5 shadow-sm flex flex-col gap-3">
          <h2 className="text-sm font-black text-gray-900">{t("lbKidsTitle")}</h2>
          {!user && !isLoading ? (
            <>
              <p className="text-sm text-gray-600">{t("lbKidsLogin")}</p>
              <LineLoginButton next="/progress" label={t("pkgLoginLine")} />
              <Link href="/login?next=/progress" className="text-center text-sm font-bold text-[#A07C34]">{t("pkgLoginEmail")}</Link>
            </>
          ) : (
            <>
              {kids === null && <Loader2 className="animate-spin text-gray-300" size={20} />}
              {(kids ?? []).map((k) => <KidCard key={k.id} kid={k} onChange={() => { loadKids(); }} />)}
              <AddKid onAdded={loadKids} />
            </>
          )}
        </section>

        <div className="flex flex-col gap-5">
        <section className="rounded-3xl bg-white border border-gray-200 p-5 shadow-sm">
          <h2 className="text-sm font-black text-gray-900">{t("lbHowTitle")}</h2>
          <ul className="mt-3 flex flex-col gap-1.5 text-sm text-gray-700">
            <li className="flex justify-between"><span>{t("lbHow1")}</span><b className="text-[#A07C34]">+{rules?.lesson_xp ?? 100} {t("coinUnit")}</b></li>
            {rules?.arena_xp && (
              <>
                <li className="flex justify-between"><span>{t("lbHowArena")}</span><b className="text-[#A07C34]">+{rules.arena_xp.participation} {t("coinUnit")}</b></li>
                <li className="flex justify-between"><span>{t("lbHowArenaWin")}</span><b className="text-[#A07C34]">+{rules.arena_xp.win} {t("coinUnit")}</b></li>
                {rules.arena_xp.podium.length > 0 && (
                  <li className="flex justify-between"><span>{t("lbHowArenaPodium")}</span><b className="text-[#A07C34]">{rules.arena_xp.podium.map((x) => `+${x}`).join(" / ")} {t("coinUnit")}</b></li>
                )}
              </>
            )}
            <li className="flex justify-between"><span>{t("lbHowWordRemembered")}</span><b className="text-[#A07C34]">+{wordXp.remembered_xp} {t("coinUnit")}</b></li>
            <li className="flex justify-between"><span>{t("lbHowWordUsed")}</span><b className="text-[#A07C34]">+{wordXp.used_xp} {t("coinUnit")}</b></li>
            <li className="flex justify-between"><span>{t("lbHow2")}</span><b className="text-[#A07C34]">{rules?.effort_xp ? `+${rules.effort_xp} ${t("coinUnit")}` : t("coinUnit")}</b></li>
            {(rules?.chess_daily_xp_cap ?? 0) > 0 && (
              <li className="flex justify-between"><span>{t("lbHowChess")}</span><b className="text-[#A07C34]">{t("lbHowChessCap").replace("{n}", String(rules?.chess_daily_xp_cap))}</b></li>
            )}
          </ul>
          <p className="mt-3 rounded-xl bg-amber-50 text-amber-800 text-xs font-bold px-3 py-2">🎁 {coinRule(rules?.coin_deal, zh)}</p>
        </section>
        </div>
        </div>
      </main>
    </div>
  );
}

async function send(path: string, method: string, body?: object) {
  return fetch(`/api/students${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => null);
}

export function KidCard({ kid, onChange }: { kid: Kid; onChange?: () => void }) {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  // Kids added before Nov 28 2026 may have no last name yet: ask for it here.
  const needsLast = !(kid.last_name || "").trim() && !kid.first_name.trim().includes(" ");

  async function saveLast(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const last = String(new FormData(e.currentTarget).get("last_name") || "").trim();
    if (!last) return;
    setBusy(true);
    setErr(false);
    const r = await send(`/${kid.id}`, "PATCH", { last_name: last });
    setBusy(false);
    if (r?.ok) onChange?.();
    else setErr(true);
  }

  return (
    <div className="rounded-2xl bg-gray-50 p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-bold text-gray-900">{kid.display_name || kid.first_name}</span>
        <span className="text-xs text-gray-600 text-right whitespace-nowrap">
          <CoinIcon /> {t("lbThisMonth")} <b className="text-[#A07C34]">{kid.xp_month}</b> · {t("lbTotal")} <b>{kid.xp_total}</b>
        </span>
      </div>
      {needsLast && (
        <form onSubmit={saveLast} className="flex gap-2">
          <input name="last_name" required maxLength={50} placeholder={t("lbLastName")} aria-label={t("lbLastName")}
            className="flex-1 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm" />
          <button type="submit" disabled={busy} className="rounded-xl bg-[#13223F] disabled:opacity-60 text-white text-xs font-bold px-3">
            {busy ? "…" : t("lbAddLastName")}
          </button>
        </form>
      )}
      {err && <p role="alert" className="text-xs text-red-600">{t("lbError")}</p>}
    </div>
  );
}

export function AddKid({ onAdded }: { onAdded: () => void }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setErr(null);
    const r = await send("", "POST", {
      first_name: String(f.get("first_name") || "").trim(),
      last_name: String(f.get("last_name") || "").trim(),
      age: Number(f.get("age") || 0),
      leaderboard_opt_in: true, // no longer used; kept so the field stays consistent
    });
    setBusy(false);
    if (r?.ok) {
      setOpen(false);
      onAdded();
      return;
    }
    const d = await r?.json().catch(() => ({}));
    const badName = JSON.stringify([d?.first_name, d?.last_name]).includes("isn't allowed");
    setErr(d?.detail === "duplicate" ? t("lbDuplicate") : badName ? t("lbBadName") : t("lbError"));
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="self-start rounded-xl border-2 border-dashed border-[#E7C98A] text-[#A07C34] text-sm font-bold px-4 py-2.5">
        + {t("lbAddKid")}
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="rounded-2xl border border-[#E7C98A] p-4 flex flex-col gap-3">
      <div className="grid grid-cols-[1fr_1fr_80px] gap-3">
        <input name="first_name" required maxLength={50} placeholder={t("lbFirstName")} aria-label={t("lbFirstName")} className={input} />
        <input name="last_name" required maxLength={50} placeholder={t("lbLastName")} aria-label={t("lbLastName")} className={input} />
        <input name="age" required type="number" min={3} max={99} placeholder={t("lbAge")} aria-label={t("lbAge")} className={input} />
      </div>
      <p className="text-[11px] text-gray-500 -mt-1">{t("lbNameHint")}</p>
      {err && <p role="alert" className="text-xs text-red-600">{err}</p>}
      <button type="submit" disabled={busy} className="rounded-xl bg-[#13223F] disabled:opacity-60 text-white text-sm font-bold py-2.5">
        {busy ? "…" : t("lbAddKid")}
      </button>
    </form>
  );
}
