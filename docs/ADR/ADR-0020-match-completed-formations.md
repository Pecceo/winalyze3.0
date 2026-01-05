# ADR-0020 — Match Completed Formations

**Stato:** Accettata
**Data:** 2025-11-01
**Autore/i:** WinAlyze Team
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0020-match-completed-formations.md`

---

## 1) Contesto

Il modulo `src/modules/match/completed/formations` era stato introdotto nella prima ondata di refactor ma presentava deviazioni rispetto all'handbook aggiornato:

- Schemi Zod con esportazioni duplicate e commenti incompleti.
- `useMatchFormations` mischiava fetch, side-effect e trasformazioni direttamente nel render, senza log dedicati per dati mancanti.
- Screen e utilità avevano hook memoizzati dopo early return, commenti parziali e stringhe fallback inline.
- Mancava un monitoraggio chiaro sugli stati di errore/successo e non c'era segnalazione delle formazioni mancanti nel dato.

Prima di ripristinare la severità completa di ESLint/type-aware, questi punti dovevano essere allineati.

---

## 2) Decisione

- Uniformare gli schemi Zod (`schemas.ts`) aggiungendo intestazioni complete, alias `Infer` locale e rendendo opzionale/nullable `formation_field` in base alle risposte Supabase reali.
- Rifattorizzare `useMatchFormations` separando i side-effect (tracking/log) in `useEffect`, tipizzando le query TanStack e loggando i record privi di coordinate con `logger.warn`.
- Aggiornare `MatchFormationsTabScreen` spostando memo/calcoli prima degli early return e documentando ogni blocco secondo il template.
- Consolidare le utilità (`formation.ts`) mantenendo funzioni pure e garantendo ordinamenti coerenti per home/away (flip lato away).
- Eseguire lint/typecheck/test mirati sul modulo per certificare l’allineamento.

La migrazione dei token UI locali verso un tema centralizzato viene esplicitamente rimandata al refactor grafico dell’app.

---

## 3) Motivazioni

- **Conformità:** rispecchiare le regole sul commenting e sugli alias di import.
- **Osservabilità:** avere logging e tracking affidabili (missing coordinates, errori fetch, rendered event) per diagnosticare problemi dati.
- **Affidabilità:** permettere ai consumatori di gestire lineup parziali senza crash, mantenendo fallback controllati.
- **Preparazione:** posizionare il modulo per il ripristino delle regole ESLint a livello `error`.

---

## 4) Alternative considerate

| Alternativa                                      | Pro                   | Contro                                           | Motivo esclusione                     |
| ------------------------------------------------ | --------------------- | ------------------------------------------------ | ------------------------------------- |
| Lasciare il modulo com’era                       | Zero effort           | Documentazione incoerente, rischio lint futuro   | Non conforme all’handbook             |
| Spostare subito i token UI nel tema globale      | Allineamento completo | Richiede refactor grafico anticipato, alto churn | Rinviato al progetto grafico dedicato |
| Limitarsi a commenti/doc senza toccare il codice | Rapido                | Non risolve log, side-effect e fallback          | Insufficiente                         |

---

## 5) Impatti

- **Tecnici:** nessuna API nuova; migliorati logging, inferenze e fallback.
- **Organizzativi:** documentazione ADR/SUMMARY/TODO aggiornata per il refactor #20.
- **Sul codice:** modifiche a hook, screen, utils, schemi; nessun nuovo pacchetto.
- **Processo / CI / QA:** lint (`npm exec -- eslint "src/modules/match/completed/formations/**/*" --max-warnings=0`) e test mirati (`npm test -- --ci --runInBand --detectOpenHandles --testPathPattern=src/modules/match/completed/formations`) rieseguiti con esito positivo (rumore console ereditato registrato nei rischi).

---

## 6) Conseguenze a lungo termine

- Modulo pronto per l’attivazione del lint type-aware e per la centralizzazione dei token.
- Logging puntuale dei dati mancanti facilita la bonifica dei dataset Supabase.
- Documento TODO dedicato mantiene visibile la dipendenza dal prossimo refactor grafico.

---

## 7) Stato di implementazione

| Fase            | Stato       | Note                                                            |
| --------------- | ----------- | --------------------------------------------------------------- |
| Analisi         | ✅ Completa | Confronto contro `docs/Refactor.md` e audit dei file del modulo |
| Implementazione | ✅ Completa | Hook, screen, utils, schemas ripuliti                           |
| Test            | ✅ Completa | Comandi sopra; warning `act(...)`/logger noti e tracciati       |
| Rollout         | ✅ Pronta   | Nessun flag nuovo; modulo già in produzione                     |

---

## 8) Collegamenti

- **Summary:** `docs/SUMMARY/SUMM-0020-match-completed-formations.md`
- **TODO:** `docs/TODO/TODO-0020-match-completed-formations.md`
- **Refactor precedente collegato:** `docs/ADR/ADR-0018-match-completed-events.md`
- **Issue / Ticket:** TBD

---

## 9) Revisione e note finali

Refactor #20 conferma il modulo come conforme allo stile WinAlyze senza introdurre cambi di UX. La migrazione dei token resterà sotto osservazione appena il tema centralizzato sarà pronto.

---

## 10) Storico versioni

| Data       | Autore        | Modifica            |
| ---------- | ------------- | ------------------- |
| 2025-11-01 | WinAlyze Team | Creazione documento |

---

**Percorso file consigliato:**
`docs/ADR/ADR-0020-match-completed-formations.md`
