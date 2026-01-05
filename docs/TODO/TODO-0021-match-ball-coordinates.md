# Refactor — Extra / Follow‑Up

**Modulo / Area:** match/completed/ball-coordinates
**Refactor principale:** `docs/SUMMARY/SUMM-0021-match-ball-coordinates.md`
**Data:** 2025‑11‑01
**Autore/i:** Engineering

---

## 🎯 Scopo del documento

Raccogliere attività post‑refactor utili a rifinire o potenziare il modulo Ball Coordinates.

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria           | Descrizione sintetica                                                                                                                                                    | Priorità | Stato     | Assegnato a |
| ------ | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | --------- | ----------- |
| EX‑001 | Testing             | Aggiungere 1‑2 test unitari mirati ai componenti (es. TeamFilterChips/ShotLegend)                                                                                        | ⬆️ Media | ✅ Fatto  | —           |
| EX‑002 | i18n                | Verificare copertura traduzioni per situation/bodyPart edge cases                                                                                                        | ⬆️ Media | ✅ Fatto  | —           |
| EX‑003 | A11y                | Pass a11y: controlli di focus/annunci per selezione marker e apertura/chiusura modal                                                                                     | ⬆️ Media | ✅ Fatto  | —           |
| EX‑004 | Performance         | Valutare memoization opzionale su liste/markers in caso di dataset molto grandi                                                                                          | 🔽 Bassa | ✅ Fatto  | —           |
| EX‑005 | DX/CI               | Aggiungere soglia minima di coverage per i test del modulo in CI                                                                                                         | 🔽 Bassa | ✅ Fatto  | —           |
| EX‑006 | Design tokens       | Validare dimensioni/spacing su dispositivi piccoli e supporto Dynamic Type                                                                                               | 🔽 Bassa | ✅ Fatto  | —           |
| EX-007 | Query / Keys        | **useBallCoordinates** — usare `queryKeys.matchCompletedBallCoordinates(fixtureId)` senza `filter` nel `queryKey` (filtro solo client-side) per evitare refetch inutili. | ⬆️ Media | ✅ Fatto  | —           |
| EX-008 | Query / Safety      | **useBallCoordinates** — passare `AbortSignal` a `getBallCoordinates(fixtureId, signal)` per annullare richieste in-flight su cambio match/unmount.                      | ⬆️ Media | ✅ Fatto  | —           |
| EX-009 | Query / Guard       | **useBallCoordinates** — introdurre `enabled: Boolean(fixtureId && homeTeamId && awayTeamId)` per prevenire fetch con parametri incompleti.                              | ⬆️ Media | ✅ Fatto  | —           |
| EX-010 | Query / UX          | **useBallCoordinates** — impostare `refetchOnWindowFocus: false` e `refetchOnReconnect: true`, aumentando `staleTime` (es. 10–30m) per dati di match completato stabili. | ⬆️ Media | ✅ Fatto  | —           |
| EX-011 | Logging / Hygiene   | **useBallCoordinates** — spostare il `logger.error('Match.Completed.BallCoordinates.Error')` in `onError` o `useEffect` per evitare side-effect nel body dell’hook.      | ⬆️ Media | ✅ Fatto  | —           |
| EX-012 | Validation / Safety | **useBallCoordinates** — rendere robusti filtro/ordinamento (`team_id`, `time`) ignorando record non validi e allineando la validazione con gli schemi tipizzati.        | ⬆️ Media | ✅ Fatto  | —           |
| EX-013 | API / Ergonomics    | **useBallCoordinates** — mantenere API corrente (shots/count/selected/next/prev) e allineare naming (`setSelectedIndex` vs `selectIndex`) se necessario per chiarezza.   | 🔽 Bassa | ✅ Fatto  | —           |
| EX-014 | State / Safety      | **useShotDetails** — resettare `visible` e `shot` al cambio `fixtureId` per evitare mostrare dettagli di un tiro relativo a un match precedente.                         | ⬆️ Media | ✅ Fatto  | —           |
| EX-015 | Analytics / Hygiene | **useShotDetails** — tracciare `Modal.Closed` solo se esiste uno `shot` attivo e azzerare `shot` in `close()` per stato coerente.                                        | ⬆️ Media | ✅ Fatto  | —           |
| EX-016 | DX / Reuse          | **useShotDetails** — estrarre la logica di arricchimento (`color`, `icon`, `labels`) in un helper `mapShotDetails` riusabile/testabile.                                  | ⬆️ Media | ✅ Fatto  | —           |
| EX-017 | Validation / Safety | **useShotDetails** — garantire fallback robusti in `getShotColor`/`translate*` per `shottype`/`bodypart` non previsti o nulli.                                           | ⬆️ Media | ✅ Fatto  | —           |

---

## 🧭 Criteri di Priorità

- 🔼 Alta: blocca adozione o qualità percepita.
- ⬆️ Media: migliora stabilità/qualità, non blocca.
- 🔽 Bassa: nice‑to‑have.

---

## 🧩 Collegamenti

- **Summary:** `docs/SUMMARY/SUMM-0021-match-ball-coordinates.md`
- **ADR:** `docs/ADR/ADR-0021-match-ball-coordinates.md`

---

## 📈 Stato generale

**Completamento complessivo:** 100% (refactor principale); attività extra: completate EX‑001, EX‑002, EX‑003, EX‑004, EX‑005, EX‑006, EX‑007–EX‑017
**Ultimo aggiornamento:** 2025‑12‑07
