"use client";

import CoinIcon from "@/app/components/CoinIcon";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthContext";
import { getAccessToken } from "@/lib/auth-client";
import { PACKAGES_ENABLED } from "@/lib/features";

interface WalletData {
  xp: number;
  coupons: number;
}

interface Props {
  /** "dark" = used on dark hero headers; "light" = used on white bg headers */
  variant?: "dark" | "light";
  locale?: string;
}

export default function AuthButton({ variant = "light", locale = "en" }: Props) {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const dark = variant === "dark";
  const zh = locale === "zh";

  // Fetch wallet when user is logged in
  useEffect(() => {
    if (!user) return;
    const token = getAccessToken();
    if (!token) return;
    fetch("/api/wallet", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.xp === "number") {
          // Family Academy XP + usable store coupons (gem balances aren't shown, Nov 2026).
          setWallet({ xp: data.academy_xp ?? 0, coupons: data.active_coupons ?? 0 });
        }
      })
      .catch(() => {});
  }, [user]);

  // Close menu on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  if (isLoading) {
    return (
      <div
        className={`h-8 w-24 rounded-full animate-pulse ${dark ? "bg-white/10" : "bg-gray-200"}`}
      />
    );
  }

  if (!user) {
    return (
      <button
        onClick={() => router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`)}
        className="text-xs font-bold bg-[#0E1E3A] hover:bg-[#1C3157] text-white px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap"
      >
        {zh ? "登入 / 註冊" : "Log in"}
      </button>
    );
  }

  const displayName = user.first_name || user.username;

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      {wallet && (
        <>
          <span title={zh ? "我的金幣" : "My coins"} className="flex items-center gap-1 bg-[#0E1E3A]/5 text-[#13223F] border border-[#0E1E3A]/15 text-xs font-bold px-2.5 py-1 rounded-full tabular-nums whitespace-nowrap">
            <CoinIcon /> {wallet.xp.toLocaleString()} {zh ? "金幣" : "coins"}
          </span>
          {wallet.coupons > 0 && <a href="https://store.artecks.com/coupons" title={zh ? "可用的商店折扣券" : "Store coupons you can use"} className="flex items-center gap-1 bg-[#FBF5E8] text-[#A07C34] border border-[#E7C98A] text-xs font-bold px-2.5 py-1 rounded-full tabular-nums whitespace-nowrap hover:border-[#C49A4A]">
            🎟 {wallet.coupons.toLocaleString()}
          </a>}
        </>
      )}

      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setMenuOpen((o) => !o)}
          className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full transition-colors ${
            dark
              ? "bg-white/10 hover:bg-white/20 text-white"
              : "border border-[#E7C98A] text-[#A07C34] hover:bg-[#FBF5E8]"
          }`}
        >
          <span
            className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold text-white ${
              dark ? "bg-[#13223F]" : "bg-[#13223F]"
            }`}
          >
            {displayName[0]?.toUpperCase()}
          </span>
          <span className="hidden sm:inline max-w-[8rem] truncate">{displayName}</span>
          <svg className="w-3 h-3 opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {menuOpen && (
          <div className="absolute right-0 mt-2 w-52 bg-white border border-gray-200 rounded-xl shadow-xl py-1 z-50">
            <div className="px-4 py-2 border-b border-gray-100">
              <p className="text-xs text-gray-400">{zh ? "已登入" : "Signed in as"}</p>
              <p className="text-sm text-gray-800 font-semibold truncate">{user.email}</p>
            </div>
            {user.account_id && (
              <div className="px-4 py-1.5 border-b border-gray-100">
                <p className="text-xs text-gray-400 font-mono">{user.account_id}</p>
              </div>
            )}
            {wallet && (
              <div className="px-4 py-2 border-b border-gray-100 flex items-center gap-3">
                <span className="text-xs font-bold text-[#13223F]"><CoinIcon /> {wallet.xp.toLocaleString()} {zh ? "金幣" : "coins"}</span>
                {wallet.coupons > 0 && <span className="text-xs font-bold text-[#A07C34]">🎟 {wallet.coupons.toLocaleString()} {zh ? "張折扣券" : wallet.coupons === 1 ? "coupon" : "coupons"}</span>}
              </div>
            )}
            {[
              ["/dashboard", zh ? "學習總覽" : "Dashboard"],
              ["/bookings/mine", zh ? "我的預約" : "My bookings"],
              ...(PACKAGES_ENABLED ? [["/packages", zh ? "我的套票" : "My packages"]] : []),
              ["/progress", zh ? "孩子的金幣" : "My kids' coins"],
            ].map(([href, label]) => (
              <a key={href} href={href} onClick={() => setMenuOpen(false)}
                className="block px-4 py-2 text-sm text-[#A07C34] hover:bg-[#FBF5E8] transition-colors">
                {label}
              </a>
            ))}
            <button
              onClick={async () => {
                setMenuOpen(false);
                await logout();
                router.push("/");
              }}
              className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50 transition-colors"
            >
              {zh ? "登出" : "Sign out"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
