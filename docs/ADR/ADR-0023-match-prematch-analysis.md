# ADR-0023 — Match PreMatch Analysis (Refactor Modulo)

**Stato:** Accettata  
**Data:** 2025-11-02  
**Autore/i:** Team WinAlyze  
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0023-match-prematch-analysis.md`

> Decisione architetturale per il refactor del modulo "PreMatch Analysis" (match/upcoming/analysis), mantenendo grafica e logica esistenti ma allineando struttura, tipizzazione, validazione runtime, fetching e qualità del codice agli standard di progetto.

---

## 1) Contesto

La funzionalità di analisi pre‑partita era implementata in un componente legacy (`PreMatchAnalysisTab.tsx`) con logica UI/dati accoppiata, scarsa separazione delle responsabilità e assenza di validazione runtime dei dati. Serviva uniformarla ai pattern già adottati nel modulo compare‑teams (tipi, Zod, TanStack Query, i18n, logging/analytics, test) per migliorare manutenibilità e qualità.

---

## 2) Decisione

- Estrarre la feature in un modulo dedicato `src/modules/match/upcoming/analysis` con struttura standard (components, hooks, services, utils, types, i18n, screen).
- Validare i payload Supabase con Zod e separare fetching/adapter dalla UI.
- Usare TanStack Query per caching/retry e chiavi di query tipizzate.
- Portare stringhe UI in i18n locale del modulo.
- Aggiungere logging centralizzato e analytics (eventi minimi) per interazioni chiave.
- Implementare test unitari per utils, hook e service; 1 test di rendering componente.
- Collegare la nuova Screen direttamente in `app/match/[id].tsx` per confronto live con il legacy (che resta a scopo di riferimento). Il kill‑switch rimane disponibile a livello core; il gating router verrà valutato più avanti.

---

## 3) Motivazioni

- Coerenza con "bibbia" Refactor.md e pattern compare‑teams.
- Migliore manutenibilità (schermi "thin" in app/, logica in src/).
- Qualità e robustezza: tipi TS stretti + validazione Zod + test.
- Osservabilità tramite logger/analytics.
- Preparazione per refactor grafico futuro senza cambiare il comportamento attuale.

---

## 4) Alternative considerate

| Alternativa                            | Pro              | Contro                                   | Motivo esclusione                                     |
| -------------------------------------- | ---------------- | ---------------------------------------- | ----------------------------------------------------- |
| Restare su file legacy monolitico      | Zero spostamenti | Debito tecnico, scarsa testabilità       | Non allineato agli standard                           |
| Adattatore/Adapter dietro feature flag | Rollout sicuro   | Indirezione extra per i confronti rapidi | Per richiesta operativa si è preferito import diretto |
| Rewriting UI con design system ora     | Pulizia totale   | Cambia grafica ora, aumenta scope        | Rinviato al refactor grafico dedicato                 |

---

## 5) Impatti

- Tecnici: struttura a moduli, riduzione accoppiamento, codice tipizzato/testato.
- Sul codice: nuovi file separati per types/utils/services/hook/components; legacy conservato per confronto temporaneo.
- Processo / CI: nuovi script lint/typecheck/test di modulo già integrati.

---

## 6) Conseguenze a lungo termine

- Facilità di estensioni (nuove statistiche, filtri) con impatti circoscritti.
- Refactor grafico successivo semplificato (tema/tokens centralizzati verranno introdotti più avanti).

---

## 7) Stato di implementazione

| Fase            | Stato       | Note                                                           |
| --------------- | ----------- | -------------------------------------------------------------- |
| Analisi         | ✅ Completa | Legacy rivisto + pattern compare                               |
| Implementazione | ✅ Completa | Modulo creato e collegato                                      |
| Test            | ✅ Completi | 17 test, 6 suite verdi                                         |
| Rollout         | ☐ Da piano  | Collegato direttamente; kill‑switch a livello core disponibile |

---

## 8) Collegamenti

- **Refactor correlato:** `docs/SUMMARY/SUMM-0023-match-prematch-analysis.md`
- **TODO extra:** `docs/TODO/TODO-0023-match-prematch-analysis.md`
- **Refactor Handbook:** `docs/Refactor.md`

---

## 9) Revisione e note finali

- Parità funzionale con legacy confermata manualmente e supportata da test su calcoli principali.
- Rimandato a refactor grafico: accentramento tema/colori/icone.

---

## 10) Storico versioni

| Data       | Autore | Modifica            |
| ---------- | ------ | ------------------- |
| 2025-11-02 | Team   | Creazione documento |
