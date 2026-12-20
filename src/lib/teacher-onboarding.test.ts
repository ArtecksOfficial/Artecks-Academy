// node --test --experimental-strip-types src/lib/*.test.ts  (npm test)
import { test } from "node:test";
import assert from "node:assert/strict";
import { intakeBody, needsExpiry, scrolledToEnd, taipeiToday, validateIntake, type IntakeForm } from "./teacher-onboarding.ts";

const TODAY = "2026-12-20";
const ok: IntakeForm = {
  work_auth_category: "GOLD_CARD", permit_expiry_date: "2028-01-31", tied_to_other_employer: false,
  teaching_mode: "IN_PERSON_TW", agree: true,
};

test("a complete form passes", () => assert.deepEqual(validateIntake(ok, TODAY), {}));

test("expiry is needed except for Taiwanese citizens and APRC", () => {
  assert.equal(needsExpiry("TW_CITIZEN"), false);
  assert.equal(needsExpiry("APRC"), false);
  for (const c of ["GOLD_CARD", "FAMILY_ARC_OPEN", "STUDENT_ARC", "EMPLOYER_ARC", "OTHER"] as const) assert.equal(needsExpiry(c), true, c);
  assert.deepEqual(validateIntake({ ...ok, work_auth_category: "TW_CITIZEN", permit_expiry_date: "" }, TODAY), {});
  assert.equal(validateIntake({ ...ok, permit_expiry_date: "" }, TODAY).permit_expiry_date, "expiryMissing");
});

test("expiry today is fine, yesterday is past, more than 10 years is a typo", () => {
  assert.equal(validateIntake({ ...ok, permit_expiry_date: TODAY }, TODAY).permit_expiry_date, undefined);
  assert.equal(validateIntake({ ...ok, permit_expiry_date: "2026-12-19" }, TODAY).permit_expiry_date, "expiryPast");
  assert.equal(validateIntake({ ...ok, permit_expiry_date: "2037-12-20" }, TODAY).permit_expiry_date, "expiryTooFar");
  assert.equal(validateIntake({ ...ok, permit_expiry_date: "2036-12-01" }, TODAY).permit_expiry_date, undefined);
});

test("employer tie, teaching mode, category and agreement are required", () => {
  const e = validateIntake({ ...ok, work_auth_category: "", tied_to_other_employer: null, teaching_mode: "", agree: false }, TODAY);
  assert.deepEqual(Object.keys(e).sort(), ["agree", "teaching_mode", "tied_to_other_employer", "work_auth_category"]);
  assert.equal(validateIntake({ ...ok, agree: false }, TODAY, false).agree, undefined); // later edits
});

test("the body drops the expiry date when it isn't needed", () => {
  assert.equal(intakeBody({ ...ok, work_auth_category: "APRC" }, "v1").permit_expiry_date, null);
  assert.deepEqual(intakeBody(ok, "v1"), { ...ok, agreement_version: "v1" });
});

test("scrolled to the end, and Taipei's date", () => {
  assert.equal(scrolledToEnd({ scrollTop: 292, clientHeight: 200, scrollHeight: 500 }), true);
  assert.equal(scrolledToEnd({ scrollTop: 100, clientHeight: 200, scrollHeight: 500 }), false);
  assert.equal(taipeiToday(new Date("2026-12-20T17:00:00Z")), "2026-12-21"); // 01:00 in Taipei
});
