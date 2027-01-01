import { TAILLE_MAX_RECU, RECU_TROP_LOURD } from "@/features/organisation/recu";
import { ErreurMetier } from "@/serveur/erreurs";
import { soumettreDepense } from "@/serveur/organisation";
import { repondre } from "@/serveur/route";
import { schemaDepenseEmploye, type DemandeDepenseEmploye } from "@/serveur/validationOrganisation";

/** Place des autres champs et des séparateurs du formulaire, en plus du reçu. */
const MARGE = 64 * 1024;

async function lireFormulaire(requete: Request): Promise<DemandeDepenseEmploye> {
  // Refusé avant lecture : un envoi énorme ne remplit pas la mémoire du serveur.
  if (Number(requete.headers.get("content-length")) > TAILLE_MAX_RECU + MARGE) {
    throw new ErreurMetier(413, "RECU_TROP_LOURD", RECU_TROP_LOURD);
  }
  const formulaire = await requete.formData().catch(() => {
    throw new ErreurMetier(400, "CORPS_INVALIDE", "La demande est illisible.");
  });
  const resultat = await schemaDepenseEmploye.safeParseAsync(Object.fromEntries(formulaire));
  if (!resultat.success) {
    throw new ErreurMetier(400, "SAISIE_INVALIDE", resultat.error.issues[0]?.message ?? "Saisie invalide.");
  }
  return resultat.data;
}

export const POST = (requete: Request) => repondre(async () => soumettreDepense(await lireFormulaire(requete)), 201);
