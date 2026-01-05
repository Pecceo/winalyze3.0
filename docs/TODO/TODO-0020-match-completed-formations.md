# Refactor — Extra / Follow‑Up: Match Completed Formations

**Modulo / Area:** Match Completed Formations (`src/modules/match/completed/formations`)
**Refactor principale:** `docs/SUMMARY/SUMM-0020-match-completed-formations.md`
**Data:** 2025‑11‑01
**Autore/i:** WinAlyze Team

---

## 🎯 Scopo del documento

Raccogliere le attività residue dopo il refactor #20 per completare l’allineamento del modulo e prepararlo alle fasi successive (tema centralizzato, pulizia test condivisi).

---

## 📋 Attività pendenti / Extra TODO

| ID        | Categoria           | Descrizione sintetica                                                                                                                                                             | Priorità | Stato     | Assegnato a |
| --------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | --------- | ----------- |
| MCF20-001 | Design Tokens       | Migrare `constants/ui.ts` verso il tema centralizzato quando il refactor grafico partirà                                                                                          | ⬆️ Media | ☐ Da fare | —           |
| MCF20-002 | i18n                | Spostare i fallback string (`Unknown`, ecc.) in risorse i18n condivise                                                                                                            | ⬆️ Media | ☑ Fatto  | —           |
| MCF20-003 | Testing             | Mitigare i warning `act(...)` provenienti dai test React Query condivisi                                                                                                          | 🔽 Bassa | ☑ Fatto  | —           |
| MCF20-004 | Bugfix / Safety     | **useMatchFormations** — rendere `mvpPlayerId` safe usando `mvp?.id ?? null` e valutare esposizione diretta di `mvp` completo per evitare crash in assenza di MVP.                | 🔼 Alta  | ☑ Fatto  | —           |
| MCF20-005 | Query / Safety      | **useMatchFormations** — passare `AbortSignal` a `getLineups(fixtureId, signal)` e `getPlayerMatchStats(fixtureId, signal)` per annullare richieste in-flight.                    | ⬆️ Media | ☑ Fatto  | —           |
| MCF20-006 | Query / Guard       | **useMatchFormations** — introdurre `enabled: !!fixtureId` (ed eventuali guard su teamId) per evitare fetch non validi in fasi di transizione.                                    | ⬆️ Media | ☑ Fatto  | —           |
| MCF20-007 | Cache Strategy      | **useMatchFormations** — trattare i dati come match completato: aumentare `staleTime` (es. 6h) e `gcTime` (12–24h), con `refetchOnWindowFocus: false` e reconnect attivo.         | ⬆️ Media | ☑ Fatto  | —           |
| MCF20-008 | Analytics / Hygiene | **useMatchFormations** — spostare log/telemetria (`Rendered`, errori) in `onSuccess`/`onError` delle query (o effetto mirato) per evitare duplicazioni e side-effect sparsi.      | ⬆️ Media | ☑ Fatto  | —           |
| MCF20-009 | Logging / Hygiene   | **useMatchFormations** — evitare `logger.warn` dentro il `useMemo`; loggare lineups incomplete in fase di normalizzazione/validazione dati, mantenendo il memo puro.              | ⬆️ Media | ☑ Fatto  | —           |
| MCF20-010 | Validation / Safety | **useMatchFormations** — introdurre validazione/normalizzazione (es. Zod) per `TLineupRow` e `TPlayerMatchStatsRow` in `getLineups`/`getPlayerMatchStats`.                        | ⬆️ Media | ☑ Fatto  | —           |
| MCF20-011 | API / Ergonomics    | **useMatchFormations** — valutare esposizione di `mvp` completo oltre a `mvpPlayerId`, mantenendo compatibilità con l’API esistente per semplificare la UI consumer.              | 🔽 Bassa | ☑ Fatto  | —           |
| MCF20-012 | Query / Guard       | **useMatchSubstitutions** — aggiungere `enabled: !!fixtureId` per evitare fetch non validi o prematuri quando l’ID del match non è ancora disponibile.                            | ⬆️ Media | ☑ Fatto  | —           |
| MCF20-013 | Query / Safety      | **useMatchSubstitutions** — passare `AbortSignal` a `getSubstitutionEvents(fixtureId, signal)` e `getGoalEvents(fixtureId, signal)` per annullare richieste in-flight.            | ⬆️ Media | ☑ Fatto  | —           |
| MCF20-014 | Cache Strategy      | **useMatchSubstitutions** — trattare i dati come match completato: aumentare `staleTime` (es. 6h) e `gcTime` (12–24h), con `refetchOnWindowFocus: false` e reconnect attivo.      | ⬆️ Media | ☑ Fatto  | —           |
| MCF20-015 | Data / Consistency  | **useMatchSubstitutions** — migliorare gestione `team_id` mancante (fallback da `e.team_id` o log warning) per garantire corretta appartenenza home/away nelle grouped lists.     | ⬆️ Media | ☑ Fatto  | —           |
| MCF20-016 | Logic / Safety      | **useMatchSubstitutions** — aggiungere controlli difensivi su `minute` e `player_id` nel calcolo `goalsAfterSub` per evitare confronti non numerici o null.                       | ⬆️ Media | ☑ Fatto  | —           |
| MCF20-017 | Validation / Safety | **useMatchSubstitutions** — introdurre validazione/normalizzazione (es. Zod) in `getSubstitutionEvents` e `getGoalEvents` per garantire integrità strutturale e tipaggio runtime. | ⬆️ Media | ☑ Fatto  | —           |
| MCF20-018 | API / Ergonomics    | **useMatchSubstitutions** — considerare aggiunta flag derivati (`isEmpty`, `hasData`) per semplificare la logica condizionale lato UI senza replicare filtri client-side.         | 🔽 Bassa | ☑ Fatto  | —           |
| MCF20-019 | Query / Guard       | **usePlayerMatchStats** — rendere il `queryFn` difensivo (return `[]` se mancano `fixtureId`/`playerId`) ed evitare cast inutili mantenendo `enabled` come guard principale.      |          | ☑ Fatto  | —           |
| MCF20-020 | Query / Keys        | **usePlayerMatchStats** — semplificare la `queryKey` eliminando `['noop']` e usando solo combinazioni valide di `fixtureId`/`playerId` coerenti con `enabled`.                    |          | ☑ Fatto  | —           |
| MCF20-021 | Query / Safety      | **usePlayerMatchStats** — passare `AbortSignal` a `getPlayerMatchStats(fixtureId, playerId, signal)` per annullare richieste in-flight su cambio giocatore/match.                 |          | ☑ Fatto  | —           |
| MCF20-022 | Cache Strategy      | **usePlayerMatchStats** — trattare i dati come match completato: aumentare `staleTime` a **6h**, `gcTime` a **12–24h** e impostare `refetchOnWindowFocus: false`.                 |          | ☑ Fatto  | —           |
| MCF20-023 | Validation / Safety | **usePlayerMatchStats** — introdurre validazione/normalizzazione (es. Zod) su `TPlayerMatchStatsRow[]` in `getPlayerMatchStats` o via `select` per garantire consistenza.         |          | ☑ Fatto  | —           |
| MCF20-024 | API / Ergonomics    | **usePlayerMatchStats** — opzionalmente esporre alias `stats: data ?? []` mantenendo l’oggetto query, per semplificare l’uso lato UI senza breaking changes.                      |          | ☑ Fatto  | —           |

---

## 🧭 Criteri di Priorità

- ⬆️ Media: attività da completare appena la dipendenza è pronta (tema, risorse i18n).
- 🔽 Bassa: miglioramento incrementale senza urgenza immediata.

---

## 📅 Scadenze (opzionale)

| Attività  | Deadline stimata | Note                                    |
| --------- | ---------------- | --------------------------------------- |
| MCF20-001 | TBD              | Dipende dall’avvio del refactor grafico |

---

## 🧩 Collegamenti

- Refactor principale: `docs/SUMMARY/SUMM-0020-match-completed-formations.md`
- ADR / Decisioni correlate: `docs/ADR/ADR-0020-match-completed-formations.md`
- Refactor precedente: `docs/SUMMARY/SUMM-0018-match-completed-events.md`

---

## 🪶 Note aggiuntive

L’abilitazione dei warning ESLint a livello `error` verrà gestita dopo che tutti i moduli saranno allineati; questo documento serve da promemoria delle ultime attività prima di quel passaggio.

---

## 📈 Stato generale

**Completamento complessivo:** 75%
**Ultimo aggiornamento:** 2025‑11‑01
