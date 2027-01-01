import "server-only";
import { appeler } from "./appel";
import { ErreurMetier } from "./erreurs";
import { demandeGemini, GEMINI_URL, lireReponseGemini } from "./gemini";

/** Questions générales par minute, tous visiteurs confondus : chaque appel peut être facturé. */
const QUESTIONS_PAR_MINUTE = 20;
let recentes: number[] = [];

/** Question générale seulement : ni solde, ni budget, ni historique ne passent par ici. */
export async function demanderAdja(question: string): Promise<{ reponse: string }> {
  const cle = process.env.GEMINI_API_KEY;
  if (!cle) {
    throw new ErreurMetier(
      503,
      "ADJA_LIMITEE",
      "Adja répond pour l’instant aux questions sur votre solde, vos budgets, vos dépenses et votre épargne."
    );
  }
  const maintenant = Date.now();
  recentes = recentes.filter(moment => maintenant - moment < 60_000);
  if (recentes.length >= QUESTIONS_PAR_MINUTE) {
    throw new ErreurMetier(429, "TROP_DE_QUESTIONS", "Adja reçoit trop de questions. Réessayez dans une minute.");
  }
  recentes.push(maintenant);

  const indisponible = new ErreurMetier(503, "ADJA_INDISPONIBLE", "Adja ne répond pas pour le moment. Réessayez dans un instant.");
  const donnees = await appeler("gemini", GEMINI_URL, {
    methode: "POST",
    corps: demandeGemini(question, process.env.GEMINI_MODEL || undefined),
    entetes: { "x-goog-api-key": cle }
  }).catch(() => {
    // Un refus de Google (clé, quota) ne doit pas passer pour une session expirée.
    throw indisponible;
  });
  const reponse = lireReponseGemini(donnees);
  if (!reponse) throw indisponible;
  return { reponse };
}
