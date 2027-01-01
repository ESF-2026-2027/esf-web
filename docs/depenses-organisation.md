# Dépenses de l'organisation

Écran de l'employé, sous `/organisation` : il soumet une dépense avec son reçu, puis lit la décision du responsable et, en cas de rejet, son motif.

## Essayer

```bash
ESF_DONNEES=demo npm run dev     # puis http://localhost:3000/espaces
```

Choisir « Studio Mboa » (employée), puis « Organisation » dans le menu ; sur téléphone, l'entrée est dans « Profil ». Les dépenses sont en mémoire, perdues au redémarrage. Le reçu est contrôlé, mais seul son nom est gardé.

## Brancher le Kernel

Tout passe par `src/serveur/organisation.ts`. Routes lues dans le contrat public du Kernel (`/v3/api-docs`) le 1er janvier 2027, jamais appelées :

| Étape | Route |
| --- | --- |
| Envoyer le reçu | `POST /api/files`, en `multipart/form-data`, champ `file` |
| Créer la note de frais | `POST /api/v1/hrm/expenses` : `employeeId` et `periode` obligatoires, `motif` |
| Ajouter le montant | `POST /api/v1/hrm/expenses/{id}/lines` : `montant`, `categorie`, `description`, `justificatifFileId` |
| Soumettre | `PUT /api/v1/hrm/expenses/{id}/submit` |
| Lire ses dépenses | `GET /api/v1/hrm/expenses?employeeId=…&organizationId=…` |

## À décider avec le groupe

- **Motif du rejet** : `PUT /api/v1/hrm/expenses/{id}/reject` n'accepte aucun corps, et la réponse n'a pas de champ pour ce motif (son `motif` est celui de l'employé). Il faut le garder dans esf-api, ou demander ce champ à Yowyob.
- **Employé** : le Kernel attend un `employeeId`. Il reste à trouver comment l'obtenir depuis la session.
- **Date** : le Kernel donne une `periode`, pas de date de soumission.
- **Statuts** : le contrat ne donne pas leurs valeurs possibles.

## Reste à faire

L'écran du responsable (approuver, ou rejeter avec un motif) et les budgets de l'organisation. La politique de dépenses et les services ou projets de la maquette ne sont pas dans le plan de la semaine.
