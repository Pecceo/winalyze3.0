# Match · Upcoming · Duelli (combined-formations) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/match/upcoming/combined-formations`
**Tab:** "Duelli" (`app/match/[id]/(tabs)/duels.tsx`)
**Scopo:** la pagina player-props del pre-match: campo dei duelli + probabilità
per giocatore (falli fatti/subiti, contrasti, cartellino) + arbitro + spunti auto.

Cosa offre:

- `CombinedFormationsScreen`: selettore metrica (4 pill), card arbitro, campo premium
  con linee di duello, pannello props del selezionato, "I migliori spunti del match".
- `useCombinedFormations`: orchestratore che compone XI condivisa, forma recente,
  arbitro, geometria zone e modello props.
- Modello puro in `utils/propsModel.ts` (testato al 100% con valori noti).

## 2) Architettura dati

### XI (formazioni)

Le formazioni arrivano dalla **catena officials condivisa** via barrel
`@/modules/match/upcoming/officials` (`useOfficialFormations`):
ufficiale (tabella `lineups`) → XI ideale + sostituzione miglior disponibile → frequent.
Stessa identica XI tra il tab Formazioni e il tab Duelli, indisponibili già gestiti.
Lo stato (ufficiale/probabile/stimata) è mostrato come titolo sopra il campo.

### Forma recente — RPC `get_players_recent_form(player_ids, last_n)`

Migrazione additiva. Per ogni giocatore: ultime N partite giocate (minuti > 0) da
`player_stats_match` ⋈ `fixtures`: `position_id, fixture_date, is_home, minutes_played,
fouls, fouls_drawn, tackles, yellow_cards, red_cards`. Default 15, cap 30.
Servizio: `services/fetchPlayersRecentForm.ts` (zod + timeout + abort).

### Arbitro — `services/fetchRefereeProfile.ts`

`fixtures.referee_id` (designato tipicamente 24–48h prima del kickoff) →
`referees` (nome, foto) + `referee_statistics` scoped lega+stagione: medie
gialli/falli dell'arbitro e della lega (pesate per partite dirette). Fallback
costanti globali (4.12 gialli/partita, 24.19 falli/partita). `null` se non designato
(la card non viene mostrata).

## 3) Modello props (`utils/propsModel.ts`)

Fondato su analisi out-of-sample del DB (365gg fit, 60gg verifica):

- **Shrinkage empirical-Bayes** (`shrunkRatePer90`, k=5 pseudo-partite) verso prior
  di gruppo ruolo (`POSITION_PRIORS`, da 172k righe): la regressione verso la media
  è marcata nei dati.
- **λ match** = λ90 shrunk × (minuti attesi/90) × matchup × arbitro.
- **Matchup di zona** (`matchupMultiplier`): pressione per-90 degli avversari vicini
  (metrica speculare via `mirrorMetric`) vs prior, smorzata per confidenza,
  clamp ±15% (effetto misurato ~14% relativo a livello team).
- **Arbitro** (`refereeMultiplier`): falli clamp 0.90–1.10, cartellini 0.80–1.25
  (P(giallo) 10.9% arbitri permissivi vs 16.3% severi).
- **Probabilità**: `poissonTailP` per P(1+/2+/3+); cartellino per-partita con bound
  [0.02, 0.65].
- **Hit-rate empirici** (`hitRate`): "7/10 ultime con 2+ falli" + sparkline.
- **Angles** (`buildAngles`): candidati giallo (p≥0.18), over falli (P(2+)≥0.35),
  duelli caldi (λ≥1.3 vs pressione≥1.6), ordinati per probabilità, max 3+3+2,
  dedup coppie speculari, reasons strutturate (per90/hitrate/referee/duel).

## 4) UI

- `MetricPills`: Falli · Subiti · Contrasti · Cartellino.
- `RefereeCard`: nome, medie, tag severità (severo/nella media/permissivo).
- `Field`: manto a 8 fasce + linee identiche ai moduli formations/officials,
  dot stile PlayerDot (foto + chip numero basso-destra), GK inclusi, selezione
  (ring accent) → avversari di zona (ring warning) + **linee di duello tratteggiate**
  (overlay `react-native-svg`), non coinvolti attenuati.
- `PlayerPropPanel`: hero giocatore (ruolo, minuti attesi, per-90), λ attesa,
  pill P(1+/2+/3+)+giallo, barre ultime 10 con hit-rate, lista "I suoi duelli".
- `TopAngles`: righe tappabili (badge giallo / fiamma / spade) → selezionano il
  giocatore sul campo.

## 5) Test

`__tests__/`: `propsModel.test.ts` (matematica), `hooks.useCombinedFormations.test.ts`
(orchestrazione con mock officials+query), `services.fetchPlayersRecentForm.test.ts`,
`services.fetchRefereeProfile.test.ts`, `geometry.test.ts`, `components.Field.test.tsx`,
`components.misc.test.tsx`, `screen.CombinedFormationsScreen.test.tsx`.

Comandi: `npm run module:verify -- match-upcoming-combined-formations`.

## 6) Note operative

- Feature flag: `isMatchPreMatchCombinedFormationsEnabled()`.
- Analytics: `Match.PreMatch.Combined.{Opened,Player.Pressed,Angle.Pressed,Fetch.Error}`
  - perf `Match.PreMatch.CombinedFormations.Perf.Open`.
- L'arbitro mancante non blocca nulla: moltiplicatori = 1, card nascosta.
- Storia: la v1 (alpha) usava aggregati 4-tabelle + predizioni testuali; rimossi in
  favore della catena officials + RPC recent-form + angles quantificati.
