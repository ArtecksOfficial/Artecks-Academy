import type { Metadata } from "next";
import { fetchCoaches } from "@/lib/api";
import CoachesClient from "./CoachesClient";

export const metadata: Metadata = {
  title: "Coaches & programs — Artecks Academy",
  description: "English-speaking chess coaches and writing teachers in Linkou and Taipei: 1-on-1, paired and small-group lessons for ages 5–12.",
};

export default async function Page() {
  const coaches = await fetchCoaches();
  return <CoachesClient coaches={coaches} />;
}
