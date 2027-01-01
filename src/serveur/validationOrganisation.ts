/** Contrôle des demandes de l'espace organisation. */
import { z } from "zod";
import { lireMontant } from "../features/mon-argent/regles.ts";
import { CATEGORIES } from "../features/mon-argent/types.ts";
import { RECU_FORMAT_REFUSE, RECU_TROP_LOURD, TAILLE_MAX_RECU, typeDuContenu } from "../features/organisation/recu.ts";
import { schemaBudget } from "./validation.ts";

/** Formulaire de l'employé, reçu en `multipart/form-data` à cause du reçu. */
export const schemaDepenseEmploye = z.object({
  /** Espace affiché au moment de la saisie : il peut avoir changé dans un autre onglet. */
  espace: z.string({ error: "Espace manquant." }),
  montant: z.string({ error: "Indiquez un montant en FCFA." }).transform((valeur, contexte) => {
    const montant = lireMontant(valeur);
    if (montant !== null) return montant;
    contexte.addIssue({ code: "custom", message: "Indiquez un montant entier, supérieur à 0 FCFA." });
    return z.NEVER;
  }),
  categorie: z.enum(CATEGORIES, { error: "Choisissez une catégorie de la liste." }),
  motif: z
    .string({ error: "Indiquez le motif de la dépense." })
    .trim()
    .min(2, "Indiquez le motif de la dépense.")
    .max(200, "Le motif est trop long."),
  recu: z
    .instanceof(File, { error: RECU_FORMAT_REFUSE })
    .refine(fichier => fichier.size <= TAILLE_MAX_RECU, RECU_TROP_LOURD)
    .refine(async fichier => typeDuContenu(new Uint8Array(await fichier.slice(0, 8).arrayBuffer())) !== null, RECU_FORMAT_REFUSE)
    .optional()
});
export type DemandeDepenseEmploye = z.output<typeof schemaDepenseEmploye>;

/** Décision du responsable. Un rejet sans motif est refusé : l'employé doit savoir quoi corriger. */
export const schemaDecisionResponsable = z.discriminatedUnion(
  "decision",
  [
    z.object({ decision: z.literal("APPROUVER") }),
    z.object({
      decision: z.literal("REJETER"),
      motif: z
        .string({ error: "Indiquez le motif du rejet." })
        .trim()
        .min(2, "Indiquez le motif du rejet.")
        .max(200, "Le motif est trop long.")
    })
  ],
  { error: "Décision inconnue." }
);
export type DecisionResponsable = z.output<typeof schemaDecisionResponsable>;

/** Mêmes règles qu'un budget personnel, avec l'espace affiché au moment de la saisie. */
export const schemaBudgetOrganisation = schemaBudget.extend({ espace: z.string({ error: "Espace manquant." }) });
export type DemandeBudgetOrganisation = z.output<typeof schemaBudgetOrganisation>;
