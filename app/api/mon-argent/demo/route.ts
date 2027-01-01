import { z } from "zod";
import { reinitialiser, simulerAchat } from "@/serveur/demo/donnees";
import { ErreurMetier } from "@/serveur/erreurs";
import { modeDemo } from "@/serveur/mode";
import { lireCorps, repondre } from "@/serveur/route";

const schema = z.object({ action: z.enum(["REINITIALISER", "SIMULER_ACHAT"]) });

/** Actions de démonstration. N'existe pas hors du mode démo. */
export const POST = (requete: Request) =>
  repondre(async () => {
    if (!modeDemo()) throw new ErreurMetier(404, "INTROUVABLE", "Élément introuvable.");
    const { action } = await lireCorps(requete, schema);
    if (action === "SIMULER_ACHAT") return simulerAchat();
    await reinitialiser();
    return { message: "Démonstration remise à zéro." };
  });
