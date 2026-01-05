# ADR-0010 — Leagues Performance — Raw Zod schema + Adapter

**Stato:** Accettata  
**Data:** 2025-10-19  
**Autore/i:** Team WinAlyze  
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0010-leagues-performance.md`

---

## 1) Contesto

Le response Supabase per la tab Rendimenti includono molti campi numerici nullable e un join opzionale `team`. Con TypeScript in strict mode (incl. `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`) l’uso diretto di `z.infer` sulle export dei tipi ha generato attriti (self-reference, opzionalità non coerenti, errori su namespace `z`).

---

## 2) Decisione

- Introdurre uno schema Zod “raw” (`RawTeamStatsSchema`) per validare e normalizzare i payload (default/null coerenti).
- Implementare un adapter `adaptTeamStats(raw)` che produce `TeamStats` con numeri definiti.
- Esporre tipi TS espliciti (`TeamMini`, `RawTeamStats`, `TeamStats`, `ViewMode`) invece di `z.infer` per le export pubbliche.

---

## 3) Motivazioni

- Maggiore controllo su opzionalità e default, allineati a `exactOptionalPropertyTypes`.
- Evitare self-reference e problemi di namespace in fase di build.
- Rendere evidente il layer di adattamento tra DB e modello di dominio.

---

## 4) Alternative considerate

| Alternativa                 | Pro                           | Contro                                             | Motivo esclusione                  |
| --------------------------- | ----------------------------- | -------------------------------------------------- | ---------------------------------- |
| Usare `z.infer` per i tipi  | Tipi derivati automaticamente | Attriti con strict TS, self-reference              | Scarsa affidabilità in questo caso |
| Nessuna validazione Zod     | Semplifica il codice          | Niente protezione runtime; rischio dati malformati | Insufficiente per stabilità        |
| Adapter senza Zod (solo TS) | Meno dipendenze               | Mancanza di validazione runtime                    | Preferita validazione runtime      |

---

## 5) Impatti

- Tecnici: pattern raw-schema + adapter da replicare su moduli simili; minima duplicazione tra schema e interfacce.
- Organizzativi: uniformare le review su questo pattern; checklist aggiornata.
- Sul codice: `schemas.ts` chiaro, `queries.ts` più robusto; errori gestiti con logger e analytics.
- CI/QA: meno errori di typecheck; meglio osservabilità su row invalidi.

---

## 6) Conseguenze a lungo termine

- Pattern consistente per dati nullable e join opzionali.
- Facilita migrazioni future (cambio sorgente dati) mantenendo l’API del dominio.

---

## 7) Stato di implementazione

| Fase            | Stato        | Note                         |
| --------------- | ------------ | ---------------------------- |
| Analisi         | ✅ Completa  |                              |
| Implementazione | ✅ Completa  | Modulo leagues/performance   |
| Test            | ✅ Parziale  | Hook + UI basica             |
| Rollout         | ☐ Da pianif. | Dietro flag; fallback legacy |

---

## 8) Collegamenti

- Refactor correlato: `docs/SUMMARY/SUMM-0010-leagues-performance.md`
- TODO: `docs/TODO/TODO-0010-leagues-performance.md`

---

## 9) Revisione e note finali

Pattern scelto per robustezza in strict TS. Se in futuro i tipi Supabase generati saranno integrati, rivalutare l’uso combinato `zod + types` generati.

---

## 10) Storico versioni

| Data       | Autore        | Modifica            |
| ---------- | ------------- | ------------------- |
| 2025-10-19 | Team WinAlyze | Creazione documento |
