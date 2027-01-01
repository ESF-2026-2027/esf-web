import "server-only";
import type { DepenseEmploye } from "../features/organisation/types";
import * as demo from "./demo/organisation";
import { ErreurMetier } from "./erreurs";
import { modeDemo } from "./mode";
import { lireEspaceActif, lireUtilisateur } from "./utilisateur";
import type { DemandeDepenseEmploye } from "./validationOrganisation";

/** L'employé et son organisation viennent de la session et de l'espace actif, jamais du formulaire. */
async function exigerEmploye(): Promise<demo.Auteur> {
  const [utilisateur, espace] = await Promise.all([lireUtilisateur(), lireEspaceActif()]);
  if (!utilisateur || !espace) throw new ErreurMetier(401, "SESSION_REQUISE", "Votre session a expiré. Reconnectez-vous.");
  if (espace.type !== "organisation" || !espace.profils.includes("employe")) {
    throw new ErreurMetier(403, "ACCES_REFUSE", "Seul un employé de l’organisation peut soumettre une dépense.");
  }
  return { organisation: espace.id, employe: utilisateur.nom };
}

/** Branchement du Kernel à faire ici : voir docs/depenses-organisation.md. */
function exigerDemo() {
  if (!modeDemo()) {
    throw new ErreurMetier(503, "SERVICE_INDISPONIBLE", "Les dépenses de l’organisation ne sont pas encore disponibles.");
  }
}

export async function lireMesDepenses(): Promise<DepenseEmploye[]> {
  const auteur = await exigerEmploye();
  exigerDemo();
  return demo.lireMesDepenses(auteur);
}

export async function soumettreDepense(demande: DemandeDepenseEmploye): Promise<DepenseEmploye> {
  const auteur = await exigerEmploye();
  if (demande.espace !== auteur.organisation) {
    throw new ErreurMetier(409, "ESPACE_CHANGE", "Votre espace actif a changé. Rechargez la page avant de soumettre.");
  }
  exigerDemo();
  return demo.soumettreDepense(auteur, demande);
}
