# Refactor — Extra / Follow‑Up: Team Overview

**Modulo / Area:** Team Overview (Panoramica)
**Refactor principale:** `docs/SUMMARY/SUMM-0012-team-overview.md`
**Data:** 2025‑10‑21
**Autore/i:** Team WinAlyze

> Attività extra post‑refactor per completare e potenziare il lavoro.

---

## 🎯 Scopo del documento

Raccogliere attività non incluse nello scope principale, ma utili per rifiniture, performance e coerenza repo.

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria             | Descrizione sintetica                                                                                                                                           | Priorità | Stato     | Assegnato a |
| ------ | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | --------- | ----------- |
| EX‑001 | Docs                  | Aggiornare questo file con link PR quando disponibile                                                                                                           | ⬆️ Media | ☐ Da fare | —           |
| EX‑002 | CI                    | Valutare workflow CI module‑only per `team/overview` (sul modello `ci-leagues`)                                                                                 | 🔼 Alta  | ☐ Da fare | —           |
| EX‑003 | Alias                 | Normalizzare alias `@/core/*` vs `@/src/core/*` in tutto il repo                                                                                                | 🔽 Bassa | ☐ Da fare | —           |
| EX‑004 | Tests                 | Pulizia snapshot obsoleto in suite non correlata                                                                                                                | ⬆️ Media | ☐ Da fare | —           |
| EX‑005 | UX / UI               | Valutare FlashList opzionale se liste diventano corpose                                                                                                         | 🔽 Bassa | ☐ Da fare | —           |
| EX-006 | Query / Safety        | **useTeamOverview** — passare `AbortSignal` a `getTeamMatches`, `getNextMatch`, `getTeamInsights` per annullare richieste in-flight su cambio/unmount.          | ⬆️ Media | ☐ Da fare | —           |
| EX-007 | Query / UX            | **useTeamOverview** — impostare `refetchOnWindowFocus: false` e `refetchOnReconnect: true` per evitare refetch/flicker al rientro in app.                       | ⬆️ Media | ☐ Da fare | —           |
| EX-008 | Validation / Safety   | **useTeamOverview** — aggiungere validazione/normalizzazione (es. Zod) nei services (`getTeamMatches`, `getNextMatch`, `getTeamInsights`) per dati difensivi.   | ⬆️ Media | ☐ Da fare | —           |
| EX-009 | Error / Observability | **useTeamOverview** — distinguere errori per sorgente (`matches`, `nextMatch`, `insights`) ed eventualmente esporre/loggare una mappa `errors.*` più granulare. | ⬆️ Media | ☐ Da fare | —           |
| EX-010 | API / Ergonomics      | **useTeamOverview** — valutare esposizione di flag derivati (`hasData`, `isPartial`) mantenendo compatibilità con l’API esistente (`loading`, `error`, ecc.).   | 🔽 Bassa | ☐ Da fare | —           |
| EX-011 | Query / Keys          | **useTeamOverview** — uniformare gestione chiavi (`teamId` invece di `'none'` quando `enabled` è false) per chiarezza e coerenza con gli altri hook.            | 🔽 Bassa | ☐ Da fare | —           |

---

## 🧭 Criteri di Priorità

- 🔼 Alta: Necessario per chiudere il ciclo del refactor o blocca altre parti.
- ⬆️ Media: Migliora stabilità/UX/manutenzione ma non blocca.
- 🔽 Bassa: Nice‑to‑have.

---

## 📅 Scadenze (opzionale)

| Attività | Deadline stimata | Note                          |
| -------- | ---------------- | ----------------------------- |
| EX‑002   | 2025‑10‑31       | Bozza workflow CI module‑only |

---

## 🧩 Collegamenti

- Summary: `docs/SUMMARY/SUMM-0012-team-overview.md`
- ADR: `docs/ADR/ADR-0012-team-overview.md`

---

## 🪶 Note aggiuntive

- Il modulo è allineato a `docs/Refactor.md`. I TODO sono migliorativi.

---

## 📈 Stato generale

**Completamento complessivo:** 90%
**Ultimo aggiornamento:** 2025‑10‑21
