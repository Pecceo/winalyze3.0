# ADR-0006 — Leagues Matchday Architecture

**Stato:** Accettata  
**Data:** 2025-10-18  
**Autore/i:** Team WinAlyze  
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0006-leagues-matchday.md`

---

## 1) Contesto

La tab "Giornata" viveva dentro `app/league/[id].tsx` con logica/UI pesanti, stile inline, scarsa validazione dati e test limitati. Questo rendeva difficile la manutenzione, l’evoluzione e il riuso della logica.

---

## 2) Decisione

- Estrarre la tab "Giornata" in un modulo di dominio dedicato `src/modules/leagues/matchday` con route sottile che delega allo screen del modulo, mantenendo UI/UX invariata e introducendo i nostri pattern standard (Zod, TanStack Query, i18n, logger, analytics, feature flag, ESLint strict perimetro di modulo, test e CI modulare).
- Selezione automatica della “giornata di default” basata sul tempo reale: si risolve il round dalla prossima partita futura del campionato; se assente, si fa fallback al primo round disponibile. Questo preserva l’esperienza legacy (giornata corrente fino all’ultima partita, altrimenti prossima giornata).

---

## 3) Motivazioni

- Separazione delle responsabilità e allineamento con l’architettura a moduli di dominio.
- Maggiore testabilità (hook/servizi isolati) e qualità (lint/typecheck strict nel perimetro).
- Coerenza con gli altri moduli rifattorizzati (compare-teams, matches, account, price).
- Sicurezza operativa: feature guardata da flag con kill-switch.
- i18n e design tokens per eliminare stringhe/valori hard-coded.
- UX: mantenere la coerenza con il comportamento pre-refactor sulla giornata mostrata di default.

---

## 4) Alternative considerate

| Alternativa                    | Pro                      | Contro                                                 | Motivo esclusione          |
| ------------------------------ | ------------------------ | ------------------------------------------------------ | -------------------------- |
| Restare nella route legacy     | Zero spostamenti, rapido | Mantiene debito tecnico, scarsa testabilità            | Non sostenibile            |
| Refactor in-place senza modulo | Meno file nuovi          | Coupling alto, difficile evoluzione                    | Non coerente con strategia |
| Rinviare il refactor           | Nessuno sforzo ora       | Rischio regressioni future, blocca altri miglioramenti | Non accettabile            |

---

## 5) Impatti

- **Tecnici:** riduzione complessità, boundaries chiare, controllo qualità perimetro modulo.
- **Organizzativi:** facilita ownership del modulo e review mirate.
- **Sul codice:** nuova struttura (screens/components/hooks/services/constants/types), named exports, barrel pubblico; aggiunta query/hook per round di default.
- **Sul processo / CI / QA:** workflow CI di modulo con typecheck, lint strict e test.

---

## 6) Conseguenze a lungo termine

- Manutenibilità e scalabilità migliorate; facile estendere funzionalità (filtri, grouping, ecc.).
- Lock‑in minimo: Zod/TanStack Query/i18n sono standard consolidati nel progetto.

---

## 7) Stato di implementazione

| Fase            | Stato       | Note                                          |
| --------------- | ----------- | --------------------------------------------- |
| Analisi         | ✅ Completa |                                               |
| Implementazione | ✅ Completa | Modulo creato e integrato dietro flag         |
| Test            | ✅ Completa | Hooks + UI list green                         |
| Rollout         | ✅ Pronto   | Dietro feature flag, abilitabile gradualmente |

---

## 8) Collegamenti

- **Refactor correlato:** `docs/SUMMARY/SUMM-0006-leagues-matchday.md`
- **Extra TODO:** `docs/TODO/TODO-0006-leagues-matchday-todo.md`
- **Workflow CI:** `.github/workflows/module-leagues-matchday.yml`

---

## 9) Revisione e note finali

La UI/UX rimane invariata; il modulo è protetto da flag. Il rollout potrà essere controllato per ambiente. Ulteriori test potranno coprire branch di errore hooks e LoadingState. La selezione “giornata di default” usa il prossimo fixture futuro per garantire che, in giornate senza match, si mostri direttamente la prossima giornata programmata.

---

## 10) Storico versioni

| Data       | Autore        | Modifica                                             |
| ---------- | ------------- | ---------------------------------------------------- |
| 2025-10-18 | Team WinAlyze | Creazione/Allineamento al nuovo formato              |
| 2025-10-19 | Team WinAlyze | Aggiunta logica e nota su selezione round di default |
