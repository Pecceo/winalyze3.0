# ADR-0000 — <Titolo Decisione>

**Stato:** <Proposta / Accettata / Rifiutata / Superata>
**Data:** YYYY-MM-DD
**Autore/i:** <Nome o Team>
**Relazione con Refactor:** `docs/REF-00XX-<modulo>.md` (opzionale)

> Questo file segue il formato ADR (Architecture Decision Record) standard. Serve per documentare decisioni tecniche o architetturali prese nel progetto, con motivazioni, alternative e impatti.

---

## 1) Contesto

Descrivi brevemente la situazione o il problema che ha portato alla necessità di prendere una decisione.
Esempio: _“Il modulo di autenticazione basato su Clerk non soddisfa i nuovi requisiti di integrazione con Supabase.”_

---

## 2) Decisione

Spiega in modo chiaro e sintetico la decisione presa.
Esempio: _“Sostituire Clerk con Supabase Auth come provider principale.”_

---

## 3) Motivazioni

Elenca i motivi che hanno portato a questa scelta.

- <Motivazione 1>
- <Motivazione 2>
- <Motivazione 3>

---

## 4) Alternative considerate

Documenta brevemente le opzioni valutate ma non scelte, e il motivo.

| Alternativa | Pro | Contro | Motivo esclusione |
| ----------- | --- | ------ | ----------------- |
| <Opzione A> | ... | ...    | ...               |
| <Opzione B> | ... | ...    | ...               |

---

## 5) Impatti

Descrivi gli effetti della decisione, positivi e negativi.

- **Tecnici:** <descrizione>
- **Organizzativi:** <descrizione>
- **Sul codice:** <descrizione>
- **Sul processo / CI / QA:** <descrizione>

---

## 6) Conseguenze a lungo termine

Elenca implicazioni future, manutenzione, possibili lock‑in o opportunità future.

- <Conseguenza 1>
- <Conseguenza 2>

---

## 7) Stato di implementazione

| Fase            | Stato            | Note |
| --------------- | ---------------- | ---- |
| Analisi         | ✅ Completa      |      |
| Implementazione | ☐ In corso       |      |
| Test            | ☐ Da fare        |      |
| Rollout         | ☐ Da pianificare |      |

---

## 8) Collegamenti

- **Refactor correlato:** `docs/REF-00XX-<modulo>.md`
- **Extra TODO:** `docs/REF-00XX-<modulo>-todo.md`
- **Issue / Ticket:** <link o ID>
- **Documentazione / Wiki:** <link>

---

## 9) Revisione e note finali

Spazio per commenti, retrospettiva o aggiornamenti futuri su questa decisione.

> Se una decisione viene superata, aggiorna lo stato a **“Superata”** e linka la nuova ADR sostitutiva.

---

## 10) Storico versioni

| Data       | Autore | Modifica                  |
| ---------- | ------ | ------------------------- |
| YYYY-MM-DD | <Nome> | Creazione documento       |
| YYYY-MM-DD | <Nome> | Revisione / Aggiornamento |

---

**Percorso file consigliato:**
`docs/ADR/ADR-00XX-<titolo-sintetico>.md`
