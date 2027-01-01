/** Contrôle des données reçues du navigateur : le BFF ne fait jamais confiance à l'écran. */
import { z } from "zod";
import { aujourdhui, dateValide, moisValide, MONTANT_MAX, normaliserTelephone } from "../features/mon-argent/regles.ts";
import { CATEGORIES, OPERATEURS } from "../features/mon-argent/types.ts";

const montant = z
  .number({ error: "Indiquez un montant en FCFA." })
  .int("Le montant est un nombre entier de FCFA.")
  .positive("Le montant doit être supérieur à 0 FCFA.")
  .max(MONTANT_MAX, "Ce montant est trop élevé.");
const categorie = z.enum(CATEGORIES, { error: "Choisissez une catégorie de la liste." });

export const schemaRecharge = z.object({
  montant,
  operateur: z.enum(OPERATEURS, { error: "Choisissez un opérateur." }),
  telephone: z.string().transform((valeur, contexte) => {
    const numero = normaliserTelephone(valeur);
    if (numero) return numero;
    contexte.addIssue({ code: "custom", message: "Indiquez un numéro mobile camerounais à 9 chiffres." });
    return z.NEVER;
  }),
  /** Même clé pour un même envoi : un double clic ne crée qu'une recharge. */
  cle: z.uuid({ error: "Clé d'opération invalide." }),
  simulerEchec: z.boolean().optional()
});
export type DemandeRecharge = z.output<typeof schemaRecharge>;

export const schemaBudget = z.object({
  categorie,
  mois: z.string().refine(moisValide, "Choisissez un mois."),
  montant
});
export type DemandeBudget = z.output<typeof schemaBudget>;

export const schemaModificationBudget = z.object({ montant });

export const schemaDepense = z.object({
  libelle: z.string().trim().min(2, "Indiquez un libellé.").max(120, "Le libellé est trop long."),
  categorie,
  montant,
  date: z
    .string()
    .refine(dateValide, "Choisissez une date.")
    .refine(valeur => valeur <= aujourdhui(), "Une dépense réalisée ne peut pas être dans le futur.")
});
export type DemandeDepense = z.output<typeof schemaDepense>;

export const schemaDecision = z.object({
  decision: z.enum(["CONFIRMER", "REJETER"], { error: "Décision inconnue." }),
  /** Permet de corriger la catégorie proposée avant de confirmer. */
  categorie: categorie.optional()
});
export type DemandeDecision = z.output<typeof schemaDecision>;

export const schemaQuestion = z.object({
  question: z
    .string({ error: "Écrivez votre question." })
    .trim()
    .min(5, "Saisissez une question d’au moins 5 caractères.")
    .max(500, "La question est trop longue.")
});
