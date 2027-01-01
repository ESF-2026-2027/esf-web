import "server-only";
import { ErreurMetier } from "./erreurs";

const DELAI_MS = 10_000;

type Options = { methode?: string; corps?: unknown; entetes?: Record<string, string> };

/** Appel JSON vers un service (Kernel ou esf-api). Le détail technique va au journal, pas à l'écran. */
export async function appeler(service: string, url: string, { methode = "GET", corps, entetes }: Options): Promise<unknown> {
  let reponse: Response;
  try {
    reponse = await fetch(url, {
      method: methode,
      headers: { Accept: "application/json", ...(corps === undefined ? {} : { "Content-Type": "application/json" }), ...entetes },
      body: corps === undefined ? undefined : JSON.stringify(corps),
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(DELAI_MS)
    });
  } catch (erreur) {
    console.error(`[bff] ${service} injoignable`, methode, new URL(url).pathname, erreur);
    throw new ErreurMetier(503, "SERVICE_INDISPONIBLE", "Le service ne répond pas. Réessayez dans un instant.");
  }
  if (reponse.ok) return reponse.status === 204 ? null : reponse.json().catch(() => null);

  console.error(`[bff] ${service} a répondu ${reponse.status}`, methode, new URL(url).pathname);
  switch (reponse.status) {
    case 401:
      // Le Kernel répond « Basic » quand il refuse l'application elle-même (client ID ou clé) :
      // se reconnecter n'y changerait rien.
      if (reponse.headers.get("www-authenticate")?.startsWith("Basic")) {
        console.error(`[bff] ${service} refuse l'application : vérifier KERNEL_CLIENT_ID et KERNEL_API_KEY`);
        throw new ErreurMetier(503, "SERVICE_INDISPONIBLE", "Ce service n'est pas encore accessible. Réessayez plus tard.");
      }
      throw new ErreurMetier(401, "SESSION_REQUISE", "Votre session a expiré. Reconnectez-vous.");
    case 403:
      throw new ErreurMetier(403, "ACCES_REFUSE", "Vous n'avez pas accès à cette opération.");
    case 404:
      throw new ErreurMetier(404, "INTROUVABLE", "Élément introuvable.");
    case 409:
      throw new ErreurMetier(409, "CONFLIT", "Cette opération a déjà été faite.");
    case 400:
    case 422:
      throw new ErreurMetier(400, "DEMANDE_REFUSEE", "La demande a été refusée. Vérifiez votre saisie.");
    default:
      throw new ErreurMetier(502, "SERVICE_EN_ERREUR", "Le service rencontre un problème. Réessayez dans un instant.");
  }
}
