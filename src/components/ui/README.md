# Composants communs

1. Copier ce dossier dans `src/components/ui`.
2. Dans le fichier de styles global : `@import '../components/ui/tokens.css';` (adapter le chemin).
3. Utiliser :

```tsx
import { Alert, BudgetBar, Button, Card, Field } from '@/components/ui';

<Card heading="Budget">
  <BudgetBar label="Équipement" spent={15000} limit={18000} />
  <Alert tone="warning" title="Alerte">83 % du budget est consommé.</Alert>
  <Field label="Montant (FCFA)" type="number" />
  <Button>Enregistrer</Button>
</Card>
```

`Button` avec `onClick` et `Field` contrôlé s’utilisent dans un composant `'use client'`.
Polices Manrope et IBM Plex Sans à charger dans le layout.
