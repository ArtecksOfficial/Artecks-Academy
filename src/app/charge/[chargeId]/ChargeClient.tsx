"use client";

import SiteHeader from "@/app/components/SiteHeader";
import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle, Copy } from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageContext";

export interface ChargeInfo {
  charge_id: number;
  title: string;
  note: string;
  amount_twd: number;
  payment_status: "pending" | "paid";
  payment_method: string;
  cancelled: boolean;
  // Dec 2026: why it can't be paid right now, e.g. a chess-club event that is full or has started.
  unavailable_reason?: string;
  transfer_reported: boolean;
  methods: { ecpay: boolean; linepay: boolean };
  bank: { bank_name: string; bank_code: string; account: string; holder: string } | null;
  contact_line_id: string;
}

function lineUrl(id: string) {
  return `https://line.me/R/ti/p/${encodeURIComponent(id.startsWith("@") ? id : `~${id}`)}`;
}

export default function ChargeClient({ info, token }: { info: ChargeInfo | null; token: string }) {
  const { t } = useLanguage();
  const [reported, setReported] = useState(info?.transfer_reported ?? false);
  const [last5, setLast5] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // LINE Pay: one tap only (each new attempt is a LINE Pay API call); show why when sent back here.
  const [openingLinePay, setOpeningLinePay] = useState(false);
  const [linePayError, setLinePayError] = useState<string | null>(null);
  useEffect(() => {
    setLinePayError(new URLSearchParams(window.location.search).get("lp_error"));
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
  const cancelled = info.cancelled;
  const anyOnline = info.methods.ecpay || info.methods.linepay;
  const q = `t=${encodeURIComponent(token)}`;

  async function report(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^\d{5}$/.test(last5)) {
      setError(t("payLast5Invalid"));
      return;
    }
    setSending(true);
    try {
      const res = await fetch(`/api/charge/transfer/${info!.charge_id}`, {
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
      <h1 className="font-serif-tc text-2xl font-black text-gray-900">{paid ? t("payPaidTitle") : t("chargeTitle")}</h1>

      <section className="rounded-3xl bg-white border border-gray-200 p-5 shadow-sm">
        <p className="text-base font-black text-gray-900">{info.title}</p>
        {info.note && <p className="text-sm text-gray-600 mt-1 whitespace-pre-line">{info.note}</p>}
        <div className="mt-4 pt-4 border-t border-gray-100 flex items-baseline justify-between">
          <span className="text-xs font-bold uppercase tracking-widest text-gray-400">{t("payAmount")}</span>
          <span className="text-2xl font-black text-gray-900">NT$ {info.amount_twd.toLocaleString()}</span>
        </div>
      </section>

      {cancelled && !paid && (
        <p className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{t("chargeCancelled")}</p>
      )}

      {paid && (
        <div className="rounded-3xl bg-emerald-50 border border-emerald-200 p-6 text-center">
          <CheckCircle size={40} className="mx-auto text-emerald-600 mb-2" />
          <p className="text-sm font-bold text-emerald-800">{t("chargePaidBody")}</p>
        </div>
      )}

      {!paid && !cancelled && info.unavailable_reason && (
        <p className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
          {info.unavailable_reason}
        </p>
      )}

      {!paid && !cancelled && !info.unavailable_reason && (
        <>
          {anyOnline && (
            <section className="rounded-3xl bg-white border border-gray-200 p-5 shadow-sm flex flex-col gap-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">{t("payOnline")}</h2>
              {info.methods.linepay && (
                <a
                  href={`/api/charge/linepay/${info.charge_id}?${q}`}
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
                  href={`/api/charge/ecpay/${info.charge_id}?${q}`}
                  className="flex items-center justify-center gap-2 w-full rounded-2xl py-3.5 text-sm font-bold text-white shadow-sm"
                  style={{ backgroundColor: "#0066CC" }}
                >
                  {t("payEcpay")}
                </a>
              )}
            </section>
          )}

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
                <p className="mt-4 rounded-2xl bg-sky-50 border border-sky-200 px-4 py-3 text-sm text-sky-800">{t("chargeReportedBody")}</p>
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
