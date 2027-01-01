import type { Metadata } from "next";
import { PageAVenir } from "@/features/mise-en-page/elements";

export const metadata: Metadata = { title: "Apprendre" };

export default function Page() {
  return <PageAVenir adresse="/apprendre" titre="Apprendre" texte="Les articles et les formations arrivent bientôt." />;
}
