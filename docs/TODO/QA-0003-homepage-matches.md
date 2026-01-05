# QA — Homepage / Matches (EX‑M01)

Data: 2025‑11‑05
Ambiente: Expo Go (device reale o simulatore)

## Obiettivi

- Verificare corretta finestra "oggi" (in base al fuso del device) e conversione oraria locale.
- Validare caricamento, skeleton, pull‑to‑refresh, collapse leghe, navigazione + prefetch.

## Pre‑check

- Feature flag: `feature:homepage_matches:enabled` = true.
- Connessione Internet attiva; prova anche offline (modalità aereo) per cache last‑known.

## Scenari

1. Apertura tab Matches

   - Atteso: Skeleton, poi lista ordinata per lega e orario.
   - Footer: "Aggiornato alle HH:MM" (locale).
   - Dev only (se attivo): pannello info TZ/from/to visibile.

2. Timezone

   - Dato un kickoff UTC (es. 2025‑11‑09 17:00:00+00), il device in America/New_York deve mostrare 12:00 locali (gestione DST inclusa).

3. Pull‑to‑refresh

   - Trascina verso il basso: atteso refresh, nessun flicker su focus.

4. Collapse/Expand lega

   - Tocca header lega: sezione si collassa/espande. Verifica persistenza visiva nel ciclo di scroll.

5. Navigazione e prefetch

   - Tocca a metà (PressIn) una card: entra nel match detail; atteso caricamento più rapido grazie al prefetch.
   - FT/LIVE: statistiche complete; UPCOMING: analisi pre‑match.

6. Offline (last‑known)
   - Apri la tab online (per popolare cache), poi attiva modalità aereo e riapri.
   - Atteso: dati cache mostrati, niente error fatal; refresh mostra errore gestito.

## Note

- Eventi analytics già presenti: Opened, ToggleLeague, Navigate, Refresh/Retry.
- Profilazione grouping: log DEV `Homepage.Matches.Grouping { matches, leagues, ms }`.
