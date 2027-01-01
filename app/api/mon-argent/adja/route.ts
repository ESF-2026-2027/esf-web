import { demanderAdja } from "@/serveur/adja";
import { lireCorps, repondre } from "@/serveur/route";
import { schemaQuestion } from "@/serveur/validation";

export const POST = (requete: Request) => repondre(async () => demanderAdja((await lireCorps(requete, schemaQuestion)).question));
