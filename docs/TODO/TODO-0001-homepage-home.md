# Refactor — Extra / Follow-Up: homepage/home

**Modulo / Area:** homepage/home  
**Refactor principale aggiornato:** `docs/SUMMARY/SUMM-0001-homepage-home.md`  
**Data:** 2025-10-25  
**Autore/i:** Team WinAlyze

> Attività extra post-refactor o di follow-up: miglioramenti, cleanup, ottimizzazioni o scelte rimandate.

---

## 🎯 Scopo del documento

Definire in modo chiaro e tracciabile le attività non incluse nel refactor principale, ma utili per completare o potenziare il lavoro nel tempo.

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria            | Descrizione sintetica                                                                                                                 | Priorità | Stato     |
| ------ | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------- | --------- |
| EX-001 | Architecture/Lint    | Enforzare boundaries globali repo-wide.                                                                                               | 🔼 Alta  | ☐ Da fare |
| EX-002 | i18n                 | Passata finale per rimuovere stringhe hardcoded.                                                                                      | ⬆️ Media | ✅ Fatto  |
| EX-003 | Design Tokens        | Rimuovere magic numbers residui.                                                                                                      | ⬆️ Media | ✅ Fatto  |
| EX-004 | Docs / Hygiene       | Allineare commenti header/sezioni ai template.                                                                                        | 🔽 Bassa | ✅ Fatto  |
| EX-005 | Testing / Tooling    | Centralizzare mock `expo-image` in jest.setup.                                                                                        | ⬆️ Media | ✅ Fatto  |
| EX-006 | Testing / Best Pr.   | Switch da snapshot a assert deterministici.                                                                                           | ⬆️ Media | — N/A     |
| EX-007 | Query / UX           | Gestione `AbortSignal` per fetch lista.                                                                                               | ⬆️ Media | ✅ Fatto  |
| EX-008 | Query / UX           | Tunings refetch/stale per UX mobile.                                                                                                  | ⬆️ Media | ✅ Fatto  |
| EX-009 | Query / Performance  | Estendere gcTime/staleTime caching mobile.                                                                                            | ⬆️ Media | ✅ Fatto  |
| EX-010 | Query / Data Shape   | Applicare `select` nel hook lista.                                                                                                    | ⬆️ Media | ✅ Fatto  |
| EX-011 | Validation / Safety  | Validazione Zod service lista.                                                                                                        | ⬆️ Media | ✅ Fatto  |
| EX-012 | Logging / Hygiene    | Ottimizzare trigger log (status/dataUpdatedAt).                                                                                       | ⬆️ Media | ✅ Fatto  |
| EX-013 | UX / Performance     | Debounce digitazione ricerca (500 ms).                                                                                                | ⬆️ Media | ✅ Fatto  |
| EX-014 | Query / UX           | AbortController ricerche in corso.                                                                                                    | ⬆️ Media | ✅ Fatto  |
| EX-015 | Validation / Safety  | Validazione Zod risultati search.                                                                                                     | ⬆️ Media | ✅ Fatto  |
| EX-016 | Logging / Hygiene    | Log arricchiti (query, resultsCount, durationMs).                                                                                     | ⬆️ Media | ✅ Fatto  |
| EX-017 | Data Shape / Helper  | Helper `mapSearchResults()` per mapping uniforme.                                                                                     | ⬆️ Media | ✅ Fatto  |
| EX-018 | State / Optimization | Stabilizzare funzioni/valori con memo/callback.                                                                                       | ⬆️ Media | ✅ Fatto  |
| EX-019 | Layout / DRY         | Estrarre l’header con `SearchBar` in un componente interno `LeaguesHeader` per evitare duplicazione tra loading/empty/ok.             | ⬆️ Media | ✅ Fatto  |
| EX-020 | Safe Area / UX       | Sostituire `paddingTop: 50` con uso corretto di `SafeAreaView` e/o `SPACING` tokens per garantire resa coerente su tutti i device.    | ⬆️ Media | ✅ Fatto  |
| EX-021 | Error State          | Integrare gestione esplicita dello stato `error` di `useLeagues` con messaggio utente + CTA di retry.                                 | 🔼 Alta  | ✅ Fatto  |
| EX-022 | A11y / Testing       | Aggiungere `testID` e `accessibilityRole` a pulsante reload e container per facilitare E2E e migliorare accessibilità.                | ⬆️ Media | ✅ Fatto  |
| EX-023 | Analytics (If any)   | Allineare telemetria con altri moduli (`Homepage.Leagues.Opened`, reload, search) se non già coperta negli hook.                      | 🔽 Bassa | ✅ Fatto  |
| EX-024 | TypeScript           | Utilizzare in tutto il modulo const SCOPE per alleggerire il codice                                                                   | 🔽 Bassa | ✅ Fatto  |
| EX-025 | A11y / CompareButton | Migliorare `CompareButton` con `accessibilityState.disabled` e label che includa il numero di elementi selezionati.                   | ⬆️ Media | — N/A     |
| EX-026 | i18n / EmptyState    | Aggiungere fallback esplicito per `leagues.empty.title` in `EmptyState` per evitare titolo vuoto se manca la chiave i18n.             | 🔽 Bassa | ✅ Fatto  |
| EX-027 | A11y / ErrorView     | In `ErrorView` (Leagues), usare `accessibilityRole="alert"` e normalizzare `message` per gestire eventuali valori non stringa.        | ⬆️ Media | ✅ Fatto  |
| EX-028 | A11y / LeagueCard    | Localizzare `accessibilityLabel` di `LeagueCard` tramite `t(...)` e rimuovere default troppo “Premier League” in contesto produzione. | ⬆️ Media | ✅ Fatto  |
| EX-029 | Layout / Grid        | Gestire `OptimizedLeaguesGrid` con `useWindowDimensions` se si vuole supportare rotazione/orientamento dinamico.                      | 🔽 Bassa | ✅ Fatto  |
| EX-030 | A11y / SearchBar     | Rendere l’input della `SearchBar` un vero campo search (`accessibilityRole="search"`) con label descrittiva localizzata.              | ⬆️ Media | ✅ Fatto  |
| EX-031 | Types / EmptyList    | In `SearchResultsList`, sistemare il tipo di `ListEmptyComponent` evitando cast `as unknown` e usando una signature compatibile.      | ⬆️ Media | — N/A     |

---

## 🧭 Criteri di Priorità

- 🔼 **Alta:** necessario per chiudere il ciclo del refactor o blocca altre parti.
- ⬆️ **Media:** migliora stabilità, UX o manutenzione ma non blocca.
- 🔽 **Bassa:** nice-to-have, può essere pianificato in seguito.

---

## 🧩 Collegamenti

- **Refactor principale:** `docs/SUMMARY/SUMM-0001-homepage-home.md`
- **ADR / Decisioni correlate:** `docs/ADR/ADR-0001-homepage-home.md`

---

## 🪶 Note aggiuntive

- Stato modulo: Green (tests/typecheck/lint module-only).
- Le attività sopra non sono bloccanti per la PR; pianificarle a parte se non richieste dalla bibbia.

---

## 📈 Stato generale

**Completamento complessivo:** ~84% (93% sui task applicabili)  
**Ultimo aggiornamento:** 2025-11-13

> Mantieni questo file leggero, aggiornato e vicino al modulo di riferimento.
