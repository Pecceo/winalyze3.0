# Critical Points

Aggiornato il `2026-04-13` dopo revisione completa del backlog storico.
I punti già chiusi nel codebase corrente sono stati rimossi; sotto restano solo i temi ancora aperti o parzialmente assorbiti che richiedono un bundle dedicato.

## 1. Tooling modulare ancora sovra-ingegnerizzato

- Copre punti storici: `#3`
- Evidenze attuali:
- al root esistono `34` file `tsconfig.module-*.json`
- `scripts/module-runner.js` mantiene un registry manuale molto ampio e `scripts/module-alias.cjs` esiste ancora solo per compatibilita con alias legacy
- il `README.md` documenta ancora il doppio layer `module-runner` + `module-alias`
- Bundle previsto: `docs/codex/bundles/bundle-43-module-tooling-simplification.md`

## 2. Coda di hardening lint/type ancora aperta

- Copre punti storici: `#1`, `#5`, `#6`, `#12`, `#13`, `#14`
- Evidenze attuali:
- `.eslintrc.cjs` contiene ancora il TODO temporaneo per ripristinare severita e type-aware linting uniforme
- in `app/**` e `src/**` restano `19` direttive `eslint-disable` di produzione
- in `app/**` e `src/**` restano `18` usi di `any` in produzione
- in `app/**` e `src/**` restano `21` inline style `style={{ ... }}`
- `src/core/queryClient.ts` usa ancora `queryClient as unknown as any` per la persistenza
- Bundle previsto: `docs/codex/bundles/bundle-44-eslint-and-type-hardening-tail.md`

## 3. Root layout e hotspot React ancora troppo densi

- Copre punti storici: `#4`, `#17`
- Evidenze attuali:
- `app/_layout.tsx` e lungo `462` righe, ha `9` `useEffect`, un `eslint-disable import/order` globale e concentra bootstrap, splash, auth, theme, routing, biometria e patch dei warning
- il codebase contiene ancora `218` `useEffect(`, con hotspot principali in `app/_layout.tsx`, `src/modules/leagues/performance/hooks/useTeamPerformance.ts`, `src/modules/player/synopsis/hooks/usePlayerSynopsis.ts` e `src/modules/leagues/quotes/screens/QuotesScreen.tsx`
- Bundle previsto: `docs/codex/bundles/bundle-45-root-layout-and-effect-decomposition.md`

## 4. Workspace Supabase locale non ancora curato

- Copre punti storici: `#8`
- Evidenze attuali:
- `supabase/config.toml` e ancora assente nonostante il repo tracci migrations e functions
- `supabase/README.md` documenta flussi CLI locali (`supabase db reset` / `push`) ma manca la configurazione base del workspace
- in `supabase/functions` restano ancora cartelle legacy `clerk-*` con stub residui
- Bundle previsto: `docs/codex/bundles/bundle-46-supabase-workspace-hygiene.md`

## 5. Async/error hygiene ancora eterogenea

- Copre punti storici: `#15`, `#16`
- Evidenze attuali:
- in `app/**` e `src/**` restano circa `135` pattern di catch silenti / `ignore` / `no-op`
- in runtime restano `17` usi di `.then(...)`
- gli hotspot piu evidenti sono storage/persistenza (`src/core/auth/storage.ts`, `src/modules/homepage/home/lib/recents.ts`, `src/modules/homepage/today/utils/persist.ts`) e hook orchestratori come `useTeamPerformance`
- Bundle previsto: `docs/codex/bundles/bundle-47-async-and-error-hygiene-tail.md`

## 6. Strategia copy/i18n ancora non uniforme

- Copre punti storici: `#20`
- Evidenze attuali:
- `app/_layout.tsx` e `src/core/auth/errors.ts` espongono ancora copy hardcoded in inglese
- altri moduli continuano a usare stringhe user-facing hardcoded in italiano accanto a `t(...)` e ai register i18n
- la strategia locale esiste ma non e ancora applicata in modo coerente alle superfici condivise e bootstrap/auth
- Bundle previsto: `docs/codex/bundles/bundle-48-copy-and-i18n-consistency.md`
