import type { Metadata } from "next";
import LeaderboardClient from "./LeaderboardClient";

export const metadata: Metadata = {
  title: "Leaderboard — Artecks Academy",
  description: "Artecks Academy students in Linkou, ranked by XP: one board for every age.",
};

export default function Page() {
  return <LeaderboardClient />;
}
