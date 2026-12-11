// ─── /club — Linkou Coffee Chess Club: next event + prepay a seat ───────────
// Sign in with LINE to book, so the check-in QR at the café shows "Prepaid".
// Web only: the iOS build hides LINE login (see LineLoginButton).
import type { Metadata } from "next";
import ClubClient from "./ClubClient";

export const metadata: Metadata = {
  title: "林口咖啡西洋棋俱樂部 · Linkou Coffee Chess Club",
  description: "Next club meetup, seats left, and online prepay (LINE Pay or card). 下次活動與線上預付。",
};

export default function Page() {
  return <ClubClient />;
}
