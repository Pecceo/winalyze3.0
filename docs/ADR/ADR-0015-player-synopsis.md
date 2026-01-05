# ADR-0015 — Player Synopsis (Panoramica) Module Refactor

**Stato:** Accettata
**Data:** 2025-10-25
**Autore/i:** Engineering
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0015-player-synopsis.md`

> Refactor della tab "Panoramica" del giocatore allineato ai pattern compare-teams: modulo dedicato, validazione runtime, logging/analytics, thin route.

---

## 1) Contesto

La tab Panoramica del giocatore era gestita da codice legacy monolitico, con UI/logic accoppiate e scarsa validazione dei payload. Serviva portarla agli standard del progetto: moduli indipendenti, Zod per guard/validation, TanStack Query, logger/analytics centralizzati, i18n e tokens.

---

## 2) Decisione

- Creare il modulo `src/modules/player/synopsis` con components/hooks/services/constants/types/utils.
- Usare TanStack Query + `queryKeys.ts` per tutte le query.
- Validare payload esterni con Zod; fallback sicuri.
- Aggiungere guard Zod nella Screen per i parametri (playerId ecc.).
- Mappare etichette "umane" per i superpoteri (no nomi colonne DB in UI).
- Ridisegnare la card "posizioni e rating" con campo da calcio, marker e highlight posizione più giocata.
- Mantenere header/tabs legacy nella route, delegando solo la Panoramica al nuovo modulo.

---

## 3) Motivazioni

- Coerenza architetturale con gli altri moduli refactor.
- Robustezza: validazione runtime e fallback sicuri.
- Osservabilità: logger e analytics coerenti.
- Manutenibilità e testabilità (schermi "magri", servizi separati, hook dedicati).
- UX: etichette metriche comprensibili e visualizzazione posizioni informativa.

---

## 4) Alternative considerate

| Alternativa               | Pro               | Contro                             | Motivo esclusione            |
| ------------------------- | ----------------- | ---------------------------------- | ---------------------------- |
| Lasciare il legacy        | Nessun lavoro ora | Debito tecnico, zero validazione   | Non sostenibile              |
| Migrare parzialmente      | Impatto graduale  | Incoerenze tra parti vecchie/nuove | Peggiora complessità         |
| Estrarre subito condivisi | DRY immediato     | Scope e tempi maggiori             | Posticipato per focus modulo |

---

## 5) Impatti

- **Tecnici:** struttura a modulo, introduzione mapping etichette, pitch UI. Query più chiare e key centralizzate.
- **Organizzativi:** flusso di lavoro allineato alla "bibbia". Più facile review e CI modulare.
- **Sul codice:** nuovi file in `src/modules/player/synopsis/*`; route thin invariata.
- **Sul processo / CI / QA:** script NPM modulo; test unit aggiornati.

---

## 6) Conseguenze a lungo termine

- Base pronta per estrarre mapping etichette/stat tokens condivisi se riutilizzati altrove.
- i18n completo delle stringhe potrà essere finalizzato senza toccare la logica.
- Pitch UI estendibile (ruoli/icone/acronimi).

---

## 7) Stato di implementazione

| Fase            | Stato       | Note                  |
| --------------- | ----------- | --------------------- |
| Analisi         | ✅ Completa |                       |
| Implementazione | ✅ Completa |                       |
| Test            | ✅ Completa | Test modulo verdi     |
| Rollout         | ✅ Pronto   | Route thin già delega |

---

## 8) Collegamenti

- **Refactor correlato:** `docs/SUMMARY/SUMM-0015-player-synopsis.md`
- **Extra TODO:** `docs/TODO/TODO-0015-player-synopsis.md`
- **Documentazione:** `docs/Refactor.md`

---

## 9) Revisione e note finali

Refactor conforme alla guida. Migliorie extra non bloccanti rimandate e tracciate nel TODO.

---

## 10) Storico versioni

| Data       | Autore      | Modifica            |
| ---------- | ----------- | ------------------- |
| 2025-10-25 | Engineering | Creazione documento |
