"use client";
// The spot where a signed-in parent sees their kids: an invitation to log in.
import Link from "next/link";
import LineLoginButton from "./LineLoginButton";
import { useLanguage } from "@/lib/i18n/LanguageContext";

export default function LoginCard() {
  const zh = useLanguage().locale === "zh";
  return (
    <section className="rounded-3xl bg-white border border-[#E2DDD2] p-5 sm:p-6 shadow-sm grid gap-5 md:grid-cols-2 md:items-center">
      <div>
        <h2 className="font-serif-tc text-2xl font-black text-[#13223F]">{zh ? "孩子的學習進度" : "Your kids' progress"}</h2>
        <p className="mt-1.5 text-sm text-gray-700">{zh ? "登入後即可查看孩子上過的課、累積的金幣和教練的紀錄。" : "Log in to see their lessons, coins and coach notes."}</p>
      </div>
      <div className="flex flex-col gap-3">
        <LineLoginButton next="/dashboard" label={zh ? "使用 LINE 登入" : "Continue with LINE"} />
        <p className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm font-bold text-[#A07C34]">
          <Link href="/login?next=/dashboard">{zh ? "用 Email 登入" : "Log in with email"}</Link>
          <Link href="/signup">{zh ? "註冊新帳號" : "Create an account"}</Link>
        </p>
      </div>
    </section>
  );
}
