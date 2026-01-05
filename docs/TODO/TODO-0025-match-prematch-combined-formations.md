# Refactor — Extra / Follow‑Up (0025)

**Modulo / Area:** match — pre‑match combined formations  
**Refactor principale:** `docs/SUMMARY/SUMM-0025-match-prematch-combined-formations.md`  
**Data:** 2025‑11‑03  
**Autore/i:** Team WinAlyze

---

## 🎯 Scopo del documento

Raccogliere le attività extra post‑refactor per completare pulizia, standardizzazione e verifiche.

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria             | Descrizione sintetica                                                                                                                                                                       | Priorità | Stato     | Assegnato a |
| ------ | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | --------- | ----------- |
| EX‑001 | Theme/Tokens          | Migrare i token locali (COLORS, SPACING, FONT, RADIUS) a `core/theme/tokens`                                                                                                                | 🔼 Alta  | ☑ Fatto   | —           |
| EX‑002 | i18n                  | Consolidare le chiavi `match.upcoming.combined.*` nei file di traduzione condivisi                                                                                                          | 🔼 Alta  | ☑ Fatto   | —           |
| EX‑003 | E2E                   | Aggiungere Detox per flusso: selezione → vicini → CTA previsioni → lista                                                                                                                    | ⬆️ Media | ☐ Da fare | —           |
| EX‑004 | A11y/UX               | Aggiungere accessibilityLabel/testID e verificare touch target nelle card                                                                                                                   | ⬆️ Media | ☑ Fatto   | —           |
| EX‑005 | Performance           | Memo mirati (Field, liste vicini) e profiling su device low‑end                                                                                                                             | ⬇️ Bassa | ☑ Fatto   | —           |
| EX‑006 | Docs                  | Aggiornare screenshot/guide interne per QA manuale su casi tipici                                                                                                                           | ⬇️ Bassa | ☐ Da fare | —           |
| EX‑007 | CI                    | Integrare test modulo dedicati nei workflow CI (lint/type/test)                                                                                                                             | ⬆️ Media | ☐ Da fare | —           |
| EX-008 | Async / Safety        | **useCombinedFormations** — gestire race condition e unmount nel `load` (flag `isActive` o `AbortController`) per evitare `setState` dopo cambio match/schermata.                           | 🔼 Alta  | ☑ Fatto   | —           |
| EX-009 | Logic / Dependencies  | **useCombinedFormations** — allineare le dipendenze di `load` (`matchData.id`, `home_team_id`, `away_team_id`) per garantire ricalcolo corretto al cambio match.                            | ⬆️ Media | ☑ Fatto   | —           |
| EX-010 | Error / Observability | **useCombinedFormations** — aggiungere `logger.error('Match.PreMatch.Combined.Fetch.Error', { matchId, error })` oltre al track, per migliorare diagnosi sugli errori di fetch.             | ⬆️ Media | ☑ Fatto   | —           |
| EX-011 | Aggregates / Safety   | **useCombinedFormations** — rendere `fetchPlayerStatsAggregates` abortable/guardato (verifica `isActive` prima di `setStatsMap`) per evitare scritture con dati di match obsoleti.          | ⬆️ Media | ☑ Fatto   | —           |
| EX-012 | Data / Validation     | **useCombinedFormations** — garantire robustezza di `parseRowCol` e gestione `formation_field` mancante/invalid, loggando e scartando record sporchi senza rompere il layout.               | ⬆️ Media | ☑ Fatto   | —           |
| EX-013 | UX / Ergonomics       | **useCombinedFormations** — esporre flag derivati (`hasData`, `isEmpty`) per permettere allo screen di mostrare fallback/placeholder senza duplicare logica sui players.                    | 🔽 Bassa | ☑ Fatto   | —           |
| EX-014 | Architettura / Future | **useCombinedFormations** — valutare migrazione a TanStack Query (lineups + aggregates) con `enabled`, `select`, `onSuccess` per allineare pattern e ridurre complessità manuale dell’hook. | 🔽 Bassa | ☑ Fatto   | —           |

---

## 🧭 Criteri di Priorità

- 🔼 Alta: blocca altri moduli o lo standard del repo (tokens, i18n condivisa)
- ⬆️ Media: migliora affidabilità/esperienza (E2E, a11y, CI)
- ⬇️ Bassa: ottimizzazioni non bloccanti

---

## 📅 Scadenze (opzionale)

| Attività | Deadline stimata | Note                                         |
| -------- | ---------------- | -------------------------------------------- |
| EX‑001   | 2025‑11‑15       | Allineare a introduzione `core/theme/tokens` |

---

## 🧩 Collegamenti

- **Summary:** `docs/SUMMARY/SUMM-0025-match-prematch-combined-formations.md`
- **ADR:** `docs/ADR/ADR-0025-match-prematch-combined-formations.md`
- **Refactor base:** `docs/Refactor.md`

---

## 🪶 Note aggiuntive

- Il modulo è già in parità col legacy; i task rimasti sono hardening e standardizzazione cross‑modulo.

---

## 📈 Stato generale

**Completamento complessivo:** 85%  
**Ultimo aggiornamento:** 2025‑11‑03
