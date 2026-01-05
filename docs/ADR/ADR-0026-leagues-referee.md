# ADR-0026 — Leagues Referee Architecture

**Stato:** Accettata  
**Data:** 2025-10-25  
**Autore/i:** Team WinAlyze  
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0026-leagues-referee.md`

> Decisione di estrarre la tab Arbitri dal legacy monolitico in `app/league/components/ArbitriTab.tsx` verso un modulo dedicato conforme al blueprint leagues.

---

## 1) Contesto

Il tab Arbitri era l’ultimo pezzo legacy rimasto in `app/` senza struttura modulare: fetch manuale con useEffect, stili inline, assenza di Zod, nessuna osservabilità, nessuna divisione in componenti riusabili. Inoltre il naming “officials” era già usato dal dominio match, creando ambiguità.

---

## 2) Decisione

- Creare il modulo `src/modules/leagues/referee` con sottocartelle components/hooks/services/constants/utils/types.
- Introdurre servizi Supabase con Zod e adapter resiliente al join `referee_statistics` (array/obj).
- Usare TanStack Query v5 per caching/refetch, con kill‑switch basato su flag esistente `leagues_officials`.
- Esporre `RefereeScreen` tramite barrel, route thin `app/league/[id]/referee`, e rimuovere il legacy `ArbitriTab`.
- Aggiungere tokens di stile dedicati e tsconfig modulare.

---

## 3) Motivazioni

- Coerenza architetturale con gli altri tab leagues già rifattorizzati.
- Migliore manutenibilità e testabilità (stati standardizzati, sorting isolato).
- Chiarezza di naming per evitare conflitti con il modulo match/upcoming/officials.
- Osservabilità: eventi analytics per fetch/sort e logging di errori.

---

## 4) Alternative considerate

| Alternativa                           | Pro                    | Contro                                              | Motivo esclusione                 |
| ------------------------------------- | ---------------------- | --------------------------------------------------- | --------------------------------- |
| Lasciare codice legacy in app/        | Zero file nuovi        | Debito tecnico, nessun tracking/validazione         | Non conforme a blueprint          |
| Refactor in-place mantenendo “officials” | Minimizza rename      | Ambiguità con modulo match officials                | Richiesto naming “referee”        |
| Unire a modulo league detail esistente | Fewer files            | Ridotta separazione responsabilità, meno riuso      | Pattern modulo dedicato preferito |

---

## 5) Impatti

- Codice: nuova struttura modulare, hook dedicato, componenti UI separati, tokens centralizzati.
- Processi: tsconfig modulare per lint/typecheck mirati; documentazione aggiornata (ADR/SUMMARY/TODO).
- UX: invariata; stati loading/error/empty uniformati rispetto agli altri tab.

---

## 6) Conseguenze a lungo termine

- Base per futuri miglioramenti (FlashList, metriche aggiuntive, i18n completa).
- Riduzione del rischio di regressioni grazie a API chiare e caching.

---

## 7) Stato di implementazione

| Fase            | Stato       | Note                                 |
| --------------- | ----------- | ------------------------------------ |
| Analisi         | ✅ Completa | Ultimo tab legacy nel dominio leagues |
| Implementazione | ✅ Completa | Modulo creato, route aggiornata      |
| Test            | ✅ Basici   | Typecheck, path lint, logica sorting |
| Rollout         | ✅ Pronto   | Dietro flag `leagues_officials`      |

---

## 8) Collegamenti

- Summary: `docs/SUMMARY/SUMM-0026-leagues-referee.md`
- TODO: `docs/TODO/TODO-0026-leagues-referee.md`

---

## 9) Note

- Il join `referee_statistics` è resiliente a shape array/oggetto.
- Naming “referee” usato in modulo e route; flag rimane `leagues_officials` per compatibilità.
