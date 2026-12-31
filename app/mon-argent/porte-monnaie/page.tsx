import type { Metadata } from "next";
import { EcranPorteMonnaie } from "@/features/mon-argent/EcranPorteMonnaie";

export const metadata: Metadata = { title: "Porte-monnaie" };

export default function Page() {
  return <EcranPorteMonnaie />;
}
