import type { Metadata } from "next";
import LeaderboardClient from "./LeaderboardClient";

export const metadata: Metadata = {
  title: "Leaderboard — Artecks Academy",
  description: "Artecks Academy students in Linkou, ranked by XP.",
};

export default function Page() {
  return <LeaderboardClient />;
}
