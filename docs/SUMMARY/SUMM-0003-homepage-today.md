# Refactor Summary — Homepage Today

**Stato:** Completato
**Data:** 2025-10-19
**Autore/i:** Pecceo
**Branch:** `feat/homepage-matches-module`
**PR:** https://github.com/Pecceo/WinAlyze-2.0/pull/5

---

## 1) Obiettivo

Allineare la tab “Today” (ex Matches) agli standard modulari (query/caching, validazione runtime, i18n, flags, analytics, lint/ts strict), mantenendo il comportamento esterno.

---

## 2) Scope

- In scope: route `app/homepage/today/index.tsx`; nuovo modulo `src/modules/homepage/today/**`; integrazioni minime in `src/core` (i18n/analytics/flags); CI modulare; test unitari.
- Out of scope: refactor moduli Leagues/Account/Auth; warning VirtualizedLists nel modulo Leagues.

---

## 3) Contesto e Problema

Route legacy “spessa”, mancanza di query keys isolati, validazione e telemetria; difficile testabilità e rollout controllato.

---

## 4) Approccio

- Thin route + feature flag guard.
- TanStack Query v5 con query keys fattorizzati e caching sensato.
- Zod per validazione; tipi TS espliciti.
- Analytics `Matches.*` e logger centrale.
- i18n chiavi `matches.*`.
- ESLint strict + tsconfig modulare + CI per modulo.
- Componenti UI stati (Loading/Error/Empty) + safe-area.

---

## 5) Cambiamenti principali

- Riorganizzazione in `src/modules/homepage/today` (services/hooks/components/screens/utils) (ex matches).
- Introduzione di query keys e fetcher validato.
- UI states dedicati + migrazione safe-area.
- Aggiornamenti in `src/core` per flags, analytics, i18n.
- Workflow `.github/workflows/module-homepage-matches.yml` e test unitari.

---

## 6) Impatti

- Funzionali: invariati per l’utente finale (dietro flag).
- Tecnici: maggiore manutenibilità e osservabilità; build più prevedibile.
- Performance: caching e grouping per sezioni/leghe.
- Team/Processo: pattern replicabile per altri moduli homepage.

---

## 7) Rischi e Mitigazioni

- Dati non conformi: Zod valida e logga; fallback UI Error/Empty.
- Regressioni UI: test unitari schermata/hook; guard dietro flag.
- CI rumorosa: workflow modulare e skip CI globale per feature branches.

---

## 8) Dipendenze e Assunzioni

- Supabase disponibile; TanStack Query v5; Zod.
- i18n wrapper esistente; logger/analytics centrale.

---

## 9) Verifica e Qualità

- Test unitari green (hook/screen/utils) locali; linter e typecheck modulare verdi.
- Dev run manuale su Expo: eventi analytics rilevati; nessun warning specifico Matches.
- Esito: OK (PR aperta).

---

## 10) Criteri di Accettazione

- [x] Comportamento esterno invariato dietro flag
- [x] Build e verifiche verdi sul modulo
- [x] Documentazione aggiornata (ADR, summary, todo)

---

## 11) Piano di Rilascio

- Strategia: graduale dietro flag `isMatchesEnabled()`.
- Passi: merge PR → enable flag in staging → validazione → enable in produzione.
- Backout: disabilitare flag.

---

## 12) Aree/Files toccati

- `app/homepage/today/index.tsx`
- `src/modules/homepage/today/**`
- `src/core/{i18n,analytics,flags}/index.ts`
- `.github/workflows/module-homepage-matches.yml`

---

## 13) Decisioni (mini‑ADR)

- Uso Zod per validazione runtime — Motivo: resilienza dati — Alternative: nessuna, escluso skippare.
- Safe Area Context — Motivo: deprecazioni RN — Alternative: SafeAreaView RN deprecated.

---

## 14) Stato e Tracciamento

**Avanzamento:** 100%
**Blocchi:** nessuno
**Prossimi step:**

- [ ] QA su dataset reale in giornata di partite
- [ ] Merge PR e abilitazione flag

---

## 15) Link e Riferimenti

- PR/Commit principali: https://github.com/Pecceo/WinAlyze-2.0/pull/5
- Documentazione/ADR: `docs/ADR/ADR-0003-homepage-today.md`

---

## 16) Changelog sintetico

- 2025‑10‑19 — Creazione modulo Matches, CI modulare, ADR e summary

---

## 17) Appendice

- Warning “VirtualizedLists nested” presente nel modulo Leagues da affrontare in refactor separato.
