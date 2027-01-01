/**
 * Format de l'API Interactions de Gemini, et protection de la question qui lui part.
 * Source : https://ai.google.dev/gemini-api/docs/text-generation, lue le 1er janvier 2027.
 */
export const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
const MODELE = "gemini-3.5-flash-lite";

const CONSIGNE =
  "Tu es Adja, l'assistante d'une application camerounaise de gestion d'argent. Réponds en français simple, en 120 mots au plus, " +
  "sans Markdown. Explique seulement des notions générales : budget, épargne, dépenses. Tu n'as accès à aucun compte : ne donne " +
  "jamais un solde ni un budget de la personne. Ne demande aucune donnée personnelle. Ne recommande aucun placement précis. " +
  "Si la question sort de ces sujets, dis-le en une phrase.";

/** Retire ce qui peut désigner quelqu'un : courriels, liens, nom annoncé, et tout nombre de 4 chiffres ou plus. */
export function masquer(question: string): string {
  return question
    .replace(/\S+@\S+/g, "[courriel]")
    .replace(/\b(?:https?:\/\/|www\.)\S+/gi, "[lien]")
    .replace(/(je m['’]appelle|mon nom est|mon prénom est)\s+[\p{L}'’-]+(?:\s+\p{Lu}[\p{L}'’-]*)*/giu, "$1 [nom]")
    .replace(/\+?\d(?:[\s.,()/-]{0,2}\d){3,}/g, "[nombre]");
}

export const demandeGemini = (question: string, modele = MODELE) => ({
  model: modele,
  system_instruction: CONSIGNE,
  input: masquer(question),
  // Par défaut, Google garde les échanges pour pouvoir les reprendre.
  store: false,
  generation_config: { max_output_tokens: 800, thinking_level: "low" }
});

/** Texte de la réponse, ou `null` si elle est vide, interrompue ou d'une autre forme. */
export function lireReponseGemini(donnees: unknown): string | null {
  const { status, steps } = (donnees ?? {}) as { status?: unknown; steps?: unknown };
  if (status !== "completed" || !Array.isArray(steps)) return null;
  const texte = steps
    .filter(etape => etape?.type === "model_output" && Array.isArray(etape.content))
    .flatMap(etape => etape.content)
    .map(partie => (partie?.type === "text" && typeof partie.text === "string" ? partie.text : ""))
    .join("")
    .trim();
  return texte || null;
}
