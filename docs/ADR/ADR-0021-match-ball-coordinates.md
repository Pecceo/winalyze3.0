# ADR-0021 — Match Completed: Ball Coordinates

**Stato:** Accettata
**Data:** 2025-11-01
**Autore/i:** Engineering
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0021-match-ball-coordinates.md`

---

## 1) Contesto

Serve un tab per visualizzare le coordinate dei tiri di una partita conclusa, con filtro casa/trasferta, navigazione dei tiri e dettagli.

Vincoli di progetto: TanStack Query v5 per il fetching/caching, Supabase come origine dati, validazione runtime con Zod, UI basata su design tokens, i18n centralizzato, logging/analytics standardizzati e protezione dietro feature flag.

---

## 2) Decisione

Introdurre un modulo dedicato in `src/modules/match/completed/ball-coordinates` che fornisce:

- Service con timeout, probe per tabella mancante (`relation-missing`), logging e validazione Zod.
- Hooks per orchestrare dati (filtro/ordinamento/selezione) e gestione modal di dettaglio.
- Componenti presentazionali con tokens e i18n.
- Screen sottile con guardia feature flag.
- Barrel con soli named exports.

La route `app/match/[id].tsx` delega alla screen del modulo.

---

## 3) Motivazioni

- Allineamento agli standard del progetto (moduli isolati, named exports, i18n/tokens).
- Resilienza: gestione table-missing, timeout e validazione dati.
- Osservabilità: logging uniforme e analytics degli eventi chiave.
- Scalabilità: facilità di estendere esiti/situazioni o UI senza toccare la route.
- Controllo rollout: feature flag con kill‑switch.

---

## 4) Alternative considerate

| Alternativa                                  | Pro                          | Contro                                         | Motivo esclusione                        |
| -------------------------------------------- | ---------------------------- | ---------------------------------------------- | ---------------------------------------- |
| Integrare la logica direttamente nella route | Meno file                    | Coupling, difficile da testare/manutenere      | Non coerente con blueprint “thin screen” |
| Niente probe/timeout                         | Implementazione più semplice | Esperienza fragile su tabelle mancanti o lente | Non resiliente                           |
| Nessuna validazione Zod                      | Meno codice                  | Possibile rendering con dati inconsistenti     | Ridotta affidabilità                     |
| Componenti con valori hard‑coded             | Rapido all’inizio            | UI incoerente, più difficile da cambiare       | Contrario a tokens                       |

---

## 5) Impatti

- **Tecnici:** struttura modulare, aumento testabilità, validazione runtime; minima complessità aggiuntiva (Zod/timeout/probe).
- **Organizzativi:** migliore separazione responsabilità; più facile ownership del modulo.
- **Sul codice:** nuovi file per services/hooks/components; riduzione codice legacy nella route.
- **Sul processo / CI / QA:** workflow CI esteso per lint/test sul percorso del modulo.

---

## 6) Conseguenze a lungo termine

- Manutenibilità e estendibilità elevate (nuovi esiti/situazioni/componenti).
- Copertura test incrementabile facilmente (mocks del service e test di UI).
- Dipendenza controllata da Supabase (nessun lock‑in forte a livello di API interne).

---

## 7) Stato di implementazione

| Fase            | Stato       | Note                                         |
| --------------- | ----------- | -------------------------------------------- |
| Analisi         | ✅ Completa |                                              |
| Implementazione | ✅ Completa | Modulo + route wiring                        |
| Test            | ✅ Completi | Unit utils, integrazione hooks, smoke screen |
| Rollout         | ✅ Pronto   | Dietro feature flag                          |

---

## 8) Collegamenti

- **Refactor correlato:** `docs/SUMMARY/SUMM-0021-match-ball-coordinates.md`
- **Extra TODO:** `docs/TODO/TODO-0021-match-ball-coordinates.md`
- **CI:** `.github/workflows/ci-match.yml`
- **Issue / Ticket:** TBD

---

## 9) Revisione e note finali

Il modulo è allineato agli standard (tokens, i18n, lint/ts/test, feature flags). Ulteriori affinamenti (a11y avanzata, coverage) sono tracciati nel TODO.

---

## 10) Storico versioni

| Data       | Autore      | Modifica                 |
| ---------- | ----------- | ------------------------ |
| 2025-11-01 | Engineering | Creazione e allineamento |
