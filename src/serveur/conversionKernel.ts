/**
 * Traduit les réponses « porte-monnaie » du Kernel vers nos types.
 *
 * Le Swagger du Kernel (lu le 31 décembre 2026) décrit une opération sans montant ni sens : son
 * schéma `TransactionResponse` est celui de la blockchain. On accepte donc les noms de champs
 * utilisés par KSM eShop, et un montant absent reste `null` au lieu d'être inventé.
 */
import type { Operation, Recharge, StatutOperation, StatutRecharge } from "../features/mon-argent/types.ts";

type Brut = Record<string, unknown>;

const texte = (...valeurs: unknown[]) =>
  valeurs.find((valeur): valeur is string => typeof valeur === "string" && valeur !== "") ?? "";

function nombre(...valeurs: unknown[]): number | null {
  for (const valeur of valeurs) {
    if (valeur === null || valeur === undefined || valeur === "") continue;
    const lu = Number(valeur);
    if (Number.isFinite(lu)) return Math.round(lu);
  }
  return null;
}

/** Liste simple, ou page `{ content: [...] }` comme l'accepte KSM eShop. `null` si ce n'est ni l'un ni l'autre. */
export function extraireListe(brut: unknown): Brut[] | null {
  const elements = Array.isArray(brut) ? brut : (brut as { content?: unknown } | null)?.content;
  return Array.isArray(elements) ? elements.filter(element => element !== null && typeof element === "object") : null;
}

export function convertirPorteMonnaie(brut: Brut): { id: string; solde: number } | null {
  const id = texte(brut.id);
  const solde = nombre(brut.balance);
  return id && solde !== null ? { id, solde } : null;
}

const STATUTS_RECHARGE: Record<string, StatutRecharge> = {
  PENDING_PAYMENT: "EN_ATTENTE",
  RECHARGED: "CONFIRMEE",
  FAILED: "ECHOUEE",
  CANCELLED: "ECHOUEE",
  EXPIRED: "ECHOUEE"
};

export function convertirRecharge(brut: Brut): Recharge | null {
  const id = texte(brut.orderId);
  const montant = nombre(brut.amount);
  if (!id || montant === null) return null;
  const lien = texte(brut.redirectUrl);
  return {
    id,
    montant,
    // Un statut inconnu reste « en attente » : on n'annonce jamais un crédit non confirmé.
    statut: STATUTS_RECHARGE[texte(brut.status)] ?? "EN_ATTENTE",
    creeLe: texte(brut.createdAt),
    lienPaiement: lien.startsWith("https://") ? lien : null
  };
}

function statutOperation(brut: string): StatutOperation {
  if (/PENDING|PROCESSING|INITIATED|SUBMITTED/.test(brut)) return "EN_ATTENTE";
  if (/FAIL|CANCEL|REJECT|EXPIRED|ERROR/.test(brut)) return "ECHOUEE";
  return "CONFIRMEE";
}

export function convertirOperation(brut: Brut): Operation | null {
  const id = texte(brut.id);
  if (!id) return null;
  const nature = texte(brut.type, brut.operationType, brut.transactionType).toUpperCase();
  const valeur = nombre(brut.amount, brut.value);
  const entree = /RECHARGE|DEPOSIT|CREDIT|REFUND|TOP_?UP/.test(nature);
  const sortie = /PAY|DEBIT|WITHDRAW|PURCHASE/.test(nature) && !entree;
  const type = /RECHARGE|DEPOSIT|TOP_?UP/.test(nature) ? "RECHARGE" : sortie ? "PAIEMENT" : "AUTRE";
  return {
    id,
    type,
    libelle:
      texte(brut.description, brut.desc, brut.label) ||
      { RECHARGE: "Recharge du porte-monnaie", PAIEMENT: "Paiement", AUTRE: "Opération" }[type],
    montant: valeur === null ? null : entree ? Math.abs(valeur) : sortie ? -Math.abs(valeur) : valeur,
    statut: statutOperation(texte(brut.status).toUpperCase()),
    date: texte(brut.createdAt, brut.date)
  };
}
