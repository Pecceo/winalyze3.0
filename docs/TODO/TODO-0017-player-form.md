# Refactor — Extra / Follow‑Up

**Modulo / Area:** Player Form
**Refactor principale:** `docs/SUMMARY/SUMM-0017-player-form.md`
**Data:** 2025‑10‑26
**Autore/i:** WinAlyze Refactor Team

---

## 🎯 Scopo del documento

Raccogliere attività extra post‑refactor del modulo Player/Form.

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria           | Descrizione sintetica                                                                                                                       | Priorità | Stato     | Assegnato a |
| ------ | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | -------- | --------- | ----------- |
| EX‑001 | Tests               | Aggiungere test component per MatchCard (rating/badge sidelined)                                                                            | ⬆️ Media | ✅ Fatto  | —           |
| EX‑002 | i18n                | Ampliare copertura traduzioni per etichette future                                                                                          | 🔽 Bassa | ☐ Da fare | —           |
| EX‑003 | Perf                | Valutare FlashList fallback/usage su liste lunghe                                                                                           | 🔽 Bassa | ☐ Da fare | —           |
| EX-004 | Query / Guard       | **usePlayerForm** — aggiungere `enabled: !!playerId` per evitare fetch prematuro con `playerId` non disponibile.                            | ⬆️ Media | ✅ Fatto  | —           |
| EX-005 | Query / UX          | **usePlayerForm** — impostare `refetchOnWindowFocus: false` e `refetchOnReconnect: true` per prevenire flicker al rientro in app.           | ⬆️ Media | ✅ Fatto  | —           |
| EX-006 | Data Shape / Sort   | **usePlayerForm** — usare `select` per ordinare i match per data decrescente (dal più recente al più vecchio).                              | ⬆️ Media | ✅ Fatto  | —           |
| EX-007 | Analytics / Hygiene | **usePlayerForm** — spostare tracking (`track()`) in `onSuccess` invece che nel `queryFn` per chiarezza e separazione delle responsabilità. | ⬆️ Media | ✅ Fatto  | —           |
| EX-008 | Query / Safety      | **usePlayerForm** — passare `AbortSignal` a `getPlayerFormMatches({ playerId, teamId, signal })` per annullare fetch su unmount.            | ⬆️ Media | ✅ Fatto  | —           |
| EX-009 | Validation / Safety | **usePlayerForm** — aggiungere validazione runtime con `Zod` sul payload `TMatchItem[]` (fail-soft con log chiaro).                         | ⬆️ Media | ✅ Fatto  | —           |
| EX-010 | Cache Strategy      | **usePlayerForm** — aumentare `staleTime` a **6 ore** (21600000 ms) data la bassa frequenza di aggiornamento (circa settimanale).           | ⬆️ Media | ✅ Fatto  | —           |

---

## 🧭 Criteri di Priorità

- 🔼 Alta: necessarie per chiudere il ciclo del refactor o bloccanti.
- ⬆️ Media: migliora stabilità/UX/manutenzione.
- 🔽 Bassa: nice‑to‑have.

---

## 🧩 Collegamenti

- Refactor principale: `docs/SUMMARY/SUMM-0017-player-form.md`
- ADR correlata: `docs/ADR/ADR-0017-player-form.md`

---

## 🪶 Note aggiuntive

Nessuna.

---

## 📈 Stato generale

**Completamento complessivo:** 100%
**Ultimo aggiornamento:** 2025‑10‑26
