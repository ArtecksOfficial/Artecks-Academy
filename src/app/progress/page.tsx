import type { Metadata } from "next";
import ProgressClient from "./ProgressClient";

export const metadata: Metadata = {
  title: "My kids' XP — Artecks Academy",
  description: "See the XP your children have earned at Artecks Academy.",
};

export default function Page() {
  return <ProgressClient />;
}
