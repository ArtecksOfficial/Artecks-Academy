import type { Metadata } from "next";
import TodayClient from "./TodayClient";

export const metadata: Metadata = { title: "Today's 10 minutes — Artecks Academy" };

export default function Page() {
  return <TodayClient />;
}
