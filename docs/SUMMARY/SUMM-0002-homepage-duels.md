# Refactor Summary — Homepage / Duels (Refactor n. 2)

**Stato:** Completato
**Data:** 2025-11-03
**Autore/i:** Team WinAlyze
**Branch:** `homepage-duels refactor branch (historical PR #4)`
**PR:** https://github.com/Pecceo/WinAlyze-2.0/pull/4

---

## 1) Obiettivo

Estrarre la feature "Duels" in un modulo dedicato, unificare i flussi (stessa lega → match ufficiale con resolver; cross‑lega → confronto ad‑hoc), mantenendo UI invariata e aggiungendo quality gates minimi.

---

## 2) Scope

**In scope:**

- `src/modules/homepage/duels/**` (screens, components, hooks, services, constants, types)
- Thin route `app/homepage/duels/index.tsx` con guard a flag
- i18n, logger, analytics wrapper (Duels.\*), feature flags e fallback env
- ESLint strict (override modulo) + boundaries + parserOptions.project
- Typecheck isolato + test unit + CI modulare

**Out of scope:**

- Fix debito legacy globale (lint/CI); E2E Detox (rimandato)
- Cambiamenti UI/UX

---

## 3) Contesto e Problema

La logica duels era accoppiata alla homepage, senza kill‑switch e con debito lint. Serviva isolare il modulo, ridurre l’impatto sul dominio match e introdurre controlli qualità minimi senza rompere la CI globale.

---

## 4) Approccio

- Thin route in app/ → delega a screen del modulo
- Resolver fixture per stessa lega; ad‑hoc con Zod per cross‑lega
- Lazy reuse componenti match dove possibile
- Flags centrali + guard di route + fallback ENV
- Enforcement ESLint e boundaries solo nel modulo; type‑aware lint con parserOptions.project
- CI modulare: typecheck/lint/test con no‑warnings

---

## 5) Cambiamenti principali

- Nuovo modulo `src/modules/homepage/duels` (barrel + sotto‑cartelle)
- `src/core/flags` + `isDuelsEnabled()` e guard nella route
- Rimozione default export; header comments; StyleSheet al posto di inline styles
- i18n keys aggiunte; analytics Duels.\* via wrapper
- `.eslintrc.cjs`: override per modulo + boundaries
- `tsconfig.module-duels.json` per typecheck isolato
- CI: `.github/workflows/ci-duels.yml`

---

## 6) Impatti

**Funzionali:** invariati (flussi esplicitati/robustizzati).
**Tecnici:** migliore manutenibilità e isolamento; rischi mitigati via flag.
**Performance:** invariata.
**Team/Processo:** PR del modulo sbloccate da debito legacy.

---

## 7) Rischi e Mitigazioni

- Rischio: flag non sincronizzati in ambienti — Mitigazione: fallback ENV documentato.
- Rischio: lint globale bloccante — Mitigazione: enforcement locale + CI modulare.

---

## 8) Dipendenze e Assunzioni

- Dipendenze: Supabase, TanStack Query, i18n, expo-router
- Assunzioni: nessuna modifica allo schema dati; UI invariata

---

## 9) Verifica e Qualità

- Test unit: 5 suite / 14 test verdi (modulo)
- Lint (modulo): no warnings; boundaries enforced
- Typecheck (modulo): OK
- Esito: OK

---

## 10) Criteri di Accettazione

- [x] Comportamento esterno invariato; flussi unificati documentati
- [x] Build/checks verdi (modulo)
- [x] Documentazione aggiornata (ADR + README/Refactor.md)

---

## 11) Piano di Rilascio (opzionale)

- Strategia: dietro flag; guard di route
- Backout: kill‑switch immediato via flag

---

## 12) Aree/Files toccati

- `app/homepage/duels/**`
- `src/modules/homepage/duels/**`
- `src/core/flags/**`
- `.eslintrc.cjs`, `tsconfig.module-duels.json`
- `.github/workflows/ci-duels.yml`

---

## 13) Decisioni (mini‑ADR)

- Decisione: enforcement qualità locale (lint strict + boundaries) — Motivo: ridurre rumore legacy — Alternativa: enforcement globale immediato (scartata)
- Decisione: flags centralizzati + guard — Motivo: kill‑switch rapido — Alternativa: solo ENV locale (scartata)

---

## 14) Stato e Tracciamento

**Avanzamento:** 100% (scope refactor iniziale) — ulteriori miglioramenti applicati il 2025-11-13.
**Prossimi step (post-refactor):**

- [ ] E2E Detox “smoke”
- [ ] Pulizia note temporanee in README/Refactor quando enforcement globale
- [ ] Rimozione helper temporaneo `ZInfer` una volta aggiornati stubs Zod
- [ ] Estensione AbortSignal nei fetchers (leagues/teams) e nei relativi hooks

---

## 15) Link e Riferimenti

- PR: https://github.com/Pecceo/WinAlyze-2.0/pull/4
- ADR: `docs/ADR/ADR-0002-homepage-duels.md`

---

## 16) Changelog sintetico

- 2025-11-13 — Enhancements post-refactor: timeout AbortController nel resolver fixture, centralizzazione colori (danger + glass) nel theme, timing costanti (stale/timeout), accessibilità griglie (testID + labels + selected state), commenti sezionali su hook/servizi, nota immutabilità query keys, rimozione `any` nei test con interfacce, sostituzione tipi manuali League/Team con inferenza (`ZInfer` helper), avatar URL centralizzato.
- 2025-11-03 — CI modulare + enforcement locale completati
- 2025-10-XX — Estrazione modulo + resolver/ad‑hoc

## 17) Miglioramenti Post-Refactor (Dettaglio 2025-11-13)

| Area           | Aggiornamento                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------ |
| Design Tokens  | Danger & glass tokens spostati nel `theme`; constants aggiornati                                       |
| Performance    | Introdotte costanti `FIXTURE_RESOLVE_TIMEOUT_MS`, `STALE_*` centralizzate                              |
| Networking     | Resolver usa AbortController + timeout race per chiamate lente                                         |
| Accessibilità  | `LeagueGrid` / `TeamGrid` item con `accessibilityRole`, `accessibilityLabel`, `testID`, stato selected |
| Tipi           | Eliminati `any` nei test, introdotto helper `ZInfer` per transizione a `z.infer`                       |
| Logging        | Sezioni commento e SCOPE standardizzati; nota immutabilità query keys inserita                         |
| Qualità        | Lint & typecheck modulo continuano PASS dopo modifiche                                                 |
| Manutenibilità | Commenti `// SECTION:` su hook e servizi principali per scansione rapida                               |

Nessun impatto regressivo sui flussi funzionali; migliorata osservabilità e affidabilità del resolver.
