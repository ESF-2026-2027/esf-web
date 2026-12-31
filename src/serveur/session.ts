import "server-only";
import { cookies } from "next/headers";
import { ErreurMetier } from "./erreurs";
import { modeDemo } from "./mode";

/** Session de l'utilisateur. Le jeton reste côté serveur : il n'est jamais renvoyé au navigateur. */
export type Session = { jeton: string };

/**
 * Contrôle commun à toutes les routes « Mon argent ». Le jeton du Kernel est lu dans le cookie
 * HttpOnly posé à la connexion ; son nom est à aligner sur la page de connexion (SESSION_COOKIE).
 * Le BFF ne juge que sa présence : le Kernel et esf-api en vérifient la signature et les droits.
 */
export async function exigerSession(): Promise<Session> {
  if (modeDemo()) return { jeton: "" };
  const jeton = (await cookies()).get(process.env.SESSION_COOKIE || "esf_session")?.value;
  if (!jeton) throw new ErreurMetier(401, "SESSION_REQUISE", "Votre session a expiré. Reconnectez-vous.");
  return { jeton };
}
