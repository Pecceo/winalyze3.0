# Refactor — Extra / Follow‑Up — Leagues/Quotes

**Modulo / Area:** leagues/quotes
**Refactor principale:** `docs/SUMMARY/SUMM-0011-leagues-quotes.md`
**Data:** 2025‑10‑21
**Autore/i:** Team Engineering

> Attività extra post‑refactor per completare/rafforzare il lavoro nel tempo.

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria          | Descrizione sintetica                                                                                                                                                  | Priorità | Stato     | Assegnato a |
| ------ | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | --------- | ----------- | -------- | ----- |
| QO‑001 | Testing            | Coprire UI states condivisi (LoadingState, EmptyState, ErrorView)                                                                                                      | ⬆️ Media | ☑ Fatto   | —           |
| QO‑002 | Integrazione       | Sostituire mock bookmakers con sorgente reale + adapter                                                                                                                | 🔼 Alta  | ☐ Da fare | —           |
| QO‑003 | A11y               | Verifica a11y/testIDs su tutti gli elementi interattivi                                                                                                                | ⬆️ Media | ☑ Fatto   | —           |
| QO-004 | Analytics          | Rivedere proprietà eventi e masking PII                                                                                                                                | ⬆️ Media | ☑ Fatto   | —           |
| QO‑005 | i18n               | Valutare spostamento etichette Category/Stat/BetType in i18n                                                                                                           | 🔽 Bassa | ☑ Fatto   | —           |
| QO-006 | Typing / Safety    | **useQuotesFlow** — Sostituire `unknown` con tipi reali (`Match`, `Team`, `Player`) coerenti con `schemas` del modulo per evitare inconsistenze runtime.               | ⬆️ Media | ☑ Fatto   | —           |
| QO-007 | State / Guards     | **useQuotesFlow** — Introdurre **guardie di coerenza** (invarianti per categoria e sequenza step) per impedire stati non validi o combinazioni incoerenti.             | ⬆️ Media | ☑ Fatto   | —           |
| QO-008 | UX / Idempotenza   | **useQuotesFlow** — Rendere idempotenti le azioni (`selectTeam`, `selectPlayer`, ecc.) per evitare reset o cambi di step inutili in caso di selezioni ripetute.        | ⬆️ Media | ☑ Fatto   | —           |
| QO-009 | Logic / Reset      | **useQuotesFlow** — Centralizzare la logica di `resetToStep` in una funzione unica che definisca per ogni step i campi attesi e resetti coerentemente i successivi.    | ⬆️ Media | ☑ Fatto   | —           |
| QO-010 | Architecture       | **useQuotesFlow** — Valutare passaggio da `useState` a `useReducer` per una gestione più prevedibile, testabile e scalabile del flusso (azioni atomiche e immutabili). | ⬆️ Media | ☑ Fatto   | —           |
| QO-011 | UX / Helper API    | **useQuotesFlow** — Aggiungere flag helper `canProceed`, `getStepError()` e `currentStepConfig` per semplificare la logica di validazione della UI per step.           | ⬆️ Media | ☑ Fatto   | —           |
| QO-012 | UX / Compatibility | **useQuotesFlow** — Allineare `betType` ↔ `filter`: reset automatico dei filtri incompatibili in caso di cambio tipo (1X2 ↔ Under/Over).                               | ⬆️ Media | ☑ Fatto   | —           |
| QO-013 | UI / Breadcrumbs   | **useQuotesFlow** — Rendere i breadcrumb più robusti: non generare link a step incoerenti o non raggiungibili in base alle selezioni correnti.                         | ⬆️ Media | ☑ Fatto   | —           |
| QO-014 | UX / Memory        | **useQuotesFlow** — Memorizzare filtri o `positionFilter` per categoria in sessione finché il match non cambia (qualità di vita per utente).                           | 🔽 Bassa | ☑ Fatto   | —           |
| QO-015 | Testing / Reducer  | **useQuotesFlow** — Creare test unitari per verificare che una sequenza di azioni porti allo stato atteso (facile se si passa a `useReducer`).                         | ⬆️ Media | ☑ Fatto   | —           |
| QO-016 | Persistence (Opt.) | **useQuotesFlow** — Valutare persistenza temporanea dello stato (`AsyncStorage`) per sessioni brevi, solo se utile per UX (non predefinita).                           | 🔽 Bassa | ☑ Fatto   | —           |
| QO-017 | Error / Priority   | Step1 — Mostrare `ErrorView` prima di `EmptyState` quando `matchesQ.isError` è true (fix ordine condizioni).                                                           | 🔼 Alta  | ☑ Fatto   |
| QO-018 | UX / Players       | Step4 — Aggiungere `EmptyState` quando `playersQ.data` è vuoto per evitare lista giocatori “muta” senza feedback.                                                      | ⬆️ Media | ☑ Fatto   |
| QO-019 | Types / Safety     | Step3 — Evitare `!` su `home_team`/`away_team`, usare cast sicuro + `filter(Boolean)` per maggiore robustezza e leggibilità.                                           | ⬆️ Media | ☑ Fatto   |
| QO-020 | A11y / Filters     | Step4 & Step7 — Aggiungere `accessibilityRole="button"` e label descrittive ai chip filtro per migliorare accessibilità del wizard.                                    | 🔽 Bassa | ☑ Fatto   |
| QO-021 | UX / Consistency   | Allineare messaggi di errore e vuoto tra step (match, team, player, bookmakers) con copy i18n coerente e fallback espliciti.                                           | ⬆️ Media | ☑ Fatto   |             | Priorità | Stato |
| QO-022 | Code Hygiene       | Rimuovere i duplicati di `Breadcrumbs.tsx`, `EmptyState.tsx` e `LoadingState.tsx` mantenendo una sola definizione per file.                                            | 🔼 Alta  | ☑ Fatto   | —           |
| QO-023 | A11y / Picker      | In `BetTypePicker` e `StatPicker`, aggiungere `accessibilityRole="button"` e label descrittive per ciascuna opzione.                                                   | ⬆️ Media | ☑ Fatto   | —           |
| QO-024 | i18n / Labels      | Localizzare le label di `BetTypePicker` (`Under/Over`) e delle statistiche in `StatPicker` tramite chiavi i18n dedicate.                                               | ⬆️ Media | ☑ Fatto   | —           |
| QO-025 | A11y / Lists       | In `PlayerList` e `BookmakersList`, migliorare le `accessibilityLabel` e rimuovere `key` ridondanti interni ai renderItem.                                             | ⬆️ Media | ☑ Fatto   |
| QO-026 | UX / Players       | In `PlayerList` (o Step4), mostrare uno stato vuoto quando il filtro posizione non restituisce giocatori.                                                              | 🔽 Bassa | ☑ Fatto   |
| QO-027 | TypeScript         | Utilizzare in tutto il modulo const SCOPE per alleggerire il codice                                                                                                    | 🔽 Bassa | ☑ Fatto   | —           |

---

## 🧭 Criteri di Priorità

- 🔼 **Alta:** necessaria per completare funzionalità (es. dati reali bookmakers).
- ⬆️ **Media:** migliora stabilità/qualità (a11y, analytics properties).
- 🔽 **Bassa:** nice‑to‑have (ulteriore localizzazione stringhe).

---

## 🧩 Collegamenti

- **Summary:** `docs/SUMMARY/SUMM-0011-leagues-quotes.md`
- **ADR:** `docs/ADR/ADR-0011-leagues-quotes.md`
- **Branch:** `refactor/leagues-quotes`
- **PR:** TBD

---

## 📈 Stato generale

**Completamento complessivo:** 80%
**Ultimo aggiornamento:** 2025‑10‑21
