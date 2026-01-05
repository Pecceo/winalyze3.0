# Refactor — Extra / Follow-Up

**Modulo / Area:** Homepage — Today (ex Matches)  
**Refactor principale:** `docs/SUMMARY/SUMM-0003-homepage-today.md`  
**Data:** 2025-10-19  
**Autore/i:** Pecceo

---

## 🎯 Scopo del documento

Tracciare attività post-refactor e follow-up per consolidare il modulo Today (ex Matches).

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria           | Descrizione sintetica                                                                                | Priorità | Stato   |
| ------ | ------------------- | ---------------------------------------------------------------------------------------------------- | -------- | ------- |
| EX-M01 | QA                  | Validazione manuale su Expo Go in giornata con partite reali (Today)                                 | 🔼 Alta  | ☑ Fatto |
| EX-M02 | Analytics           | Ampliare eventi (funnel apertura lega, collapse/expand, navigazioni)                                 | ⬆️ Media | ☑ Fatto |
| EX-M03 | UX / UI             | Aggiungere shimmer placeholders più ricchi in LoadingState                                           | 🔽 Bassa | ☑ Fatto |
| EX-M04 | Performance         | Profilare grouping per leghe su dataset ampio                                                        | ⬆️ Media | ☑ Fatto |
| EX-M05 | Follow-up esterno   | Fix warning “VirtualizedLists nested” nel modulo Leagues (non Matches)                               | ⬆️ Media | ☑ Fatto |
| EX-M06 | Query / Correct.    | **useTodayMatches** — includere `from/to` nel `queryKey` per cache corretta                          | 🔼 Alta  | ☑ Fatto |
| EX-M07 | Query / UX          | **useTodayMatches** — passare `signal` a fetch per annullare richieste in-flight                     | ⬆️ Media | ☑ Fatto |
| EX-M08 | Cache Strategy      | **useTodayMatches** — aumentare `staleTime` (5–10 min) e `gcTime` per lista stabile; refresh manuale | ⬆️ Media | ☑ Fatto |
| EX-M09 | Validation / Safety | **useTodayMatches** — validazione `Zod` sul payload                                                  | ⬆️ Media | ☑ Fatto |
| EX-M10 | Query / UX          | **useTodayMatches** — `refetchOnWindowFocus: false`, `refetchOnReconnect: true`                      | ⬆️ Media | ☑ Fatto |
| EX-M11 | Logging / Hygiene   | **useTodayMatches** — log `{ ms, count }` senza duplicati                                            | ⬆️ Media | ☑ Fatto |
| EX-M12 | Guard / Enabled     | **useTodayMatches** — `enabled && !!from && !!to`                                                    | ⬆️ Media | ☑ Fatto |
| EX-M13 | State / Reactivity  | **useCollapsibleSections** — usare `useState<Set>`                                                   | ⬆️ Media | ☑ Fatto |
| EX-M14 | Data Safety         | Normalizzare `q.data` prima di `groupBy`/`sort`                                                      | 🔼 Alta  | ☑ Fatto |
| EX-M15 | Prefetch            | Allineare deps `prefetchMatch`                                                                       | ⬆️ Media | ☑ Fatto |
| EX-M16 | Timezone / Logic    | Centralizzare calcolo range “oggi”                                                                   | ⬆️ Media | ☑ Fatto |
| EX-M17 | Polish / Hygiene    | Pulizia styles/commenti/debug info                                                                   | 🔽 Bassa | ☑ Fatto |
| EX-M18 | i18n / UX           | Fallback testi `EmptyState`/`ErrorView`                                                              | ⬆️ Media | ☑ Fatto |
| EX-M19 | A11y / Testing      | testID + accessibilityLabel/Hint componenti principali                                               | ⬆️ Media | ☑ Fatto |
| EX-M20 | UX / Safety         | Messaggio errore generico in prod + dettagli solo DEV                                                | ⬆️ Media | ☑ Fatto |
| EX-M21 | UX / Reuse          | Fallback `accessibilityLabel` in `MatchCard`                                                         | 🔽 Bassa | ☑ Fatto |
| EX-M22 | TypeScript          | Const `SCOPE` riutilizzata                                                                           | 🔽 Bassa | ☑ Fatto |

---

## 🧭 Criteri di Priorità

- 🔼 Alta: necessaria per chiudere il rilascio del modulo.
- ⬆️ Media: migliora osservabilità/UX/perf, non blocca il rilascio.
- 🔽 Bassa: nice-to-have.

---

## 🧩 Collegamenti

- Summary: `docs/SUMMARY/SUMM-0003-homepage-today.md`
- ADR: `docs/ADR/ADR-0003-homepage-today.md`

---

## 📈 Stato generale

**Completamento complessivo:** 90%  
**Ultimo aggiornamento:** 2025-11-10  
**Autore aggiornamento:** WinAlyze Engineering (AI assistita)
