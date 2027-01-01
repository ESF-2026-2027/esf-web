import { Info } from "lucide-react";
import type { Metadata } from "next";
import { AccesReserve, PageMessage } from "@/features/mise-en-page/elements";
import { pageAutorisee } from "@/features/mise-en-page/navigation";
import { EcranDepensesEmploye } from "@/features/organisation/EcranDepensesEmploye";
import { modeDemo } from "@/serveur/mode";
import { lireMesDepenses } from "@/serveur/organisation";
import { lireEspaceActif } from "@/serveur/utilisateur";
import "@/theme/organisation.css";

export const metadata: Metadata = { title: "Organisation" };

export default async function Page() {
  const espace = await lireEspaceActif();
  if (!espace || !pageAutorisee("/organisation", espace)) return <AccesReserve titre="Organisation" connecte={espace !== null} />;
  if (!espace.profils.includes("employe")) {
    return <PageMessage titre="Organisation" texte="La validation des dépenses et les budgets de l’organisation arrivent bientôt." />;
  }
  if (!modeDemo()) return <PageMessage titre="Organisation" texte="Les dépenses de l’organisation ne sont pas encore disponibles." />;
  return (
    <main className="content">
      <p className="note note-demo">
        <Info size={16} aria-hidden="true" /> Démonstration : données fictives, le reçu n’est pas conservé
      </p>
      {/* La clé repart d'un formulaire vide si l'espace change. */}
      <EcranDepensesEmploye key={espace.id} espace={{ id: espace.id, nom: espace.nom }} depenses={await lireMesDepenses()} />
    </main>
  );
}
