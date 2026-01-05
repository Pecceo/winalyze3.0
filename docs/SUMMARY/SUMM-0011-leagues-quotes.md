# Refactor Summary — Leagues/Quotes

**Stato:** Completato  
**Data:** 2025-10-21  
**Autore/i:** Team Engineering  
**Branch:** `refactor/leagues-quotes`  
**PR:** TBD

> Refactor della tab “Quote” estratta in un modulo dedicato, mantenendo la UI invariata e allineando struttura, qualità e CI agli standard di progetto.

---

## 1) Obiettivo

Ridurre debito tecnico e migliorare manutenibilità/testabilità della feature “Quote” senza alterarne il comportamento esterno.

---

## 2) Scope

**In scope:** estrazione in `src/modules/leagues/quotes` con components/hooks/services/constants/utils, Zod, TanStack Query, logger/analytics, feature flags, liste virtualizzate, test e CI modulare.

**Out of scope:** integrazione della sorgente reale per bookmakers (rimandata), E2E.

---

## 3) Contesto e Problema

Implementazione legacy monolitica con stato inline, mock e stili hard-coded in `app/league/components/QuoteTab.tsx`, non conforme agli standard (validazione, osservabilità, moduli).

---

## 4) Approccio

- Estrarre modulo con API pulite e confini chiari.
- Validare payload con Zod e usare TanStack Query per fetching/cache.
- Introdurre `VirtualList` condivisa (FlashList fallback) per tutte le liste.
- Aggiungere kill‑switch e analytics; usare tokens di stile; i18n chiavi minime.

---

## 5) Cambiamenti principali

- Nuovo modulo `src/modules/leagues/quotes` con 7-step state machine (`useQuotesFlow`).
- Servizi Supabase con validazione Zod; bookmakers mockati; utils di ranking e posizione.
- Componenti presentazionali: Breadcrumbs, MatchList, CategoryPicker, TeamList, PlayerList, StatPicker, BetTypePicker, BookmakersList.
- UI states condivisi; VirtualList per MatchList/CategoryPicker/TeamList/BookmakersList.
- ESLint strict override + tsconfig modulo; tasks e workflow CI dedicato; CODEOWNERS aggiornato.

---

## 6) Impatti

**Funzionali:** Comportamento invariato; migliore UX su lista (virtualizzazione).

**Tecnici:** +manutenibilità, +testabilità, +osservabilità; debito tecnico ridotto.

**Performance:** Migliorata su liste lunghe grazie a VirtualList.

---

## 7) Rischi e Mitigazioni

- Rischio: divergenza dati bookmakers mock vs reali — Mitigazione: adapter dedicato e TODO pianificato.
- Rischio: regressioni UI — Mitigazione: test unit/UI e kill‑switch.

---

## 8) Dipendenze e Assunzioni

- Dipendenze: Supabase, TanStack Query, Zod, Sentry logger, i18n, VirtualList.
- Assunzioni: schema dati invariato per fixtures/teams/players; integrazione real bookmakers futura.

---

## 9) Verifica e Qualità

- Test automatici: hook, utils, componenti UI, UI states.
- Typecheck/Lint: verdi, workflow CI modulare pronto.
- Esito: OK.

---

## 10) Criteri di Accettazione

- [x] Comportamento esterno invariato
- [x] Build e verifiche verdi (typecheck, lint, test)
- [x] Documentazione aggiornata (ADR, SUMMARY, TODO)

---

## 11) Piano di Rilascio

- Strategia: dietro feature flag (kill‑switch), merge via PR.
- Backout plan: kill‑switch + revert PR.

---

## 12) Aree/Files toccati

- `src/modules/leagues/quotes/**`
- `src/shared/list/VirtualList.tsx`
- Barrels, tasks, workflow CI, CODEOWNERS

---

## 13) Decisioni (mini‑ADR)

- VirtualList condivisa con fallback — Motivo: performance senza hard-dep; Alternative: FlatList ovunque o hard-dep su FlashList.

---

## 14) Stato e Tracciamento

**Avanzamento:** 100%  
**Prossimi step:** vedi TODO.

---

## 15) Link e Riferimenti

- ADR: `docs/ADR/ADR-0011-leagues-quotes.md`
- TODO: `docs/TODO/TODO-0011-leagues-quotes.md`
- Branch: `refactor/leagues-quotes`
- PR: TBD

---

## 16) Changelog sintetico

- 2025‑10‑21 — Estratto modulo, aggiunte validazioni, test, CI modulare, VirtualList.
