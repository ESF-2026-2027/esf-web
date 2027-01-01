import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { trouverEspace, type Espace, type Utilisateur } from "@/features/mise-en-page/navigation";
import { modeDemo } from "./mode";

/** Dernier espace choisi. Simple préférence : elle est revérifiée à chaque lecture. */
export const COOKIE_ESPACE = "esf_espace";

const PERSONNEL: Espace = {
  id: "personnel",
  nom: "Espace personnel",
  type: "personnel",
  role: "Compte personnel",
  profils: ["particulier"]
};

/** Utilisateur fictif du mode démonstration : un espace par situation à montrer. */
const DEMO: Utilisateur = {
  nom: "Awa",
  espaces: [
    PERSONNEL,
    {
      id: "collectif-nova",
      nom: "Collectif Nova",
      type: "organisation",
      role: "Responsable et commerçante",
      profils: ["responsable", "commercant"]
    },
    {
      id: "studio-mboa",
      nom: "Studio Mboa",
      type: "organisation",
      role: "Employée et blogueuse",
      profils: ["employe", "blogueur"]
    }
  ]
};

/** Employé de l'organisation d'Awa : la démonstration montre ainsi les deux côtés d'une même dépense. */
const PAUL: Utilisateur = {
  nom: "Paul",
  espaces: [
    PERSONNEL,
    { id: "collectif-nova", nom: "Collectif Nova", type: "organisation", role: "Employé", profils: ["employe"] }
  ]
};

/** Personne jouée en démonstration : « paul », sinon Awa. Sans effet hors du mode démonstration. */
export const COOKIE_PERSONNE = "esf_demo_personne";

/**
 * Utilisateur connecté, ou `null` pour un visiteur. SEUL endroit à modifier quand la connexion
 * sera prête : y lire le nom, les organisations et les rôles dans le Kernel. En attendant, une
 * session réelle n'ouvre que l'espace personnel, sans aucun rôle supposé.
 */
export const lireUtilisateur = cache(async (): Promise<Utilisateur | null> => {
  if (modeDemo()) return (await cookies()).get(COOKIE_PERSONNE)?.value === "paul" ? PAUL : DEMO;
  const jeton = (await cookies()).get(process.env.SESSION_COOKIE || "esf_session")?.value;
  return jeton ? { nom: "Mon compte", espaces: [PERSONNEL] } : null;
});

/** Espace de travail en cours, ou `null` pour un visiteur. */
export const lireEspaceActif = cache(async (): Promise<Espace | null> => {
  const utilisateur = await lireUtilisateur();
  return utilisateur && trouverEspace(utilisateur.espaces, (await cookies()).get(COOKIE_ESPACE)?.value);
});
