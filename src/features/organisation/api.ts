/** Envoi au BFF. Renvoie la réponse, ou lance une erreur dont le message peut s'afficher tel quel. */
export async function envoyer<T>(chemin: string, corps: FormData | object, methode: "POST" | "PATCH" = "POST"): Promise<T> {
  const fichier = corps instanceof FormData;
  let reponse: Response;
  try {
    reponse = await fetch(`/api/organisation${chemin}`, {
      method: methode,
      // Pour un formulaire, le navigateur pose lui-même l'en-tête et son séparateur.
      headers: fichier ? undefined : { "Content-Type": "application/json" },
      body: fichier ? corps : JSON.stringify(corps)
    });
  } catch {
    throw new Error("Connexion impossible. Vérifiez votre réseau, puis réessayez.");
  }
  const donnees = await reponse.json().catch(() => null);
  if (!reponse.ok || !donnees) throw new Error(donnees?.message ?? "Une erreur est survenue. Réessayez.");
  return donnees as T;
}

export const messageDe = (erreur: unknown) => (erreur instanceof Error ? erreur.message : "Une erreur est survenue. Réessayez.");
