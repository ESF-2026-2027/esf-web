# Dépenses de l'organisation

Sous `/organisation`, selon le rôle dans l'espace actif :

- **Employé** : il soumet une dépense avec son reçu, puis lit la décision et, en cas de rejet, son motif.
- **Responsable** : il voit les dépenses de son organisation et leurs reçus, puis approuve, ou rejette avec un motif obligatoire. Il ne peut pas décider de sa propre dépense.

## Essayer

```bash
ESF_DONNEES=demo npm run dev     # puis http://localhost:3000/espaces
```

1. Choisir « Collectif Nova », puis « Organisation » dans le menu ; sur téléphone, l'entrée est dans « Profil ». Awa y est responsable.
2. « Voir comme Paul, employé » : soumettre une dépense.
3. « Voir comme Awa, responsable » : la rejeter avec un motif.
4. Revenir à Paul : il lit la décision et son motif.

Les dépenses et les 20 derniers reçus sont en mémoire, perdus au redémarrage.

## Brancher le Kernel

Tout passe par `src/serveur/organisation.ts`. Routes lues dans le contrat public du Kernel (`/v3/api-docs`) le 1er janvier 2027, jamais appelées :

| Étape | Route |
| --- | --- |
| Envoyer le reçu | `POST /api/files`, en `multipart/form-data`, champ `file` |
| Créer la note de frais | `POST /api/v1/hrm/expenses` : `employeeId` et `periode` obligatoires, `motif` |
| Ajouter le montant | `POST /api/v1/hrm/expenses/{id}/lines` : `montant`, `categorie`, `description`, `justificatifFileId` |
| Soumettre | `PUT /api/v1/hrm/expenses/{id}/submit` |
| Approuver ou rejeter | `PUT /api/v1/hrm/expenses/{id}/approve` ou `/reject` |
| Lire un reçu | `GET /api/files/{fileId}/content` |
| Lire ses dépenses | `GET /api/v1/hrm/expenses?employeeId=…&organizationId=…` |

## À décider avec le groupe

- **Motif du rejet** : `PUT /api/v1/hrm/expenses/{id}/reject` n'accepte aucun corps, et la réponse n'a pas de champ pour ce motif (son `motif` est celui de l'employé). Il faut le garder dans esf-api, ou demander ce champ à Yowyob.
- **Employé** : le Kernel attend un `employeeId`. Il reste à trouver comment l'obtenir depuis la session.
- **Date** : le Kernel donne une `periode`, pas de date de soumission.
- **Statuts** : le contrat ne donne pas leurs valeurs possibles.

## Reste à faire

Les budgets de l'organisation. La politique de dépenses et les services ou projets de la maquette ne sont pas dans le plan de la semaine.
