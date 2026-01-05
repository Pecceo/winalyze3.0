# ADR-00XX — Centralizzare Supabase Client in src/core/supabase

**Stato:** Accettata
**Data:** 2025-10-23
**Autore/i:** Engineering
**Relazione con Refactor:** `docs/SUMMARY/SUMM-00XX-post-modules-refactor-pass.md`

> Documenta la decisione di spostare il client Supabase da `app/lib/supabase` a un adapter centralizzato sotto `src/core/supabase`, con approccio incrementale e rimozione degli shim legacy a migrazione completata.

---

## 1) Contesto

In origine diversi servizi facevano riferimento a `@/app/lib/supabase`, che risiede nell'albero `app/` destinato ai soli route/screen. Questo violava i confini desiderati (src/_ non deve importare da app/_) e rendeva difficile testare/mantenere. È emersa la necessità di centralizzare il client sotto `src/core/supabase` e standardizzare logging ed error handling.

---

## 2) Decisione

- Introdurre un adapter unico: `src/core/supabase` con `getSupabaseClient()` (singleton lazy).
- Migrare i moduli refactorati ad usare il client core; rimuovere gli shim legacy a migrazione completata.

---

## 3) Motivazioni

- Separazione dei confini: `src/` non dipende da `app/`.
- Testabilità: centralizzare mocking e configurazione.
- Coerenza: logging/error handling uniforme e tipizzazione opzionale tramite tipi generati.
- Migrazione sicura: nessun big‑bang, riduce il rischio di regressioni.

---

## 4) Alternative considerate

| Alternativa               | Pro                           | Contro                                 | Motivo esclusione                |
| ------------------------- | ----------------------------- | -------------------------------------- | -------------------------------- |
| Big‑bang (spostare tutto) | Pulizia immediata             | Alto rischio regressioni, PR enorme    | Troppo rischioso in Alpha        |
| Status quo                | Zero sforzo ora               | Debito tecnico, confini violati        | Non sostenibile                  |
| Wrapper per modulo        | Isolamento per singolo modulo | Duplicazione, inconsistenza tra moduli | Preferito adapter core condiviso |

---

## 5) Impatti

- **Tecnici:** nuova cartella `src/core/supabase`; rimozione shim legacy; aggiornamento import completato.
- **Organizzativi:** pianificazione per moduli a lotti; coordinamento con QA.
- **Sul codice:** rimozione completata degli import da `@/app/lib/supabase` in favore di `@/core/supabase`.
- **Sul processo / CI / QA:** possibili aggiustamenti dei mock test; enforcement ESLint dei confini a fine migrazione.

---

## 6) Conseguenze a lungo termine

- Miglior manutenibilità e chiarezza dei layer.
- Facilita integrazione futura con Supabase Auth e persistenza sessione.
- Possibile lock‑in minore grazie a un punto unico di adattamento.

---

## 7) Stato di implementazione

| Fase            | Stato            | Note                             |
| --------------- | ---------------- | -------------------------------- |
| Analisi         | ✅ Completa      | Documento corrente               |
| Implementazione | ✅ Completa      | Client core unico                |
| Test            | ☐ Da verificare  | Mock centralizzati               |
| Rollout         | ✅ Completo      | Shim rimossi                     |

---

## 8) Collegamenti

- **Refactor correlato:** `docs/SUMMARY/SUMM-00XX-post-modules-refactor-pass.md`
- **Extra TODO:** `docs/TODO/TODO-00XX-post-modules-cleanup.md`

---

## 9) Revisione e note finali

Decisione applicabile senza bloccare i refactor in corso dei moduli; migrazione verrà tracciata a pacchetti.

---

## 10) Storico versioni

| Data       | Autore      | Modifica            |
| ---------- | ----------- | ------------------- |
| 2025-10-23 | Engineering | Creazione documento |

---

**Percorso file consigliato:** `docs/ADR/ADR-00XX-supabase-client-core-adapter.md`
