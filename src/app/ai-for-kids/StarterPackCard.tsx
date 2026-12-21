"use client";
// The AI Starter Pack: what it includes, and where a parent claims it for each child.

import Link from "next/link";
import { useEffect, useState } from "react";
import CoinIcon from "@/app/components/CoinIcon";
import { useAuth } from "@/app/components/AuthContext";
import { loadPack, packBookUrl, type Pack } from "@/lib/starter-pack";

const btn = "inline-block rounded-2xl bg-[#13223F] px-5 py-3 text-center text-sm font-bold text-white hover:bg-[#1C3157] transition-colors";

export default function StarterPackCard({ zh }: { zh: boolean }) {
  const { user, isLoading } = useAuth();
  const [pack, setPack] = useState<Pack | null>(null);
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
  if (!pack) return null;

  const { offer, kids } = pack;
  const price = `NT$${offer.price_twd.toLocaleString("en-US")}`;
  const [min, max] = offer.ages;

  return (
    <section id="starter-pack" className="scroll-mt-20 rounded-3xl bg-[#FFF6D1] border-2 border-[#FFD43B] p-5 sm:p-6">
      <h2 className="text-xl font-black text-[#13223F]">
        <CoinIcon /> {zh ? `AI 入門組合：${price}` : `AI Starter Pack: ${price}`}
      </h2>
      <ul className="mt-3 flex flex-col gap-1.5 text-sm text-gray-800 list-disc pl-5">
        <li>{zh ? "包含第一堂一對一 AI 課（60 分鐘）和 AI 練習本" : "Includes the first 1-on-1 AI lesson (60 minutes) and the AI workbook"}</li>
        <li>{zh ? `孩子累積 ${offer.coins} 金幣即可解鎖。金幣不會被扣除，可以繼續累積` : `Unlocks when your child reaches ${offer.coins} coins. The coins aren't used up, so your child keeps saving`}</li>
        <li>{zh ? "每位孩子限用一次，兄弟姊妹可各用一次" : "Once per child. Brothers and sisters can each use it once"}</li>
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
              {k.status === "unlocked" ? (
                <Link href={packBookUrl(k)} className={btn}>{zh ? `為 ${k.name} 領取並選時間` : `Claim for ${k.name} and pick a time`}</Link>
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
    </section>
  );
}
