import { creerBudget, lireBudgets } from "@/serveur/budgets";
import { lireCorps, repondre } from "@/serveur/route";
import { schemaBudget } from "@/serveur/validation";

export const GET = () => repondre(lireBudgets);

export const POST = (requete: Request) =>
  repondre(async session => creerBudget(session, await lireCorps(requete, schemaBudget)), 201);
