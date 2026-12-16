"use client";

import SiteHeader from "@/app/components/SiteHeader";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle, Clock, Copy, MapPin } from "lucide-react";
import { LanguageToggle, useLanguage } from "@/lib/i18n/LanguageContext";
import { GEMS_ENABLED } from "@/lib/gems";
import { routes } from "@/lib/platform";
import { ReferralShare } from "@/app/components/Referral";

export interface PayInfo {
  booking_id: number;
  report_token?: string;
  student_name: string;
  title: string;
  start_time: string;
  end_time: string | null;
  location_name: string;
  location_address: string;
  private_access_notes: string;
  coach_name: string;
  amount_twd: number;
  payment_status: "pending" | "paid";
  payment_method: string;
  status: "confirmed" | "attended" | "cancelled";
  transfer_reported: boolean;
  methods: { ecpay: boolean; linepay: boolean };
  bank: { bank_name: string; bank_code: string; account: string; holder: string } | null;
  contact_line_id: string;
  referral_url?: string | null;
  referral_coach_name?: string;
  referral_discount_twd?: number;
  referral_discount_kind?: "" | "welcome" | "reward" | "trial";
  // LINE welcome / thank-you credit, worded as on the LINE pay link ("" when none), e.g. "🎁 Welcome gift −NT$200"
  discount_label?: { zh: string; en: string };
  feedback?: "ok" | "not_attended" | "too_late" | "done";
  // Dec 9 2026: the coupon on this lesson (applied automatically): original → coupon line → final,
  // and 下次再用 / Save for later.
  coupon?: PayCoupon;
}

export interface PayCoupon {
  applied: boolean;
  saved_for_later: boolean;
  original_twd: number;
  off_twd: number;
  final_twd: number;
  label: { zh: string; en: string } | null;
  can_save: boolean;
  can_use: boolean;
  locked: boolean;
}

interface CouponUpdate { amount_twd: number; coupon: PayCoupon; discount_label: { zh: string; en: string }; referral_discount_twd: number }

