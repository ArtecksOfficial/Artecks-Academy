// Product switches. Lesson packages are off (Dec 2 2026): lessons are paid one at a
// time. LINE Pay only allows prepaid lessons with a bank guarantee (履約保證), which
// we don't have, and per-lesson payment keeps invoices and refunds simple.
// Code stays so packages can come back: set NEXT_PUBLIC_PACKAGES_ENABLED=true
// (and ACADEMY_PACKAGES_ENABLED=True on the backend).
export const PACKAGES_ENABLED = process.env.NEXT_PUBLIC_PACKAGES_ENABLED === "true";
