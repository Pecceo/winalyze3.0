# ADR-0005 — Homepage/Account: Architecture

**Stato:** Accettata (Aggiornata v2.0 — 2025-11-04)  
**Data:** 2025-10-19  
**Autore/i:** Team WinAlyze  
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0005-homepage-account.md`

---

## 1) Contesto

Prima del refactor la sezione Account era implementata con Clerk e componenti “thick” sotto `app/homepage/account/*`, senza i18n centralizzato, senza feature flags e con quality gates non allineati agli standard del progetto.

---

## 2) Decisione

Spostare la sezione Account in un **modulo dedicato** sotto `src/modules/homepage/account/*` e sostituire Clerk con **Supabase Auth**. Introdurre **i18n** centralizzato, **TanStack Query v5** con **Zod**, **feature flags** con kill‑switch, **analytics wrapper** e **ESLint strict per modulo**.

---

## 3) Motivazioni

- Coerenza architetturale: thin routes in `app/`, logica e UI in `src/modules/*`.
- Riduzione lock‑in e allineamento con backend: Supabase Auth + SecureStore.
- Qualità e manutenibilità: tipi rigorosi, validazione, caching, test.
- Localizzazione e configurabilità: i18n e feature flags.

---

## 4) Alternative considerate

| Alternativa                | Pro                     | Contro                                      | Motivo esclusione                    |
| -------------------------- | ----------------------- | ------------------------------------------- | ------------------------------------ |
| Restare con Clerk          | Nessuna migrazione auth | Lock‑in, minore integrazione con backend    | Strategia backend orientata Supabase |
| Refactor parziale in `app` | Minore spostamento file | Mantiene accoppiamento e scarsa riusabilità | Non aderisce alla “bibbia”           |
| Libreria UI completa       | Velocità UI             | Aumenta dipendenze, invasiva in questa fase | Preferita UI con tokens e RN puro    |

---

## 5) Impatti

- **Tecnici:** struttura modulare, tipi e validazione, caching e flags.
- **Organizzativi:** flusso PR/CI più fluido (lint/type/test per modulo).
- **Sul codice:** rimozione legacy `app/homepage/account/*` (mantenuta solo la route thin).
- **Sul processo / CI / QA:** workflow modulare già attivo; test RTL aggiunti.

---

## 6) Conseguenze a lungo termine

- Base pronta per 2FA completo (TOTP/SMS/Email) e recovery codes back‑end.
- Integrazione futura con PostHog (analytics/flags) senza cambiare API pubbliche.

---

## 7) Stato di implementazione

| Fase            | Stato       | Note                                   |
| --------------- | ----------- | -------------------------------------- |
| Analisi         | ✅ Completa |                                        |
| Implementazione | ✅ Completa | Modulo e route thin in produzione      |
| Test            | ✅ Completa | Unit/UI RTL per screen, menu e modali  |
| Rollout         | ✅ Completa | Dietro kill‑switch `feature:account:*` |

---

## 8) Collegamenti

- **Refactor correlato:** `docs/SUMMARY/SUMM-0005-homepage-account.md`
- **Extra TODO:** `docs/TODO/TODO-0005-homepage-account.md`
- **ADR correlate:** `docs/ADR/ADR-0005-homepage-account.md`

---

## 9) Revisione e note finali

La migrazione ha rispettato UI/UX esistenti. Rimangono attività extra (backend 2FA/backup codes reali, PostHog, E2E Detox) tracciate nel TODO.

---

## 10) Aggiornamento v2.0 (2025-11-04)

In questa versione sono stati completati miglioramenti funzionali e qualitativi che portano il modulo Account alla completezza (refactor grafico escluso):

- Route sottile rafforzata: COPY centralizzato, label/hint a11y e fallback di navigazione sicuro verso `/homepage/home` se non è possibile tornare indietro.
- Error handling: humanizzazione messaggi tramite chiavi i18n `errors.network/session/rateLimit/generic` e mapping nel modulo (`COPY`).
- TanStack React Query v5: utilizzo standardizzato per query/mutation; gestione errori nel `queryFn` con tracking; aggiunte mutation per `logout`, `changeEmail`, `changePassword`.
- Validazione e UX modali: Zod per email/password, stati pending, haptics e toast di feedback, miglioramenti a11y.
- Analytics: tracciamento non‑PII con namespace `Account.*` e propagazione codici errore.
- Alias TS/Babel: uniformati; sistemati gli stub ambientali di `@tanstack/react-query` includendo `useMutation` per evitare falsi errori dell’editor.
- Test: aggiornati/aggiunti test RTL per screen, modali ed app‑level route guard; suite verde.
- Flags: confermato kill‑switch a livello route e flag feature per backup codes.

Conseguenze: nessun breaking change rispetto all’API del modulo; maggiore robustezza, accessibilità e coerenza.

---

## 10) Storico versioni

| Data       | Autore        | Modifica                                                                                                              |
| ---------- | ------------- | --------------------------------------------------------------------------------------------------------------------- |
| 2025-10-19 | Team WinAlyze | Creazione documento ADR‑0005                                                                                          |
| 2025-11-04 | Team WinAlyze | Aggiornamento v2.0 (errore i18n humanized, alias, a11y/UX modali, route fallback, analytics, test, stubs React Query) |
