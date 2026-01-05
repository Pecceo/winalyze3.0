# Refactor — Extra / Follow‑Up: Team Formations

**Modulo / Area:** Team Formations (`src/modules/team/formations`)
**Refactor principale:** `docs/SUMMARY/SUMM-0014-team-formations.md`
**Data:** 2025‑10‑25
**Autore/i:** WinAlyze Team

---

## 🎯 Scopo del documento

Tracciare attività extra post‑refactor per completare la migrazione e migliorare manutenibilità/UX.

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria           | Descrizione sintetica                                                                                                                                        | Priorità | Stato     | Assegnato a    |
| ------ | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | --------- | -------------- |
| EX‑001 | Code Cleanup        | Migrare Supabase client in `src/core/supabase` e rimuovere `core/api/supabaseClient.ts`                                                                      | 🔼 Alta  | ✅ Fatto | Codex          |
| EX‑003 | UX / UI             | Valutare layout alternativi del campo (mobile landscape)                                                                                                     | 🔽 Bassa | ☐ Da fare | —              |
| EX‑004 | Tests               | Aggiungere test visuali snapshot per `FormationField` e `FormationRow`                                                                                       | ⬆️ Media | ✅ Fatto  | GitHub Copilot |
| EX-005 | Query / Guard       | **useIdealFormation** — aggiungere `enabled: !!teamId` per evitare fetch prematuro o non valido quando l’ID squadra non è ancora disponibile.                | ⬆️ Media | ✅ Fatto  | GitHub Copilot |
| EX-006 | Query / Safety      | **useIdealFormation** — passare `AbortSignal` al fetcher (`getIdealFormation(teamId, signal)`) per annullare richieste in-flight su cambio/unmount.          | ⬆️ Media | ✅ Fatto  | GitHub Copilot |
| EX-007 | Query / UX          | **useIdealFormation** — impostare `refetchOnWindowFocus: false` e `refetchOnReconnect: true` per evitare refetch e flicker al rientro in app.                | ⬆️ Media | ✅ Fatto  | GitHub Copilot |
| EX-008 | Cache Strategy      | **useIdealFormation** — verificare/aggiornare `FORMATIONS_QUERY_CONFIG` con `staleTime` e `gcTime` più lunghi (es. 30–60 min / 12–24h) coerenti col dominio. | ⬆️ Media | ✅ Fatto  | GitHub Copilot |
| EX-009 | Logging / Hygiene   | **useIdealFormation** — spostare log di successo/vuoto/errore in `onSuccess`/`onError` al posto dei `useEffect`, evitando duplicazioni e side-effect sparsi. | ⬆️ Media | ✅ Fatto  | GitHub Copilot |
| EX-010 | Validation / Safety | **useIdealFormation** — aggiungere validazione (es. Zod) su `IdealFormation`/`PlayerInField` per garantire struttura corretta del payload.                   | ⬆️ Media | ✅ Fatto  | GitHub Copilot |
| EX-011 | API / Ergonomics    | **useIdealFormation** — valutare esposizione di derivate (es. `hasIdeal`, `playersCount`, `rows`) mantenendo compatibilità con l’attuale API del hook.       | 🔽 Bassa | ☐ Da fare | —              |

---

## 🧭 Criteri di Priorità

- 🔼 Alta: sblocca la rimozione dello shim e uniforma l’accesso ai client.
- ⬆️ Media: migliora la qualità della documentazione e della copertura test.
- 🔽 Bassa: miglioramenti incremental/UX.

---

## 📅 Scadenze (opzionale)

| Attività | Deadline stimata | Note                              |
| -------- | ---------------- | --------------------------------- |
| EX‑001   | ✅ Completato    | Allineata ad ADR supabase adapter |

---

## 🧩 Collegamenti

- Refactor principale: `docs/SUMMARY/SUMM-0014-team-formations.md`
- ADR / Decisioni correlate: `docs/ADR/ADR-0014-team-formations.md`, `docs/ADR/ADR-00XX-supabase-client-core-adapter.md`

---

## 🪶 Note aggiuntive

N/A

---

## 📈 Stato generale

**Completamento complessivo:** 85%
**Ultimo aggiornamento:** 2025‑10‑25
