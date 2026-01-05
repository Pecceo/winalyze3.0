# ADR-0011 — Leagues/Quotes Architecture

**Stato:** Accettata  
**Data:** 2025-10-21  
**Autore/i:** Team Engineering  
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0011-leagues-quotes.md`

---

## 1) Contesto

La tab "Quote" viveva in `app/league/components/QuoteTab.tsx` con stato inline, stili hard-coded e mock locali. Il progetto richiede moduli in `src/modules`, validazione runtime con Zod, data fetching con TanStack Query, logger centralizzato con Sentry, analytics, i18n e feature flags (kill‑switch). Serve allineare la feature agli standard senza cambiare la UI percepita.

---

## 2) Decisione

Estrarre la tab "Quote" nel modulo dedicato `src/modules/leagues/quotes` seguendo il blueprint del progetto: screen sottile, servizi tipizzati e validati, hooks di orchestrazione, componenti presentazionali, liste virtualizzate condivise, flags e analytics.

---

## 3) Motivazioni

- Coerenza architetturale con gli altri moduli (compare-teams, standings, performance).
- Manutenibilità e testabilità (servizi separati, hook a macchina a stati, componenti riusabili).
- Osservabilità (logger + analytics) e possibilità di disattivare la feature (kill‑switch).
- Performance prevedibile grazie a lista virtualizzata con fallback sicuro.

---

## 4) Alternative considerate

| Alternativa                                  | Pro                                 | Contro                                                 | Motivo esclusione |
| -------------------------------------------- | ----------------------------------- | ------------------------------------------------------ | ----------------- |
| 1) Mantenere il componente legacy e patchare | Impatto minimo immediato            | Debito tecnico, zero validazione, difficile da testare | Non sostenibile   |
| 2) Nuovo modulo con confini chiari           | Pulizia, test, flags, osservabilità | Lavoro di estrazione e copertura test                  | Scelta adottata   |

---

## 5) Impatti

- **Tecnici:** Struttura modulare con Zod + TanStack Query; wrapper `VirtualList` condiviso; tokens di stile al posto di literal.
- **Organizzativi:** Ownership chiara (CODEOWNERS su cartella modulo); CI modulare dedicata.
- **Sul codice:** Rimozione del file legacy in `app/league/components/QuoteTab.tsx`; aggiunta barrels e i18n keys.
- **Sul processo / CI / QA:** Script VS Code/npm per typecheck/lint/test del modulo; workflow CI dedicato.

---

## 6) Conseguenze a lungo termine

- Facilità di evoluzione (sostituzione mock bookmakers con sorgente reale senza impattare UI).
- Maggiore affidabilità grazie a validazione runtime e fallback sicuri.
- Adozione uniforme della lista virtualizzata in ulteriori componenti.

---

## 7) Stato di implementazione

| Fase            | Stato       | Note                                     |
| --------------- | ----------- | ---------------------------------------- |
| Analisi         | ✅ Completa |                                          |
| Implementazione | ✅ Completa | Modulo estratto, UI invariata            |
| Test            | ✅ Completi | Hook, utils e componenti                 |
| Rollout         | ☐ In corso  | Branch `refactor/leagues-quotes`, PR TBD |

---

## 8) Collegamenti

- **Refactor correlato (Summary):** `docs/SUMMARY/SUMM-0011-leagues-quotes.md`
- **Extra TODO:** `docs/TODO/TODO-0011-leagues-quotes.md`
- **Branch:** `refactor/leagues-quotes`
- **PR:** TBD

---

## 9) Revisione e note finali

La decisione è allineata agli standard del repository e riduce significativamente il debito tecnico. Eventuali ottimizzazioni (sorgente bookmakers reale, E2E) sono pianificabili senza rischi.

---

## 10) Storico versioni

| Data       | Autore           | Modifica                          |
| ---------- | ---------------- | --------------------------------- |
| 2025-10-21 | Team Engineering | Creazione ADR e allineamento form |
