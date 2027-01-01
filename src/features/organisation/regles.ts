/** Calculs des budgets de l'organisation, partagés par l'écran et les tests. */
import { moisDe } from "../mon-argent/regles.ts";
import type { Categorie } from "../mon-argent/types.ts";
import type { BudgetOrganisation, DepenseEmploye } from "./types.ts";

export type Suivi = { depenses: DepenseEmploye[]; realise: number; engage: number };
export type SuiviBudget = Suivi & { disponible: number; resteAEngager: number };

/**
 * Dépenses d'une catégorie, rangées dans le mois où elles ont été soumises. Approuvée : réalisée.
 * À valider : engagée. Rejetée : ignorée. SEUL endroit à modifier si le groupe en décide autrement.
 */
export function suivreCategorie(depenses: DepenseEmploye[], categorie: Categorie, mois: string): Suivi {
  const retenues = depenses.filter(
    depense => depense.statut !== "REJETEE" && depense.categorie === categorie && moisDe(depense.soumiseLe) === mois
  );
  const total = (statut: DepenseEmploye["statut"]) =>
    retenues.filter(depense => depense.statut === statut).reduce((somme, depense) => somme + depense.montant, 0);
  return { depenses: retenues, realise: total("APPROUVEE"), engage: total("A_VALIDER") };
}

/** Un montant négatif est un dépassement : il avertit, sans rien bloquer. */
export function suivreBudget({ categorie, mois, montant }: BudgetOrganisation, depenses: DepenseEmploye[]): SuiviBudget {
  const suivi = suivreCategorie(depenses, categorie, mois);
  const disponible = montant - suivi.realise;
  return { ...suivi, disponible, resteAEngager: disponible - suivi.engage };
}
