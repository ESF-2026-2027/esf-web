import { modifierBudgetOrganisation } from "@/serveur/organisation";
import { lireCorps, repondre } from "@/serveur/route";
import { schemaModificationBudget } from "@/serveur/validation";

type Contexte = { params: Promise<{ id: string }> };

export const PATCH = (requete: Request, { params }: Contexte) =>
  repondre(async () =>
    modifierBudgetOrganisation((await params).id, (await lireCorps(requete, schemaModificationBudget)).montant)
  );
