# SimGolf : règles du projet

PWA mobile personnelle, compagnon de golf. Specs : `docs/plan-specs-fonctionnelles.md`.

## Design System

- Composants du DS Frontguys (`@frontguys/ds`, registre GitLab, voir `.npmrc`) utilisés tels quels.
- Composants manquants créés **dans l'app uniquement** (`src/components/`), aux normes du DS :
  - un dossier par composant : `Nom.tsx`, `Nom.module.css`, `Nom.stories.tsx` (+ `Nom.test.tsx` si logique) ;
  - `atom` et `cv` de `@frontguys/ds/atom`, CVA pour les variantes (pas de `false: undefined`, pas de `defaultVariants` falsy) ;
  - CSS Modules, **tokens obligatoires** : aucune valeur en dur (couleur, espacement, rayon, typo), sémantiques avant core ;
  - éléments HTML natifs conservés, props natives transmises, `aria-invalid` pour l'erreur.
- `src/components/_shared/` : copies conformes des modules partagés du DS (non exportés par le paquet).
- `src/styles/themes.css` est généré (`scripts/build-themes.mjs`) : ne pas l'éditer.

## Accessibilité

Cible RGAA 4.1 AA. Chaque page : `<Page title>` (h1 unique, titre du document, focus après navigation).
Tests axe dans `src/app/App.test.tsx`, addon a11y en erreur dans Storybook. Cibles tactiles 44 px minimum.

## Commandes

`pnpm dev` · `pnpm test` · `pnpm check` / `pnpm fix` (Ultracite) · `pnpm typecheck` · `pnpm build` · `pnpm storybook`

## Données

Aucune donnée personnelle ni vidéo ne quitte l'appareil (IndexedDB via Dexie, `src/db.ts`).
