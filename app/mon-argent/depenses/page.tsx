import type { Metadata } from "next";
import { EcranDepenses } from "@/features/mon-argent/EcranDepenses";

export const metadata: Metadata = { title: "Dépenses" };

export default function Page() {
  return <EcranDepenses />;
}
