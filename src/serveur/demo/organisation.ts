/** Dépenses d'employés fictives (ESF_DONNEES=demo), en mémoire : perdues au redémarrage du serveur. */
import { typeDuContenu } from "../../features/organisation/recu.ts";
import type { DepenseEmploye } from "../../features/organisation/types.ts";
import { ErreurMetier } from "../erreurs.ts";
import type { DecisionResponsable, DemandeDepenseEmploye } from "../validationOrganisation.ts";

/** Personne qui agit, dans son organisation active. */
export type Auteur = { organisation: string; employe: string };
export type Recu = { nom: string; type: string; octets: Uint8Array<ArrayBuffer> };

/** Au-delà, le reçu le plus ancien est oublié : la mémoire du serveur de démonstration reste bornée. */
const RECUS_GARDES = 20;

const exemple = (depense: Pick<DepenseEmploye, "id" | "organisation" | "employe" | "montant" | "categorie" | "motif" | "soumiseLe"> & Partial<DepenseEmploye>): DepenseEmploye => ({
  recu: null,
  statut: "A_VALIDER",
  motifRejet: null,
  ...depense
});

/** Studio Mboa : ce que l'employé lit en retour. Collectif Nova : ce que le responsable doit traiter. */
const depensesInitiales = (): DepenseEmploye[] => [
  exemple({
    id: "demo-a-valider",
    organisation: "collectif-nova",
    employe: "Paul",
    montant: 6_500,
    categorie: "Transport",
    motif: "Taxi client",
    soumiseLe: "2026-12-29T09:00:00Z"
  }),
  exemple({
    id: "demo-rejetee",
    organisation: "studio-mboa",
    employe: "Awa",
    montant: 12_500,
    categorie: "Fournitures",
    motif: "Rames de papier",
    soumiseLe: "2026-12-22T09:00:00Z",
    statut: "REJETEE",
    motifRejet: "Justificatif manquant. Joignez la facture et soumettez à nouveau la dépense."
  }),
  exemple({
    id: "demo-approuvee",
    organisation: "studio-mboa",
    employe: "Awa",
    montant: 6_500,
    categorie: "Transport",
    motif: "Taxi client",
    soumiseLe: "2026-12-18T09:00:00Z",
    statut: "APPROUVEE"
  })
];

type Etat = { depenses: DepenseEmploye[]; recus: Map<string, Recu> };
const etatInitial = (): Etat => ({ depenses: depensesInitiales(), recus: new Map() });

// `globalThis` : les pages et les routes chargent ce module séparément, l'état doit rester commun.
const memoire = globalThis as unknown as { __esfDemoOrganisation?: Etat };
const etat = () => (memoire.__esfDemoOrganisation ??= etatInitial());

const introuvable = () => new ErreurMetier(404, "INTROUVABLE", "Élément introuvable.");

/** Les dépenses de cet employé, dans cette organisation seulement. Les plus récentes d'abord. */
export async function lireMesDepenses({ organisation, employe }: Auteur): Promise<DepenseEmploye[]> {
  return etat().depenses.filter(depense => depense.organisation === organisation && depense.employe === employe);
}

export async function lireDepensesOrganisation(organisation: string): Promise<DepenseEmploye[]> {
  return etat().depenses.filter(depense => depense.organisation === organisation);
}

export async function soumettreDepense(auteur: Auteur, demande: DemandeDepenseEmploye): Promise<DepenseEmploye> {
  const octets = demande.recu && new Uint8Array(await demande.recu.arrayBuffer());
  const depense: DepenseEmploye = {
    id: crypto.randomUUID(),
    organisation: auteur.organisation,
    employe: auteur.employe,
    montant: demande.montant,
    categorie: demande.categorie,
    motif: demande.motif,
    recu: demande.recu?.name ?? null,
    soumiseLe: new Date().toISOString(),
    statut: "A_VALIDER",
    motifRejet: null
  };
  const { depenses, recus } = etat();
  const type = octets && typeDuContenu(octets);
  if (octets && type && depense.recu) {
    recus.set(depense.id, { nom: depense.recu, type, octets });
    if (recus.size > RECUS_GARDES) recus.delete(recus.keys().next().value!);
  }
  depenses.unshift(depense);
  return depense;
}

export async function deciderDepense(responsable: Auteur, id: string, demande: DecisionResponsable): Promise<DepenseEmploye> {
  const rang = etat().depenses.findIndex(depense => depense.id === id && depense.organisation === responsable.organisation);
  const depense = etat().depenses[rang];
  if (!depense) throw introuvable();
  if (depense.employe === responsable.employe) {
    throw new ErreurMetier(403, "PROPRE_DEPENSE", "Vous ne pouvez pas valider votre propre dépense.");
  }
  if (depense.statut !== "A_VALIDER") {
    throw new ErreurMetier(409, "CONFLIT", "Une décision a déjà été prise pour cette dépense.");
  }
  return (etat().depenses[rang] =
    demande.decision === "APPROUVER"
      ? { ...depense, statut: "APPROUVEE" }
      : { ...depense, statut: "REJETEE", motifRejet: demande.motif });
}

/** Reçu d'une dépense de l'organisation. `toutes` : le lecteur est responsable, sinon seules les siennes. */
export async function lireRecu(lecteur: Auteur, toutes: boolean, id: string): Promise<Recu> {
  const visibles = toutes ? await lireDepensesOrganisation(lecteur.organisation) : await lireMesDepenses(lecteur);
  const recu = visibles.some(depense => depense.id === id) ? etat().recus.get(id) : undefined;
  if (!recu) throw introuvable();
  return recu;
}

export function reinitialiserOrganisation(): void {
  memoire.__esfDemoOrganisation = etatInitial();
}
