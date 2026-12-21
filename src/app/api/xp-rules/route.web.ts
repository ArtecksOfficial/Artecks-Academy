// GET /api/xp-rules → how kids earn XP. Django serves it at /api/academy/leaderboard/ (old name).
// Only the rules are passed on, so children's names never leave the backend through here.
import { NextResponse } from "next/server";

const BACKEND = process.env.ARTECKS_CORE_API_URL ?? "http://localhost:8000";

export async function GET() {
  try {
    const res = await fetch(`${BACKEND}/api/academy/leaderboard/`, { cache: "no-store" });
    if (!res.ok) return NextResponse.json({ detail: "Unavailable." }, { status: res.status });
    const { lesson_xp, effort_xp, chess_daily_xp_cap, arena_xp, coin_deal } = await res.json();
    return NextResponse.json({ lesson_xp, effort_xp, chess_daily_xp_cap, arena_xp, coin_deal: coin_deal ?? null });
  } catch {
    return NextResponse.json({ detail: "Backend unreachable." }, { status: 502 });
  }
}
