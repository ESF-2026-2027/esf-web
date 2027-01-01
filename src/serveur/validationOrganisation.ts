/** Contrôle du formulaire de dépense d'un employé, reçu en `multipart/form-data` à cause du reçu. */
import { z } from "zod";
import { lireMontant } from "../features/mon-argent/regles.ts";
import { CATEGORIES } from "../features/mon-argent/types.ts";
import { contenuAccepte, RECU_FORMAT_REFUSE, RECU_TROP_LOURD, TAILLE_MAX_RECU } from "../features/organisation/recu.ts";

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
    .refine(async fichier => contenuAccepte(new Uint8Array(await fichier.slice(0, 8).arrayBuffer())), RECU_FORMAT_REFUSE)
    .optional()
});
export type DemandeDepenseEmploye = z.output<typeof schemaDepenseEmploye>;
