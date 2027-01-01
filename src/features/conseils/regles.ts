/** Conseils du tableau de bord : trois règles simples, sans IA ni envoi de données. Aucune dépendance. */
import { aujourdhui, decalerMois, estComptee, etatBudget, formaterMois, formaterMontant } from "../mon-argent/regles.ts";
import type { Budget, Depense, Operation } from "../mon-argent/types.ts";

/** En dessous, une hausse est trop faible pour mériter un conseil. */
export const SEUIL_HAUSSE = 0.1;
/** Durée sur laquelle se calcule la dépense moyenne par jour : stable même le 1er du mois. */
export const JOURS_OBSERVES = 30;

export type Conseil = {
  cle: string;
  niveau: "ALERTE" | "URGENT";
  titre: string;
  texte: string;
  lien: { adresse: string; nom: string };
};

/** Une donnée absente (panne, chargement) fait taire les règles qui en dépendent, pas les autres. */
export type Donnees = { solde?: number; budgets?: Budget[]; depenses?: Depense[]; operations?: Operation[] };

/** Jours du mois après `jour` (AAAA-MM-JJ). */
function joursRestants(jour: string): number {
  const [annee, mois, numero] = jour.split("-").map(Number);
  return new Date(Date.UTC(annee, mois, 0)).getUTCDate() - numero;
}

/** Règle 1 : budget du mois consommé à 80 % ou plus, le plus entamé d'abord. */
export function conseilsBudgets(budgets: Budget[], jour: string): Conseil[] {
  const jours = joursRestants(jour) + 1;
  return budgets
    .filter(budget => budget.mois === jour.slice(0, 7))
    .map(budget => ({ budget, ...etatBudget(budget) }))
    .filter(({ niveau }) => niveau !== "NORMAL")
    .sort((a, b) => b.budget.depense / b.budget.montant - a.budget.depense / a.budget.montant)
    .map(({ budget, niveau, reste, pourcentage }) => ({
      cle: `budget-${budget.id}`,
      niveau: niveau === "ALERTE" ? "ALERTE" : "URGENT",
      titre:
        niveau === "DEPASSE"
          ? `Budget ${budget.categorie} dépassé`
          : niveau === "EPUISE"
            ? `Budget ${budget.categorie} épuisé`
            : `Budget ${budget.categorie} consommé à ${pourcentage}\u00a0%`,
      texte:
        niveau === "DEPASSE"
          ? `Vous l’avez dépassé de ${formaterMontant(-reste)}. Reportez ce qui peut attendre, ou revoyez son montant.`
          : niveau === "EPUISE"
            ? "Toute nouvelle dépense de cette catégorie le dépassera ce mois-ci."
            : `Il reste ${formaterMontant(reste)} jusqu’à la fin du mois, soit ${formaterMontant(Math.floor(reste / jours))} par jour.`,
      lien: { adresse: "/mon-argent/budgets", nom: "Voir les budgets" }
    }));
}

/**
 * Règle 2 : dépenses confirmées en hausse. On compare à la même date du mois précédent : comparer un
 * mois commencé à un mois entier cacherait la hausse. Sans dépense le mois précédent, aucun conseil.
 */
export function conseilHausse(depenses: Depense[], jour: string): Conseil | null {
  const precedent = decalerMois(jour.slice(0, 7), -1);
  const comptees = depenses.filter(estComptee);
  const total = (mois: string, fin: string) =>
    comptees
      .filter(({ date }) => date.startsWith(mois) && date <= fin)
      .reduce((somme, { montant }) => somme + montant, 0);
  const actuel = total(jour.slice(0, 7), jour);
  const memeDate = total(precedent, `${precedent}-${jour.slice(8)}`);
  const moisEntier = total(precedent, `${precedent}-31`);
  const commun = { cle: "hausse", niveau: "ALERTE", lien: { adresse: "/mon-argent/depenses", nom: "Voir les dépenses" } } as const;

  if (moisEntier > 0 && actuel > moisEntier) {
    return {
      ...commun,
      titre: `Vous avez déjà dépensé plus qu’en ${formaterMois(precedent)}`,
      texte: `${formaterMontant(actuel)} ce mois-ci, contre ${formaterMontant(moisEntier)} pour tout le mois précédent.`
    };
  }
  if (memeDate > 0 && actuel >= memeDate * (1 + SEUIL_HAUSSE)) {
    return {
      ...commun,
      titre: `Dépenses en hausse de ${Math.floor(((actuel - memeDate) * 100) / memeDate)}\u00a0%`,
      texte: `${formaterMontant(actuel)} ce mois-ci, contre ${formaterMontant(memeDate)} à la même date en ${formaterMois(precedent)}.`
    };
  }
  return null;
}

/**
 * Règle 3 : solde prévu en négatif à la fin du mois, au rythme des sorties du porte-monnaie. Les
 * dépenses saisies à la main n'y comptent pas : elles ne changent pas le solde. Une opération dont le
 * Kernel ne donne pas le montant est ignorée : la prévision peut alors être trop optimiste.
 */
export function conseilFinDeMois(solde: number, operations: Operation[], jour: string): Conseil | null {
  const debut = new Date(Date.parse(`${jour}T00:00:00Z`) - JOURS_OBSERVES * 86_400_000).toISOString().slice(0, 10);
  const sorties = operations
    .filter(({ statut, date }) => statut === "CONFIRMEE" && !Number.isNaN(Date.parse(date)) && aujourdhui(new Date(date)) > debut)
    .reduce((somme, { montant }) => somme + Math.max(0, -(montant ?? 0)), 0);
  const prevu = solde - Math.round((sorties * joursRestants(jour)) / JOURS_OBSERVES);
  if (sorties === 0 || prevu >= 0) return null;
  return {
    cle: "fin-de-mois",
    niveau: "URGENT",
    titre: "Solde prévu en négatif à la fin du mois",
    texte:
      `À votre rythme des ${JOURS_OBSERVES} derniers jours, environ ${formaterMontant(Math.round(sorties / JOURS_OBSERVES))} par jour, ` +
      `il manquerait ${formaterMontant(-prevu)} sans nouvelle recharge.`,
    lien: { adresse: "/mon-argent/recharger", nom: "Recharger" }
  };
}

/** Tous les conseils, les urgents d'abord. */
export function conseiller({ solde, budgets, depenses, operations }: Donnees, jour = aujourdhui()): Conseil[] {
  const conseils = [
    solde !== undefined && operations ? conseilFinDeMois(solde, operations, jour) : null,
    ...(budgets ? conseilsBudgets(budgets, jour) : []),
    depenses ? conseilHausse(depenses, jour) : null
  ].filter(conseil => conseil !== null);
  return [...conseils.filter(c => c.niveau === "URGENT"), ...conseils.filter(c => c.niveau === "ALERTE")];
}
