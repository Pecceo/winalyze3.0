# Refactor Summary — Homepage/Home

Stato: Completato  
Data: 2025-10-20  
Autore/i: Team WinAlyze  
Branch: `refactor/homepage-home`  
PR: TBD

Nota storica: questo summary derivava da "Homepage/Leagues" (cartella `src/modules/homepage/leagues`). Dal 2025-11-11 il modulo vive in `src/modules/homepage/home` e la tab è rinominata a "Home" mantenendo identico perimetro funzionale.

---

## 1) Obiettivo

Portare la tab Home sotto un modulo dedicato con struttura pulita (components/hooks/services), data‑layer validato con Zod e fetching via TanStack Query; introdurre una lista condivisa performante con fallback sicuro; standardizzare logging/analytics/i18n e rendere i test del modulo stabili e isolati.

---

## 2) Scope

**In scope:**

- Modulo `src/modules/homepage/home/**` (screens/components/hooks/services/constants/types)
- Lista condivisa `src/shared/list/VirtualList.tsx`
- Aggiornamenti test setup e script Jest/CI per il modulo
- Eventi analytics per la tab Home

**Out of scope:**

- Redesign UI
- Regole boundaries globali repo‑wide (tracciate come TODO)

---

## 3) Contesto e Problema

La tab (ex Leagues) aveva logica accoppiata agli screen e fetch non validato; i test risultavano fragili (snapshot e dipendenze RN/Expo reali). Serviva un modulo isolato, validazione runtime e una lista performante senza introdurre hard dependency su FlashList.

---

## 4) Approccio

- Estrarre la tab in modulo dedicato con named exports e barrel.
- Validare payload esterni con Zod; adapter/normalizzazione prima dell’uso.
- Usare TanStack Query con queryKeys per fetching e caching.
- Introdurre `VirtualList` condivisa (FlashList se presente, FlatList fallback).
- Standardizzare logging/analytics/i18n.
- Stabilizzare i test e limitarli al perimetro del modulo.

---

## 5) Cambiamenti principali

- Struttura modulo: `src/modules/homepage/home/**` (components, hooks, services, constants, types).
- Service `getLeagues`: normalizzazione + Zod; su errore/invalidi → `[]` + log.
- Hook `useLeagues`: TanStack Query + logging tempi/esiti.
- Componenti: `LeagueCard`, `OptimizedHomeGrid` (usa VirtualList), `SearchBar` (analytics + i18n), `EmptyState`, `ErrorView`.
- Lista condivisa: `src/shared/list/VirtualList.tsx` (FlashList dinamico + fallback FlatList).
- Analytics: eventi namespaced per Search e Navigate Compare.
- Test: nuovi/aggiornati per service, hook, componenti; mock `expo-image` via jest.setup; rimozione snapshot fragili.
- Script: `test:homepage-home` e ignore mock duplicati in Jest.

---

## 6) Impatti

Funzionali: invariati.
Tecnici: maggiore manutenibilità, separazione responsabilità, validazione runtime, log e analytics coerenti.
Performance: migliori liste grazie a VirtualList; nessun peggioramento noto.
Sicurezza/Compliance: nessun dato sensibile; logging con masking già previsto.

---

## 7) Rischi e Mitigazioni

- RN/Expo typings e dipendenze: mitigato con require runtime e mock in test.
- Optional dependency FlashList: fallback FlatList garantito.
- Test fragili/snapshot: sostituiti con assert deterministici.

---

## 8) Dipendenze e Assunzioni

- Supabase (data only client), TanStack Query, Zod, expo‑image.
- Assunzione: alias `@/` punta a `src/` e jest setup caricato.

---

## 9) Verifica e Qualità

- Unit/UI tests modulo: verdi.
- Typecheck/lint modulo: verdi.
- PR review: da completare in branch dedicato.
  Esito: OK

---

## 10) Criteri di Accettazione

- [x] Comportamento esterno invariato.
- [x] Build/verifiche verdi per il modulo.
- [x] Documentazione aggiornata (SUMMARY, ADR, TODO).

---

## 11) Piano di Rilascio

Strategia: graduale via branch refactor/\* e CI modulare.
Backout: ripristino modulo precedente (non necessario — nessuna breaking change esterna).

---

## 12) Aree/Files toccati

- `app/homepage/index.tsx` (thin route adattata)
- `src/modules/homepage/home/**`
- `src/shared/list/VirtualList.tsx`
- `src/core/analytics/index.ts`
- `jest.setup.ts`, `package.json` (script jest)

---

## 13) Decisioni (mini‑ADR)

- VirtualList condivisa con fallback → evita hard dependency su FlashList.
- Validazione Zod + [] on error → nessun dato non valido nel domain.
- Test deterministici (no snapshot) per liste.

---

## 14) Stato e Tracciamento

Avanzamento: 100%
Prossimi step:

- [ ] Boundaries repo‑wide (vedi TODO)
- [ ] Passata i18n/token finale (vedi TODO)

---

## 15) Link e Riferimenti

- ADR: `docs/ADR/ADR-0001-homepage-home.md`
- TODO: `docs/TODO/TODO-0001-homepage-home.md`

---

## 16) Changelog sintetico

- 2025‑10‑20 — Refactor completato modulo (originariamente Homepage/Leagues).
- 2025‑11‑11 — Rinominato in Homepage/Home.
