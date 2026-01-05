# Refactor — Extra / Follow‑Up (Team Roster)

**Modulo / Area:** `src/modules/team/roster`
**Refactor principale:** `docs/SUMMARY/SUMM-0011-team-roster.md`
**Data:** 2025‑10‑23
**Autore/i:** Engineering

---

## 🎯 Scopo del documento

Raccogliere miglioramenti e cleanup successivi al refactor del modulo Team Roster, da pianificare in step futuri.

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria           | Descrizione sintetica                                                                                                                        | Priorità | Stato     | Assegnato a |
| ------ | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------- | --------- | ----------- |
| TR‑001 | API / Core          | Migrare l’uso del client Supabase a `src/core/api/supabase` (rimuovere require dinamico nel service)                                         | 🔼 Alta  | ☐ Da fare | —           |
| TR‑002 | i18n                | Ampliare `src/shared/i18n/country.ts` con mappa completa delle nazioni legacy                                                                | ⬆️ Media | ✔ Fatto   | —           |
| TR‑003 | Lint/Quality        | Alzare le regole ESLint a `error` per il modulo e abilitare lint type‑aware (vedi docs/Refactor.md)                                          | 🔼 Alta  | ✔ Fatto   | —           |
| TR‑004 | Testing             | Aggiungere test E2E/smoke per navigazione card → `/player/:id`                                                                               | ⬆️ Media | ✔ Fatto   | —           |
| TR‑005 | A11y / UX           | Verificare accessibilityLabel, Dynamic Type e contrasto dei testi                                                                            | 🔽 Bassa | ✔ Fatto   | —           |
| TR‑006 | Performance         | Profilare liste con dataset ampi; valutare `getItemLayout` per fallback FlatList                                                             | 🔽 Bassa | ✔ Fatto   | —           |
| TR-007 | Query / Guard       | **useRoster** — aggiungere `enabled: !!teamId` per evitare fetch prematuro o non valido quando l’ID squadra non è ancora disponibile.        | ⬆️ Media | ✔ Fatto   | —           |
| TR-008 | Query / Safety      | **useRoster** — passare `AbortSignal` a `getRoster(teamId, signal)` per annullare richieste in-flight su cambio squadra/unmount.             | ⬆️ Media | ✔ Fatto   | —           |
| TR-009 | Query / UX          | **useRoster** — impostare `refetchOnWindowFocus: false` e `refetchOnReconnect: true` per evitare refetch/flicker al rientro in app.          | ⬆️ Media | ✔ Fatto   | —           |
| TR-010 | Validation / Safety | **useRoster** — difendere accesso a `display_name` nel filtro search e validare/normalizzare `Player` (idealmente via Zod in `getRoster`).   | ⬆️ Media | ✔ Fatto   | —           |
| TR-011 | UX / Search         | **useRoster** — valutare debounce (es. 200–300ms) sul filtro `search` per roster molto lunghi, mantenendo il filtro lato client.             | 🔽 Bassa | ✔ Fatto   | —           |
| TR-012 | API / Ergonomics    | **useRoster** — esporre eventualmente `rawData: query.data ?? []` oltre a `data` filtrata per usi avanzati senza rompere l’API attuale.      | 🔽 Bassa | ✔ Fatto   | —           |
| TR-013 | Performance / React | **useRoster** — rendere stabili funzioni come `setRole` (e opzionalmente `setSearch`) con `useCallback` per ridurre re-render superflui.     | 🔽 Bassa | ✔ Fatto   | —           |
| TR-014 | i18n                | **useRoster** — mappare valori `RoleFilter` (TUTTI/PORTIERI/…) a label tradotte (`t('team.roster.filter.*')`) per supportare localizzazione. | 🔽 Bassa | ✔ Fatto   | —           |

---

## 🧭 Criteri di Priorità

- 🔼 Alta: chiude debiti tecnici del modulo, migliora confini e qualità.
- ⬆️ Media: migliora UX/testabilità ma non blocca.
- 🔽 Bassa: ottimizzazioni non critiche.

---

## 🧩 Collegamenti

- **Summary:** `docs/SUMMARY/SUMM-0011-team-roster.md`
- **ADR correlati:** `docs/ADR/ADR-00XX-supabase-client-core-adapter.md`

---

## 📈 Stato generale

**Completamento complessivo:** 57%
**Ultimo aggiornamento:** 2025‑12‑02
