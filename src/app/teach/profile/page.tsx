import type { Metadata } from "next";
import TeachProfileClient from "./TeachProfileClient";

export const metadata: Metadata = { title: "Your teacher profile — Artecks Academy" };

export default function Page() {
  return <TeachProfileClient />;
}
