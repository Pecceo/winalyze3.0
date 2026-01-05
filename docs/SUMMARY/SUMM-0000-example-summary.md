# Refactor Summary — <Nome Modulo / Area>

**Stato:** <Completato / In corso / Pianificato>
**Data:** YYYY-MM-DD
**Autore/i:** <Nome o Team>
**Branch:** `refactor/<nome-modulo>`
**PR:** <URL o “TBD”>

> Nota: questo è un **template generico**. Mantieni solo le sezioni utili e rimuovi il resto. Non dà per scontato strumenti o pattern specifici.

---

## 1) Obiettivo

Breve descrizione del _perché_ del refactor e del valore atteso.
Esempio: _“Ridurre la complessità del modulo <X> e migliorare la manutenibilità, senza cambiare il comportamento esterno.”_

---

## 2) Scope

**In scope:** elementi inclusi nel lavoro (es.: parti del codice, processi, documenti).
**Out of scope (opzionale):** ciò che intenzionalmente non è stato toccato.

---

## 3) Contesto e Problema

Contesto sintetico e problemi rilevati prima del refactor (tecnici, organizzativi, UX, performance, ecc.).

---

## 4) Approccio

Descrizione ad alto livello dell’approccio seguito.

- <Passo/criterio 1>
- <Passo/criterio 2>
- <Passo/criterio 3>

> Evita dettagli tecnologici non necessari. Concentrati sul _come_ e _perché_.

---

## 5) Cambiamenti principali

Elenco sintetico dei cambiamenti realizzati, senza presupporre tecnologie specifiche.

- <Riorganizzazione file/cartelle>
- <Rinomina o separazione di responsabilità>
- <Rimozione codice morto o duplicato>
- <Introduzione di interfacce/contratti più chiari>
- <Aggiornamento documentazione/processi>

---

## 6) Impatti

**Funzionali:** <nessun impatto / cambiamenti visibili / compatibili>
**Tecnici:** <manutenibilità, complessità, dimensione del codice, ecc.>
**Performance (opzionale):** <migliora/peggiora/invariata + note>
**Sicurezza/Compliance (opzionale):** <note>
**Team/Processo (opzionale):** <cosa cambia nel modo di lavorare>

---

## 7) Rischi e Mitigazioni

- **Rischio:** <descrizione> — **Mitigazione:** <azione/controllo>
- **Rischio:** <descrizione> — **Mitigazione:** <azione/controllo>

---

## 8) Dipendenze e Assunzioni

- **Dipendenze:** <servizi, librerie, moduli, ambienti, processi>
- **Assunzioni:** <ipotesi su dati, tempi, disponibilità, ecc.>

---

## 9) Verifica e Qualità

Definisci _come_ è stato verificato il refactor (scegli solo ciò che serve):

- <Revisione del codice>
- <Test manuali su casi principali>
- <Test automatici: unit/integration/e2e> (opz.)
- <Validazioni su ambienti di staging/pre‑prod> (opz.)
- **Esito:** <OK / issue note>

---

## 10) Criteri di Accettazione

Elenco di condizioni misurabili per considerare il refactor “accettato”.

- [ ] <Comportamento esterno invariato / cambiamenti documentati>
- [ ] <Build e verifiche verdi>
- [ ] <Documentazione aggiornata>
- [ ] <Eventuali migrazioni completate>

---

## 11) Piano di Rilascio (opzionale)

- **Strategia:** <big‑bang / graduale / dietro flag / canary>
- **Passi principali:** <step 1, step 2, rollback test, comunicazioni>
- **Backout plan:** <come tornare indietro in sicurezza>

---

## 12) Aree/Files toccati

Elenco sintetico ad alto livello (pattern, cartelle o file principali).

- `<path/…>`
- `<path/…>`

---

## 13) Decisioni (mini‑ADR)

Decisioni rilevanti prese durante il refactor (tecniche o di processo).
Formato libero, breve e assertivo.

- **Decisione:** <testo> — **Motivo:** <perché> — **Alternative considerate:** <se utile>

---

## 14) Stato e Tracciamento

**Avanzamento:** <% o breve descrizione>
**Blocchi (opzionale):** <issue, dipendenze non risolte>
**Prossimi step:**

- [ ] <Step 1>
- [ ] <Step 2>

---

## 15) Link e Riferimenti

- **Ticket/Issue:** <URL/ID>
- **PR/Commit principali:** <URL>
- **Documentazione/ADR:** <URL>

---

## 16) Changelog sintetico

- YYYY‑MM‑DD — <cambiamento/nota>
- YYYY‑MM‑DD — <cambiamento/nota>

---

## 17) Appendice (opzionale)

Note aggiuntive, diagrammi, esempi, snippet, metriche, immagini. Mantenerla breve e puntuale.
