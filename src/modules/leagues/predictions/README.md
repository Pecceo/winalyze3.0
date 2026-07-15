# Leagues · Predictions (Pronostici) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/leagues/predictions`
**Scopo:** "il modello allo scoperto" — mostra i **pronostici statistici del modello** per la giornata di una lega, con **probabilità** e **motivazione** per ogni pick, e un **track-record verificabile** (esiti ✓/✕/— sulle partite concluse). **Nessuna quota, solo modello.**

**Posizionamento (vs WinAI).** Prodotti distinti:

|              | **Pronostici** (questa tab)                                        | **WinAI** (homepage)                         |
| ------------ | ------------------------------------------------------------------ | -------------------------------------------- |
| Lavoro       | trasparenza: cosa prevede il modello per questa giornata, e perché | valore: dove conviene scommettere + bankroll |
| Quote/valore | **no** (solo probabilità + confidence del modello)                 | sì (modello vs quote → edge/EV)              |
| Track record | **sì** (esiti verificati, hit-rate)                                | storico bankroll                             |
| Accesso      | tab lega (free)                                                    | a pagamento (futuro)                         |

Pronostici è la **prova pubblica e gratuita** che il modello funziona → funnel verso WinAI, e l'ancora naturale per la futura chat AI sulle partite.

## 2) Architettura

### Engine (intatto)

- `services/engine.ts` — motore puro: da "pack" statistici (team/player/referee/match) genera prediction cards su **40+ mercati** con probabilità via Poisson / Negativa-Binomiale / Beta-Binomiale, blend prior+recent, fattore arbitro, confidence.
- `services/marketRegistry.ts` — registro tipizzato dei mercati (linee, target prob, tolleranze).
- `services/selector.ts` — selezione quality-first (dedup, anti-contraddizione, diversificazione, cap per scope).
- `services/calibration.ts` + `calibratorStore.ts` — calibrazione delle probabilità.
- `services/queries.settlement.ts` — risoluzione esito (win/loss/void, push-aware) sulle partite concluse.

### Track-record del modello (nuovo)

- `services/modelScore.ts` — `aggregateModelScore(cards)` → `{ win, loss, void, decided, settled, hitRate }` (hit-rate = win / decisi, esclude i void).
- `hooks/useModelScore.ts` — aggrega gli esiti settled dalle prediction cards **già in cache** per la lega (giornata corrente prefetchata + giornate visitate in sessione), reattivo agli update della cache; scoping per lega tramite `leagueId` nella query key.

### UI

- `screens/PredictionsScreen.tsx` — toolbar giornata (prev/next + dropdown), **ModelScoreboard** in cima (solo se ci sono esiti verificati), FlatList di match card.
- `components/ModelScoreboard.tsx` — anello hit-rate (verde/ambra/rosso) + pill ✓/✕/— + "nessuna quota, solo modello".
- `components/PredictionMatchCard.tsx` — partita (loghi/risultato/ora) + riassunto esiti colorato + toggle pronostici.
- `components/PredictionItem.tsx` — singolo pronostico: dot esito + titolo + **probabilità %** (ora esposta) + motivazione espandibile.

## 3) Flusso dati

```
useLeaguePredictions → giornate + fixtures (riusa gli hook matchday)
→ (lazy, per fixture) useFixturePredictions → getFixturePredictionCards → engine + settlement
→ cache TanStack (key: leagues/predictions/fixture/<leagueId>/<fixtureId>/<status>)
→ useModelScore aggrega gli esiti settled dalla cache della lega
→ ModelScoreboard (rendimento) + PredictionMatchCard/PredictionItem (probabilità + motivo + esito)
```

## 4) Convenzioni & comandi

- Colori solo da `useAppTheme`; l'engine e la calibrazione non sono toccati dal redesign.
- `npm run module:lint | typecheck | test | verify -- leagues-predictions`.

### File map (essenziale)

| File                                   | Ruolo                                        |
| -------------------------------------- | -------------------------------------------- |
| `./screens/PredictionsScreen.tsx`      | Toolbar + scoreboard + lista partite         |
| `./components/ModelScoreboard.tsx`     | Rendimento del modello (hit-rate + esiti)    |
| `./components/PredictionMatchCard.tsx` | Card partita + esiti + toggle                |
| `./components/PredictionItem.tsx`      | Pronostico singolo (prob % + motivo + esito) |
| `./services/engine.ts`                 | Motore statistico (intatto)                  |
| `./services/selector.ts`               | Selezione pick                               |
| `./services/modelScore.ts`             | Aggregazione track-record                    |
| `./services/queries.settlement.ts`     | Risoluzione esiti                            |
| `./hooks/useModelScore.ts`             | Track-record dalla cache della lega          |
| `./i18n/*`                             | Bundle i18n (6 lingue) + `lp`                |

### Note tecniche

- Lo scoreboard aggrega **solo ciò che la tab mostra** (client-side), restando coerente e senza dipendere dalla pipeline server di WinAI (`prediction_emissions`).
- `useModelScore` è difensivo verso un `queryClient` senza `getQueriesData`/`getQueryCache` (test con client parziale).
