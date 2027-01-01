import { creerDepense, lireDepenses } from "@/serveur/budgets";
import { lireCorps, repondre } from "@/serveur/route";
import { schemaDepense } from "@/serveur/validation";

export const GET = () => repondre(lireDepenses);

export const POST = (requete: Request) =>
  repondre(async session => creerDepense(session, await lireCorps(requete, schemaDepense)), 201);
