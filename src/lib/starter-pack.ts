// AI Starter Pack (Dec 21 2026): the first AI lesson plus the workbook at one price.
// Reaching `coins` unlocks it; the coins are kept, not spent. Once per child.
// It is claimed on LINE for now, so nothing here is enforced by the backend.
export const STARTER_PACK = { price_twd: 1190, coins: 500, days: 30, ages: [9, 12] } as const;

export const AI_SUBJECT = "ai_for_kids";

/** The pack is only shown while the AI class can be booked, like AIBanner. */
export async function aiClassOpen(): Promise<boolean> {
  try {
    const list: { key: string }[] = await fetch("/api/slots?subjects=1").then((r) => r.json());
    return Array.isArray(list) && list.some((s) => s.key === AI_SUBJECT);
  } catch { return false; }
}

export interface PackKid { name: string; age: number; coins: number }

/** One line about the family's own children in the class's age range, closest to the pack first. */
export function packProgress(kids: PackKid[], zh: boolean): string | null {
  const [min, max] = STARTER_PACK.ages;
  const best = kids.filter((k) => k.age >= min && k.age <= max).sort((a, b) => b.coins - a.coins)[0];
  if (!best) return null;
  const left = STARTER_PACK.coins - best.coins;
  if (left <= 0) return zh ? `🎉 ${best.name} 已解鎖！` : `🎉 ${best.name} has unlocked it!`;
  return zh ? `${best.name} 有 ${best.coins} 金幣，再 ${left} 金幣就能解鎖` : `${best.name} has ${best.coins} coins. ${left} more to unlock it`;
}
