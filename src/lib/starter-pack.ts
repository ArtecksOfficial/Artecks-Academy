// AI Starter Pack: the first AI lesson plus the workbook at one price. Reaching `coins`
// unlocks it; the coins are kept, not spent. Once per child. The server decides the price,
// who can use it and whether it is on (apps/academy/starter_pack.py).
import { authHeaders } from "@/lib/auth-client";

export type PackStatus = "unlocked" | "locked" | "used" | "age";
export interface PackKid { id: number; name: string; age: number; coins: number; status: PackStatus }
export interface PackOffer { price_twd: number; coins: number; ages: [number, number] }
export interface Pack { offer: PackOffer; kids: PackKid[] }

/** null while there is no offer (or it can't be loaded). `kids` is empty for guests. */
export async function loadPack(): Promise<Pack | null> {
  try {
    const r = await fetch("/api/starter-pack", { headers: authHeaders() });
    const d = r.ok ? await r.json() : null;
    return d?.offer ? { offer: d.offer, kids: Array.isArray(d.kids) ? d.kids : [] } : null;
  } catch { return null; }
}

export const packBookUrl = (kid: PackKid) => `/book?subject=ai_for_kids&pack=${kid.id}`;

/** The child to talk about in a banner: unlocked first, then the one closest to it. */
export function packKid(kids: PackKid[]): PackKid | null {
  const rank = (k: PackKid) => (k.status === "unlocked" ? 1e9 : 0) + k.coins;
  return kids.filter((k) => k.status === "unlocked" || k.status === "locked").sort((a, b) => rank(b) - rank(a))[0] ?? null;
}
