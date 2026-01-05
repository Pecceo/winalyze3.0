# ADR-0007 — Leagues Standings Architecture

**Stato:** Accettata  
**Data:** 2025-10-19  
**Autore/i:** Team WinAlyze  
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0007-leagues-standings.md`

> Questo ADR documenta l’estrazione e la standardizzazione del tab "Classifica" (Leagues Standings).

---

## 1) Contesto

Il tab Classifica era implementato in modo legacy dentro il routing della lega, con forte accoppiamento alla UI, assenza di validazione runtime dei dati, scarsa osservabilità (analytics/logging limitati) e assenza di feature flag per disattivazione sicura. L’obiettivo del programma di refactor è allineare i moduli al blueprint già adottato per compare-teams e matchday: thin routes, Zod, TanStack Query, i18n, logger con Sentry, analytics tipizzati, feature flags, ESLint/TS rigorosi, test e CI modulare.

In fase di test su dati reali è emersa inoltre una divergenza di tipo per gli ID (numeric vs string) restituiti da Supabase.

---

## 2) Decisione

- Estrarre il tab Classifica in un modulo dedicato: `src/modules/leagues/standings`.
- Mantenere il route sottile in `app/league/[id].tsx` con validazione parametri via Zod.
- Usare TanStack React Query v5 e chiavi di query centralizzate.
- Validare i payload Supabase con Zod (incluso `z.coerce.string()` per ID numerici).
- Integrare i18n per tutte le etichette visibili e messaggi di stato.
- Integrare logger centralizzato (console + Sentry) e analytics con eventi tipizzati.
- Introdurre kill‑switch tramite feature flag.
- Uniformare UI states (Loading/Empty/Error) e design tokens; evitare stili inline.
- Aggiungere test (hook + UI), testIDs stabili e accessibilità minima (role="button").
- Abilitare ESLint/TS rigorosi con override di modulo e workflow CI dedicato.

---

## 3) Motivazioni

- Coerenza architetturale con i moduli già rifattorizzati.
- Miglior testabilità e separazione delle responsabilità.
- Robustezza a dati imperfetti (Zod) e tracciabilità (logger + analytics).
- Possibilità di disattivare rapidamente la feature in caso di problemi (flag).
- Migliore manutenibilità e DX (config lint/ts scoped, queryKeys, tokens, barrel export).

---

## 4) Alternative considerate

| Alternativa                          | Pro                 | Contro                                                | Motivo esclusione             |
| ------------------------------------ | ------------------- | ----------------------------------------------------- | ----------------------------- |
| Lasciare codice legacy nel route     | Zero cambi file     | Accoppiamento, nessuna validazione, bassa testabilità | Non conforme al blueprint     |
| Refactor parziale in‑place           | Meno file spostati  | Incoerenza con altri moduli, debito tecnico residuo   | Preferita estrazione completa |
| Usare SWR al posto di TanStack Query | API semplice        | Meno controllo avanzato cache/chiavi/features         | Standard progetto: TanStack   |
| Validazione solo a compile‑time (TS) | Nessun runtime cost | Dati runtime non affidabili, crash silenziosi         | Richiesta validazione runtime |
| Non introdurre feature flags         | Semplicità          | Rischio rollout                                       | Kill‑switch richiesto         |

---

## 5) Impatti

- Tecnici: nuova struttura modulare, Zod in servizi, queryKeys, miglior logging/analytics.
- Organizzativi: flusso di lavoro coerente con altri refactor; CI modulare.
- Sul codice: componenti separati (StandingsTable/ViewModeToggle/Loading/Empty/Error), hook `useStandings`, servizi `schemas/queries/queryKeys`, utils.
- Su processo/CI/QA: workflow CI per path del modulo; test più rapidi e mirati.

---

## 6) Conseguenze a lungo termine

- Pattern riutilizzabile per altri tab della lega; riduzione del costo di manutenzione.
- Lock‑in moderato su TanStack Query e Zod (accettabile dato lo standard di progetto).
- Migliore osservabilità e diagnosi problemi in produzione.

---

## 7) Stato di implementazione

| Fase            | Stato          | Note                                  |
| --------------- | -------------- | ------------------------------------- |
| Analisi         | ✅ Completa    | Blueprint allineato                   |
| Implementazione | ✅ Completa    | Modulo estratto, flag, tokens, barrel |
| Test            | ✅ Completa    | Hook + UI; testIDs stabili            |
| Rollout         | ✅ Dietro flag | Kill‑switch attivo                    |

---

## 8) Collegamenti

- Refactor correlato: `docs/SUMMARY/SUMM-0007-leagues-standings.md`
- Extra TODO: `docs/TODO/TODO-0007-leagues-standings.md`

---

## 9) Revisione e note finali

- Anomalia dati: Supabase fornisce ID numerici per `team_id`, `league_id`, `team.id`. Abbiamo adottato `z.coerce.string()` nello schema per evitare drop dei record e preservare il modello string‑based del client.
- Stabilità test: configurati test Query Client per evitare open handles nel modulo.

---

## 10) Storico versioni

| Data       | Autore        | Modifica                          |
| ---------- | ------------- | --------------------------------- |
| 2025-10-18 | Team WinAlyze | Creazione iniziale (bozza)        |
| 2025-10-19 | Team WinAlyze | Allineato al template ADR, fix ID |
