# Mise en page commune

Menu, barre du haut, barre du bas sur téléphone et sélecteur d'espace (UC-02, UC-03). Elle entoure toutes les pages depuis `app/layout.tsx`.

## Essayer

```bash
ESF_DONNEES=demo npm run dev     # puis http://localhost:3000
```

En démonstration, Awa a trois espaces, un par situation : personnel, responsable et commerçante, employée et blogueuse. Sans cette variable et sans session, on voit le site comme un visiteur.

## Ajouter son écran

- Remplacer le `page.tsx` provisoire de sa partie : `/boutique`, `/boutique/gestion`, `/apprendre`, `/apprendre/redaction`, `/organisation`.
- Entourer l'écran de `<main className="content">`, avec les composants de `src/components/ui.tsx`.
- Une entrée de menu ou un profil de plus : `src/features/mise-en-page/navigation.ts`.
- Dans un écran serveur, lire l'espace choisi avec `lireEspaceActif()` et ne montrer que ses données.

Le menu masque ce qu'un profil n'utilise pas, mais il ne protège rien : chaque route de données doit vérifier la session et le rôle.

## Brancher la connexion

Seul `src/serveur/utilisateur.ts` est à modifier : `lireUtilisateur()` doit lire dans le Kernel le nom, les organisations et les rôles. Aujourd'hui, une session réelle n'ouvre que l'espace personnel.
