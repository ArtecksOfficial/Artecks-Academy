"use client";
// ─── Teacher check (Dec 2026) ─────────────────────────────────────────────────
// New teachers tell us their work status and accept the Artecks teacher agreement;
// the owner then meets them, sees the original card and police record (良民證) and
// approves in the admin. Until then parents can't book them (enforced by the backend).
// Nothing is uploaded and no ID numbers are asked for.
// - <IntakeCard>: the first form (new teachers only, not legacy teachers).
// - <StatusCard>: where they are, for submitted teachers who aren't approved.
// - <WorkDetailsCard>: change category / expiry / employer tie / mode later.
// - <AgreementUpdateBanner>: non-blocking banner when the agreement has a new version.

import { useState, type UIEvent } from "react";
import { authHeaders } from "@/lib/auth-client";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import type { DictionaryKey } from "@/lib/i18n/dictionaries";
import {
  TEACHING_MODES, WORK_AUTH, intakeBody, needsExpiry, scrolledToEnd, taipeiToday, validateIntake,
  type IntakeError, type IntakeForm, type TeacherAgreementText, type TeacherOnboarding,
} from "@/lib/teacher-onboarding";

type Done = (next: TeacherOnboarding) => void;

async function send(method: "POST" | "PATCH", path: string, body: unknown) {
  const res = await fetch(`/api/coach/${path}`, {
    method, headers: { "Content-Type": "application/json", ...authHeaders() }, body: JSON.stringify(body),
  }).catch(() => null);
  const data = res ? await res.json().catch(() => null) : null;
  return { ok: !!res?.ok, status: res?.status ?? 0, data };
}

const k = (key: string) => key as DictionaryKey;

function AgreementText({ agreement, zh, onEnd }: { agreement: TeacherAgreementText; zh: boolean; onEnd?: () => void }) {
  const lines = (zh ? agreement.body_zh : agreement.body_en).split("\n").map((l) => l.trim()).filter(Boolean);
  const onScroll = (e: UIEvent<HTMLDivElement>) => { if (onEnd && scrolledToEnd(e.currentTarget)) onEnd(); };
  return (
    <div onScroll={onScroll} tabIndex={0} aria-label={agreement.version}
      ref={(el) => { if (el && onEnd && el.scrollHeight <= el.clientHeight + 8) onEnd(); }}
      className="max-h-56 overflow-y-auto rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
      <ol className="list-decimal pl-5 flex flex-col gap-2 text-xs text-gray-700 leading-relaxed">
        {lines.map((l) => <li key={l}>{l}</li>)}
      </ol>
      <p className="mt-2 text-[11px] text-gray-400">{agreement.version}</p>
    </div>
  );
}

function Fields({ form, set, errors }: {
  form: IntakeForm; set: (f: Partial<IntakeForm>) => void; errors: Partial<Record<keyof IntakeForm, IntakeError>>;
}) {
  const { t } = useLanguage();
  const err = (f: keyof IntakeForm) => errors[f] && (
    <p role="alert" className="mt-1 text-xs text-red-600">{t(k(`tobErr_${errors[f]}`))}</p>
  );
  const pill = (on: boolean) => `rounded-xl border px-4 py-2 text-sm font-semibold ${on ? "border-[#13223F] bg-[#13223F] text-white" : "border-gray-300 bg-white text-gray-700"}`;
  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-bold text-gray-800">
        {t("tobCategoryLabel")}
        <select value={form.work_auth_category} onChange={(e) => set({ work_auth_category: e.target.value as IntakeForm["work_auth_category"] })}
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm font-normal">
          <option value="">—</option>
          {WORK_AUTH.map((c) => <option key={c} value={c}>{t(k(`tobCat_${c}`))}</option>)}
        </select>
        {err("work_auth_category")}
      </label>
      {needsExpiry(form.work_auth_category) && (
        <label className="flex flex-col gap-1 text-sm font-bold text-gray-800">
          {t("tobExpiryLabel")}
          <input type="date" min={taipeiToday()} value={form.permit_expiry_date}
            onChange={(e) => set({ permit_expiry_date: e.target.value })}
            className="rounded-xl border border-gray-300 px-3 py-2 text-sm font-normal" />
          <span className="text-xs font-normal text-gray-500">{t("tobExpiryHint")}</span>
          {err("permit_expiry_date")}
        </label>
      )}
      <fieldset>
        <legend className="text-sm font-bold text-gray-800">{t("tobEmployerLabel")}</legend>
        <div className="mt-2 flex gap-2">
          <button type="button" aria-pressed={form.tied_to_other_employer === true} className={pill(form.tied_to_other_employer === true)}
            onClick={() => set({ tied_to_other_employer: true })}>{t("tobYes")}</button>
          <button type="button" aria-pressed={form.tied_to_other_employer === false} className={pill(form.tied_to_other_employer === false)}
            onClick={() => set({ tied_to_other_employer: false })}>{t("tobNo")}</button>
        </div>
        {err("tied_to_other_employer")}
      </fieldset>
      <fieldset>
        <legend className="text-sm font-bold text-gray-800">{t("tobModeLabel")}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {TEACHING_MODES.map((m) => (
            <button key={m} type="button" aria-pressed={form.teaching_mode === m} className={pill(form.teaching_mode === m)}
              onClick={() => set({ teaching_mode: m })}>{t(k(`tobMode_${m}`))}</button>
          ))}
        </div>
        {err("teaching_mode")}
      </fieldset>
    </div>
  );
}

