"use client";

import SiteHeader from "@/app/components/SiteHeader";
import LineLoginButton from "@/app/components/LineLoginButton";
import { useAuth } from "@/app/components/AuthContext";
import { authHeaders } from "@/lib/auth-client";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { useEffect, useState } from "react";
import { CalendarDays, Loader2, MapPin, Users } from "lucide-react";

interface ClubEvent {
  id: number;
  date: string;
  start_time: string;
  end_time: string;
  when_zh: string;
  when_en: string;
  location: string;
  price_twd: number; // online prepay price (before the door window)
  door_price_twd?: number; // cash / LINE Pay / card in the door window (1 h before start → end)
  capacity: number;
  seats_left: number | null; // null = at the door, no seat limit
  door_open: boolean;
  prepay_required: boolean;
  note: string;
}

// Paying at the door costs more than prepaying online (NT$300 online → NT$350 at the door).
// The backend sends door_price_twd; the fallback only covers an older backend.
const DOOR_SURCHARGE_TWD = 50;
const doorPrice = (ev: ClubEvent) => ev.door_price_twd ?? ev.price_twd + DOOR_SURCHARGE_TWD;
// What a seat costs right now: the door price once the door window is open, else the prepay price.
const seatPrice = (ev: ClubEvent) => (ev.door_open ? doorPrice(ev) : ev.price_twd);

interface ClubNext {
  name_zh: string;
  name_en: string;
  event: ClubEvent | null;
  max_seats: number;
  cancel_rule_zh: string;
  cancel_rule_en: string;
}

const NAVY = "#13223F";
const GOLD = "#A07C34";

