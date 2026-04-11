# Refactor Summary — Player Synopsis (Panoramica)

**Stato:** Completato
**Data:** 2025-10-25
**Autore/i:** Engineering
**Branch:** `refactor/player-synopsis`
**PR:** TBD

---

## 1) Obiettivo

Portare la tab Panoramica del giocatore agli standard architetturali del progetto (modulo dedicato, Zod, TanStack Query, logger/analytics, i18n/tokens) senza alterare il comportamento esterno atteso.

---

## 2) Scope

**In scope:** modulo `src/modules/player/synopsis` (components, hooks, services, constants, types, utils), wiring della screen nella route, test e script modulo.

**Out of scope:** estrazione condivisi (shared) e i18n completo di tutte le stringhe (rimandati).

---

## 3) Contesto e Problema

Codice legacy accoppiato, assenza di validazioni runtime, UI statica per posizioni/metriche e scarsa tracciabilità.

---

## 4) Approccio

- Creazione modulo a slice con barrel e named exports.
- TanStack Query con `queryKeys.ts` e servizi validati Zod.
- Guard Zod nella Screen per i parametri route.
- Logger/analytics integrati; eventi chiave tracciati.
- UI: superpoteri con etichette umane; campo posizioni con pitch verticale, marker su slot tattici normalizzati, legenda.

---

## 5) Cambiamenti principali

- Riorganizzazione completa in `src/modules/player/synopsis/*`.
- Mapping etichette metriche per superpoteri (`constants/statLabels.ts`).
- Nuova card campo posizioni (`components/PositionRatingsField.tsx`) con orientazione verticale e mapping coerente `row:col`.
- Hook orchestratore (`hooks/usePlayerSynopsis.ts`).
- Test unitari per services, hook, componenti e screen.

---

## 6) Impatti

**Funzionali:** invariati (UI migliorata per chiarezza testi e campo posizioni).

**Tecnici:** maggiore manutenibilità; validazione e logging consistenti.

**Performance:** invariata; query con stale/gc time conservativi.

**Team/Processo:** allineamento a “bibbia” Refactor.md; script NPM modulo.

---

## 7) Rischi e Mitigazioni

- Rischio: label incomplete per nuove metriche — Mitigazione: fallback i18n + mappa estendibile.
- Rischio: stesso ruolo spezzato tra casa/trasferta o parser coordinate incoerente — Mitigazione: normalizzazione away e contratto `formation_field` allineato ai moduli formazioni.

---

## 8) Dipendenze e Assunzioni

- Supabase adapter presente e funzionante.
- QueryClient configurato in core.

---

## 9) Verifica e Qualità

- Test automatici modulo: OK.
- Test manuali su Expo Go: OK (verifica superpoteri e campo posizioni).
- Esito: OK.

---

## 10) Criteri di Accettazione

- [x] Comportamento esterno invariato/migliorato e documentato.
- [x] Build e verifiche verdi (modulo e repo — snapshot obsoleto fuori scope).
- [x] Documentazione aggiornata (ADR + Summary + TODO).

---

## 11) Aree/Files toccati

- `src/modules/player/synopsis/**`
- `app/player/[id].tsx` (deleghe — header/tabs legacy invariati)

---

## 12) Decisioni (mini‑ADR)

- Decisione: usare mappa etichette umane invece dei nomi colonne DB nei superpoteri — Motivo: UX — Alternative: mostrare raw; esclusa.
- Decisione: evidenziare posizione più giocata nel campo — Motivo: immediatezza informativa.

---

## 13) Prossimi step

- [ ] Documentare extra nel TODO (i18n completo, palette rating in constants, CI job modulare).

---

## 14) Link e Riferimenti

- ADR: `docs/ADR/ADR-0015-player-synopsis.md`
- Guida: `docs/Refactor.md`
