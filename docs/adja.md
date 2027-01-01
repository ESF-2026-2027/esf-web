# Adja, l'assistante

Onglet « Adja » de « Mon argent ». Le plan interdit de lui transmettre une donnée personnelle. Les questions sont donc séparées en deux :

| Question | Réponse | Ce qui sort d'ESF |
| --- | --- | --- |
| Sur l'argent de la personne : solde, budgets, dépenses, achat, épargne, conseils | Calculée dans le navigateur (`src/features/adja/regles.ts`) | Rien |
| Générale : « Comment fixer un premier budget ? » | Gemini, par `POST /api/mon-argent/adja` | La question seule, après masquage |

Le masquage retire les courriels, les liens, un nom annoncé (« je m'appelle… ») et les nombres de 4 chiffres ou plus. Il ne reconnaît pas un nom écrit autrement : l'écran demande donc de ne pas en écrire.

## Activer l'IA

Renseigner `GEMINI_API_KEY` dans `.env.local`, jamais dans le code ni sur GitHub. Sans clé, les réponses calculées fonctionnent et Adja dit ce qu'elle sait faire.

Selon les conditions de Google, avec une clé gratuite, des personnes peuvent relire les questions. Le serveur limite les envois à 20 par minute, tous visiteurs confondus.

## Différences avec BusinessCore

Son code n'a pas été copié : sa route répond sans connexion et à tout site, envoie toute la conversation, et son format n'est pas celui de Gemini. ESF utilise l'API Interactions, recommandée par Google, avec `store: false`.

## À vérifier

L'appel a été essayé avec une fausse réponse de Google, pas avec une vraie clé.
