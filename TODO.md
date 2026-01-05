TODO: ripristinare regole ESLint dopo il refactor

Scopo

- Ricordare e tracciare il ripristino delle regole ESLint che sono state temporaneamente downgradate a `warn` durante la fase iniziale di refactor.

Procedure (per ogni modulo completato)

1. Completare il refactor del modulo (pulizia, spostamento in `src/modules/...`, test locali).
2. Ripristinare le regole in `.eslintrc.cjs` come documentato in `docs/Refactor.md`:
   - `react-native/no-inline-styles: 'error'`
   - `react-native/no-color-literals: 'error'`
   - `react-native/no-unused-styles: 'error'`
   - `@typescript-eslint/no-explicit-any: 'error'` (o secondo policy progetto)
3. Reintrodurre `parserOptions.project` in `.eslintrc.cjs` per abilitare il linting type-aware.
4. Eseguire in locale:
   - npm run typecheck
   - npm run lint -- --ext .ts,.tsx --max-warnings=0
   - npm test
5. Risolvere gli errori residui fino a ottenere CI verde.
6. Aprire PR usando il template `.github/PULL_REQUEST_TEMPLATE.md` e assegnare i reviewer (CODEOWNERS). Includere link a `docs/Refactor.md` e a questo TODO.
7. Dopo merge: rimuovere la nota temporanea da `.eslintrc.cjs` e aggiornare `docs/Refactor.md` rimuovendo la sezione "Nota temporanea" collegata.

Comandi utili

- npm run typecheck
- npm run lint -- --ext .ts,.tsx --max-warnings=0
- npm run lint -- --ext .ts,.tsx --fix
- npm test

Note

- Questo file è il punto unico di verità per il ripristino delle regole; linkalo nelle PR di refactor per tracciare il lavoro.
- Una volta stabilito un owner reale, sostituire i placeholder in `CODEOWNERS` con gli handle GitHub reali.
