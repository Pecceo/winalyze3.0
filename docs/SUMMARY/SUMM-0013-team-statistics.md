# Refactor Summary — Team Statistics

**Stato:** Completato  
**Data:** 2025-10-22  
**Autore/i:** Team WinAlyze  
**Branch:** `refactor/team-overview`  
**PR:** TBD

---

## 1) Obiettivo

Portare la tab Statistiche del Team agli standard modulari: dati validati, caching con Query, heatmap leggibile e coerente col design.

---

## 2) Scope

**In scope:** modulo `src/modules/team/statistics` (components, hooks, services, utils), i18n, analytics, CI di modulo, wrapper tab in `app/team/components/TeamStatisticsTab.tsx`.

**Out of scope:** pulizie complete del legacy fuori dalla tab, e2e test.

---

## 3) Contesto e Problema

Heatmap pixelata e mapping coordinate errato (X su 0..50), scarsa leggibilità e mancanza di validazione robusta.

---

## 4) Approccio

- Zod su payload esterni e fallback sicuri.
- TanStack Query v5 con chiavi di modulo.
- Heatmap a isobande con `d3-contour`, palette attenuata.
- Fix mapping coordinate a 0..100 e overlay campo.

---

## 5) Cambiamenti principali

- Nuovo modulo `team/statistics` (components/hooks/services/utils).
- `getShotCoordinates` con validazione e logging/analytics.
- `Heatmap.tsx` con isobande (SVG Path) e soglie discrete.
- Correzione mapping coordinate e UI tokens (brightness).

---

## 6) Impatti

**Funzionali:** visualizzazione heatmap più chiara.  
**Tecnici:** +`d3-contour`, utilità aggiornate.  
**Performance:** invariata/buona per griglie moderate.  
**Team/Processo:** coerenza con altri moduli.

---

## 7) Rischi e Mitigazioni

- Dati “non tiri” in `ballcoordinates` — Mitigazione: eventuale filtro su `shottype`.
- Palette troppo intensa — Mitigazione: `colorBrightness` e soglie.

---

## 8) Dipendenze e Assunzioni

- Supabase disponibile; tabella `ballcoordinates`.
- Coordinate sorgente in range 0..100.

---

## 9) Verifica e Qualità

- Test unitari sui servizi; QA su Expo Go per resa visiva.
- Esito: OK dopo fix mapping e palette.

---

## 10) Criteri di Accettazione

- [x] Heatmap a bande lisce e leggibili.
- [x] Coordinate mappate correttamente (0..100).
- [x] Build/CI verdi.
- [x] Documentazione aggiornata.

---

## 11) Aree/Files toccati

- `src/modules/team/statistics/**`
- `app/team/components/TeamStatisticsTab.tsx`

---

## 12) Decisioni (mini‑ADR)

- Heatmap a isobande (SVG) vs dots/raster — scelta SVG isobande per qualità e semplicità.

---

## 13) Stato e Tracciamento

**Avanzamento:** 100%  
**Prossimi step:**

- [ ] Valutare filtro shottype per precisione.
