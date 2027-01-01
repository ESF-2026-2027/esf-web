import type { Metadata } from "next";
import { EcranAdja } from "@/features/adja/EcranAdja";
import "@/theme/adja.css";

export const metadata: Metadata = { title: "Adja" };

export default function Page() {
  return <EcranAdja iaActive={Boolean(process.env.GEMINI_API_KEY)} />;
}
