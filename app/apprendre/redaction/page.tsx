import type { Metadata } from "next";
import { PageAVenir } from "@/features/mise-en-page/elements";

export const metadata: Metadata = { title: "Mes articles" };

export default function Page() {
  return <PageAVenir adresse="/apprendre/redaction" titre="Mes articles" texte="L’espace de rédaction arrive bientôt." />;
}
