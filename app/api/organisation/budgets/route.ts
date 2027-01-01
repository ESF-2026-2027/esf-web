import { creerBudgetOrganisation } from "@/serveur/organisation";
import { lireCorps, repondre } from "@/serveur/route";
import { schemaBudgetOrganisation } from "@/serveur/validationOrganisation";

export const POST = (requete: Request) =>
  repondre(async () => creerBudgetOrganisation(await lireCorps(requete, schemaBudgetOrganisation)), 201);
