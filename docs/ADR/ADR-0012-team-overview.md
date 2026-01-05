# ADR-0012 — Modulo Team Overview (Tab “Panoramica”)

**Stato:** Accettata
**Data:** 2025-10-21
**Autore/i:** Team WinAlyze
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0012-team-overview.md`

> Estrarre la tab “Panoramica” del Team in un modulo dedicato, allineato ai pattern modulari (compare-teams), con validazione runtime e fetch tramite TanStack Query.

---

## 1) Contesto

La schermata “Panoramica” del Team viveva come componente legacy sotto `app/team/*`, con responsabilità miste (UI, fetch, trasformazione). La mancanza di validazione runtime e di chiavi di query centralizzate rendeva fragile l’integrazione con Supabase e difficile la testabilità.

---

## 2) Decisione

- Creare un modulo dedicato: `src/modules/team/overview/*` (services, hooks, components, screens, constants, types, barrel).
- Mantenere i file di route/schermo sotto `app/` sottili, che delegano alla screen del modulo.
- Usare TanStack Query v5 per i dati (query keys locali al modulo) e Zod per la validazione runtime.
- Integrare il logger centrale per errori e fallback sicuri ([], null) in caso di payload non valido.
- Aderire a token e i18n per UI (niente literal inline).
- Aggiungere test unitari per servizi, hook e screen; script di verifica “module-only”.

---

## 3) Motivazioni

- Allineamento ai pattern modulari già adottati (compare-teams).
- Robustezza dati tramite Zod e fallback controllati.
- Migliore manutenibilità, testabilità e riuso.
- Riduzione rumore CI dovuto al legacy non correlato (scope module-only).

---

## 4) Alternative considerate

| Alternativa                                     | Pro                    | Contro                                             | Motivo esclusione                  |
| ----------------------------------------------- | ---------------------- | -------------------------------------------------- | ---------------------------------- |
| Lasciare il legacy e patch incrementali         | Minimo sforzo iniziale | Debito tecnico, nessuna validazione, coupling alto | Non risolve i problemi strutturali |
| Unificare i tab Team in un unico “mega-modulo”  | Visione centralizzata  | Rischio monolite e regressioni                     | Troppo impattante ora              |
| Affidarsi a tipizzazione compile-time senza Zod | Semplicità             | Nessuna protezione runtime sui payload Supabase    | Non adeguato a dati esterni        |

---

## 5) Impatti

- Tecnici: Migliore separazione responsabilità; query keys locali; validazione runtime.
- Organizzativi: Pattern uniforme con altri moduli; onboarding più semplice.
- Sul codice: Nuovo albero `src/modules/team/overview/*`; wrapper sottile in `app/team/components/TeamOverviewTab.tsx`.
- Processo / CI / QA: Script module-only per typecheck/lint/test; CI dedicata valutabile in seguito.

---

## 6) Conseguenze a lungo termine

- Evoluzione più semplice di feature e UI senza toccare route.
- Riduzione bug da shape dati inattesi grazie a Zod.
- Base per estendere metriche/telemetria via logger/analytics.

---

## 7) Stato di implementazione

| Fase            | Stato            | Note                         |
| --------------- | ---------------- | ---------------------------- |
| Analisi         | ✅ Completa      |                              |
| Implementazione | ✅ Completa      |                              |
| Test            | ✅ Completa      | Unità su servizi/hook/screen |
| Rollout         | ☐ Da pianificare |                              |

---

## 8) Collegamenti

- Summary: `docs/SUMMARY/SUMM-0012-team-overview.md`
- TODO extra: `docs/TODO/TODO-0012-team-overview.md`

---

## 9) Revisione e note finali

Il modulo è allineato alla “bibbia” `docs/Refactor.md` (thin routes, Zod, Query, logger, tokens, i18n). CI module-only opzionale.

---

## 10) Storico versioni

| Data       | Autore        | Modifica            |
| ---------- | ------------- | ------------------- |
| 2025-10-21 | Team WinAlyze | Creazione documento |
