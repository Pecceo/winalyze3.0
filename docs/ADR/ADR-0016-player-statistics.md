# ADR-0016 — Player Statistics Module Refactor

**Stato:** Accettata
**Data:** 2025-10-25
**Autore/i:** Engineering
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0016-player-statistics.md`

> Refactor della tab "Statistiche" del giocatore allineato ai pattern compare-teams: modulo dedicato, validazione runtime, logging/analytics, thin route.

---

## 1) Contesto

La tab Statistiche del giocatore era gestita da codice legacy monolitico (UI e logica accoppiate), con scarsa validazione dei payload, assenza di chiavi di cache standard e minore osservabilità.

---

## 2) Decisione

- Creare il modulo `src/modules/player/statistics` con struttura standard (components/hooks/services/constants/types/utils + barrel files).
- Usare TanStack Query v5 con `queryKeys.ts` per chiavi locali e caching coerente.
- Validare payload esterni con Zod; in caso di errore: log via logger centrale e fallback sicuro (es. `[]`).
- Accedere a Supabase tramite adapter centrale (`getSupabaseClient` in core) per evitare import da `app/*` dentro `src/*`.
- Integrare analytics (eventi `Player.Statistics.*`) e feature flag (kill‑switch e gating modulo).
- i18n: spostare stringhe nel namespace del modulo.
- UI: tokens centralizzati e lista virtualizzata (FlashList dinamica con fallback FlatList).
- Test modulo (service, hook, componenti, screen) e workflow CI dedicato.
- Rimuovere il componente legacy `app/player/components/StatisticsTab.tsx` e aggiornare la route sottile `app/player/[id].tsx` a delegare alla nuova Screen.

---

## 3) Motivazioni

- Coerenza architetturale con gli altri moduli refactor (compare‑teams).
- Robustezza: validazione runtime e fallback controllati.
- Osservabilità: logger Sentry‑aware + analytics coerenti.
- Manutenibilità e testabilità: separazione responsabilità, screen thin, hooks/services dedicati.
- Performance/UX: lista virtualizzata con fallback sicuro, tokens UI.

---

## 4) Alternative considerate

| Alternativa          | Pro               | Contro                                | Motivo esclusione     |
| -------------------- | ----------------- | ------------------------------------- | --------------------- |
| Lasciare il legacy   | Nessun lavoro ora | Debito tecnico, zero validazione      | Non sostenibile       |
| Migrazione parziale  | Impatto graduale  | Incoerenze tra parti vecchie/nuove    | Aumenta complessità   |
| DRY immediato shared | Riuso anticipato  | Scope maggiore, rischi su tempistiche | Posticipato per focus |

---

## 5) Impatti

- **Tecnici:** modulo dedicato, query keys centralizzate, Zod nei servizi, FlashList opzionale, tokens UI.
- **Organizzativi:** allineamento a Refactor.md, CI modulare, review più mirate.
- **Sul codice:** nuovi file sotto `src/modules/player/statistics/*`; route thin aggiornata; legacy rimosso.
- **Su processo / CI / QA:** script NPM modulo, test unitari verdi.

---

## 6) Conseguenze a lungo termine

- Base pronta per wrapper lista condiviso (`src/shared/list`) e ulteriore standardizzazione UI.
- Parametri route validabili con Zod dove opportuno (guard opzionale).
- Decisione tipizzazione: Zod a runtime + tipi TS espliciti (no z.infer in compile‑time) per stabilità tooling.

---

## 7) Stato di implementazione

| Fase            | Stato       | Note                              |
| --------------- | ----------- | --------------------------------- |
| Analisi         | ✅ Completa |                                   |
| Implementazione | ✅ Completa | Modulo e route thin in produzione |
| Test            | ✅ Completa | 10/10 unit; warning act() non bl. |
| Rollout         | ✅ Pronto   | Feature flag e CI modulo attivi   |

---

## 8) Collegamenti

- **Refactor correlato:** `docs/SUMMARY/SUMM-0016-player-statistics.md`
- **Extra TODO:** `docs/TODO/TODO-0016-player-statistics.md`
- **Documentazione:** `docs/Refactor.md`

---

## 9) Revisione e note finali

Refactor conforme alla guida. Warning di test non bloccante tracciato come follow‑up; eventuale wrapper lista condiviso da pianificare.

---

## 10) Storico versioni

| Data       | Autore      | Modifica            |
| ---------- | ----------- | ------------------- |
| 2025-10-25 | Engineering | Creazione documento |
