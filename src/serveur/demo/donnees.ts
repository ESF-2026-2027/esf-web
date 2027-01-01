/**
 * Données fictives de démonstration (ESF_DONNEES=demo), gardées en mémoire du serveur : elles
 * survivent au rechargement de la page, pas au redémarrage. Même comportement que les vrais services.
 */
import { aujourdhui, estComptee, etatBudget, formaterMois, formaterMontant } from "../../features/mon-argent/regles.ts";
import {
  ACHATS_DEMO,
  type AchatDemo,
  type Budget,
  type Depense,
  type MailSimule,
  type Operation,
  type PorteMonnaie,
  type Recharge
} from "../../features/mon-argent/types.ts";
import { ErreurMetier } from "../erreurs.ts";
import type { DemandeBudget, DemandeDecision, DemandeDepense, DemandeRecharge } from "../validation.ts";

const DELAI_CONFIRMATION_MS = 4_000;

type RechargeDemo = Recharge & { cle: string; echec: boolean; confirmeeA: number };
type Etat = {
  solde: number;
  recharges: RechargeDemo[];
  operations: Operation[];
  budgets: Omit<Budget, "depense">[];
  depenses: Depense[];
  /** Budgets déjà signalés : un seul mail par budget, donc par catégorie et par mois. */
  budgetsSignales: string[];
  mails: MailSimule[];
};

const etatInitial = (): Etat => ({
  solde: 0,
  recharges: [],
  operations: [],
  budgets: [],
  depenses: [],
  budgetsSignales: [],
  mails: []
});

// `globalThis` : Next.js charge ce module une fois par route, l'état doit rester commun.
const memoire = globalThis as unknown as { __esfDemo?: Etat };
const etat = () => (memoire.__esfDemo ??= etatInitial());

/** Règle les recharges dont le délai de confirmation est passé, chacune une seule fois. */
function regler() {
  for (const recharge of etat().recharges) {
    if (recharge.statut !== "EN_ATTENTE" || Date.now() < recharge.confirmeeA) continue;
    recharge.statut = recharge.echec ? "ECHOUEE" : "CONFIRMEE";
    if (!recharge.echec) etat().solde += recharge.montant;
    etat().operations.unshift({
      id: recharge.id,
      type: "RECHARGE",
      libelle: "Recharge mobile money (simulée)",
      montant: recharge.montant,
      statut: recharge.statut,
      date: new Date().toISOString()
    });
  }
}

const publique = ({ id, montant, statut, creeLe, lienPaiement }: RechargeDemo): Recharge => ({
  id,
  montant,
  statut,
  creeLe,
  lienPaiement
});

const avecDepense = (budget: Omit<Budget, "depense">): Budget => ({
  ...budget,
  depense: etat()
    .depenses.filter(d => estComptee(d) && d.categorie === budget.categorie && d.date.startsWith(budget.mois))
    .reduce((total, d) => total + d.montant, 0)
});

/** À appeler après chaque changement de budget ou de dépense confirmée. */
function signalerDepassements() {
  for (const budget of etat().budgets.map(avecDepense)) {
    const { niveau, reste } = etatBudget(budget);
    if (niveau !== "DEPASSE" || etat().budgetsSignales.includes(budget.id)) continue;
    etat().budgetsSignales.push(budget.id);
    etat().mails.push({
      id: budget.id,
      destinataire: "awa@example.com",
      objet: `Votre budget ${budget.categorie} est dépassé`,
      texte:
        `Vous avez dépensé ${formaterMontant(budget.depense)} sur ${formaterMontant(budget.montant)} ` +
        `en ${formaterMois(budget.mois)}, soit ${formaterMontant(-reste)} de trop.`
    });
  }
}

const introuvable = () => new ErreurMetier(404, "INTROUVABLE", "Élément introuvable.");

export async function lirePorteMonnaie(): Promise<PorteMonnaie> {
  regler();
  const { solde, recharges } = etat();
  return { id: "demo", solde, rechargesEnAttente: recharges.filter(r => r.statut === "EN_ATTENTE").map(publique) };
}

export async function lireOperations(): Promise<Operation[]> {
  regler();
  return etat().operations;
}

