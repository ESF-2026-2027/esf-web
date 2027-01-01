/** Règles de calcul et de saisie, partagées par les écrans et le BFF. Aucune dépendance. */
import type { Budget, Depense, Operation } from "./types.ts";

const FUSEAU = "Africa/Douala";
export const SEUIL_ALERTE = 0.8;
export const MONTANT_MAX = 100_000_000;

/** Espaces insécables : un montant ne se coupe jamais en fin de ligne. */
export function formaterMontant(montant: number): string {
  return `${new Intl.NumberFormat("fr-FR").format(montant).replace(/\s/g, "\u00a0")}\u00a0FCFA`;
}

/** Lit « 50 000 » ou « 50000 ». Renvoie `null` si ce n'est pas un entier positif accepté. */
export function lireMontant(saisie: string): number | null {
  const chiffres = saisie.replace(/\s/g, "");
  if (!/^\d+$/.test(chiffres)) return null;
  const montant = Number(chiffres);
  return montant > 0 && montant <= MONTANT_MAX ? montant : null;
}

/** Numéro camerounais au format 237XXXXXXXXX, ou `null` si la saisie n'est pas un mobile valide. */
export function normaliserTelephone(saisie: string): string | null {
  const chiffres = saisie.replace(/[\s.()-]/g, "").replace(/^(\+|00)?237(?=\d{9}$)/, "");
  return /^6\d{8}$/.test(chiffres) ? `237${chiffres}` : null;
}

/** Date du jour au Cameroun (AAAA-MM-JJ), quel que soit le fuseau du serveur. */
export function aujourdhui(maintenant = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSEAU,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(maintenant);
}

export const moisCourant = (maintenant = new Date()) => aujourdhui(maintenant).slice(0, 7);

/** Vrai pour une date AAAA-MM-JJ qui existe au calendrier (refuse le 31 février). */
export function dateValide(valeur: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valeur)) return false;
  const date = new Date(`${valeur}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(valeur);
}

export const moisValide = (valeur: string) => dateValide(`${valeur}-01`);

export function decalerMois(mois: string, decalage: number): string {
  const [annee, numero] = mois.split("-").map(Number);
  return new Date(Date.UTC(annee, numero - 1 + decalage, 1)).toISOString().slice(0, 7);
}

export function formaterMois(mois: string): string {
  return new Date(`${mois}-15T12:00:00Z`).toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: FUSEAU });
}

export function formaterDate(date: string): string {
  const valeur = new Date(date.length === 10 ? `${date}T12:00:00Z` : date);
  if (Number.isNaN(valeur.getTime())) return "Date inconnue";
  return valeur.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: FUSEAU });
}

/** Mois d'un horodatage ISO, au Cameroun. */
export function moisDe(date: string): string {
  if (date.length === 10) return date.slice(0, 7);
  const valeur = new Date(date);
  return Number.isNaN(valeur.getTime()) ? "" : moisCourant(valeur);
}

export type NiveauBudget = "NORMAL" | "ALERTE" | "EPUISE" | "DEPASSE";
export type EtatBudget = { reste: number; pourcentage: number; niveau: NiveauBudget };

/**
 * Alerte dès 80 %, rouge dès 100 %. Le niveau se calcule sur les montants exacts, et le pourcentage
 * est arrondi vers le bas : on n'affiche jamais « 80 % » avant l'alerte, ni « 100 % » avant la limite.
 */
export function etatBudget({ montant, depense }: Pick<Budget, "montant" | "depense">): EtatBudget {
  const niveau: NiveauBudget =
    depense > montant ? "DEPASSE" : depense === montant ? "EPUISE" : depense >= montant * SEUIL_ALERTE ? "ALERTE" : "NORMAL";
  return { reste: montant - depense, pourcentage: Math.floor((depense * 100) / montant), niveau };
}

/** Une dépense proposée, prévue ou rejetée ne compte ni dans le budget ni dans le total du mois. */
export const estComptee = (depense: Pick<Depense, "statut">) =>
  depense.statut === "ENREGISTREE" || depense.statut === "JUSTIFIEE";

export function totalCompte(depenses: Depense[], mois?: string): number {
  return depenses
    .filter(depense => estComptee(depense) && (!mois || depense.date.startsWith(mois)))
    .reduce((total, depense) => total + depense.montant, 0);
}

/** UC-23 : même montant et même jour qu'une dépense déjà connue. Une dépense rejetée ne compte pas. */
export const doublonProbable = (depenses: Depense[], { montant, date }: Pick<Depense, "montant" | "date">) =>
  depenses.find(depense => depense.statut !== "REJETEE" && depense.montant === montant && depense.date === date);

const sansAccents = (texte: string) => texte.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export type FiltresDepenses = { mois: string; categorie: string; source: string; texte: string };

/** UC-25 : un filtre vide ne retient rien. La recherche ignore les accents et les majuscules. */
export function filtrerDepenses(depenses: Depense[], { mois, categorie, source, texte }: FiltresDepenses): Depense[] {
  const cherche = sansAccents(texte.trim());
  return depenses.filter(
    depense =>
      (!mois || depense.date.startsWith(mois)) &&
      (!categorie || depense.categorie === categorie) &&
      (!source || depense.source === source) &&
      (!cherche || sansAccents(`${depense.libelle} ${depense.numeroCommande ?? ""}`).includes(cherche))
  );
}

/** Total compté par catégorie, du plus grand au plus petit. */
export function totauxParCategorie(depenses: Depense[]): [categorie: string, total: number][] {
  const totaux = new Map<string, number>();
  for (const depense of depenses.filter(estComptee)) {
    totaux.set(depense.categorie, (totaux.get(depense.categorie) ?? 0) + depense.montant);
  }
  return [...totaux].sort((a, b) => b[1] - a[1]);
}

/** Dépassement qu'un achat provoquerait, en FCFA, ou 0. Il avertit avant le paiement, sans le bloquer. */
export function depassementPrevu(budgets: Budget[], achat: { categorie: string; mois: string; montant: number }): number {
  const budget = budgets.find(b => b.categorie === achat.categorie && b.mois === achat.mois);
  return budget ? Math.max(0, budget.depense + achat.montant - budget.montant) : 0;
}

export function filtrerOperations(operations: Operation[], type: string, mois: string): Operation[] {
  return operations.filter(
    operation => (!type || operation.type === type) && (!mois || moisDe(operation.date) === mois)
  );
}
