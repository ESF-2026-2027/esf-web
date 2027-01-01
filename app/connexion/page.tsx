import type { Metadata } from "next";
import { PageMessage } from "@/features/mise-en-page/elements";

export const metadata: Metadata = { title: "Connexion" };

export default function Connexion() {
  return <PageMessage titre="Connexion" texte="La connexion n’est pas encore disponible." />;
}
