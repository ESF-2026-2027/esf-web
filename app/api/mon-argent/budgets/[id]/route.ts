import { modifierBudget } from "@/serveur/budgets";
import { lireCorps, repondre } from "@/serveur/route";
import { schemaModificationBudget } from "@/serveur/validation";

type Contexte = { params: Promise<{ id: string }> };

export const PATCH = (requete: Request, { params }: Contexte) =>
  repondre(async session =>
    modifierBudget(session, (await params).id, (await lireCorps(requete, schemaModificationBudget)).montant)
  );
