import type { Metadata } from "next";
import { PageAVenir } from "@/features/mise-en-page/elements";

export const metadata: Metadata = { title: "Gérer ma boutique" };

export default function Page() {
  return <PageAVenir adresse="/boutique/gestion" titre="Gérer ma boutique" texte="La gestion des produits arrive bientôt." />;
}
