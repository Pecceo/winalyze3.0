# Assets — Immagini

Questa guida definisce come gestire le immagini locali in WinAlyze in modo consistente e conforme alle regole del progetto.

## Regole base

- Percorso unico per i file: `assets/images/` (niente sottocartelle).
- Naming: `kebab-case` e lowercase (es. `winalyze-logo.png`).
- Densita: se necessario aggiungere `@2x` e `@3x` (es. `hero@2x.png`).
- Non usare `require` diretto nei componenti: passa sempre dai registry.

## Registry e uso

- Aggiungere le immagini comuni in `src/shared/assets/images.ts`.

- Nei registry usare l alias `@/assets` per evitare path lunghi.

Esempio:

```ts
// src/shared/assets/images.ts
// eslint-disable-next-line @typescript-eslint/no-require-imports
export const WINALYZE_LOGO = require('@/assets/images/winalyze-logo.png');
```

```tsx
import { WINALYZE_LOGO } from '@/shared/assets/images';

<Image source={WINALYZE_LOGO} />;
```

## Checklist quando aggiungi una PNG

1. Copia il file in `assets/images/`.
2. Registra l'asset nel registry corretto (shared).
3. Usa l'asset importando dal registry (niente path profondi).