export default function ClubClient() {
  const { locale } = useLanguage();
  const zh = locale === "zh";
  const { user, isLoading } = useAuth();
  const [data, setData] = useState<ClubNext | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [seats, setSeats] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needLine, setNeedLine] = useState(false);

  useEffect(() => {
    fetch("/api/club/next", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: ClubNext) => setData(d))
      .catch(() => setLoadFailed(true));
  }, []);

  const ev = data?.event ?? null;
  const maxSeats = ev ? Math.max(0, Math.min(data!.max_seats, ev.seats_left ?? data!.max_seats)) : 0;
  useEffect(() => {
    if (maxSeats && seats > maxSeats) setSeats(maxSeats);
  }, [maxSeats, seats]);

  async function book() {
    if (!ev) return;
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/club/book", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ event_id: ev.id, seats }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.pay_path) {
        window.location.href = d.pay_path;
        return;
      }
      if (d.code === "line_required") setNeedLine(true);
      else if (d.code === "full")
        setError(zh ? `名額不足，目前剩 ${d.seats_left} 位。` : `Not enough seats — ${d.seats_left} left.`);
      else if (r.status === 401 || r.status === 403)
        setError(zh ? "請先用 LINE 登入。" : "Please sign in with LINE first.");
      else setError(d.detail || (zh ? "發生錯誤，請稍後再試。" : "Something went wrong. Please try again."));
    } catch {
      setError(zh ? "發生錯誤，請稍後再試。" : "Something went wrong. Please try again.");
    }
    setBusy(false);
  }

  const card = "rounded-3xl bg-white border border-[#E2DDD2] p-6 sm:p-8 shadow-sm";

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F6F4EF" }}>
      <SiteHeader />
      <main className="max-w-lg mx-auto px-4 py-8 flex flex-col gap-4">
        <div className="text-center">
          <h1 className="text-2xl sm:text-3xl font-black" style={{ color: NAVY }}>
            {data?.name_zh ?? "林口咖啡西洋棋俱樂部"}
          </h1>
          <p className="text-sm text-[#5B6478] mt-1">{data?.name_en ?? "Linkou Coffee Chess Club"}</p>
        </div>

        {!data && !loadFailed && (
          <div className={`${card} flex justify-center`}>
            <Loader2 className="animate-spin text-gray-400" aria-label="Loading" />
          </div>
        )}

        {loadFailed && (
          <div className={`${card} text-center text-sm text-gray-600`}>
            {zh ? "目前無法載入活動資訊，請稍後再試。" : "Couldn't load the event right now. Please try again later."}
          </div>
        )}

        {data && !ev && (
          <div className={`${card} text-center`}>
            <p className="font-bold" style={{ color: NAVY }}>
              {zh ? "下次活動日期即將公布" : "The next date is coming soon"}
            </p>
            <p className="text-sm text-gray-600 mt-2">
              {zh ? "請追蹤我們的 LINE 或 Instagram @linkoucoffeechessclub。" : "Follow us on LINE or Instagram @linkoucoffeechessclub."}
            </p>
          </div>
        )}

        {ev && (
          <>
            <div className={card}>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: GOLD }}>
                {ev.door_open ? (zh ? "今天・現場付款" : "Today · pay at the door") : zh ? "下次活動" : "Next event"}
              </p>
              <div className="mt-3 flex flex-col gap-2 text-[15px]" style={{ color: NAVY }}>
                <p className="flex items-center gap-2 font-bold">
                  <CalendarDays size={18} aria-hidden /> {zh ? ev.when_zh : ev.when_en}
                </p>
                <p className="flex items-start gap-2">
                  <MapPin size={18} className="mt-0.5 shrink-0" aria-hidden /> {ev.location}
                </p>
                <p className="flex items-center gap-2">
                  <Users size={18} aria-hidden />
                  {ev.seats_left === null
                    ? zh ? "現場人數不限" : "No seat limit at the door"
                    : zh ? `線上預付名額：剩 ${ev.seats_left} / ${ev.capacity} 位` : `Online seats: ${ev.seats_left} of ${ev.capacity} left`}
                </p>
              </div>
              <p className="mt-4 text-2xl font-black" style={{ color: NAVY }}>
                NT${seatPrice(ev).toLocaleString()}{" "}
                <span className="text-sm font-semibold text-gray-500">
                  {ev.door_open ? (zh ? "/ 每人・現場付款" : "per person at the door") : zh ? "/ 每人・線上預付" : "per person, prepaid online"}
                </span>
              </p>
              {!ev.prepay_required && !ev.door_open && (
                <p className="mt-1 text-sm font-semibold text-gray-600">
                  {zh ? `現場付款：每人 NT$${doorPrice(ev).toLocaleString()}` : `At the door: NT$${doorPrice(ev).toLocaleString()} per person`}
                </p>
              )}
              {ev.note && <p className="mt-2 text-sm text-gray-600">{ev.note}</p>}
              <p className="mt-2 text-sm text-gray-600">
                {ev.prepay_required
                  ? zh ? "本次活動請先線上預付。" : "Please prepay online for this event."
                  : ev.door_open
                    ? zh ? `今天現場付款每人 NT$${doorPrice(ev).toLocaleString()}：付現，或在下方用 LINE Pay／信用卡付款。` : `Today at the door: NT$${doorPrice(ev).toLocaleString()} per person, in cash or with LINE Pay or card below.`
                    : zh ? `線上預付 NT$${ev.price_twd.toLocaleString()} 並保留座位，或現場付款 NT$${doorPrice(ev).toLocaleString()}。` : `Prepay online for NT$${ev.price_twd.toLocaleString()} and keep a seat, or pay NT$${doorPrice(ev).toLocaleString()} at the door.`}
              </p>
            </div>

            <div className={card}>
              {maxSeats === 0 ? (
                <p className="text-center font-bold" style={{ color: NAVY }}>
                  {zh ? `線上預付名額已滿，歡迎現場付現（NT$${doorPrice(ev).toLocaleString()}）。` : `Online seats are full — you can still pay NT$${doorPrice(ev).toLocaleString()} cash at the door.`}
                </p>
              ) : (
                <>
                  <p className="font-bold" style={{ color: NAVY }}>{zh ? "人數" : "How many people?"}</p>
                  <div className="mt-3 grid grid-cols-6 gap-2">
                    {Array.from({ length: maxSeats }, (_, i) => i + 1).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setSeats(n)}
                        aria-pressed={seats === n}
                        className={`rounded-xl py-3 font-bold border transition-colors ${
                          seats === n ? "text-white border-transparent" : "bg-white text-gray-800 border-gray-200 hover:border-gray-400"
                        }`}
                        style={seats === n ? { backgroundColor: NAVY } : undefined}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <p className="mt-4 text-sm text-gray-600">
                    {zh ? "合計" : "Total"}{" "}
                    <span className="font-black" style={{ color: NAVY }}>NT${(seatPrice(ev) * seats).toLocaleString()}</span>
                    {zh ? "・LINE Pay 或信用卡" : " · LINE Pay or card"}
                  </p>

                  <div className="mt-5">
                    {isLoading ? null : !user || needLine ? (
                      <>
                        <LineLoginButton next="/club" label={zh ? "用 LINE 登入後付款" : "Sign in with LINE to pay"} large />
                        <p className="mt-2 text-xs text-gray-500 text-center">
                          {needLine
                            ? zh ? "請用 LINE 登入，現場掃碼報到時才會顯示「已預付」。" : "Please sign in with LINE so check-in at the café shows you as prepaid."
                            : zh ? "用 LINE 登入，現場掃碼報到時會顯示「已預付」。" : "Signing in with LINE lets check-in at the café show you as prepaid."}
                        </p>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={book}
                        disabled={busy}
                        className="w-full rounded-xl py-4 font-bold text-white disabled:opacity-60 shadow-lg flex items-center justify-center gap-2"
                        style={{ backgroundColor: "#06C755" }}
                      >
                        {busy && <Loader2 size={18} className="animate-spin" aria-hidden />}
                        {zh ? `付款 NT$${(seatPrice(ev) * seats).toLocaleString()}` : `Pay NT$${(seatPrice(ev) * seats).toLocaleString()}`}
                      </button>
                    )}
                    {error && <p role="alert" className="text-sm text-red-600 mt-3 text-center">{error}</p>}
                  </div>
                </>
              )}
            </div>

            <p className="text-xs text-gray-500 text-center px-2">{zh ? data!.cancel_rule_zh : data!.cancel_rule_en}</p>
          </>
        )}
      </main>
    </div>
  );
}
