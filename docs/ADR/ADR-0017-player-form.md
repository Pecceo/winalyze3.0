# ADR-0017 — Player Form: shim, i18n e robustezza servizi

**Stato:** Accettata
**Data:** 2025-10-26
**Autore/i:** WinAlyze Refactor Team
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0017-player-form.md`

---

## 1) Contesto

Il modulo Player/Form presentava dipendenze legacy verso layer non unificati, assenza di chiavi i18n dedicate e tipizzazione/impostazione query non coerenti con i nuovi standard (Zod + TanStack Query + logger/analytics + shim Supabase unico).

---

## 2) Decisione

- Adottare lo shim Supabase centrale `src/core/supabase` per tutte le chiamate.
- Allineare il servizio a una signature esplicita: `getPlayerFormMatches({ playerId, teamId? })`.
- Validare i payload con Zod e restituire fallback sicuri (es. `[]`) in caso di errore.
- Integrare TanStack Query con chiavi locali al modulo e logging/analytics centralizzati.
- Centralizzare l’i18n via `src/core/i18n` e introdurre chiavi `player.form.*`.
- Aggiungere test unitari per servizio e hook.

---

## 3) Motivazioni

- Enforzare i confini architetturali `src/*` ↔ `app/*` tramite shim.
- Migliorare manutenibilità, testabilità e typing end‑to‑end.
- Uniformare logging, analytics e i18n.
- Ridurre errori run‑time con validazione Zod e fallback sicuri.

---

## 4) Alternative considerate

| Alternativa                    | Pro                   | Contro                                               | Motivo esclusione          |
| ------------------------------ | --------------------- | ---------------------------------------------------- | -------------------------- |
| Mantenere signature precedente | Nessun change API     | Incoerente con pattern oggetto; minore estendibilità | Allineamento standard repo |
| i18n locale al modulo          | Autonomia modulo      | Duplicazione e assenza fallback condivisi            | Centralizzazione richiesta |
| Usare vecchio client Supabase  | Zero tocchi chiamanti | Violazione confini src/app, mocking più complesso    | Rimosso per coerenza       |

---

## 5) Impatti

- Tecnici: tipizzazione più forte, validazione run‑time, mocking più semplice nei test.
- Organizzativi: standardizzazione pattern; riduzione attrito in review.
- Sul codice: refactor servizio/hook/screen e componenti; nuove chiavi i18n; test aggiunti.
- Processo / CI / QA: suite test verdi; nessun impatto negativo noto.

---

## 6) Conseguenze a lungo termine

- Onboarding più rapido grazie a pattern uniformi.
- Minori regressioni da payload esterni grazie a Zod.
- Facilità di estensione (es. nuovi filtri su form) senza breaking change.

---

## 7) Stato di implementazione

| Fase            | Stato            | Note              |
| --------------- | ---------------- | ----------------- |
| Analisi         | ✅ Completa      |                   |
| Implementazione | ✅ Completa      |                   |
| Test            | ✅ Completa      | 74/74 suite verdi |
| Rollout         | ☐ Da pianificare |                   |

---

## 8) Collegamenti

- Refactor correlato: `docs/SUMMARY/SUMM-0017-player-form.md`
- Extra TODO: `docs/TODO/TODO-0017-player-form.md`

---

## 9) Revisione e note finali

Il refactor allinea il modulo Player/Form agli standard stabiliti (shim, Zod, Query, logger/analytics, i18n) e rende l’area pronta per estensioni future.

---

## 10) Storico versioni

| Data       | Autore | Modifica            |
| ---------- | ------ | ------------------- |
| 2025-10-26 | Team   | Creazione documento |
