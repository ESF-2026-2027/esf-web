import { lirePorteMonnaie } from "@/serveur/porteMonnaie";
import { repondre } from "@/serveur/route";

export const GET = () => repondre(lirePorteMonnaie);
