import "server-only";
import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { ErreurMetier } from "./erreurs";
import { exigerSession, type Session } from "./session";

/** Enveloppe de chaque route : session d'abord, puis réponse JSON ou erreur lisible. */
export async function repondre<T>(traitement: (session: Session) => Promise<T>, statut = 200): Promise<NextResponse> {
  try {
    const donnees = await traitement(await exigerSession());
    return NextResponse.json(donnees, { status: statut, headers: { "Cache-Control": "no-store" } });
  } catch (erreur) {
    if (erreur instanceof ErreurMetier) {
      return NextResponse.json({ code: erreur.code, message: erreur.message }, { status: erreur.statut });
    }
    console.error("[bff] erreur inattendue", erreur);
    return NextResponse.json(
      { code: "ERREUR_INTERNE", message: "Une erreur est survenue. Réessayez." },
      { status: 500 }
    );
  }
}

export async function lireCorps<T>(requete: Request, schema: ZodType<T>): Promise<T> {
  let corps: unknown;
  try {
    corps = await requete.json();
  } catch {
    throw new ErreurMetier(400, "CORPS_INVALIDE", "La demande est illisible.");
  }
  const resultat = schema.safeParse(corps);
  if (!resultat.success) {
    throw new ErreurMetier(400, "SAISIE_INVALIDE", resultat.error.issues[0]?.message ?? "Saisie invalide.");
  }
  return resultat.data;
}
