import { z } from "zod";
import { fermerMails, lireMails, reinitialiser, simulerAchat } from "@/serveur/demo/donnees";
import { ErreurMetier } from "@/serveur/erreurs";
import { modeDemo } from "@/serveur/mode";
import { lireCorps, repondre } from "@/serveur/route";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.enum(["REINITIALISER", "FERMER_MAILS"]) }),
  z.object({ action: z.literal("SIMULER_ACHAT"), achat: z.enum(["PREMIER", "SECOND"]) })
]);

/** Hors du mode démo, ces routes n'existent pas. */
function exigerDemo() {
  if (!modeDemo()) throw new ErreurMetier(404, "INTROUVABLE", "Élément introuvable.");
}

export const GET = () =>
  repondre(async () => {
    exigerDemo();
    return lireMails();
  });

export const POST = (requete: Request) =>
  repondre(async () => {
    exigerDemo();
    const demande = await lireCorps(requete, schema);
    if (demande.action === "SIMULER_ACHAT") return simulerAchat(demande.achat);
    if (demande.action === "FERMER_MAILS") {
      await fermerMails();
      return { message: "Mail fermé." };
    }
    await reinitialiser();
    return { message: "Démonstration remise à zéro." };
  });
