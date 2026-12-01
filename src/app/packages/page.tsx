import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PackagesClient from "./PackagesClient";
import { PACKAGES_ENABLED } from "@/lib/features";

export const metadata: Metadata = {
  title: "Lesson packages — Artecks Academy",
  description: "Buy 5 or 10 chess lessons at once in Linkou. Buy 10, get 1 free.",
};

export default function Page() {
  // Packages are off: lessons are paid one at a time (see lib/features.ts).
  if (!PACKAGES_ENABLED) redirect("/book");
  return <PackagesClient />;
}
