// Where someone lands after logging in. The homepage is for visitors, so "/" (or no
// page at all) means the dashboard. Only same-site paths are allowed, e.g. ?next=/coach.
export function afterLogin(next: string | null | undefined, fallback = "/dashboard"): string {
  const n = next ?? "";
  return n.startsWith("/") && !n.startsWith("//") && n !== "/" ? n : fallback;
}
