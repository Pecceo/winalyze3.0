# ADR-0025 — Match Pre‑Match Combined Formations

**Stato:** Accettata  
**Data:** 2025-11-03  
**Autore/i:** Team WinAlyze  
**Relazione con Refactor:** `docs/Refactor.md`, `docs/SUMMARY/SUMM-0025-match-prematch-combined-formations.md`

---

## 1) Contesto

Il componente legacy `CombinedFormationsTab.tsx` (pre‑match) mostrava un campo condiviso con giocatori “mischiati”, logica di "vicini" basata sugli avversari e card sotto il campo con statistiche e pronostici. Il refactor complessivo del progetto richiede: feature flags, analytics tipizzati, validazione Zod, pattern di query coerenti, i18n, test e rispetto delle regole di lint/stile (vedi `docs/Refactor.md`). Serviva dunque migrare la funzionalità in un nuovo modulo in `src/` con parità visiva/funzionale rispetto al legacy.

## 2) Decisione

Creare il nuovo modulo `src/modules/match/upcoming/combined-formations` che replica fedelmente la UX legacy ma aderisce alle nuove regole ingegneristiche:

- Campo unico con posizionamento normalizzato (coordinate miste, senza mirror X; offset Y per away 0.1..1.1).
- Logica "vicini" solo avversari (GK esclusi) con soglia normalizzata costante (0.27).
- Card sottostanti: selettori metrica, toggle x90, sezione giocatore selezionato, elenco vicini opponent‑aware, CTA e lista pronostici scenario‑based.
- Feature flag a gate dello screen; analytics evento Opened; i18n su testi.
- Stili in StyleSheet e token locali (no color literals inline); lint verde con max‑warnings=0.

## 3) Motivazioni

- Parità funzionale/visiva con il legacy richiesta dal business.
- Aderenza alle nuove linee guida: moduli in `src/`, hooks/servizi tipizzati, i18n, zod, query patterns, test.
- Migliore manutenibilità e testabilità (unit e UI), separazione responsabilità e stile coerente.

## 4) Alternative considerate

| Alternativa                                       | Pro                      | Contro                                                        | Motivo esclusione         |
| ------------------------------------------------- | ------------------------ | ------------------------------------------------------------- | ------------------------- |
| Continuare a usare il componente legacy in `app/` | Zero migrazioni          | Non rispetta la nuova architettura; niente zod/flags standard | Non allineata al refactor |
| Campo “doppio” (home/away separati)               | Implementazione semplice | Non rispetta UX legacy “campo misto”                          | Non fedele al legacy      |
| Vicini includendo compagni                        | Più elementi             | Diverge dal comportamento legacy e confonde la lettura        | Parità richiesta          |

## 5) Impatti

- Tecnici: nuovo modulo in `src/` con components/hooks/utils/services; test aggiornati; lint verde.
- Organizzativi: pattern riutilizzabile per altri tab pre‑match; fondazione per standardizzare tokens.
- Sul codice: centralizzazione della geometria, opponent‑aware stats, predictions scenario‑based.
- Processo / CI / QA: lint/typecheck/test integrabili in CI; feature flag per rollout sicuro.

## 6) Conseguenze a lungo termine

- Facilita manutenzione ed estensione del tab pre‑match.
- I token locali potranno essere migrati a `core/theme/tokens` per coerenza cross‑modulo.
- Base per E2E (Detox) su interazioni “select → vicini → pronostici”.

## 7) Stato di implementazione

| Fase            | Stato            | Note                                  |
| --------------- | ---------------- | ------------------------------------- |
| Analisi         | ✅ Completa      | Confronto legacy vs nuovo modulo      |
| Implementazione | ✅ Completa      | Modulo creato + stili estratti + i18n |
| Test            | ✅ Completa      | Test di modulo verdi; lint verde      |
| Rollout         | ☐ Da pianificare | Dietro feature flag                   |

## 8) Collegamenti

- Refactor generale: `docs/Refactor.md`
- Summary: `docs/SUMMARY/SUMM-0025-match-prematch-combined-formations.md`
- TODO extra: `docs/TODO/TODO-0025-match-prematch-combined-formations.md`

## 9) Revisione e note finali

Il modulo riproduce il legacy (campo misto, vicini avversari, card statistiche/pronostici) rispettando le regole di architettura e qualità. Restano follow‑up non bloccanti (token globali, E2E, piccoli ritocchi a11y).

## 10) Storico versioni

| Data       | Autore | Modifica            |
| ---------- | ------ | ------------------- |
| 2025-11-03 | Team   | Creazione documento |