function fmt(iso: string, locale: string) {
  return new Date(iso).toLocaleString(locale === "en" ? "en-US" : "zh-TW", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function lineUrl(id: string) {
  return `https://line.me/R/ti/p/${encodeURIComponent(id.startsWith("@") ? id : `~${id}`)}`;
}

export default function PayClient({ info, token }: { info: PayInfo | null; token: string }) {
  const { t, locale } = useLanguage();
  const [reported, setReported] = useState(info?.transfer_reported ?? false);
  const [last5, setLast5] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // LINE Pay: one tap only (each new attempt uses a LINE Pay API call), and
  // show the reason when the server sends the parent back here.
  const [openingLinePay, setOpeningLinePay] = useState(false);
  const [linePayError, setLinePayError] = useState<string | null>(null);
  // After 下次再用 / Save for later (or Use it now): the backend's new price and coupon.
  const [couponUpdate, setCouponUpdate] = useState<CouponUpdate | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  useEffect(() => {
    setLinePayError(new URLSearchParams(window.location.search).get("lp_error"));
    // Coming back with the browser's Back button: make the button usable again.
    const reset = () => setOpeningLinePay(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  const shell = (children: React.ReactNode) => (
    <div className="min-h-screen" style={{ backgroundColor: "#F6F4EF" }}>
      <SiteHeader />
      <main className="max-w-lg mx-auto px-4 py-8 flex flex-col gap-4">{children}</main>
    </div>
  );

  if (!info) {
    return shell(
      <div className="rounded-3xl bg-white border border-gray-200 p-8 text-center">
        <h1 className="text-lg font-black text-gray-900">{t("payNotFoundTitle")}</h1>
        <p className="text-sm text-gray-600 mt-2">{t("payNotFoundBody")}</p>
      </div>,
    );
  }

  const paid = info.payment_status === "paid";
  const cancelled = info.status === "cancelled";
  const anyOnline = info.methods.ecpay || info.methods.linepay;
  // LINE bookings: the credit line from the backend (welcome gift / thank-you). Otherwise the website
  // referral discount by kind. A "trial" (stopped Dec 5 2026) is never called "half price".
  const amountDue = couponUpdate?.amount_twd ?? info.amount_twd;
  const coupon = couponUpdate?.coupon ?? info.coupon;
  const referralOff = couponUpdate?.referral_discount_twd ?? info.referral_discount_twd;
  const lineCredit = (couponUpdate?.discount_label ?? info.discount_label)?.[locale === "en" ? "en" : "zh"] || "";

  async function changeCoupon(action: "save" | "use") {
    setCouponError(null);
    setCouponBusy(true);
    try {
      const res = await fetch(`/api/pay/coupon/${info!.booking_id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ t: token, action }),
      });
      if (res.status === 409) throw new Error("locked");
      if (!res.ok) throw new Error(String(res.status));
      setCouponUpdate(await res.json());
    } catch (e) {
      setCouponError(e instanceof Error && e.message === "locked" ? t("payCouponLocked") : t("coachError"));
    } finally {
      setCouponBusy(false);
    }
  }
  const discountKey =
    info.referral_discount_kind === "reward"
      ? "refDiscountReward"
      : info.referral_discount_kind === "welcome"
        ? "refDiscountWelcome"
        : info.referral_discount_kind === "trial"
          ? "refDiscountTrial"
          : null;

  async function report(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^\d{5}$/.test(last5)) {
      setError(t("payLast5Invalid"));
      return;
    }
    setSending(true);
    try {
      const res = await fetch(`/api/pay/transfer/${info!.booking_id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ t: token, last5 }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setReported(true);
    } catch {
      setError(t("coachError"));
    } finally {
      setSending(false);
    }
  }

  return shell(
    <>
      <h1 className="font-serif-tc text-2xl font-black text-gray-900">{paid ? t("payPaidTitle") : t("payTitle")}</h1>

      {/* Lesson */}
      <section className="rounded-3xl bg-white border border-gray-200 p-5 shadow-sm">
        <p className="text-base font-black text-gray-900">{info.title}</p>
        <p className="text-sm text-gray-600 mt-1">
          {info.student_name}
          {info.coach_name ? ` · ${t("payCoach")} ${info.coach_name}` : ""}
        </p>
        <p className="flex items-center gap-1.5 text-sm text-gray-700 mt-3">
          <Clock size={14} className="text-gray-400" /> {fmt(info.start_time, locale)}
        </p>
        <a
          href={`https://maps.google.com/?q=${encodeURIComponent(info.location_address || info.location_name)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-sm text-[#A07C34] mt-1 hover:underline"
        >
          <MapPin size={14} /> {info.location_name}
          {info.location_address && <span className="text-gray-500 text-xs">· {info.location_address}</span>}
        </a>
        {paid && info.private_access_notes && (
          <p className="text-xs text-gray-600 mt-2 bg-gray-50 rounded-xl px-3 py-2">{info.private_access_notes}</p>
        )}
        {coupon?.applied && !paid ? (
          // Original price → coupon line → final price (Dec 9 2026). Applied automatically.
          <div className="mt-4 rounded-xl bg-[#FBF5E8] px-3 py-3 text-sm text-[#13223F] flex flex-col gap-1.5">
            <p className="flex items-center justify-between">
              <span>{t("payCouponOriginal")}</span>
              <span className="line-through text-gray-500">NT$ {coupon.original_twd.toLocaleString()}</span>
            </p>
            <p className="text-xs font-bold">{lineCredit}</p>
            <p className="text-xs text-gray-600">{t("payCouponAuto")}</p>
            {coupon.can_save && (
              <button type="button" disabled={couponBusy} onClick={() => changeCoupon("save")}
                className="self-start mt-1 rounded-lg border border-[#C49A4A] px-3 py-1.5 text-xs font-bold text-[#A07C34] disabled:opacity-50">
                {t("payCouponSave")}
              </button>
            )}
          </div>
        ) : coupon?.saved_for_later && !paid && !cancelled ? (
          <div className="mt-4 rounded-xl bg-[#FBF5E8] px-3 py-3 text-xs text-[#13223F] flex flex-col gap-1.5">
            <p className="font-semibold">{t("payCouponSaved")}</p>
            {coupon.can_use && (
              <button type="button" disabled={couponBusy} onClick={() => changeCoupon("use")}
                className="self-start rounded-lg border border-[#C49A4A] px-3 py-1.5 text-xs font-bold text-[#A07C34] disabled:opacity-50">
                {t("payCouponUse")}
              </button>
            )}
          </div>
        ) : lineCredit ? (
          <p className="mt-4 rounded-xl bg-[#FBF5E8] px-3 py-2 text-xs font-semibold text-[#13223F]">{lineCredit}</p>
        ) : (
          !!referralOff &&
          discountKey && (
            <p className="mt-4 flex items-center justify-between rounded-xl bg-[#FBF5E8] px-3 py-2 text-xs font-semibold text-[#13223F]">
              <span>🎁 {t(discountKey)}</span>
              <span>− NT$ {(referralOff ?? 0).toLocaleString()}</span>
            </p>
          )
        )}
        <div className="mt-4 pt-4 border-t border-gray-100 flex items-baseline justify-between">
          <span className="text-xs font-bold uppercase tracking-widest text-gray-400">{t("payAmount")}</span>
          <span className="text-2xl font-black text-gray-900">NT$ {amountDue.toLocaleString()}</span>
        </div>
        {couponError && <p role="alert" className="mt-2 text-xs text-red-700">{couponError}</p>}
        {coupon?.locked && !paid && !cancelled && (coupon.applied || coupon.saved_for_later) && (
          <p className="mt-2 text-xs text-gray-500">{t("payCouponLocked")}</p>
        )}
      </section>

      {cancelled && (
        <p className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{t("payCancelled")}</p>
      )}

      {paid && (
        <div className="rounded-3xl bg-emerald-50 border border-emerald-200 p-6 text-center">
          <CheckCircle size={40} className="mx-auto text-emerald-600 mb-2" />
          <p className="text-sm font-bold text-emerald-800">{t("payPaidBody")}</p>
          <Link href={routes.report(info.booking_id, info.report_token)} className="inline-block mt-3 text-xs font-semibold text-emerald-700 underline">
            {t("viewParentCard")}
          </Link>
        </div>
      )}

      {paid && info.feedback === "ok" && (
        <Link href={`/feedback/${info.booking_id}?t=${encodeURIComponent(token)}`}
          className="block rounded-2xl bg-[#13223F] hover:bg-[#1C3157] text-white text-sm font-bold text-center py-3.5">
          {t(GEMS_ENABLED ? "payFeedbackCta" : "payFeedbackCtaXp")}
        </Link>
      )}

      {paid && info.referral_url && <ReferralShare url={info.referral_url} />}

      {!paid && !cancelled && (
        <>
          {/* Online */}
          {anyOnline && (
            <section className="rounded-3xl bg-white border border-gray-200 p-5 shadow-sm flex flex-col gap-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">{t("payOnline")}</h2>
              {info.methods.linepay && (
                <a
                  href={`/api/pay/linepay/${info.booking_id}?t=${encodeURIComponent(token)}`}
                  onClick={(e) => {
                    if (openingLinePay) {
                      e.preventDefault();
                      return;
                    }
                    setOpeningLinePay(true);
                    setLinePayError(null);
                  }}
                  aria-disabled={openingLinePay}
                  className={`flex items-center justify-center gap-2 w-full rounded-2xl py-3.5 text-sm font-bold text-white shadow-sm ${openingLinePay ? "opacity-70 cursor-wait" : ""}`}
                  style={{ backgroundColor: "#06C755" }}
                >
                  {openingLinePay ? t("payLinePayOpening") : "LINE Pay"}
                </a>
              )}
              {info.methods.linepay && linePayError && (
                <p className="text-xs text-red-600 text-center" role="alert">{linePayError}</p>
              )}
              {info.methods.ecpay && (
                <a
                  href={`/api/pay/ecpay/${info.booking_id}`}
                  className="flex items-center justify-center gap-2 w-full rounded-2xl py-3.5 text-sm font-bold text-white shadow-sm"
                  style={{ backgroundColor: "#0066CC" }}
                >
                  {t("payEcpay")}
                </a>
              )}
            </section>
          )}

          {/* Bank transfer */}
          {info.bank && (
            <section className="rounded-3xl bg-white border border-gray-200 p-5 shadow-sm">
              <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">{t("payBank")}</h2>
              <dl className="grid grid-cols-[96px_1fr] gap-y-1.5 text-sm">
                <dt className="text-gray-500">{t("payBankName")}</dt>
                <dd className="text-gray-900">{info.bank.bank_name}{info.bank.bank_code ? ` (${info.bank.bank_code})` : ""}</dd>
                <dt className="text-gray-500">{t("payBankAccount")}</dt>
                <dd className="text-gray-900 font-mono flex items-center gap-2">
                  {info.bank.account}
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(info.bank!.account).then(() => setCopied(true)).catch(() => {});
                    }}
                    className="text-[#A07C34]"
                    aria-label={t("payCopy")}
                  >
                    <Copy size={14} />
                  </button>
                  {copied && <span className="text-xs text-emerald-600">✓</span>}
                </dd>
                {info.bank.holder && (
                  <>
                    <dt className="text-gray-500">{t("payBankHolder")}</dt>
                    <dd className="text-gray-900">{info.bank.holder}</dd>
                  </>
                )}
              </dl>

              {reported ? (
                <p className="mt-4 rounded-2xl bg-sky-50 border border-sky-200 px-4 py-3 text-sm text-sky-800">{t("payReportedBody")}</p>
              ) : (
                <form onSubmit={report} className="mt-4 flex flex-col gap-2">
                  <label htmlFor="last5" className="text-xs font-semibold text-gray-600">{t("payLast5Label")}</label>
                  <div className="flex gap-2">
                    <input
                      id="last5"
                      inputMode="numeric"
                      maxLength={5}
                      value={last5}
                      onChange={(e) => setLast5(e.target.value.replace(/\D/g, ""))}
                      placeholder="12345"
                      className="flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm font-mono tracking-widest focus:outline-none focus:border-[#C49A4A]"
                    />
                    <button type="submit" disabled={sending}
                      className="rounded-xl bg-[#13223F] hover:bg-[#1C3157] disabled:opacity-60 text-white text-sm font-bold px-4">
                      {t("payReport")}
                    </button>
                  </div>
                  {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
                </form>
              )}
            </section>
          )}

          {!anyOnline && !info.bank && (
            <p className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">{t("payContactUs")}</p>
          )}
        </>
      )}

      {info.contact_line_id && (
        <a href={lineUrl(info.contact_line_id)} target="_blank" rel="noopener noreferrer"
          className="text-center text-xs font-semibold text-gray-500 hover:text-gray-800">
          {t("payQuestions")} LINE {info.contact_line_id}
        </a>
      )}
    </>,
  );
}
