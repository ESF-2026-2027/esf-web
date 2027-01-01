import type { Metadata } from "next";
import { PageAVenir } from "@/features/mise-en-page/elements";

export const metadata: Metadata = { title: "Boutique" };

export default function Page() {
  return <PageAVenir adresse="/boutique" titre="Boutique" texte="Les boutiques et les produits arrivent bientôt." />;
}
