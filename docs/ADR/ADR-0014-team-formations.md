# ADR-0014 — Team Formations Module

**Stato:** Accettata
**Data:** 2025-10-25
**Autore/i:** WinAlyze Team
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0014-team-formations.md`

---

## 1) Contesto

La funzionalità “Formazioni” del Team era implementata come componente legacy (`app/team/components/IdealFormation.tsx`) con responsabilità miste (fetch, trasformazioni, UI), assenza di validazione runtime, scarsa testabilità e violazioni delle regole di confine (src ↔ app). Questo impediva l’allineamento al modello modulare adottato (TanStack Query, Zod, logger/analytics, i18n, feature flags).

---

## 2) Decisione

- Introdurre il modulo dedicato `src/modules/team/formations` con struttura standard: `components/`, `hooks/`, `services/`, `utils/`, `types/`, `constants/`, `screens/`, `index.ts`.
- Service `getIdealFormation` che legge da Supabase (tabella `frequent_lineups` con join su `players`), valida la risposta con Zod e restituisce un dominio sicuro.
- Hook `useIdealFormation` basato su TanStack Query v5 con chiavi locali e politiche cache conservative.
- UI presentazionale (campo, righe, puntatori giocatori) con token e senza inline styles; screen thin `IdealFormationsTabScreen` con i18n, feature flag e composizione pulita.
- Logging centralizzato e analytics (eventi `Team.Formations.*`).
- Shim temporaneo `src/core/api/supabaseClient.ts` usato per rispettare i confini e facilitare i test; rimosso dopo la migrazione al client core in `src/core/supabase`.
- Rimozione del componente legacy ed export associati. Wiring della tab in `app/team/[id].tsx` verso la nuova screen del modulo.

---

## 3) Motivazioni

- Allineamento all’architettura modulare e alle convenzioni del repo.
- Sicurezza dei dati tramite validazione Zod e fallback sicuri.
- Testabilità elevata (query isolata, componenti presentazionali puri).
- Osservabilità: logger centralizzato e tracciamento analytics.
- Manutenibilità e ownership chiara del codice (confini ESLint rispettati).

---

## 4) Alternative considerate

| Alternativa                                         | Pro                     | Contro                                                         | Motivo esclusione                  |
| --------------------------------------------------- | ----------------------- | -------------------------------------------------------------- | ---------------------------------- |
| Mantenere il componente legacy                      | Nessun effort immediato | Debito tecnico, assenza validazione e test, violazioni confini | Non sostenibile                    |
| Refactor parziale senza Zod                         | Minore effort           | Rischio runtime invariato, scarsa affidabilità                 | Non in linea con le linee guida    |
| Importare direttamente `app/lib/supabase` da `src/` | Semplicità apparente    | Viola confini, rende i test fragili                            | Contrario alle regole del progetto |

---

## 5) Impatti

- Tecnici: nuova struttura modulare; nessuna dipendenza nuova a runtime.
- Organizzativi: pattern coerenti con i moduli recenti; più semplice on-boarding.
- Sul codice: rimozione del file legacy; nuovi file con responsabilità singole; barrel exports.
- Su processo/CI/QA: script e workflow modulo-specifici per typecheck/lint/test; suite di test unit/UI aggiunta.

---

## 6) Conseguenze a lungo termine

- Migrazione del client Supabase sotto `src/core/supabase` completata e shim rimosso.
- Base più solida per evoluzioni (nuovi layout di formazione, arricchimenti UI, filtri).

---

## 7) Stato di implementazione

| Fase            | Stato       | Note                          |
| --------------- | ----------- | ----------------------------- |
| Analisi         | ✅ Completa |                               |
| Implementazione | ✅ Completa |                               |
| Test            | ✅ Completa | 5 suite, 13 test, tutti verdi |
| Rollout         | ✅ Pronta   | Dietro feature flag           |

---

## 8) Collegamenti

- Refactor correlato: `docs/SUMMARY/SUMM-0014-team-formations.md`
- Extra TODO: `docs/TODO/TODO-0014-team-formations.md`
- ADR correlati: `docs/ADR/ADR-00XX-supabase-client-core-adapter.md`
- PR: TBD

---

## 9) Revisione e note finali

La soluzione è coerente con la “bibbia refactor” del progetto. La migrazione del client Supabase verrà tracciata separatamente per ridurre il rischio di cambi non correlati.

---

## 10) Storico versioni

| Data       | Autore        | Modifica            |
| ---------- | ------------- | ------------------- |
| 2025-10-25 | WinAlyze Team | Creazione documento |

---

**Percorso file consigliato:**
`docs/ADR/ADR-0014-team-formations.md`
