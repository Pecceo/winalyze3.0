# TODO-0026 — Leagues Referee

**Stato:** Aperto  
**Data:** 2025-10-25  
**Autore/i:** Team WinAlyze  
**Riferimento:** `docs/SUMMARY/SUMM-0026-leagues-referee.md`

## Contesto

La tab Arbitri è stata estratta in `src/modules/leagues/referee` con servizi Zod e hook TanStack Query. Restano alcune ottimizzazioni opzionali.

## Azioni proposte

- [x] Integrare bundle i18n dedicato per le etichette del modulo (ora fallback hard-coded).
- [x] Aggiungere test unit/UI (sort, medie, render empty/error) per aumentare la copertura.
- [ ] Valutare uso di FlashList/VirtualList se il numero di arbitri per country cresce.
- [ ] Ampliare analytics (locale/platform, tasso di tap su righe) e tracing errori supabase.
- [ ] Considerare prefetch del dettaglio arbitro `/referee/[id]` se disponibile.
