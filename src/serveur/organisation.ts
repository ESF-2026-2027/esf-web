import "server-only";
import type { Profil } from "../features/mise-en-page/navigation";
import type { DepenseEmploye } from "../features/organisation/types";
import * as demo from "./demo/organisation";
import { ErreurMetier } from "./erreurs";
import { modeDemo } from "./mode";
import { lireEspaceActif, lireUtilisateur } from "./utilisateur";
import type { DecisionResponsable, DemandeDepenseEmploye } from "./validationOrganisation";

/**
 * Contrôle commun : session, organisation active et rôle dans cette organisation. La personne et
 * l'organisation viennent de là, jamais de la demande.
 */
async function exigerProfil(...admis: Profil[]): Promise<{ auteur: demo.Auteur; profils: Profil[] }> {
  const [utilisateur, espace] = await Promise.all([lireUtilisateur(), lireEspaceActif()]);
  if (!utilisateur || !espace) throw new ErreurMetier(401, "SESSION_REQUISE", "Votre session a expiré. Reconnectez-vous.");
  if (espace.type !== "organisation" || !admis.some(profil => espace.profils.includes(profil))) {
    throw new ErreurMetier(403, "ACCES_REFUSE", "Votre rôle dans cet espace ne permet pas cette action.");
  }
  // Branchement du Kernel à faire ici : voir docs/depenses-organisation.md.
  if (!modeDemo()) {
    throw new ErreurMetier(503, "SERVICE_INDISPONIBLE", "Les dépenses de l’organisation ne sont pas encore disponibles.");
  }
  return { auteur: { organisation: espace.id, employe: utilisateur.nom }, profils: espace.profils };
}

export async function lireMesDepenses(): Promise<DepenseEmploye[]> {
  return demo.lireMesDepenses((await exigerProfil("employe")).auteur);
}

export async function soumettreDepense(demande: DemandeDepenseEmploye): Promise<DepenseEmploye> {
  const { auteur } = await exigerProfil("employe");
  if (demande.espace !== auteur.organisation) {
    throw new ErreurMetier(409, "ESPACE_CHANGE", "Votre espace actif a changé. Rechargez la page avant de soumettre.");
  }
  return demo.soumettreDepense(auteur, demande);
}

export async function lireDepensesOrganisation(): Promise<DepenseEmploye[]> {
  return demo.lireDepensesOrganisation((await exigerProfil("responsable")).auteur.organisation);
}

export async function deciderDepense(id: string, demande: DecisionResponsable): Promise<DepenseEmploye> {
  return demo.deciderDepense((await exigerProfil("responsable")).auteur, id, demande);
}

/** Un responsable lit tous les reçus de son organisation ; un employé, seulement les siens. */
export async function lireRecu(id: string): Promise<demo.Recu> {
  const { auteur, profils } = await exigerProfil("employe", "responsable");
  return demo.lireRecu(auteur, profils.includes("responsable"), id);
}
