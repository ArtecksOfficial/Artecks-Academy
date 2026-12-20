// ─── New-teacher intake (Dec 2026) ───────────────────────────────────────────
// Types and the client-side checks for the teacher intake form. The backend
// (apps/academy/teacher_onboarding.py) runs the same checks; keep them in step.
// No uploads and no ID / ARC / passport numbers: the owner sees the originals in person.

export const WORK_AUTH = [
  "TW_CITIZEN", "APRC", "GOLD_CARD", "FAMILY_ARC_OPEN", "STUDENT_ARC", "EMPLOYER_ARC", "OTHER",
] as const;
export type WorkAuth = (typeof WORK_AUTH)[number];

export const TEACHING_MODES = ["IN_PERSON_TW", "REMOTE_OVERSEAS"] as const;
export type TeachingMode = (typeof TEACHING_MODES)[number];

export type OnboardingStatus = "pending_review" | "approved" | "on_hold" | "expired";
export type OnboardingFlag = "employer_check" | "expired" | "expiring_soon" | "remote_overseas" | "student_arc";

export interface TeacherAgreementText { version: string; body_en: string; body_zh: string }

export interface TeacherOnboarding {
  needs_intake: boolean;
  is_legacy: boolean;
  status: OnboardingStatus | null;
  bookable: boolean;
  work_auth_category: WorkAuth | "";
  permit_expiry_date: string | null;
  tied_to_other_employer: boolean | null;
  teaching_mode: TeachingMode | "";
  card_seen: boolean;
  police_record_seen: boolean;
  flags: OnboardingFlag[];
  agreement: TeacherAgreementText | null;
  agreement_version: string;
  agreement_update: boolean;
}

export interface IntakeForm {
  work_auth_category: WorkAuth | "";
  permit_expiry_date: string; // yyyy-mm-dd, "" when not needed
  tied_to_other_employer: boolean | null;
  teaching_mode: TeachingMode | "";
  agree: boolean;
}

/** Taiwanese citizens and APRC holders have no permit expiry date. */
export function needsExpiry(category: WorkAuth | ""): boolean {
  return category !== "" && category !== "TW_CITIZEN" && category !== "APRC";
}

export const MAX_EXPIRY_YEARS = 10;

/** Today in Taipei as yyyy-mm-dd (the backend counts days in Taipei time too). */
export function taipeiToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei" }).format(now);
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export type IntakeError =
  | "category" | "expiryMissing" | "expiryPast" | "expiryTooFar" | "employer" | "mode" | "agree";

/** Field → error code; empty when the form can be sent. `requireAgreement` is false for later edits. */
export function validateIntake(
  f: IntakeForm, today: string = taipeiToday(), requireAgreement = true,
): Partial<Record<keyof IntakeForm, IntakeError>> {
  const errors: Partial<Record<keyof IntakeForm, IntakeError>> = {};
  if (!f.work_auth_category) errors.work_auth_category = "category";
  if (needsExpiry(f.work_auth_category)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.permit_expiry_date)) errors.permit_expiry_date = "expiryMissing";
    else if (f.permit_expiry_date < today) errors.permit_expiry_date = "expiryPast";
    else if (daysBetween(today, f.permit_expiry_date) > 365 * MAX_EXPIRY_YEARS) errors.permit_expiry_date = "expiryTooFar";
  }
  if (f.tied_to_other_employer === null) errors.tied_to_other_employer = "employer";
  if (!f.teaching_mode) errors.teaching_mode = "mode";
  if (requireAgreement && !f.agree) errors.agree = "agree";
  return errors;
}

/** The body sent to POST / PATCH /api/coach/onboarding. */
export function intakeBody(f: IntakeForm, agreementVersion: string) {
  return {
    work_auth_category: f.work_auth_category,
    permit_expiry_date: needsExpiry(f.work_auth_category) ? f.permit_expiry_date : null,
    tied_to_other_employer: f.tied_to_other_employer,
    teaching_mode: f.teaching_mode,
    agree: f.agree,
    agreement_version: agreementVersion,
  };
}

/** True once the agreement box has been scrolled to (within a few pixels of) the end. */
export function scrolledToEnd(el: { scrollTop: number; clientHeight: number; scrollHeight: number }): boolean {
  return el.scrollTop + el.clientHeight >= el.scrollHeight - 8;
}
