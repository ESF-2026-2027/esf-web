# Conseils automatiques

Bloc « Conseils » du tableau de bord `/mon-argent`. Trois règles simples, sans IA : rien ne quitte ESF.

| Règle | Condition |
| --- | --- |
| Budget | Budget du mois consommé à 80 % ou plus |
| Hausse | Dépenses confirmées supérieures d'au moins 10 % à celles du mois précédent à la même date, ou déjà supérieures à tout le mois précédent |
| Fin de mois | Solde moins (sorties du porte-monnaie des 30 derniers jours ÷ 30 × jours restants) inférieur à 0 |

Les seuils et les calculs sont dans `src/features/conseils/regles.ts`.

## Limites

- Les 10 % et les 30 jours sont nos choix : le plan ne donne que le seuil de 80 %.
- Les dépenses saisies à la main ne comptent pas dans la prévision de fin de mois, car elles ne changent pas le solde.
- Si le Kernel ne donne pas le montant d'une opération, elle est ignorée et la prévision peut être trop optimiste.
- Les recharges à venir ne sont pas prévues.

## Essayer

```bash
ESF_DONNEES=demo npm run dev     # puis http://localhost:3000/mon-argent
```

1. **Budget** : recharger 50 000, créer un budget Équipement de 18 000, simuler un achat, puis confirmer la dépense : 83 %.
2. **Hausse** : ajouter dans « Dépenses » une dépense de 5 000 datée du mois précédent.
3. **Fin de mois** : simuler deux autres achats. Le solde tombe à 5 000 et la prévision devient négative, sauf dans les tout derniers jours du mois.