export async function recharger(demande: DemandeRecharge): Promise<Recharge> {
  const existante = etat().recharges.find(recharge => recharge.cle === demande.cle);
  if (existante) return publique(existante);
  const recharge: RechargeDemo = {
    id: crypto.randomUUID(),
    montant: demande.montant,
    statut: "EN_ATTENTE",
    creeLe: new Date().toISOString(),
    lienPaiement: null,
    cle: demande.cle,
    echec: demande.simulerEchec ?? false,
    confirmeeA: Date.now() + DELAI_CONFIRMATION_MS
  };
  etat().recharges.unshift(recharge);
  return publique(recharge);
}

export async function suivreRecharge(id: string): Promise<Recharge> {
  regler();
  const recharge = etat().recharges.find(r => r.id === id);
  if (!recharge) throw introuvable();
  return publique(recharge);
}

export async function lireBudgets(): Promise<Budget[]> {
  return etat().budgets.map(avecDepense);
}

export async function creerBudget(demande: DemandeBudget): Promise<Budget> {
  if (etat().budgets.some(b => b.categorie === demande.categorie && b.mois === demande.mois)) {
    throw new ErreurMetier(409, "CONFLIT", "Un budget existe déjà pour cette catégorie et ce mois.");
  }
  const budget = { id: crypto.randomUUID(), ...demande };
  etat().budgets.push(budget);
  signalerDepassements();
  return avecDepense(budget);
}

export async function modifierBudget(id: string, montant: number): Promise<Budget> {
  const budget = etat().budgets.find(b => b.id === id);
  if (!budget) throw introuvable();
  budget.montant = montant;
  signalerDepassements();
  return avecDepense(budget);
}

export async function lireDepenses(): Promise<Depense[]> {
  return etat().depenses;
}

export async function creerDepense(demande: DemandeDepense): Promise<Depense> {
  const depense: Depense = {
    id: crypto.randomUUID(),
    ...demande,
    source: "MANUELLE",
    statut: "ENREGISTREE",
    numeroCommande: null
  };
  etat().depenses.unshift(depense);
  signalerDepassements();
  return depense;
}

export async function deciderDepense(id: string, { decision, categorie }: DemandeDecision): Promise<Depense> {
  const depense = etat().depenses.find(d => d.id === id);
  if (!depense) throw introuvable();
  if (depense.statut !== "PROPOSEE") {
    throw new ErreurMetier(409, "CONFLIT", "Une décision a déjà été prise pour cette dépense.");
  }
  depense.statut = decision === "CONFIRMER" ? "ENREGISTREE" : "REJETEE";
  if (categorie) depense.categorie = categorie;
  signalerDepassements();
  return depense;
}

export async function lireMails(): Promise<MailSimule[]> {
  return etat().mails;
}

export async function fermerMails(): Promise<void> {
  etat().mails = [];
}

export async function reinitialiser(): Promise<void> {
  memoire.__esfDemo = etatInitial();
}

/** Étapes 4 et 6 de la démonstration, tant que le paiement eShop n'est pas branché. */
export async function simulerAchat(achat: AchatDemo): Promise<{ message: string }> {
  regler();
  const { libelle, categorie, montant } = ACHATS_DEMO[achat];
  const donnees = etat();
  if (donnees.solde < montant) {
    throw new ErreurMetier(409, "SOLDE_INSUFFISANT", "Solde insuffisant. Rechargez d'abord votre porte-monnaie.");
  }
  const numeroCommande = `DEMO-${donnees.depenses.filter(d => d.source === "ESHOP").length + 1}`;
  const date = aujourdhui();
  donnees.solde -= montant;
  donnees.operations.unshift({
    id: crypto.randomUUID(),
    type: "PAIEMENT",
    libelle: `Achat eShop ${numeroCommande} (simulé)`,
    montant: -montant,
    statut: "CONFIRMEE",
    date: new Date().toISOString()
  });
  donnees.depenses.unshift({
    id: crypto.randomUUID(),
    libelle,
    categorie,
    montant,
    date,
    source: "ESHOP",
    statut: "PROPOSEE",
    numeroCommande
  });
  return { message: "Achat de démonstration payé. Une dépense vous est proposée." };
}
