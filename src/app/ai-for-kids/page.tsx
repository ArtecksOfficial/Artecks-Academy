import type { Metadata } from "next";
import AiForKidsClient from "./AiForKidsClient";

export const metadata: Metadata = {
  title: "AI for kids, taught in English — Artecks Academy",
  description:
    "1-on-1 AI lessons in English for ages 6–12 in Linkou: understand what AI is, check what it says, use it honestly, and build games and tools with it. Pay one lesson at a time.",
};

export default function Page() {
  return <AiForKidsClient />;
}
