# Mon argent

Écrans du porte-monnaie, des budgets et des dépenses (UC-23, UC-25, UC-41, UC-42, UC-44), sous `/mon-argent`.

## Essayer sans Kernel ni esf-api

```bash
ESF_DONNEES=demo npm run dev     # puis http://localhost:3000/mon-argent
```

Les données sont fictives, étiquetées à l'écran, communes à tous les visiteurs et perdues au redémarrage du serveur. Les boutons « Simuler un achat » (15 000 puis 10 000 FCFA) remplacent le paiement eShop en attendant son branchement : le second avertit du dépassement de budget avant de payer.

Quand un budget est dépassé, le mail qui partirait en réel s'affiche avec la mention « Mail et notification simulés », une seule fois par budget. L'envoi réel n'est pas fait : il reviendrait à esf-api, par `POST /api/notifications/deliveries` du Kernel (canaux `EMAIL` et `IN_APP`), si notre application y a droit.

## Ce que chaque partie doit fournir

| Partie | Besoin |
| --- | --- |
| Connexion | Poser le jeton du Kernel dans un cookie HttpOnly nommé `esf_session` (ou changer `SESSION_COOKIE`). Sans lui, toutes les routes répondent 401. |
| esf-api | Les routes de [contrat-budgets-depenses.yaml](contrat-budgets-depenses.yaml), avec `ESF_API_URL` renseignée. |
| Mise en page commune | Un lien vers `/mon-argent`. Les onglets sont dans `src/features/mon-argent/Cadre.tsx`. |
| Paiement eShop | Appeler `POST /depenses/commande` d'esf-api : la dépense apparaît alors « à confirmer ». |
| Composants visuels | `src/components/ui/` contient les composants communs de Prisca, sans modification, et `complements.tsx` pour le reste de la maquette v8. Les styles de `src/theme/esf.css` sont limités à `.esf`. |

## À vérifier avec un vrai compte du Kernel

- Les champs d'une opération sont repris du frontend public de Yowyob ([pay-front](https://github.com/yowyob/pay-front)), car le Swagger de production ne montre pas le montant. Le sens vient du type : `TRANSFER_OUT` est une sortie. L'écran affiche « Montant non communiqué » si le champ manque ; la correspondance est dans `src/serveur/conversionKernel.ts`.
- La recharge envoie `payerReference` au format `237XXXXXXXXX`, comme KSM eShop.
- La clé d'idempotence part dans le corps (documenté) et dans l'en-tête `Idempotency-Key` (non documenté).
