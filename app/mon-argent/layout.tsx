import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageMessage } from "@/features/mise-en-page/elements";
import { Cadre } from "@/features/mon-argent/Cadre";
import { modeDemo } from "@/serveur/mode";
import { lireEspaceActif } from "@/serveur/utilisateur";

export const metadata: Metadata = {
  title: { template: "%s · ESF", default: "Mon argent · ESF" },
  description: "Porte-monnaie, budgets et dépenses SmartExpense"
};

export default async function MiseEnPage({ children }: { children: ReactNode }) {
  const espace = await lireEspaceActif();
  if (!espace) {
    return (
      <PageMessage titre="Mon argent" texte="Connectez-vous pour voir votre porte-monnaie et vos budgets.">
        <Link href="/connexion" className="btn btn-primary">
          Se connecter
        </Link>
      </PageMessage>
    );
  }
  // Ces écrans lisent le porte-monnaie de la personne : les montrer ici ferait croire à celui de l'organisation.
  if (espace.type !== "personnel") {
    return (
      <PageMessage titre="Mon argent" texte={`Votre porte-monnaie est dans votre espace personnel, pas dans ${espace.nom}.`}>
        <Link href="/espaces" className="btn btn-primary">
          Changer d’espace
        </Link>
      </PageMessage>
    );
  }
  return <Cadre demo={modeDemo()}>{children}</Cadre>;
}
