import type { Metadata } from "next";
import { EcranHistorique } from "@/features/mon-argent/EcranHistorique";

export const metadata: Metadata = { title: "Historique" };

export default function Page() {
  return <EcranHistorique />;
}