/** Field errors from the backend (400) mapped onto the form, else a general message. */
function serverErrors(data: Record<string, unknown> | null): Partial<Record<keyof IntakeForm, IntakeError>> {
  const out: Partial<Record<keyof IntakeForm, IntakeError>> = {};
  if (!data) return out;
  const expiry = String((data.permit_expiry_date as string[] | undefined)?.[0] ?? "");
  if (expiry) out.permit_expiry_date = expiry.includes("passed") ? "expiryPast" : expiry.includes("years") ? "expiryTooFar" : "expiryMissing";
  if (data.agree) out.agree = "agree";
  if (data.work_auth_category) out.work_auth_category = "category";
  if (data.tied_to_other_employer) out.tied_to_other_employer = "employer";
  if (data.teaching_mode) out.teaching_mode = "mode";
  return out;
}

export function IntakeCard({ data, onDone }: { data: TeacherOnboarding; onDone: Done }) {
  const { t, locale } = useLanguage();
  const zh = locale === "zh";
  const [agreement, setAgreement] = useState(data.agreement);
  const [form, setForm] = useState<IntakeForm>({
    work_auth_category: "", permit_expiry_date: "", tied_to_other_employer: null, teaching_mode: "", agree: false,
  });
  const [readToEnd, setReadToEnd] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof IntakeForm, IntakeError>>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (f: Partial<IntakeForm>) => setForm((x) => ({ ...x, ...f }));

  async function submit() {
    const e = validateIntake(form);
    setErrors(e); setMsg(null);
    if (Object.keys(e).length || !agreement) return;
    setBusy(true);
    const r = await send("POST", "onboarding", intakeBody(form, agreement.version));
    setBusy(false);
    if (r.ok && r.data) return onDone(r.data as TeacherOnboarding);
    if (r.status === 409 && r.data?.agreement) {
      setAgreement(r.data.agreement); setReadToEnd(false); set({ agree: false });
      return setMsg(t("tobErrVersion"));
    }
    const se = serverErrors(r.status === 400 ? r.data : null);
    setErrors(se);
    if (!Object.keys(se).length) setMsg(t("tobErrGeneric"));
  }

  return (
    <section aria-labelledby="tob-intake" className="mb-6 rounded-3xl border-2 border-[#C49A4A] bg-white p-6 flex flex-col gap-5">
      <div>
        <h2 id="tob-intake" className="text-lg font-black text-[#13223F]">{t("tobIntakeTitle")}</h2>
        <p className="mt-1 text-sm text-gray-600">{t("tobIntakeIntro")}</p>
        <p className="mt-3 rounded-xl bg-[#FBF5E8] px-4 py-3 text-sm font-semibold text-[#13223F]">{t("tobNextSteps")}</p>
        <p className="mt-2 text-xs text-gray-500">{t("tobNoNumbers")}</p>
      </div>
      <Fields form={form} set={set} errors={errors} />
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-bold text-gray-800">{t("tobAgreementTitle")}</h3>
        {agreement ? <AgreementText agreement={agreement} zh={zh} onEnd={() => setReadToEnd(true)} /> : <p className="text-xs text-gray-400">…</p>}
        {!readToEnd && <p className="text-xs text-gray-500">{t("tobAgreementScroll")}</p>}
        <label className={`flex items-start gap-3 text-sm ${readToEnd ? "text-gray-800" : "text-gray-400"}`}>
          <input type="checkbox" disabled={!readToEnd} checked={form.agree} onChange={(e) => set({ agree: e.target.checked })}
            className="mt-0.5 w-4 h-4 accent-[#13223F]" />
          <span>{t("tobAgree")}</span>
        </label>
        {errors.agree && <p role="alert" className="text-xs text-red-600">{t("tobErr_agree")}</p>}
      </div>
      {msg && <p role="alert" className="text-sm text-red-600">{msg}</p>}
      <button type="button" onClick={submit} disabled={busy}
        className="self-start rounded-xl bg-[#13223F] px-6 py-3 text-sm font-black text-white disabled:opacity-50">
        {busy ? t("tobSending") : t("tobSubmit")}
      </button>
    </section>
  );
}

