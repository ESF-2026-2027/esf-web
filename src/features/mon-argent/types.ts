/** Données échangées entre les écrans « Mon argent » et le BFF. Montants en FCFA (XAF), entiers. */

export const CATEGORIES = [
  "Équipement",
  "Fournitures",
  "Transport",
  "Services",
  "Alimentation",
  "Formation",
  "Autre"
] as const;
export type Categorie = (typeof CATEGORIES)[number];

export const OPERATEURS = ["MTN", "ORANGE"] as const;
export type Operateur = (typeof OPERATEURS)[number];

export type StatutRecharge = "EN_ATTENTE" | "CONFIRMEE" | "ECHOUEE";
export type Recharge = {
  id: string;
  montant: number;
  statut: StatutRecharge;
  creeLe: string;
  /** Page de l'opérateur, si le paiement doit s'y terminer. */
  lienPaiement: string | null;
};

export type PorteMonnaie = {
  id: string;
  solde: number;
  rechargesEnAttente: Recharge[];
};

export type StatutOperation = "CONFIRMEE" | "EN_ATTENTE" | "ECHOUEE";
export type TypeOperation = "RECHARGE" | "PAIEMENT" | "AUTRE";
export type Operation = {
  id: string;
  type: TypeOperation;
  libelle: string;
  /** Positif si l'argent entre, négatif s'il sort ; `null` si le Kernel ne donne pas le montant. */
  montant: number | null;
  statut: StatutOperation;
  date: string;
};

/** Mois au format AAAA-MM. `depense` ne compte que les dépenses confirmées. */
export type Budget = {
  id: string;
  categorie: string;
  mois: string;
  montant: number;
  depense: number;
};

/** Achats de la démonstration (étapes 4 et 6 du scénario), en attendant le paiement eShop. */
export const ACHATS_DEMO = {
  PREMIER: { libelle: "Kit de bureau", categorie: "Équipement", montant: 15_000 },
  SECOND: { libelle: "Lampe de bureau", categorie: "Équipement", montant: 10_000 }
} as const;
export type AchatDemo = keyof typeof ACHATS_DEMO;
export type ActionDemo = { action: "REINITIALISER" | "FERMER_MAILS" } | { action: "SIMULER_ACHAT"; achat: AchatDemo };

/** Mail de dépassement montré à l'écran en démonstration. Aucun mail ne part. */
export type MailSimule = { id: string; destinataire: string; objet: string; texte: string };

/** États du diagramme d'états-transitions « Dépense ». */
export type StatutDepense = "PROPOSEE" | "ENREGISTREE" | "JUSTIFIEE" | "REJETEE" | "PREVISIONNELLE";
export type Depense = {
  id: string;
  libelle: string;
  categorie: string;
  montant: number;
  /** AAAA-MM-JJ */
  date: string;
  source: "MANUELLE" | "ESHOP";
  statut: StatutDepense;
  numeroCommande: string | null;
};
