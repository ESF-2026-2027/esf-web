/** Réponses d'Adja calculées dans ESF, à partir des données de la personne. Rien n'est envoyé ailleurs. */
import { conseiller, type Donnees } from "../conseils/regles.ts";
import { aujourdhui, estComptee, etatBudget, formaterMois, formaterMontant, lireMontant } from "../mon-argent/regles.ts";

/** Durée proposée si la question n'en donne pas, comme dans la maquette. */
const MOIS_EPARGNE = 10;

const simplifier = (texte: string) => texte.normalize("NFD").replace(/\p{M}/gu, "").replace(/’/g, "'").toLowerCase();
const indisponible = (quoi: string) => `Je ne peux pas lire ${quoi} pour le moment. Réessayez dans un instant.`;

/** Premier montant d'au moins 3 chiffres : « 485 000 », « 485000 ». « en 6 mois » n'en est pas un. */
function montantDans(question: string): number | null {
  const trouve = question.match(/\d{1,3}(?:[\s.]\d{3})+(?!\d)|\d{3,}/);
  return trouve && lireMontant(trouve[0].replaceAll(".", ""));
}

function epargne(question: string): string | null {
  const montant = montantDans(question);
  if (montant === null) return null;
  const mois = Number(question.match(/\b(\d{1,2})\s*mois\b/)?.[1]) || MOIS_EPARGNE;
  return (
    `Pour ${formaterMontant(montant)}, un objectif sur ${mois} mois représente ${formaterMontant(Math.ceil(montant / mois))} par mois. ` +
    "Comparez ce montant à ce qu’il vous reste une fois les dépenses essentielles payées."
  );
}

function achat(montant: number, solde: number | undefined): string {
  if (solde === undefined) return indisponible("votre solde");
  const reste = solde - montant;
  return reste < 0
    ? `Votre solde est de ${formaterMontant(solde)} : il manque ${formaterMontant(-reste)} pour un achat de ${formaterMontant(montant)}.`
    : `Après un achat de ${formaterMontant(montant)}, il resterait ${formaterMontant(reste)} dans votre porte-monnaie. Vérifiez aussi le budget de la catégorie.`;
}

function budgets(question: string, liste: Donnees["budgets"], mois: string): string {
  if (!liste) return indisponible("vos budgets");
  const duMois = liste.filter(budget => budget.mois === mois);
  if (!duMois.length) return `Vous n’avez aucun budget pour ${formaterMois(mois)}. Créez-en un dans l’onglet « Budgets ».`;
  const cites = duMois.filter(budget => question.includes(simplifier(budget.categorie)));
  return (cites.length ? cites : duMois)
    .map(budget => {
      const { reste, pourcentage } = etatBudget(budget);
      const suite = reste < 0 ? `dépassé de ${formaterMontant(-reste)}` : `il reste ${formaterMontant(reste)}`;
      return `${budget.categorie} : ${suite} sur ${formaterMontant(budget.montant)} (${pourcentage}\u00a0% consommé).`;
    })
    .join("\n");
}

function depenses(liste: Donnees["depenses"], mois: string): string {
  if (!liste) return indisponible("vos dépenses");
  const totaux = new Map<string, number>();
  for (const depense of liste) {
    if (!estComptee(depense) || !depense.date.startsWith(mois)) continue;
    totaux.set(depense.categorie, (totaux.get(depense.categorie) ?? 0) + depense.montant);
  }
  if (!totaux.size) return `Aucune dépense confirmée en ${formaterMois(mois)}.`;
  const total = [...totaux.values()].reduce((somme, montant) => somme + montant, 0);
  const detail = [...totaux].sort((a, b) => b[1] - a[1]).map(([categorie, montant]) => `${categorie} : ${formaterMontant(montant)}`);
  return [`Vous avez dépensé ${formaterMontant(total)} en ${formaterMois(mois)}.`, ...detail].join("\n");
}

/** Réponse calculée, ou `null` si la question est générale et ne porte pas sur les données de la personne. */
export function repondreLocalement(question: string, donnees: Donnees, jour = aujourdhui()): string | null {
  const texte = simplifier(question);
  const mois = jour.slice(0, 7);
  if (/epargn|economis|mettre de cote/.test(texte)) return epargne(texte);

  const montant = montantDans(texte);
  if (montant !== null && /\b(achat|achet\w*|payer|acquerir)\b/.test(texte)) return achat(montant, donnees.solde);

  // « Mon budget » se calcule ; « comment fixer un budget ? » est une question générale.
  const personnel = /\b(mon|ma|mes|me|moi|je|j'ai|ai-je|puis-je)\b/.test(texte);
  const generale = /^\s*(comment|pourquoi|qu'est-ce|c'est quoi)\b/.test(texte);
  if (!personnel || generale) return null;
  if (/\bconseil\w*/.test(texte)) {
    const conseils = conseiller(donnees, jour);
    return conseils.length ? conseils.map(({ titre, texte }) => `${titre}. ${texte}`).join("\n") : "Aucun conseil pour le moment.";
  }
  if (/budget/.test(texte)) return budgets(texte, donnees.budgets, mois);
  if (/depens/.test(texte)) return depenses(donnees.depenses, mois);
  if (/solde|porte-?\s?monnaie|disponible|argent/.test(texte)) {
    return donnees.solde === undefined
      ? indisponible("votre solde")
      : `Il y a ${formaterMontant(donnees.solde)} dans votre porte-monnaie.`;
  }
  return null;
}
