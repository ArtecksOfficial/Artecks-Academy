import type { Metadata } from "next";
import ReferralsClient from "./ReferralsClient";

export const metadata: Metadata = { title: "Referrals — Artecks Academy", robots: { index: false } };

// Signed-in only: logged-out visitors get the sign-in screen (no public version).
export default function Page() {
  return <ReferralsClient />;
}
