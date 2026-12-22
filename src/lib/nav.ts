// ─── Site navigation: one list for the desktop sidebar and the phone menu ────
import {
  BookOpenCheck, CalendarDays, ClipboardList, MessageSquareHeart, UserCog,
  Award, BookOpen, Bot, CalendarPlus, GraduationCap, HelpCircle, Home, LayoutDashboard, MessageCircle,
  Languages, Package, SpellCheck, Settings, ShoppingBag, Sparkles, Star, Trophy, Users, type LucideIcon,
} from "lucide-react";
import { STORE_URL } from "@/lib/store";
import { TEACH_URL } from "@/lib/teach";
import { ACHIEVEMENTS_ENABLED } from "@/lib/achievements-flag";
import { PACKAGES_ENABLED } from "@/lib/features";

export interface Item { tab?: string; href: string; en: string; zh: string; icon: LucideIcon; external?: boolean; newTab?: boolean; guardianOnly?: boolean; guestOnly?: boolean }
/** hideTitle: no heading is shown; the group is separated by spacing only. `en` stays as the React key. */
export interface Group { en: string; zh: string; items: Item[]; signedInOnly?: boolean; hideTitle?: boolean }

export const GROUPS: Group[] = [
  {
    en: "My learning", zh: "我的學習", signedInOnly: true, hideTitle: true,
    items: [
      { href: "/dashboard", en: "Dashboard", zh: "學習總覽", icon: LayoutDashboard, guardianOnly: true },
      { href: "/bookings/mine", en: "My kids' lessons", zh: "孩子的課程", icon: BookOpen, guardianOnly: true },
      // Not guardianOnly: a kid login sees its own XP here.
      { href: "/progress", en: "Coins", zh: "金幣", icon: Star },
      // Not guardianOnly: a kid login practises its own words here.
      { href: "/words", en: "English words", zh: "英文單字", icon: SpellCheck },
    ],
  },
  {
    en: "Academy", zh: "學院", hideTitle: true,
    items: [
      { href: "/", en: "Home", zh: "首頁", icon: Home, guestOnly: true },
      { href: "/coaches", en: "Coaches & programs", zh: "教練與課程", icon: Users, guestOnly: true },
      { href: "/ai-for-kids", en: "AI for kids", zh: "AI 兒童課程", icon: Bot, guardianOnly: true },
      { href: "/book", en: "Book a lesson", zh: "預約課程", icon: CalendarPlus, guardianOnly: true },
      ...(PACKAGES_ENABLED ? [{ href: "/packages", en: "Lesson packages", zh: "課程套票", icon: Package, guardianOnly: true }] : []),
      ...(ACHIEVEMENTS_ENABLED ? [] : [{ href: "/achievements", en: "How coins work", zh: "金幣怎麼賺", icon: Sparkles }]),
    ],
  },
  {
    en: "Account", zh: "帳戶", signedInOnly: true, hideTitle: true,
    items: [
      ...(ACHIEVEMENTS_ENABLED ? [{ href: "/achievements", en: "Achievements", zh: "家長成就", icon: Award, guardianOnly: true }] : []),
      { href: "/settings", en: "Settings", zh: "設定", icon: Settings, guardianOnly: true },
    ],
  },
  {
    en: "More", zh: "更多",
    items: [
      { href: STORE_URL, en: "Artecks Store", zh: "Artecks 商店", icon: ShoppingBag, external: true, guardianOnly: true },
      { href: "/coach", en: "For coaches", zh: "教練專區", icon: GraduationCap, guardianOnly: true },
      { href: TEACH_URL, en: "Be a teacher", zh: "成為老師", icon: Languages, guardianOnly: true },
      { href: "/#faq", en: "FAQ", zh: "常見問題", icon: HelpCircle },
      { href: "/#line-contact", en: "Contact", zh: "聯絡我們", icon: MessageCircle },
    ],
  },
];



// Coach mode (Fiverr-style "switch to selling"): the whole menu becomes the
// coach's workspace. Each item opens a tab of the coach dashboard (/coach?tab=…).
export const COACH_GROUPS: Group[] = [
  {
    en: "Coaching", zh: "教學",
    items: [
      { href: "/coach?tab=sessions", tab: "sessions", en: "My sessions", zh: "我的課程", icon: ClipboardList },
      { href: "/coach?tab=homework", tab: "homework", en: "Homework", zh: "作業", icon: BookOpenCheck },
      { href: "/coach?tab=availability", tab: "availability", en: "Calendar & hours", zh: "行事曆與時段", icon: CalendarDays },
      { href: "/coach?tab=profile", tab: "profile", en: "My profile", zh: "我的檔案", icon: UserCog },
    ],
  },
  {
    en: "Students", zh: "學生",
    items: [
      // Coach mode lists the coach's students here; parent mode lists only the account's own children.
      { href: "/words", en: "English words", zh: "英文單字", icon: SpellCheck },
      ...(PACKAGES_ENABLED ? [{ href: "/coach?tab=packages", tab: "packages", en: "Packages left", zh: "套票剩餘", icon: Package }] : []),
      { href: "/coach?tab=feedback", tab: "feedback", en: "Parent feedback", zh: "家長回饋", icon: MessageSquareHeart },
      { href: "/coach?tab=arena", tab: "arena", en: "Academy Arena", zh: "Academy Arena", icon: Trophy },
    ],
  },
  {
    en: "More", zh: "更多",
    items: [
      { href: STORE_URL, en: "Artecks Store", zh: "Artecks 商店", icon: ShoppingBag, external: true },
      { href: "/coaches", en: "Coaches page", zh: "教練與課程", icon: Users },
      { href: "/#faq", en: "FAQ", zh: "常見問題", icon: HelpCircle },
      { href: "/#line-contact", en: "Contact", zh: "聯絡我們", icon: MessageCircle },
    ],
  },
];
