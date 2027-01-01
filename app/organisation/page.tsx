import type { Metadata } from "next";
import { AccesReserve, PageMessage } from "@/features/mise-en-page/elements";
import { pageAutorisee } from "@/features/mise-en-page/navigation";
import { EcranDepensesEmploye } from "@/features/organisation/EcranDepensesEmploye";
import { EcranValidation } from "@/features/organisation/EcranValidation";
import { Onglets } from "@/features/organisation/elements";
import { NoteDemo } from "@/features/organisation/NoteDemo";
import { modeDemo } from "@/serveur/mode";
import { lireDepensesOrganisation, lireMesDepenses } from "@/serveur/organisation";
import { lireEspaceActif, lireUtilisateur } from "@/serveur/utilisateur";
import "@/theme/organisation.css";

export const metadata: Metadata = { title: "Organisation" };

export default async function Page() {
  const [utilisateur, espace] = await Promise.all([lireUtilisateur(), lireEspaceActif()]);
  if (!utilisateur || !espace || !pageAutorisee("/organisation", espace)) {
    return <AccesReserve titre="Organisation" connecte={espace !== null} />;
  }
  if (!modeDemo()) return <PageMessage titre="Organisation" texte="Les dépenses de l’organisation ne sont pas encore disponibles." />;
  // La clé repart d'un écran neuf si la personne ou l'espace change.
  const cle = `${utilisateur.nom}-${espace.id}`;
  return (
    <main className="content">
      <NoteDemo paul={utilisateur.nom === "Paul"} />
      {espace.profils.includes("responsable") && (
        <>
          <Onglets actif="/organisation" />
          <EcranValidation key={`validation-${cle}`} espace={espace.nom} moi={utilisateur.nom} depenses={await lireDepensesOrganisation()} />
        </>
      )}
      {espace.profils.includes("employe") && (
        <EcranDepensesEmploye key={`saisie-${cle}`} espace={{ id: espace.id, nom: espace.nom }} depenses={await lireMesDepenses()} />
      )}
    </main>
  );
}