export function StatusCard({ data }: { data: TeacherOnboarding }) {
  const { t } = useLanguage();
  if (!data.status || data.status === "approved") return null;
  const tone = data.status === "pending_review" ? "border-amber-200 bg-amber-50 text-amber-900" : "border-red-200 bg-red-50 text-red-900";
  const check = (done: boolean, label: DictionaryKey) => (
    <li className="flex items-center gap-2"><span aria-hidden>{done ? "✅" : "⬜"}</span>{t(label)}</li>
  );
  return (
    <section role="status" className={`mb-5 rounded-2xl border p-4 text-sm ${tone}`}>
      <p className="font-bold">{t(k(`tobStatus_${data.status}`))}</p>
      <p className="mt-1">{t("tobNotBookable")} {t(k(`tobStatusBody_${data.status}`))}</p>
      {data.status === "pending_review" && <p className="mt-2 font-semibold">{t("tobNextSteps")}</p>}
      {data.flags.length > 0 && (
        <ul className="mt-2 list-disc pl-5">{data.flags.map((f) => <li key={f}>{t(k(`tobFlag_${f}`))}</li>)}</ul>
      )}
      <ul className="mt-3 flex flex-col gap-1">
        {data.work_auth_category !== "TW_CITIZEN" && check(data.card_seen, "tobCheckCard")}
        {check(data.police_record_seen, "tobCheckPolice")}
        {check(!!data.agreement_version, "tobCheckAgreement")}
      </ul>
    </section>
  );
}

export function WorkDetailsCard({ data, onDone }: { data: TeacherOnboarding; onDone: Done }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(data.status === "expired");
  const initial: IntakeForm = {
    work_auth_category: data.work_auth_category, permit_expiry_date: data.permit_expiry_date ?? "",
    tied_to_other_employer: data.tied_to_other_employer, teaching_mode: data.teaching_mode, agree: true,
  };
  const [form, setForm] = useState<IntakeForm>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof IntakeForm, IntakeError>>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (data.is_legacy || data.needs_intake) return null;

  async function save() {
    const e = validateIntake(form, taipeiToday(), false);
    setErrors(e); setMsg(null);
    if (Object.keys(e).length) return;
    setBusy(true);
    const r = await send("PATCH", "onboarding", intakeBody(form, data.agreement_version));
    setBusy(false);
    if (r.ok && r.data) { setOpen(false); return onDone(r.data as TeacherOnboarding); }
    const se = serverErrors(r.status === 400 ? r.data : null);
    setErrors(se);
    if (!Object.keys(se).length) setMsg(t("tobErrGeneric"));
  }

  return (
    <section className="mb-5 rounded-2xl border border-gray-200 bg-white p-4">
      <p className="text-sm font-bold text-gray-800">{t("tobEditTitle")}</p>
      <p className="mt-1 text-xs text-gray-500">{t("tobEditHint")}</p>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)}
          className="mt-3 rounded-xl border border-gray-300 px-4 py-2 text-sm font-bold text-gray-700">{t("tobEditButton")}</button>
      ) : (
        <div className="mt-4 flex flex-col gap-4">
          <Fields form={form} set={(f) => setForm((x) => ({ ...x, ...f }))} errors={errors} />
          {msg && <p role="alert" className="text-sm text-red-600">{msg}</p>}
          <div className="flex gap-3">
            <button type="button" onClick={save} disabled={busy}
              className="rounded-xl bg-[#13223F] px-5 py-2 text-sm font-black text-white disabled:opacity-50">
              {busy ? t("tobSending") : t("tobSave")}
            </button>
            <button type="button" onClick={() => { setOpen(false); setForm(initial); setErrors({}); }}
              className="rounded-xl border border-gray-300 px-5 py-2 text-sm font-bold text-gray-700">{t("tobCancel")}</button>
          </div>
        </div>
      )}
    </section>
  );
}

export function AgreementUpdateBanner({ data, onDone }: { data: TeacherOnboarding; onDone: Done }) {
  const { t, locale } = useLanguage();
  const [agreement, setAgreement] = useState(data.agreement);
  const [open, setOpen] = useState(false);
  const [readToEnd, setReadToEnd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (!data.agreement_update || !agreement) return null;

  async function accept() {
    if (!agreement) return;
    setBusy(true); setMsg(null);
    const r = await send("POST", "onboarding/agreement", { version: agreement.version });
    setBusy(false);
    if (r.ok && r.data) return onDone(r.data as TeacherOnboarding);
    if (r.status === 409 && r.data?.agreement) { setAgreement(r.data.agreement); setReadToEnd(false); return setMsg(t("tobErrVersion")); }
    setMsg(t("tobErrGeneric"));
  }

  return (
    <section role="status" className="mb-5 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
      <p className="font-bold">{t("tobBannerTitle")}</p>
      <p className="mt-1">{t("tobBannerBody")}</p>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)}
          className="mt-3 rounded-xl bg-[#13223F] px-4 py-2 text-sm font-bold text-white">{t("tobBannerRead")}</button>
      ) : (
        <div className="mt-3 flex flex-col gap-3">
          <AgreementText agreement={agreement} zh={locale === "zh"} onEnd={() => setReadToEnd(true)} />
          {!readToEnd && <p className="text-xs">{t("tobAgreementScroll")}</p>}
          {msg && <p role="alert" className="text-sm text-red-600">{msg}</p>}
          <button type="button" onClick={accept} disabled={!readToEnd || busy}
            className="self-start rounded-xl bg-[#C49A4A] px-5 py-2 text-sm font-black text-[#0E1E3A] disabled:opacity-50">
            {busy ? t("tobSending") : t("tobBannerAccept")}
          </button>
        </div>
      )}
    </section>
  );
}
