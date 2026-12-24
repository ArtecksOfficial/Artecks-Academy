"use client";
// The AI Starter Pack: what it includes, and where a parent claims it for each child.

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import CoinIcon from "@/app/components/CoinIcon";
import { useAuth } from "@/app/components/AuthContext";
import PackCountdown from "./PackCountdown";
import { claimPack, hasClaimed, loadPack, packBookUrl, type English, type Pack, type PackKid } from "@/lib/starter-pack";

const btn = "inline-block rounded-2xl bg-[#13223F] px-5 py-3 text-center text-sm font-bold text-white hover:bg-[#1C3157] transition-colors";

const ENGLISH: { key: English; en: string; zh: string }[] = [
  { key: "beginner", en: "Beginner: knows some words", zh: "初學：認識一些單字" },
  { key: "ok", en: "Okay: reads simple sentences", zh: "普通：能讀簡單的句子" },
  { key: "strong", en: "Strong: reads books in English", zh: "很好：能讀英文書" },
];

export default function StarterPackCard({ zh }: { zh: boolean }) {
  const { user, isLoading } = useAuth();
  const [pack, setPack] = useState<Pack | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [asking, setAsking] = useState<number | null>(null); // the child whose English level we ask for
  const [failed, setFailed] = useState(false);
  const [ended, setEnded] = useState(false); // the countdown reached zero while the page was open
  const onEnd = useCallback(() => setEnded(true), []);
  useEffect(() => {
    if (isLoading) return;
    let alive = true;
    loadPack().then((p) => {
      if (!alive) return;
      setPack(p);
      // The card appears after the page does, so a #starter-pack link has to be followed again.
      if (p && window.location.hash === "#starter-pack") {
        requestAnimationFrame(() => document.getElementById("starter-pack")?.scrollIntoView());
      }
    });
    return () => { alive = false; };
  }, [user, isLoading]);
  async function claim(k: PackKid, english: English) {
    setBusy(k.id); setFailed(false);
    const p = await claimPack(k, english, k.status === "locked");
    if (p) { setPack(p); setAsking(null); } else setFailed(true);
    setBusy(null);
  }
  if (!pack) return null;

  const { offer, kids } = pack;
  const price = `NT$${offer.price_twd.toLocaleString("en-US")}`;
  const [min, max] = offer.ages;
  const closed = ended || offer.claims_open === false;
  const full = offer.full_price_twd ? `NT$${offer.full_price_twd.toLocaleString("en-US")}` : "";

  return (
    <section id="starter-pack" className="scroll-mt-20 rounded-3xl bg-[#FFF6D1] border-2 border-[#FFD43B] p-5 sm:p-6">
      <div className="mb-4 border-b border-[#FFD43B] pb-4">
        <p className="text-base sm:text-lg font-black text-[#13223F] text-balance">
          {zh ? "林口正在成為 AI 重鎮，您的孩子準備好了嗎？" : "Linkou is becoming an AI hub. Is your child ready for it?"}
        </p>
        <p className="mt-0.5 text-sm text-gray-800">
          {zh ? "新北市正在林口打造「國際 AI+ 智慧園區」。" : "New Taipei City is building an international AI and smart-tech park right here in Linkou."}
        </p>
      </div>
      <h2 className="text-xl font-black text-[#13223F]">{zh ? "AI 入門組合" : "AI Starter Pack"}</h2>
      <p className="mt-1 text-sm font-semibold text-gray-800">
        {zh ? "第一堂一對一 AI 課（60 分鐘）＋一本 AI 練習本" : "First 1-on-1 AI lesson (60 minutes) + an AI workbook"}
      </p>
      <dl className={`mt-4 grid gap-2.5 ${full ? "grid-cols-2" : ""}`}>
        <div className="rounded-2xl bg-[#13223F] px-3 py-3.5 text-center text-white">
          <dt className="text-xs font-bold"><CoinIcon /> {zh ? `滿 ${offer.coins} 金幣` : `With ${offer.coins} coins`}</dt>
          <dd className="mt-1 text-2xl font-black">{price}</dd>
        </div>
        {full && (
          <div className="rounded-2xl bg-white px-3 py-3.5 text-center text-[#13223F]">
            <dt className="text-xs font-bold">{zh ? `未滿 ${offer.coins} 金幣` : `Under ${offer.coins} coins`}</dt>
            <dd className="mt-1 text-2xl font-black">{full}</dd>
          </div>
        )}
      </dl>
      {closed ? (
        <p role="status" className="mt-4 rounded-2xl bg-white px-4 py-3 text-sm font-bold text-[#13223F]">
          {zh ? "領取已截止。已領取的家庭不受影響。" : "Claims have closed. Families who already claimed keep their pack."}
        </p>
      ) : offer.claims_end && <PackCountdown zh={zh} end={offer.claims_end} startsOn={offer.starts_on} onEnd={onEnd} />}
      <p className="mt-3 text-sm text-gray-800">
        {zh ? "金幣不會被扣除。每位孩子限用一次，兄弟姊妹可各用一次。領取時不用付款，選好時間並確認地點後才付款。"
            : "Coins aren't used up. Once per child, and brothers and sisters can each use it. Claiming is free: you pay after picking a time and once we confirm the place."}
      </p>

      {!user ? (
        <div className="mt-4">
          <Link href="/login?next=/ai-for-kids" className={btn}>{closed ? (zh ? "登入查看" : "Log in to see yours") : zh ? "登入領取" : "Log in to claim it"}</Link>
        </div>
      ) : kids.length === 0 ? (
        <div className="mt-4">
          <Link href="/progress" className={btn}>{zh ? "新增孩子" : "Add your child"}</Link>
        </div>
      ) : (
        <ul className="mt-4 flex flex-col gap-2">
          {kids.map((k) => (
            <li key={k.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl bg-white px-4 py-3">
              <p className="text-sm text-[#13223F]">
                <b className="font-black">{k.name}</b>
                <span className="ml-2 whitespace-nowrap"><CoinIcon /> {k.coins.toLocaleString("en-US")} {zh ? "金幣" : "coins"}</span>
              </p>
              {closed && !hasClaimed(k) ? (
                <p className="text-sm font-semibold text-gray-600">{zh ? "已截止" : "Closed"}</p>
              ) : (k.status === "unlocked" || (k.status === "locked" && full)) && asking === k.id ? (
                <fieldset className="w-full" disabled={busy !== null}>
                  <legend className="text-sm font-bold text-[#13223F]">{zh ? `${k.name} 的英文程度如何？` : `How is ${k.name}'s English?`}</legend>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    {ENGLISH.map((e) => (
                      <button key={e.key} type="button" onClick={() => claim(k, e.key)}
                        className="rounded-xl border-2 border-[#13223F] px-3 py-3 text-left text-sm font-bold text-[#13223F] hover:bg-[#13223F] hover:text-white disabled:opacity-60 transition-colors">
                        {zh ? e.zh : e.en}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ) : k.status === "unlocked" ? (
                <button type="button" onClick={() => { setAsking(k.id); setFailed(false); }} disabled={busy !== null} className={`${btn} disabled:opacity-60`}>
                  {zh ? `為 ${k.name} 領取` : `Claim for ${k.name}`}
                </button>
              ) : k.status === "locked" && full ? (
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-sm font-semibold text-gray-600">{zh ? `再 ${offer.coins - k.coins} 金幣` : `${offer.coins - k.coins} more coins`}</span>
                  <button type="button" onClick={() => { setAsking(k.id); setFailed(false); }} disabled={busy !== null} className={`${btn} disabled:opacity-60`}>
                    {zh ? `原價 ${full} 參加` : `Join at ${full}`}
                  </button>
                </div>
              ) : k.status === "ready" ? (
                <p className="flex flex-wrap items-center gap-3 text-sm font-bold text-[#13223F]">
                  {zh ? "✓ 已領取！" : "✓ Claimed!"} <Link href={packBookUrl(k)} className={btn}>{zh ? "選擇上課時間" : "Pick a time"}</Link>
                </p>
              ) : k.status === "claimed" ? (
                <p role="status" className="w-full text-sm text-[#13223F]">
                  <b>{zh ? "✓ 已領取！" : "✓ Claimed!"}</b>{" "}
                  {zh ? "我們會用 LINE 通知您選擇上課時間。" : "We'll message you on LINE to pick a time for the first lesson."}
                </p>
              ) : (
                <p className="text-sm font-semibold text-gray-600">
                  {k.status === "used" ? (zh ? "✓ 已使用" : "✓ Already used")
                    : k.status === "age" ? (zh ? `適合 ${min}–${max} 歲` : `For ages ${min}–${max}`)
                    : (zh ? `再 ${offer.coins - k.coins} 金幣就能解鎖` : `${offer.coins - k.coins} more coins to unlock it`)}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      {failed && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{zh ? "領取失敗，請再試一次。" : "That didn't work. Please try again."}</p>}
    </section>
  );
}
