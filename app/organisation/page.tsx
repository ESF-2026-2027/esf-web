import type { Metadata } from "next";
import { PageAVenir } from "@/features/mise-en-page/elements";

export const metadata: Metadata = { title: "Organisation" };

export default function Page() {
  return <PageAVenir adresse="/organisation" titre="Organisation" texte="Les budgets et les dépenses de l’organisation arrivent bientôt." />;
}
