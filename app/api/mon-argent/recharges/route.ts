import { recharger } from "@/serveur/porteMonnaie";
import { lireCorps, repondre } from "@/serveur/route";
import { schemaRecharge } from "@/serveur/validation";

export const POST = (requete: Request) =>
  repondre(async session => recharger(session, await lireCorps(requete, schemaRecharge)), 202);
