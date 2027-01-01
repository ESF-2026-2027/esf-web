import type { Categorie } from "../mon-argent/types.ts";

export type StatutDepenseEmploye = "A_VALIDER" | "APPROUVEE" | "REJETEE";

/** Dépense avancée par un employé, soumise à un responsable. Montant en FCFA (XAF), entier. */
export type DepenseEmploye = {
  id: string;
  /** Identifiant de l'espace : une dépense n'est jamais montrée dans une autre organisation. */
  organisation: string;
  employe: string;
  montant: number;
  categorie: Categorie;
  motif: string;
  /** Nom du fichier joint. */
  recu: string | null;
  soumiseLe: string;
  statut: StatutDepenseEmploye;
  /** Écrit par le responsable : obligatoire quand la dépense est rejetée. */
  motifRejet: string | null;
};

/** Enveloppe d'une organisation pour une catégorie et un mois (AAAA-MM). Montant en FCFA, entier. */
export type BudgetOrganisation = {
  id: string;
  organisation: string;
  categorie: Categorie;
  mois: string;
  montant: number;
};
