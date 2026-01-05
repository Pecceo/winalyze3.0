# ADR-0002 — Homepage Duels - Architecture

**Stato:** Accettata
**Data:** 2025-11-03
**Autore/i:** Team WinAlyze
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0002-homepage-compare-teams.md`

> Documento ADR per completare la decisione architetturale del refactor n. 2 (Compare Teams), focalizzato su enforcement qualità, feature flags e CI modulare. Complementare a `docs/ADR/ADR-0001-compare-teams-resolver-lazy.md` (resolver + lazy reuse dei componenti match).

---

## 1) Contesto

Il modulo "Compare Teams" è stato estratto dalla homepage con flussi unificati:

- stessa lega → risoluzione fixture e navigazione al match ufficiale
- cross-lega → confronto ad‑hoc senza fixtureId

Serviva completare:

- kill‑switch rapido per disattivare la feature
- enforcement qualità mirato (senza rompere legacy): lint strict, boundaries, type‑aware
- CI modulare (solo per il modulo) per avere PR verdi anche con debito legacy altrove

---

## 2) Decisione

Adottiamo nel modulo Compare Teams:

- Feature flags centralizzati (`src/core/flags`) con `isCompareEnabled()` e guard nella route `app/homepage/compare-teams/index.tsx`.
- Enforcement qualità mirato con override ESLint: regole React Native strict, `@typescript-eslint/no-explicit-any`, import/no-default-export; abilitato `parserOptions.project` per lint type‑aware nel solo modulo; boundaries (domain ↛ feature; shared ↛ feature/domain).
- CI modulare dedicata (`.github/workflows/ci-compare-teams.yml`) per typecheck, lint (no warnings) e test del solo modulo.

---

## 3) Motivazioni

- Ridurre il rischio operativo: kill‑switch attivabile immediatamente in emergenza.
- Garantire qualità incrementale: enforcement nel perimetro nuovo senza bloccare tutto il repo.
- Sblocco PR e feedback rapido: CI verde modulare mentre si pianifica il debito legacy.

---

## 4) Alternative considerate

| Alternativa                       | Pro             | Contro                     | Motivo esclusione                 |
| --------------------------------- | --------------- | -------------------------- | --------------------------------- |
| Nessun guard/flag                 | Semplicità      | Rischio produzione         | Necessario kill‑switch in Alpha   |
| Enforcement ESLint globale subito | Coerenza totale | Rumore e blocchi massivi   | Strategia incrementale più sicura |
| Solo env locale per toggle        | Zero tooling    | Non gestibile in remoto    | Serve flag remoto + fallback      |
| Riutilizzare CI globale           | Meno workflow   | PR rosse per debito legacy | CI modulare più efficace ora      |

---

## 5) Impatti

- Tecnici: aggiunta `src/core/flags`, override ESLint per il modulo, boundaries attivi; workflow CI nuovo.
- Organizzativi: code review più focalizzate; PR del modulo indipendenti dal legacy.
- Sul codice: rimozione default export nel modulo; header comments aggiunti; inline styles eliminati nel modulo.
- Processo/CI/QA: lint con no‑warnings; test unit in CI modulare.

---

## 6) Conseguenze a lungo termine

- Percorso per estendere enforcement agli altri moduli (pattern replicabile).
- Flags centralizzati diventano standard per feature a rischio.
- CI modulare coesiste con CI globale finché il debito non è risolto.

---

## 7) Stato di implementazione

| Fase                      | Stato        | Note                                                                                                                                                    |
| ------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Analisi                   | ✅ Completa  |                                                                                                                                                         |
| Implementazione           | ✅ Completa  | Flags, guard, ESLint override, boundaries, CI modulare                                                                                                  |
| Test                      | ✅ Completa  | 5 suite, 14 test verdi (modulo)                                                                                                                         |
| Rollout                   | ✅ In PR     | PR #4                                                                                                                                                   |
| Enhancements (2025-11-13) | ✅ Applicati | Timeout AbortController nel resolver; a11y griglie; centralizzazione danger/glass; commenti sezionali; rimozione any test; nota immutabilità query keys |

---

## 8) Collegamenti

- Refactor correlato (Summary): `docs/SUMMARY/SUMM-0002-homepage-duels.md`
- Extra TODO: `docs/TODO/TODO-0002-homepage-duels.md`

---

## 9) Revisione e note finali

Pattern approvato per feature Alpha: flags + enforcement locale + CI modulare. Da estendere progressivamente agli altri moduli.

---

## 10) Storico versioni

| Data       | Autore | Modifica                                                                                                     |
| ---------- | ------ | ------------------------------------------------------------------------------------------------------------ |
| 2025-11-03 | Team   | Creazione documento                                                                                          |
| 2025-11-13 | Team   | Aggiornamento post-refactor: timeout resolver, a11y griglie, tokens theme, typing test, sezione enhancements |
