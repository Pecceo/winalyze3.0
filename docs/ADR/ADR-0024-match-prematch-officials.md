# ADR-0024 — Match Pre‑Match Officials

**Stato:** Accettata  
**Data:** 2025-11-02  
**Autore/i:** Team WinAlyze  
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0024-match-prematch-officials.md`

> Decisione architetturale per introdurre il modulo "Match Pre‑Match Officials" allineato ai pattern Compare‑Teams/Analysis: servizi tipizzati con Zod e timeout, hooks, componenti presentazionali, i18n, feature flags e analytics tipizzate.

---

## 1) Contesto

Il modulo pre‑match necessitava di una sezione "Officials" per mostrare formazioni ufficiali (o frequenti in fallback), giocatori indisponibili e statistiche giocatore on‑demand. Serviva anche allineare il design a Compare‑Teams/Analysis: validazione runtime, orchestrazione via hooks, separazione presentazionale, i18n, feature flag, logging e analytics typed.

---

## 2) Decisione

- Introdurre un modulo dedicato `src/modules/match/upcoming/officials` con:
  - Servizi con Zod per validazione delle risposte e `AbortController` con timeout 8s.
  - Hooks di orchestrazione per formazioni, indisponibili e modale statistiche giocatore.
  - Componenti presentazionali leggere e i18n locali al modulo.
  - Integrazione analytics typed nel core (namespace `Match.PreMatch.Officials.*`).
  - Flag di funzionalità per rollout controllato.
- Aggiungere test unitari per servizi e hooks; smoke test componenti.

---

## 3) Motivazioni

- Coerenza architetturale con i moduli recenti (Compare‑Teams, Analysis).
- Robustezza tramite validazione runtime (Zod) e gestione timeout di rete.
- Osservabilità con eventi analytics tipizzati e logging centralizzato.
- Manutenibilità: responsabilità chiare tra servizi, hooks e presentazione.

---

## 4) Alternative considerate

| Alternativa             | Pro                        | Contro                                   | Motivo esclusione                  |
| ----------------------- | -------------------------- | ---------------------------------------- | ---------------------------------- |
| Servizi senza Zod       | Semplicità                 | Fragilità runtime, bug silenziosi        | Non conforme a standard di qualità |
| Analytics non tipizzate | Implementazione più rapida | Eventi incoerenti, difficoltà di analisi | Non tracciabile con sicurezza      |
| Nessun feature flag     | Rollout immediato          | Rischio regressioni in produzione        | Necessario rollout graduale        |

---

## 5) Impatti

- **Tecnici:** Strato servizi con validazione; nuovi hooks e componenti; estensione analytics core.
- **Organizzativi:** Migliore tracciabilità del comportamento utente (aperture, fallback, errori).
- **Sul codice:** Aggiunte tipizzazioni e commenti header; traduzioni locali modulo.
- **Sul processo / CI / QA:** Test unitari mirati e typecheck specifico di modulo.

---

## 6) Conseguenze a lungo termine

- Base solida per UI/UX evolutive (tema centralizzato posticipato).
- Migliore riuso di pattern (query keys, Zod schemas, hooks).
- Analytics coerenti e interrogabili con maggiore affidabilità.

---

## 7) Stato di implementazione

| Fase            | Stato          | Note                                      |
| --------------- | -------------- | ----------------------------------------- |
| Analisi         | ✅ Completa    |                                           |
| Implementazione | ✅ Completa    |                                           |
| Test            | ✅ Completi    | Hook/services + smoke componenti          |
| Rollout         | ✅ Dietro flag | Flag: `isMatchPreMatchOfficialsEnabled()` |

---

## 8) Collegamenti

- **Refactor correlato:** `docs/SUMMARY/SUMM-0024-match-prematch-officials.md`
- **Extra TODO:** `docs/TODO/TODO-0024-match-prematch-officials.md`
- **Modulo:** `src/modules/match/upcoming/officials`
- **Core analytics:** `src/core/analytics`
- **i18n modulo:** `src/modules/match/upcoming/officials/i18n`

---

## 9) Revisione e note finali

Tema centralizzato volutamente escluso e pianificato come follow‑up. Le chiavi i18n del modulo sono state registrate localmente; qualità gates verdi su lint (modulo), typecheck e test.

---

## 10) Storico versioni

| Data       | Autore        | Modifica            |
| ---------- | ------------- | ------------------- |
| 2025-11-02 | Team WinAlyze | Creazione documento |
