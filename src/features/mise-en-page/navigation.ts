/** Règles du menu et des espaces. Sans React ni serveur, pour être testées seules. */

export type Profil = "particulier" | "responsable" | "employe" | "commercant" | "blogueur";

/** Espace de travail : le compte personnel, ou une organisation dont l'utilisateur est membre. */
export type Espace = {
  id: string;
  nom: string;
  type: "personnel" | "organisation";
  /** Rôle affiché, dans cet espace seulement. */
  role: string;
  profils: Profil[];
};

export type Utilisateur = { nom: string; espaces: Espace[] };

export type NomIcone = "argent" | "boutique" | "apprendre" | "organisation" | "gestion" | "redaction";
export type Entree = { adresse: string; nom: string; icone: NomIcone; description: string };

/** Les trois parties d'ESF, visibles par tous. */
export const PARTIES: Entree[] = [
  { adresse: "/mon-argent", nom: "Mon argent", icone: "argent", description: "Porte-monnaie, budgets et dépenses" },
  { adresse: "/boutique", nom: "Boutique", icone: "boutique", description: "Produits, panier et commandes" },
  { adresse: "/apprendre", nom: "Apprendre", icone: "apprendre", description: "Articles et formations" }
];

const OUTILS: (Entree & { profils: Profil[] })[] = [
  {
    adresse: "/organisation",
    nom: "Organisation",
    icone: "organisation",
    description: "Budgets et dépenses de l’organisation",
    profils: ["responsable", "employe"]
  },
  {
    adresse: "/boutique/gestion",
    nom: "Gérer ma boutique",
    icone: "gestion",
    description: "Boutique, catégories et produits",
    profils: ["commercant"]
  },
  {
    adresse: "/apprendre/redaction",
    nom: "Mes articles",
    icone: "redaction",
    description: "Écrire et soumettre un article",
    profils: ["blogueur"]
  }
];

/** Entrées ajoutées au menu selon les profils de l'espace actif. */
export function outilsDe(espace: Espace | null): Entree[] {
  if (!espace) return [];
  return OUTILS.filter(outil => outil.profils.some(profil => espace.profils.includes(profil)));
}

/** Vrai si l'espace donne accès à cette page. Une adresse hors des outils est ouverte à tous. */
export function pageAutorisee(adresse: string, espace: Espace | null): boolean {
  return !OUTILS.some(outil => outil.adresse === adresse) || outilsDe(espace).some(outil => outil.adresse === adresse);
}

/**
 * Espace demandé s'il appartient à l'utilisateur, sinon le premier. La valeur vient d'un cookie,
 * que le navigateur peut modifier : elle ne doit jamais ouvrir l'espace d'un autre.
 */
export function trouverEspace(espaces: Espace[], id: string | undefined): Espace | null {
  return espaces.find(espace => espace.id === id) ?? espaces[0] ?? null;
}

/** Entrée à surligner : la plus précise, pour que « Gérer ma boutique » n'allume pas aussi « Boutique ». */
export function entreeActive(chemin: string, entrees: { adresse: string }[]): string | null {
  const trouvees = entrees
    .map(entree => entree.adresse)
    .filter(adresse => chemin === adresse || chemin.startsWith(`${adresse}/`))
    .sort((a, b) => b.length - a.length);
  return trouvees[0] ?? null;
}

export const initiales = (nom: string) =>
  nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(mot => mot[0].toUpperCase())
    .join("");
