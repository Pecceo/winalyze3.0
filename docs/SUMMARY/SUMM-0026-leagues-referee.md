# Refactor Summary — Leagues/Referee

**Stato:** Completato  
**Data:** 2025-10-25  
**Autore/i:** Team WinAlyze  
**Branch:** `refactor/leagues-referee`  
**PR:** TBD

> Refactor della tab “Arbitri” estratta da `app/league/components/ArbitriTab.tsx` in un modulo dedicato coerente con il blueprint leagues.

---

## 1) Obiettivo

Allineare la feature Arbitri agli standard (Zod, TanStack Query, logger/analytics, tokens, kill‑switch) mantenendo UX e logica di sorting/medie.

---

## 2) Scope

In scope: modulo `src/modules/leagues/referee` con services/hooks/components/utils/constants, routing thin `app/league/[id]/referee`, tsconfig modulo e documentazione.

Out of scope: refactor del dettaglio arbitro (`/referee/[id]`), internazionalizzazione completa delle etichette legacy.

---

## 3) Cambiamenti principali

- Nuovo modulo con servizi Supabase tipizzati e validati (country della lega → arbitri per country, medie pesate).
- Hook `useReferees` con TanStack Query, sorting locale, stati loading/error/empty.
- Componenti presentazionali: `LeagueAveragesCard`, `RefereeTable`, `LoadingState`, `EmptyState`, `ErrorView`.
- Route thin `app/league/[id]/referee` e uso nel tab “Arbitri”; rimosso file legacy monolitico.
- Tokens di stile dedicati e tsconfig modulare.

---

## 4) Verifica e Qualità

- Typecheck/ lint locali sul modulo.
- Nessuna variazione UX intenzionale; logica di ordinamento/medie invariata.

---

## 5) Rischi e Mitigazioni

- Dati Supabase inconsistenti (join referee_statistics come array/obj) → gestito in adapter con fallback.
- Assenza country per la lega → errore gestito e messaggio utente.

---

## 6) Prossimi step

- TODO-0026: approfondire i18n completa e metriche analytics extra (locale/platform).
- Valutare FlashList se il numero di arbitri cresce.

---

## 7) Aree/Files toccati

- `src/modules/leagues/referee/**`
- `app/league/[id]/referee/index.tsx`
- `app/league/[id].tsx`
- `tsconfig.module-leagues-referee.json`
- `docs/ADR/ADR-0026-leagues-referee.md`
- `docs/TODO/TODO-0026-leagues-referee.md`
