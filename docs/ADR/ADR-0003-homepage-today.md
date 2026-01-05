# ADR-0003 — Homepage Today (ex Matches): Architecture

**Data:** 2025-10-19  
**Autore/i:** Pecceo  
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0003-homepage-today.md`

---

## 1) Contesto

La tab “Today” (ex Matches) nella homepage era implementata come route “spessa” (`app/homepage/matches/index.tsx`) con logica UI/data mescolata e pattern non coerenti con il modulo `compare-teams` (assenza di query keys dedicati, validazione runtime, flagging e analytics tipizzati). Obiettivo: allineare l’area a standard condivisi, migliorare manutenibilità, osservabilità e affidabilità senza cambiare il comportamento esterno per l’utente.

---

## 2) Decisione

- Estrarre un modulo dedicato in `src/modules/homepage/today` (ex matches) con pattern analoghi a `compare-teams`.
- Thin route in `app/homepage/today/index.tsx` che delega allo screen del modulo, protetta da kill‑switch `isMatchesEnabled()`.
- Data layer con TanStack Query v5 (query keys fattorizzati) e Zod per validazione runtime delle risposte.
- Telemetria: eventi analytics `Matches.*` e logging strutturato tramite logger centrale.
- i18n: chiavi `matches.*` per testi e stati UI.
- Tooling: ESLint strict per modulo, `tsconfig.module-homepage-matches.json`, CI modulare (lint/type/test solo del modulo), test unit (hook, screen, utils).
- UI/UX: componenti di stato (LoadingState, ErrorView, EmptyState), migrazione a `react-native-safe-area-context`.

---

## 3) Motivazioni

- Coerenza architetturale con i moduli refactor esistenti.
- Affidabilità dati: validazione Zod e tipi espliciti disaccoppiati dall’inferenza.
- Performance e caching prevedibile con query keys stabili e politiche chiare.
- Osservabilità e diagnosi (analytics/logging) per funnel e failure.
- Rollout controllato con feature flag e facile rollback.
- Isolamento del dominio (lint boundaries) e testabilità.

---

## 4) Alternative considerate

| Alternativa                          | Pro                    | Contro                                             | Motivo esclusione         |
| ------------------------------------ | ---------------------- | -------------------------------------------------- | ------------------------- |
| Lasciare la route legacy “spessa”    | Nessun effort iniziale | Debito tecnico, scarsa testabilità e osservabilità | Non sostenibile           |
| Usare SWR al posto di TanStack Query | API semplice           | Incoerenza con codebase, meno tooling già pronto   | Standard di repo su TQ v5 |
| Omettere Zod                         | Meno boilerplate       | Rischio runtime e dati non affidabili              | Critico per stabilità     |
| Accorpare a Leagues                  | Riduce moduli          | Domini diversi e responsabilità confuse            | Violerebbe boundaries     |

---

## 5) Impatti

- Tecnici: nuova struttura modulare, query keys, validazione Zod, flags e analytics; minime aggiunte a `core` (i18n/flags/analytics).
- Organizzativi: definizione di standard replicabili; CI modulare per ridurre rumore.
- Sul codice: separazione UI/data, componenti di stato comuni, tipi espliciti.
- Sul processo / CI / QA: workflow dedicato `.github/workflows/module-homepage-matches.yml`; test unitari specifici.

---

## 6) Conseguenze a lungo termine

- Manutenibilità e estendibilità maggiori; pattern riusabile per altre aree homepage.
- Leggero overhead di validazione (Zod) accettabile vs benefici.
- Dipendenza da feature flags: va mantenuta sorgente unica e policy di cleanup.

---

## 7) Stato di implementazione

| Fase            | Stato            | Note                         |
| --------------- | ---------------- | ---------------------------- |
| Analisi         | ✅ Completa      |                              |
| Implementazione | ✅ Completa      | PR #5 aperta, dietro flag    |
| Test            | ✅ Completa      | Unit su hook/screen/utils    |
| Rollout         | ☐ Da pianificare | Abilitazione flag post‑merge |

---

## 8) Collegamenti

- Refactor summary: `docs/SUMMARY/SUMM-0003-homepage-matches.md`
- Extra TODO: `docs/TODO/TODO-0003-homepage-matches.md`
- PR: https://github.com/Pecceo/WinAlyze-2.0/pull/5

---

## 9) Revisione e note finali

- Dev run manuale su Expo OK; warning “VirtualizedLists nested” rilevato nel modulo Leagues (non Matches), da gestire separatamente.
- Safe area warning rimosso con migrazione a `react-native-safe-area-context`.

---

## 10) Storico versioni

| Data       | Autore | Modifica                                 |
| ---------- | ------ | ---------------------------------------- |
| 2025-10-19 | Pecceo | Creazione e allineamento al template ADR |
