"use client";
// ─── Referrals (Dec 2026) — the parent's share link + one progress bar per friend ──
// Friends are only ever "Friend 1 / 朋友 1" and a %: never names, prices or dates.
// At 100% the bar is finished and shows the NT$1,500 thank-you as processing / paid.

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, Gift, Loader2 } from "lucide-react";
import SiteHeader from "@/app/components/SiteHeader";
import LineLoginButton from "@/app/components/LineLoginButton";
import { useAuth } from "@/app/components/AuthContext";
import { authHeaders } from "@/lib/auth-client";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { referralBonus, type ReferralBonus, type ReferralBonusFriend } from "@/lib/referral";

const card = "rounded-3xl bg-white border border-[#E2DDD2] p-5 sm:p-6 shadow-sm";
const money = (n: number) => n.toLocaleString("en-US");

export default function ReferralsClient() {
  const { t } = useLanguage();
  const { user, isLoading } = useAuth();
  const [data, setData] = useState<ReferralBonus | null | "error">(null);

  useEffect(() => {
    if (!user) return;
    referralBonus(authHeaders()).then((d) => setData(d ?? "error"));
  }, [user]);

  return (
    <div className="min-h-screen bg-[#F6F4EF]">
      <SiteHeader />
      <main className="w-full max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-10 flex flex-col gap-5">
        <div>
          <h1 className="font-serif-tc text-3xl font-black text-[#13223F]">{t("rbTitle")}</h1>
          <p className="mt-1 text-sm text-gray-600">{t("rbSubtitle")}</p>
        </div>

        {isLoading ? (
          <Loader2 className="animate-spin text-gray-300" aria-label="Loading" />
        ) : !user ? (
          <section className={`${card} flex flex-col gap-4`}>
            <p className="text-sm text-gray-700">{t("rbSignIn")}</p>
            <LineLoginButton next="/referrals" label={t("pkgLoginLine")} />
            <Link href="/login?next=/referrals" className="text-center text-sm font-bold text-[#A07C34]">{t("pkgLoginEmail")}</Link>
          </section>
        ) : data === null ? (
          <Loader2 className="animate-spin text-gray-300" aria-label="Loading" />
        ) : data === "error" ? (
          <p role="alert" className={`${card} text-sm text-red-700`}>{t("rbError")}</p>
        ) : (
          <Content data={data} />
        )}
      </main>
    </div>
  );
}

function Content({ data }: { data: ReferralBonus }) {
  const { t } = useLanguage();
  const bonus = money(data.bonus_twd);
  return (
    <>
      <section className={`${card} border-[#E7C98A]`}>
        <h2 className="text-base font-black text-gray-900 inline-flex items-center gap-2">
          <Gift size={17} className="text-[#A07C34]" aria-hidden /> {t("rbLinkTitle")}
        </h2>
        {!data.enabled && <p className="mt-2 text-sm text-gray-500">{t("rbOff")}</p>}
        <ul className="mt-2 space-y-1 text-sm text-gray-700 leading-relaxed">
          {data.welcome_twd > 0 && <li>🎁 {t("rbWelcome").replace("{amount}", money(data.welcome_twd))}</li>}
          <li>🙏 {t("rbThanks").replace("{bonus}", bonus)}</li>
          <li className="text-xs text-gray-500">{t("rbEachFamily")}</li>
        </ul>
        {data.share_url ? <ShareLink url={data.share_url} code={data.code} line={Boolean(data.line_url)} welcome={data.welcome_twd} /> : (
          <p className="mt-3 text-sm text-gray-600">{t("rbNoLink")}</p>
        )}
      </section>

      <section className={card} aria-labelledby="rb-friends">
        <h2 id="rb-friends" className="text-base font-black text-[#13223F]">{t("rbFriendsTitle")}</h2>
        {data.friends.length === 0 ? (
          <p className="mt-2 text-sm text-gray-600">{t("rbNoFriends")}</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-4">
            {data.friends.map((f) => <FriendBar key={f.n} f={f} bonus={bonus} />)}
          </ul>
        )}
      </section>
    </>
  );
}

function ShareLink({ url, code, line, welcome }: { url: string; code: string | null; line: boolean; welcome: number }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
  };
  // LINE link: NT$ welcome gift (same words as the LINE share card); website link: NT$200 off the first lesson (Dec 7 2026).
  const text = line && welcome > 0 ? t("rbShareTextLine").replace("{amount}", money(welcome)) : t("refShareText");
  const share = `https://line.me/R/share?text=${encodeURIComponent(`${text} ${url}`)}`;
  return (
    <div className="mt-4">
      {line && <p className="text-xs text-gray-500 mb-2">{t("rbLinkHint")}</p>}
      <div className="flex items-center gap-2 rounded-xl bg-gray-50 border border-gray-200 px-3 py-2">
        <span className="flex-1 truncate font-mono text-xs text-gray-700">{url}</span>
        <button type="button" onClick={copy}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#A07C34] flex-shrink-0 min-h-[32px] px-1">
          {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
          {copied ? t("refCopied") : t("refCopy")}
        </button>
      </div>
      {code && <p className="mt-2 text-xs text-gray-500">{t("rbCodeLabel")}: <span className="font-mono font-bold text-[#13223F]">{code}</span></p>}
      <a href={share} target="_blank" rel="noopener noreferrer"
        className="mt-3 flex items-center justify-center rounded-xl py-3 text-sm font-bold text-white" style={{ backgroundColor: "#06C755" }}>
        {t("refShareLine")}
      </a>
    </div>
  );
}

function FriendBar({ f, bonus }: { f: ReferralBonusFriend; bonus: string }) {
  const { t } = useLanguage();
  const done = f.status !== "in_progress";
  const pct = done ? 100 : Math.max(0, Math.min(100, f.percent));
  const label = t("rbFriend").replace("{n}", String(f.n));
  return (
    <li>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-bold text-[#13223F]">{label}</span>
        <span className={`font-black ${done ? "text-[#2E7D32]" : "text-[#13223F]"}`}>{pct}%</span>
      </div>
      <div role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}
        className="mt-1.5 h-3 w-full rounded-full bg-[#EFEBE3] overflow-hidden">
        <div className={`h-full rounded-full transition-[width] duration-500 ${done ? "bg-[#2E7D32]" : "bg-[#C49A4A]"}`}
          style={{ width: `${pct}%` }} />
      </div>
      {done && (
        <p className="mt-1.5 text-xs font-bold text-[#2E7D32]">
          {(f.status === "paid" ? t("rbRewardPaid") : t("rbRewardDue")).replace("{bonus}", bonus)}
          {f.status === "due" && <span className="block font-normal text-gray-500 mt-0.5">{t("rbDueNote")}</span>}
        </p>
      )}
    </li>
  );
}
