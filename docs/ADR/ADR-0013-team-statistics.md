# ADR-0013 — Modulo Team Statistics: Heatmap con isobande e validazione dati

**Stato:** Accettata  
**Data:** 2025-10-22  
**Autore/i:** Team WinAlyze  
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0013-team-statistics.md`

---

## 1) Contesto

La tab "Statistiche" del Team usava implementazioni legacy non coerenti con i pattern modulari recenti. La heatmap era pixelata e basata su quadratini sovrapposti, e le coordinate dei tiri venivano mappate in modo non corretto (X su 0..50 anziché 0..100), causando zone calde anomale (centrocampo). Serviva allineare il modulo a:

- Query + caching con TanStack Query v5
- Validazione runtime con Zod
- Logging/analytics centralizzati
- UI coerente, heatmap leggibile e statica (isobande)

---

## 2) Decisione

- Introdurre un nuovo modulo `src/modules/team/statistics` e sostituire il legacy wrapper con una screen sottile in `app/team/components/TeamStatisticsTab.tsx`.
- Generare la heatmap con isobande “classiche” usando `d3-contour` su una griglia normalizzata e colori attenuati.
- Correggere il mapping delle coordinate su range 0..100, con clamp e padding coerenti all’overlay del campo.
- Validare i payload (Supabase → tabella `ballcoordinates`) con Zod e fallback sicuro.

---

## 3) Motivazioni

- Migliorare leggibilità e UX della heatmap (niente effetto pixel/dots).
- Garantire robustezza su dati esterni tramite Zod.
- Allineare il data fetching al QueryClient centrale e agli standard di modulo.
- Telemetria coerente con gli altri moduli (eventi Team.Stats.\*).

---

## 4) Alternative considerate

| Alternativa             | Pro          | Contro                                 | Motivo esclusione        |
| ----------------------- | ------------ | -------------------------------------- | ------------------------ |
| Mantenere quadrati/dots | Semplice     | Resa poco piacevole                    | UX non soddisfacente     |
| Raster heatmap (canvas) | Molto smooth | Integrazione RN/Expo, dipendenze extra | SVG isobande sufficienti |
| Lasciare il legacy      | Zero effort  | Nessun fix su dati/UX                  | Non risolve i problemi   |

---

## 5) Impatti

- **Tecnici:** nuova dipendenza `d3-contour` (+ tipizzazioni). Utilità per KDE e mapping aggiornate.
- **Organizzativi:** nessuno rilevante.
- **Sul codice:** nuovo modulo, wrapper thin in app/, rimozione comportamenti legacy.
- **Sul processo / CI / QA:** CI di modulo, QA visuale su Expo Go.

---

## 6) Conseguenze a lungo termine

- Heatmap più mantenibile ed estendibile (soglie, palette, opacità).
- Possibilità di filtri futuri (es.: `shottype`) senza toccare il rendering.
- Dipendenza da `d3-contour` accettata per qualità grafica.

---

## 7) Stato di implementazione

| Fase            | Stato       | Note                                         |
| --------------- | ----------- | -------------------------------------------- |
| Analisi         | ✅ Completa |                                              |
| Implementazione | ✅ Completa | Heatmap con isobande e fix mapping 0..100    |
| Test            | ✅ Parziale | Unit su services; da estendere utils heatmap |
| Rollout         | ✅ In corso | Nuova tab abilitata di default               |

---

## 8) Collegamenti

- **Refactor correlato:** `docs/SUMMARY/SUMM-0013-team-statistics.md`
- **Issue / Ticket:** TBD
- **PR:** TBD
- **Documentazione/Note:** `src/modules/team/statistics/*`

---

## 9) Revisione e note finali

Confermata la correzione della scala coordinate (0..100). La resa a bande soddisfa UX; palette attenuata con `colorBrightness`.

---

## 10) Storico versioni

| Data       | Autore | Modifica            |
| ---------- | ------ | ------------------- |
| 2025-10-22 | Team   | Creazione documento |
