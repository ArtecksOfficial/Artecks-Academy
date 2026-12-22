"use client";
// The AI Starter Pack: what it includes, and where a parent claims it for each child.

import Link from "next/link";
import { useEffect, useState } from "react";
import CoinIcon from "@/app/components/CoinIcon";
import { useAuth } from "@/app/components/AuthContext";
import { claimPack, loadPack, packBookUrl, type English, type Pack, type PackKid } from "@/lib/starter-pack";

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
  const full = offer.full_price_twd ? `NT$${offer.full_price_twd.toLocaleString("en-US")}` : "";

  return (
    <section id="starter-pack" className="scroll-mt-20 rounded-3xl bg-[#FFF6D1] border-2 border-[#FFD43B] p-5 sm:p-6">
      <h2 className="text-xl font-black text-[#13223F]">
        <CoinIcon /> {zh ? `AI 入門組合：${price}` : `AI Starter Pack: ${price}`}
      </h2>
      <ul className="mt-3 flex flex-col gap-1.5 text-sm text-gray-800 list-disc pl-5">
        <li>{zh ? "包含第一堂一對一 AI 課（60 分鐘）和一本 AI 練習本，依孩子的年齡和英文程度挑選" : "Includes the first 1-on-1 AI lesson (60 minutes) and an AI workbook chosen for your child's age and English"}</li>
        <li>{zh ? `孩子累積 ${offer.coins} 金幣即可解鎖。金幣不會被扣除，可以繼續累積` : `Unlocks when your child reaches ${offer.coins} coins. The coins aren't used up, so your child keeps saving`}</li>
        {full && <li>{zh ? `還沒有 ${offer.coins} 金幣？也可以用原價 ${full} 參加` : `Not at ${offer.coins} coins yet? Join at the regular price, ${full}`}</li>}
        <li>{zh ? "每位孩子限用一次，兄弟姊妹可各用一次" : "Once per child. Brothers and sisters can each use it once"}</li>
        <li>{zh ? "領取後選擇上課時間，確認地點後才付款" : "Claim it, then pick a lesson time. You pay after we confirm the place"}</li>
      </ul>

      {!user ? (
        <div className="mt-4">
          <Link href="/login?next=/ai-for-kids" className={btn}>{zh ? "登入查看孩子是否已解鎖" : "Log in to see if your child has unlocked it"}</Link>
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
              {(k.status === "unlocked" || (k.status === "locked" && full)) && asking === k.id ? (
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
