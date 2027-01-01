import type { Metadata } from "next";
import { AccesReserve, PageMessage } from "@/features/mise-en-page/elements";
import { EcranBudgetsOrganisation } from "@/features/organisation/EcranBudgetsOrganisation";
import { Onglets } from "@/features/organisation/elements";
import { NoteDemo } from "@/features/organisation/NoteDemo";
import { modeDemo } from "@/serveur/mode";
import { lireBudgetsOrganisation, lireDepensesOrganisation } from "@/serveur/organisation";
import { lireEspaceActif } from "@/serveur/utilisateur";
import "@/theme/organisation.css";

export const metadata: Metadata = { title: "Budgets de l’organisation" };

export default async function Page() {
  const espace = await lireEspaceActif();
  if (!espace?.profils.includes("responsable")) {
    return <AccesReserve titre="Budgets de l’organisation" connecte={espace !== null} />;
  }
  if (!modeDemo()) {
    return <PageMessage titre="Budgets de l’organisation" texte="Les budgets de l’organisation ne sont pas encore disponibles." />;
  }
  const [budgets, depenses] = await Promise.all([lireBudgetsOrganisation(), lireDepensesOrganisation()]);
  return (
    <main className="content">
      <NoteDemo paul={false} />
      <Onglets actif="/organisation/budgets" />
      <EcranBudgetsOrganisation key={espace.id} espace={{ id: espace.id, nom: espace.nom }} budgets={budgets} depenses={depenses} />
    </main>
  );
}
