"use client";
// ─── Main menu on wide screens: a slim top bar + a panel that slides in ──────
// The panel starts closed on every page. ☰ opens it; while it is open the page
// behind is dimmed and can't be used. ✕, the dimmed area, Esc or picking a link
// closes it. Below `lg`, SiteHeader and MobileNav do this job instead.
// The same bar for everyone. Visitors also get log in and language buttons here;
// signed-in parents change the language in Settings.

import CoinIcon from "@/app/components/CoinIcon";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { ArrowLeftRight, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "./AuthContext";
import { getAccessToken } from "@/lib/auth-client";
import { getKidSession } from "@/lib/kid-mode";
import { LanguageToggle, useLanguage } from "@/lib/i18n/LanguageContext";
import LegalLinks from "./LegalLinks";
import NotificationBell from "./NotificationBell";
import { COACH_GROUPS, GROUPS, type Item } from "@/lib/nav";
import { useMode } from "./ModeContext";
import AuthButton from "./AuthButton";

export default function SiteSidebar() {
  const { locale } = useLanguage();
  const zh = locale === "zh";
  const path = usePathname() || "/";
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();
  const [wallet, setWallet] = useState<{ xp: number; coupons: number } | null>(null);
  const [kidMode, setKidMode] = useState(false);
  const { isCoach, mode, switchTo, coachTab } = useMode();

  useEffect(() => { setKidMode(getKidSession() !== null); }, [path, user]);

  useEffect(() => {
    if (!user) { setWallet(null); return; }
    const token = getAccessToken();
    if (!token) return;
    fetch("/api/wallet", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d && typeof d.xp === "number") setWallet({ xp: d.academy_xp ?? 0, coupons: d.active_coupons ?? 0 }); })
      .catch(() => {});
  }, [user]);

  const isActive = (href: string, item?: Item) =>
    item?.tab ? path === "/coach" && coachTab === item.tab
      : href.startsWith("/#") || href.startsWith("http") ? false : href === "/" ? path === "/" : path === href || path.startsWith(href + "/");
  // Coaches switch with the mode button, so "For coaches" only shows for others.
  const groups = mode === "coach" ? COACH_GROUPS
    : GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !(isCoach && i.href === "/coach")) }));

  const name = user ? (user.first_name || user.username || user.email) : "";

  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  useEffect(() => { setOpen(false); }, [path]);

  useEffect(() => {
    if (!open) return;
    const button = opener.current;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    // Made narrower than `lg` while open: the panel is hidden there, so the page must scroll again.
    const wide = window.matchMedia("(min-width: 1024px)");
    const onSize = () => { if (!wide.matches) setOpen(false); };
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onSize);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.querySelector("button")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onSize);
      document.body.style.overflow = prev;
      button?.focus();
    };
  }, [open]);

  // Tab stays inside the open menu.
  function keepFocus(e: ReactKeyboardEvent) {
    if (e.key !== "Tab" || !panel.current) return;
    const all = panel.current.querySelectorAll<HTMLElement>("a[href], button");
    const first = all[0], last = all[all.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  const home = user ? (kidMode ? "/progress" : "/dashboard") : "/";

  return (
    <>
    <div className="hidden lg:flex sticky top-0 z-40 h-14 items-center gap-3 border-b border-[#E2DDD2] bg-white/95 px-4 backdrop-blur">
      <button ref={opener} type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-haspopup="dialog"
        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-bold text-[#13223F] hover:bg-[#F6F4EF]">
        <Menu size={20} aria-hidden /> {zh ? "選單" : "Menu"}
      </button>
      <Link href={home} className="flex items-center gap-2.5">
        <img src="/logo.png" alt="" className="h-8 w-auto" />
        <span className="text-sm font-black text-[#13223F]">Artecks Academy</span>
      </Link>
      <span className="flex-1" />
      {wallet && mode !== "coach" && (
        <Link href="/progress" className="rounded-full border border-[#E7C98A] bg-[#FBF5E8] px-3 py-1.5 text-xs font-bold text-[#13223F] hover:border-[#C49A4A]">
          <CoinIcon /> {wallet.xp.toLocaleString()} {zh ? "金幣" : "coins"}
        </Link>
      )}
      {user && !kidMode && <NotificationBell />}
      {!user && <><AuthButton locale={locale} /><LanguageToggle /></>}
    </div>

    {open && (
    <div className="hidden lg:block fixed inset-0 z-[70] bg-[#0E1E3A]/60" onClick={() => setOpen(false)}>
    <aside
      ref={panel}
      role="dialog"
      aria-modal="true"
      aria-label={zh ? "主選單" : "Main menu"}
      onKeyDown={keepFocus}
      onClick={(e) => { e.stopPropagation(); if ((e.target as HTMLElement).closest("a")) setOpen(false); }}
      className="menu-slide flex h-full w-72 flex-col bg-[#0E1E3A] text-white shadow-2xl"
    >
      <div className="flex items-center justify-between pl-5 pr-3 pt-5 pb-4">
        <Link href={home} className="flex items-center gap-3">
          <img src="/logo.png" alt="" className="h-9 w-auto rounded bg-white p-1" />
          <span className="flex flex-col leading-none">
            <span className="text-xs font-bold tracking-[0.22em] uppercase">Artecks</span>
            <span className="mt-1 text-xs font-bold tracking-[0.22em] uppercase text-[#E7C98A]">Academy</span>
          </span>
        </Link>
        <button type="button" onClick={() => setOpen(false)} aria-label={zh ? "關閉選單" : "Close menu"}
          className="rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white">
          <X size={22} aria-hidden />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {mode === "coach" && (
          <p className="mx-3 mb-3 rounded-lg bg-[#C49A4A]/15 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#E7C98A]">{zh ? "教學中" : "Teaching"}</p>
        )}
        {groups.map((group) => {
          if (group.signedInOnly && !user) return null;
          const items = group.items.filter((i) => !(kidMode && i.guardianOnly) && !(user && i.guestOnly));
          if (items.length === 0) return null;
          return (
            <div key={group.en} className="mt-4 first:mt-0">
              {!group.hideTitle && (
                <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">{zh ? group.zh : group.en}</p>
              )}
              <ul className="flex flex-col gap-0.5">
                {items.map((item) => {
                  const active = isActive(item.href, item);
                  const cls = `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                    active ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/5 hover:text-white"}`;
                  const inner = (
                    <>
                      <item.icon size={16} className={active ? "text-[#E7C98A]" : "text-white/50"} aria-hidden />
                      <span className="truncate">{zh ? item.zh : item.en}</span>
                    </>
                  );
                  return (
                    <li key={item.href}>
                      {item.external
                        ? <a href={item.href} className={cls}
                            {...(item.newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{inner}</a>
                        : <Link href={item.href} aria-current={active ? "page" : undefined} className={cls}>{inner}</Link>}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
        <LegalLinks className="mt-5 px-3 text-[11px] text-white/40" />
      </nav>

      <div className="border-t border-white/10 p-3 flex flex-col gap-2">
        {isLoading ? (
          <div className="h-10 rounded-lg bg-white/5 animate-pulse" />
        ) : user ? (
          <>
            {isCoach && !kidMode && (
              <button type="button" onClick={() => { setOpen(false); switchTo(mode === "coach" ? "parent" : "coach"); }}
                className="flex items-center justify-center gap-2 rounded-lg border border-[#C49A4A]/50 py-2 text-xs font-bold text-[#E7C98A] hover:bg-[#C49A4A]/10">
                <ArrowLeftRight size={14} aria-hidden />
                {mode === "coach" ? (zh ? "切換到學習" : "Switch to learning") : (zh ? "切換到教學" : "Switch to teaching")}
              </button>
            )}
            <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
              <span className="h-8 w-8 shrink-0 rounded-full bg-[#C49A4A] text-[#0E1E3A] text-sm font-black flex items-center justify-center">
                {name[0]?.toUpperCase() ?? "?"}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{name}</span>
              {!kidMode && (
                <button type="button" onClick={async () => { await logout(); router.push("/"); }}
                  className="rounded-lg p-2 text-white/50 hover:bg-white/10 hover:text-white" aria-label={zh ? "登出" : "Log out"} title={zh ? "登出" : "Log out"}>
                  <LogOut size={15} />
                </button>
              )}
            </div>
            {wallet && (
              <div className={`grid ${wallet.coupons > 0 ? "grid-cols-2" : "grid-cols-1"} gap-2 text-xs font-bold`}>
                <span className="rounded-lg bg-white/5 px-2.5 py-2 text-center" title={zh ? "我的金幣" : "My coins"}><CoinIcon /> {wallet.xp.toLocaleString()} {zh ? "金幣" : "coins"}</span>
                {wallet.coupons > 0 && <a href="https://store.artecks.com/coupons" className="rounded-lg bg-white/5 px-2.5 py-2 text-center text-[#E7C98A] hover:bg-white/10" title={zh ? "可用的商店折扣券" : "Store coupons you can use"}>
                  🎟 {wallet.coupons.toLocaleString()}
                </a>}
              </div>
            )}
          </>
        ) : (
          <>
            <Link href={`/login?next=${encodeURIComponent(path)}`} className="rounded-lg bg-[#C49A4A] py-2.5 text-center text-sm font-bold text-[#0E1E3A] hover:bg-[#D4AE63]">
              {zh ? "登入" : "Log in"}
            </Link>
            <Link href="/signup" className="rounded-lg bg-white/10 py-2.5 text-center text-sm font-bold text-white hover:bg-white/20">
              {zh ? "註冊" : "Sign up"}
            </Link>
          </>
        )}
      </div>
    </aside>
    </div>
    )}
    </>
  );
}
