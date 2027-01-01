/** Dépenses d'employés fictives (ESF_DONNEES=demo), en mémoire : perdues au redémarrage du serveur. */
import type { DepenseEmploye } from "../../features/organisation/types.ts";
import type { DemandeDepenseEmploye } from "../validationOrganisation.ts";

export type Auteur = { organisation: string; employe: string };

/** Une décision de chaque sorte, pour montrer ce que l'employé lit en retour. */
const etatInitial = (): DepenseEmploye[] => [
  {
    id: "demo-rejetee",
    organisation: "studio-mboa",
    employe: "Awa",
    montant: 12_500,
    categorie: "Fournitures",
    motif: "Rames de papier",
    recu: null,
    soumiseLe: "2026-12-22T09:00:00Z",
    statut: "REJETEE",
    motifRejet: "Justificatif manquant. Joignez la facture et soumettez à nouveau la dépense."
  },
  {
    id: "demo-approuvee",
    organisation: "studio-mboa",
    employe: "Awa",
    montant: 6_500,
    categorie: "Transport",
    motif: "Taxi client",
    recu: "recu-taxi.jpg",
    soumiseLe: "2026-12-18T09:00:00Z",
    statut: "APPROUVEE",
    motifRejet: null
  }
];

// `globalThis` : la page et la route chargent ce module séparément, l'état doit rester commun.
const memoire = globalThis as unknown as { __esfDemoOrganisation?: DepenseEmploye[] };
const depenses = () => (memoire.__esfDemoOrganisation ??= etatInitial());

/** Les dépenses de cet employé, dans cette organisation seulement. Les plus récentes d'abord. */
export async function lireMesDepenses({ organisation, employe }: Auteur): Promise<DepenseEmploye[]> {
  return depenses().filter(depense => depense.organisation === organisation && depense.employe === employe);
}

/** Le reçu est contrôlé, mais seul son nom est gardé : la démonstration n'a pas de stockage de fichiers. */
export async function soumettreDepense(auteur: Auteur, demande: DemandeDepenseEmploye): Promise<DepenseEmploye> {
  const depense: DepenseEmploye = {
    id: crypto.randomUUID(),
    ...auteur,
    montant: demande.montant,
    categorie: demande.categorie,
    motif: demande.motif,
    recu: demande.recu?.name ?? null,
    soumiseLe: new Date().toISOString(),
    statut: "A_VALIDER",
    motifRejet: null
  };
  depenses().unshift(depense);
  return depense;
}

export function reinitialiserOrganisation(): void {
  memoire.__esfDemoOrganisation = etatInitial();
}
