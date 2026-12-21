// The booking page for one child's AI Starter Pack, with whatever the parent already picked, so
// logging in brings them back to the same place. `code` is the private code from the LINE link:
// it lets the page show the pack before anyone logs in.
export interface PackPlace { pack: number; code?: string; area?: string; coach?: number | null; start?: string }

export function packPlace({ pack, code, area, coach, start }: PackPlace): string {
  const p = new URLSearchParams({ subject: "ai_for_kids", pack: String(pack) });
  if (code) p.set("code", code);
  if (area) p.set("area", area);
  if (coach) p.set("coach", String(coach));
  if (start) p.set("start", start);
  return `/book?${p.toString()}`;
}
