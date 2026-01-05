# Refactor Summary — Match Pre‑Match Combined Formations

**Stato:** Completato  
**Data:** 2025-11-03  
**Autore/i:** Team WinAlyze  
**Branch:** `refactor/match-prematch-combined-formations`  
**PR:** TBD

---

## 1) Obiettivo

Riprodurre esattamente il comportamento/UI del legacy “CombinedFormationsTab” (pre‑match) adottando le nuove regole ingegneristiche (feature flags, analytics, Zod, TanStack Query, i18n, tests) e portando la logica/UI nel nuovo modulo `src/`.

## 2) Scope

In scope:

- Modulo: `src/modules/match/upcoming/combined-formations` (Field, ControlCard, PredictionsList, hooks/utils/services)
- Parità visuale/funzionale: campo misto, vicini avversari, card statistiche/pronostici
- Lint verde, stili in StyleSheet, token locali, i18n dei testi

Out of scope:

- Centralizzazione dei token locali in `core/theme/tokens`
- E2E Detox e fine‑tuning a11y

## 3) Contesto e Problema

Il primo porting non rispettava pienamente la UX legacy (posizionamento, vicini, card). Serviva riallineare logica e UI, mantenendo però i nuovi standard di architettura e qualità del progetto.

## 4) Approccio

- Geometria normalizzata e “campo misto” (coordinate condivise; away con offset Y)
- Nearby su avversari (GK esclusi), soglia normalizzata unica
- Card statistiche e pronostici scenario‑based, opponent‑aware
- Estrazione stili in StyleSheet e token locali; testi via i18n
- Feature flag + analytics evento di apertura

## 5) Cambiamenti principali

- `components/Field.tsx`: campo con markings, posizionamento assoluto, highlight selezionato/vicini
- `components/ControlCard.tsx`: segmented metrica, toggle x90, card giocatore, lista vicini
- `components/PredictionsList.tsx`: card con header e lista puntata
- `utils/geometry.ts`: coordinate miste + vicini normalized
- `utils/stats.ts`: opponent‑aware resolver
- `utils/predictions.ts`: scenari con soglie e dedup
- `hooks/useCombinedFormations.ts`: orchestrazione, getters e soglia 0.27
- `screen/CombinedFormationsScreen.tsx`: wiring, hint sopra campo, feature flag, analytics

## 6) Impatti

Funzionali: Parità col legacy, UX preservata.  
Tecnici: Modulo tipizzato e testabile, lint verde, base per tokens globali.  
Performance: Invariata; potenziale caching/ memo da valutare.

## 7) Rischi e Mitigazioni

- Rischio: differenze sottili di layout su device piccoli — Mitigazione: test manuali + snapshot UI.
- Rischio: chiavi i18n mancanti — Mitigazione: fallback + task di consolidamento.

## 8) Dipendenze e Assunzioni

- Dipendenze: i18n, TanStack Query, Supabase, feature flags/analytics wrapper
- Assunzioni: dati match coerenti (home/away, ruoli), coordinate normalizzate disponibili

## 9) Verifica e Qualità

- Test di modulo verdi; lint max‑warnings=0; typecheck OK
- QA manuale su Expo Go per posizionamento/nearby/UI card

**Esito:** OK

## 10) Criteri di Accettazione

- [x] Comportamento esterno invariato (parità legacy)
- [x] Build e verifiche verdi (lint/type/tests)
- [x] Documentazione aggiornata (ADR + Summary + TODO)

## 11) Piano di Rilascio

- Strategia: dietro feature flag, abilitarlo gradualmente
- Backout: kill‑switch del flag

## 12) Aree/Files toccati

- `src/modules/match/upcoming/combined-formations/components/*`
- `src/modules/match/upcoming/combined-formations/hooks/*`
- `src/modules/match/upcoming/combined-formations/utils/*`
- `src/modules/match/upcoming/combined-formations/screen/*`

## 13) Decisioni (mini‑ADR)

- Manteniamo “campo misto” con offset Y per away — Motivo: parità visiva
- Nearby solo avversari, GK esclusi — Motivo: parità legacy e utilità analitica
- Token locali per ora — Motivo: sblocco rapido del lint; migrazione a tokens globali pianificata

## 14) Stato e Tracciamento

**Avanzamento:** 100%  
**Blocchi:** nessuno  
**Prossimi step:**

- [ ] Migrare token locali a `core/theme/tokens`
- [ ] Aggiungere E2E per selezione/nearby/pronostici

## 15) Link e Riferimenti

- ADR: `docs/ADR/ADR-0025-match-prematch-combined-formations.md`
- TODO: `docs/TODO/TODO-0025-match-prematch-combined-formations.md`
- Refactor base: `docs/Refactor.md`

## 16) Changelog sintetico

- 2025‑11‑03 — Creazione e completamento refactor 0025
