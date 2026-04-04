# Predictions Module Blueprint (Archived)

Preserved from `src/modules/leagues/newmodule.md` during `BUNDLE-30` so the design notes remain available under `docs/` without living inside the runtime module tree.

Modulo predictions

types.ts
markets.ts // lista mercati supportati (player/team/ref)
lines.ts // linee standard per mercato
buildContext.ts // fixture + match + teams + referee
buildPlayer.ts // stats player season + recent
buildTeam.ts // stats team season + recent
buildReferee.ts // referee base + vs team
count.ts // Poisson + (opzionale) NegBin stub
percent.ts // soglie % (normal/beta-lite)
boolean.ts // yes/no
confidence.ts
rank.ts
reasons.ts
text.ts

## Tipi - types.ts

export type Scope = "player" | "team" | "referee";
export type ModelKind = "count" | "percent" | "boolean";

export type MarketKey =
// player
| "player_shots"
| "player_shots_on_target"
| "player_fouls_committed"
| "player_fouls_drawn"
| "player_tackles"
| "player_interceptions"
| "player_key_passes"
| "player_passes"
| "player_accurate_pass_pct"
| "player_dribble_attempts"
| "player_successful_dribbles"
| "player_duels_won"
| "player_aerials_won"
| "player_offsides"
| "player_yellow_card"
| "player_red_card"
| "player_saves"
| "player_xg"
| "player_xa"
// team
| "team_shots"
| "team_shots_on_target"
| "team_corners"
| "team_fouls"
| "team_offsides"
| "team_cards_yellow"
| "team_cards_red"
| "team_possession_pct"
| "team_xg"
| "team_big_chances"
// referee
| "ref_match_yellow_cards"
| "ref_match_red_cards"
| "ref_match_fouls";

export type MarketDef = {
key: MarketKey;
scope: Scope;
model: ModelKind;

// linee: count => numeri .5, percent => % soglia, boolean => null
lines: number[]; // [] per boolean
// colonna/e canoniche nel tuo DB (solo per chiarezza/debug)
sourceCols: string[];

// pesi/parametri configurabili
params?: Record<string, number>;
};

export type Prediction = {
id: string;
scope: Scope;
marketKey: MarketKey;

fixtureId: number;
entityId: number; // playerId o teamId o refereeId
line: number | null;

expected: number | null; // lambda o media stimata
prob: number; // P(over) o P(yes) o P(>%)
confidence: number; // 0..100

reasons: string[];
tags: string[]; // es: ["safe","value","aggressive"]
};

## Registry mercati (solo DB) – markets.ts

Qui fai “catalogo massimo” senza logica, solo config. (Poi aggiungerai mercati uno a uno senza cambiare l’engine.)

import { MarketDef } from "../types";
import { LINES } from "./lines";

export const MARKETS: MarketDef[] = [
// PLAYER — count
{ key:"player_shots", scope:"player", model:"count", lines:LINES.count.standardShots, sourceCols:["player_stats_match.shots_total"] },
{ key:"player_shots_on_target", scope:"player", model:"count", lines:LINES.count.standardSOT, sourceCols:["player_stats_match.shots_on_target"] },
{ key:"player_fouls_committed", scope:"player", model:"count", lines:LINES.count.standardFouls, sourceCols:["player_stats_match.fouls"] },
{ key:"player_fouls_drawn", scope:"player", model:"count", lines:LINES.count.standardFouls, sourceCols:["player_stats_match.fouls_drawn"] },
{ key:"player_tackles", scope:"player", model:"count", lines:LINES.count.standardTackles, sourceCols:["player_stats_match.tackles"] },
{ key:"player_interceptions", scope:"player", model:"count", lines:LINES.count.standardTackles, sourceCols:["player_stats_match.interceptions"] },
{ key:"player_key_passes", scope:"player", model:"count", lines:LINES.count.standardKeyPasses, sourceCols:["player_stats_match.key_passes"] },
{ key:"player_passes", scope:"player", model:"count", lines:LINES.count.standardPasses, sourceCols:["player_stats_match.passes"] },
{ key:"player_dribble_attempts", scope:"player", model:"count", lines:LINES.count.standardDribbles, sourceCols:["player_stats_match.dribble_attempts"] },
{ key:"player_successful_dribbles", scope:"player", model:"count", lines:LINES.count.standardDribbles, sourceCols:["player_stats_match.successful_dribbles"] },
{ key:"player_duels_won", scope:"player", model:"count", lines:LINES.count.standardDuels, sourceCols:["player_stats_match.duels_won"] },
{ key:"player_aerials_won", scope:"player", model:"count", lines:LINES.count.standardAerials, sourceCols:["player_stats_match.aerials_won"] },
{ key:"player_offsides", scope:"player", model:"count", lines:LINES.count.standardOffsides, sourceCols:["player_stats_match.offsides"] },
{ key:"player_saves", scope:"player", model:"count", lines:LINES.count.standardSaves, sourceCols:["player_stats_match.saves"] },
{ key:"player_xg", scope:"player", model:"count", lines:LINES.count.standardXG, sourceCols:["player_stats_match.expected_goals"] },
{ key:"player_xa", scope:"player", model:"count", lines:LINES.count.standardXA, sourceCols:["player_stats_match.expected_assists"] },

// PLAYER — percent / boolean
{ key:"player_accurate_pass_pct", scope:"player", model:"percent", lines:LINES.percent.passAccuracy, sourceCols:["player_stats_match.accurate_passes_percentage"] },
{ key:"player_yellow_card", scope:"player", model:"boolean", lines:[], sourceCols:["player_stats_match.yellow_cards"] },
{ key:"player_red_card", scope:"player", model:"boolean", lines:[], sourceCols:["player_stats_match.red_cards"] },

// TEAM — count
{ key:"team_shots", scope:"team", model:"count", lines:LINES.count.teamShots, sourceCols:["match_statistics.shots_home/away"] },
{ key:"team_shots_on_target", scope:"team", model:"count", lines:LINES.count.teamSOT, sourceCols:["match_statistics.shots_on_target_home/away"] },
{ key:"team_corners", scope:"team", model:"count", lines:LINES.count.teamCorners, sourceCols:["match_statistics.corners_home/away"] },
{ key:"team_fouls", scope:"team", model:"count", lines:LINES.count.teamFouls, sourceCols:["match_statistics.fouls_home/away"] },
{ key:"team_offsides", scope:"team", model:"count", lines:LINES.count.teamOffsides, sourceCols:["match_statistics.offsides_home/away"] },
{ key:"team_cards_yellow", scope:"team", model:"count", lines:LINES.count.teamYellows, sourceCols:["match_statistics.yellow_cards_home/away"] },
{ key:"team_cards_red", scope:"team", model:"count", lines:LINES.count.teamReds, sourceCols:["match_statistics.red_cards_home/away"] },
{ key:"team_xg", scope:"team", model:"count", lines:LINES.count.teamXG, sourceCols:["match_statistics.expected_goals_home/away"] },
{ key:"team_big_chances", scope:"team", model:"count", lines:LINES.count.teamBigChances, sourceCols:["match_statistics.big_chances_home/away"] },

// TEAM — percent
{ key:"team_possession_pct", scope:"team", model:"percent", lines:LINES.percent.possession, sourceCols:["match_statistics.possession_home/away"] },

// REFEREE — count (match-level)
{ key:"ref_match_yellow_cards", scope:"referee", model:"count", lines:LINES.count.refYellows, sourceCols:["referee_statistics.avg_yellow_cards_per_match"] },
{ key:"ref_match_red_cards", scope:"referee", model:"count", lines:LINES.count.refReds, sourceCols:["referee_statistics.avg_red_cards_per_match"] },
{ key:"ref_match_fouls", scope:"referee", model:"count", lines:LINES.count.refFouls, sourceCols:["referee_statistics.avg_fouls_per_match"] },
];

**Nota: per stats “settlement” (shots on target ecc.) atteniamoci a definizioni tipo Opta per evitare mismatch nelle spiegazioni e nei confronti.**

## Linee standard (modulare) - lines.ts

export const LINES = {
count: {
standardShots: [0.5,1.5,2.5,3.5,4.5],
standardSOT: [0.5,1.5,2.5],
standardFouls: [0.5,1.5,2.5,3.5],
standardTackles: [0.5,1.5,2.5,3.5,4.5],
standardKeyPasses: [0.5,1.5,2.5],
standardPasses: [29.5,39.5,49.5,59.5,69.5,79.5],
standardDribbles: [0.5,1.5,2.5,3.5],
standardDuels: [1.5,2.5,3.5,4.5],
standardAerials: [0.5,1.5,2.5,3.5],
standardOffsides: [0.5,1.5,2.5],
standardSaves: [1.5,2.5,3.5,4.5,5.5],
standardXG: [0.10,0.25,0.50,0.75,1.00], // xG è continuo: linee “ragionevoli”
standardXA: [0.10,0.20,0.35,0.50],

    teamShots: [7.5,9.5,11.5,13.5,15.5],
    teamSOT: [2.5,3.5,4.5,5.5],
    teamCorners: [3.5,4.5,5.5,6.5,7.5],
    teamFouls: [8.5,10.5,12.5,14.5],
    teamOffsides: [0.5,1.5,2.5,3.5],
    teamYellows: [0.5,1.5,2.5,3.5],
    teamReds: [0.5],
    teamXG: [0.5,0.75,1.0,1.25,1.5,1.75,2.0],
    teamBigChances: [0.5,1.5,2.5,3.5],

    refYellows: [2.5,3.5,4.5,5.5],
    refReds: [0.5],
    refFouls: [18.5,20.5,22.5,24.5],

},
percent: {
passAccuracy: [70,75,80,85,90], // %
possession: [40,45,50,55,60], // %
}
} as const;

## count.ts (Poisson “ready”)

Poisson è il default più pratico per conteggi; se vedi overdispersion forte (tipo passaggi) puoi attaccare NegBin dopo.

export function poissonPmf(k: number, lambda: number): number {
if (lambda <= 0) return k === 0 ? 1 : 0;
if (k < 0) return 0;
// PMF iterativa per evitare overflow del fattoriale
let pmf = Math.exp(-lambda);
for (let i = 1; i <= k; i++) {
pmf \*= lambda / i;
}
return pmf;
}

export function poissonCdf(k: number, lambda: number): number {
// P(X <= k) calcolata iterativamente
if (k < 0) return 0;
if (lambda <= 0) return 1;
let pmf = Math.exp(-lambda);
let sum = pmf;
for (let i = 1; i <= k; i++) {
pmf \*= lambda / i;
sum += pmf;
}
return Math.min(1, Math.max(0, sum));
}

export function probOverLinePoisson(lambda: number, line: number): number {
// line è tipo 1.5 -> over significa X >= 2
const k = Math.floor(line) + 1;
return 1 - poissonCdf(k-1, lambda);
}
(Quando passerai a NegBin, lo metti qui senza toccare engine/registry.)

## Features: come stimare expected (λ) usando SOLO le tue tabelle

La chiave: per ogni market “count” calcoli una λ come mix:

player baseline (per90 o avg da player_general_stats_per90)

recent form (rolling ultimi N da player_stats_match)

team context (team_general_stats for/against + match_statistics se già disponibile)

referee factor (per foul/cards: referee_statistics + referee_team_statistics)

minutes (da minutes_played e/o starter status se lo hai; altrimenti stima dai match recenti)

Esempio (pseudo) per falli player:
lambda = player*fouls_per90 * (expected*minutes / 90)
lambda *= referee*foul_multiplier
lambda *= opponent*foul_environment_multiplier
lambda *= recent_form_multiplier (clamp)

Il “referee effect” su cartellini/falli è reale e studiato; non sempre impatta nello stesso modo su fouls vs cards, quindi ha senso modellarlo separatamente.

## Engine unico: genera player + team + referee

import { MARKETS } from "./registry/markets";
import { Prediction, MarketDef } from "./types";
import { probOverLinePoisson } from "./models/count";
import { scoreConfidence } from "./scoring/confidence";
import { buildContext, buildPlayerPack, buildTeamPack, buildRefereePack } from "./features/builders";
import { buildReasons } from "./render/reasons";
import { rankPredictions } from "./scoring/rank";
import type { MatchContext } from "./features/buildContext";
import type { PlayerPack } from "./features/buildPlayerPack";
import type { TeamPack } from "./features/buildTeamPack";
import type { RefPack } from "./features/buildRefereePack";

export async function generatePredictions(params: {
fixtureId: number;
homeTeamId: number;
awayTeamId: number;
refereeId: number | null;

// playerIds che vuoi valutare (probabile XI o tutti roster)
playerIds: number[];

// fetcher: funzioni che leggono dal tuo Supabase
db: any;
}): Promise<Prediction[]> {

const ctx = await buildContext(params.db, params.fixtureId, params.homeTeamId, params.awayTeamId, params.refereeId);

const out: Prediction[] = [];

// TEAM markets
for (const m of MARKETS.filter(x => x.scope === "team")) {
const pack = await buildTeamPack(params.db, m, ctx);
out.push(...evalMarket(m, ctx, pack, { fixtureId: params.fixtureId, entityId: pack.teamId }));
}

// REFEREE markets
if (params.refereeId) {
for (const m of MARKETS.filter(x => x.scope === "referee")) {
const pack = await buildRefereePack(params.db, m, ctx);
out.push(...evalMarket(m, ctx, pack, { fixtureId: params.fixtureId, entityId: params.refereeId }));
}
}

// PLAYER markets
for (const playerId of params.playerIds) {
for (const m of MARKETS.filter(x => x.scope === "player")) {
const pack = await buildPlayerPack(params.db, m, ctx, playerId);
out.push(...evalMarket(m, ctx, pack, { fixtureId: params.fixtureId, entityId: playerId }));
}
}

// ranking + dedup
return rankPredictions(out);
}

function evalMarket(
m: MarketDef,
ctx: MatchContext,
pack: PlayerPack | TeamPack | RefPack,
meta: { fixtureId: number; entityId: number }
): Prediction[] {
const preds: Prediction[] = [];

if (m.model === "boolean") {
const prob = pack.probYes ?? 0;
const confidence = scoreConfidence(m, pack, ctx);
preds.push({
id: `${m.key}:${meta.fixtureId}:${meta.entityId}:yes`,
scope: m.scope,
marketKey: m.key,
fixtureId: meta.fixtureId,
entityId: meta.entityId,
line: null,
expected: null,
prob,
confidence,
reasons: buildReasons(m, pack, ctx),
tags: tag(prob, confidence),
});
return preds;
}

if (m.model === "percent") {
for (const line of m.lines) {
const prob = pack.probOverPct?.(line) ?? 0;
const expected = pack.expectedPct ?? null;
const confidence = scoreConfidence(m, pack, ctx);
preds.push({
id: `${m.key}:${meta.fixtureId}:${meta.entityId}:${line}`,
scope: m.scope,
marketKey: m.key,
fixtureId: meta.fixtureId,
entityId: meta.entityId,
line,
expected,
prob,
confidence,
reasons: buildReasons(m, pack, ctx),
tags: tag(prob, confidence),
});
}
return preds;
}

// count
const lambda = pack.lambda ?? 0;
for (const line of m.lines) {
const prob = probOverLinePoisson(lambda, line);
const confidence = scoreConfidence(m, pack, ctx);
preds.push({
id: `${m.key}:${meta.fixtureId}:${meta.entityId}:${line}`,
scope: m.scope,
marketKey: m.key,
fixtureId: meta.fixtureId,
entityId: meta.entityId,
line,
expected: lambda,
prob,
confidence,
reasons: buildReasons(m, pack, ctx),
tags: tag(prob, confidence),
});
}
return preds;
}

function tag(prob: number, conf: number): string[] {
const t: string[] = [];
if (conf >= 70) t.push("high_conf");
if (prob >= 0.65) t.push("strong");
if (prob >= 0.58 && conf >= 60) t.push("value");
return t;
}

## 3 builder completi (player/team/referee), più confidence.ts, rank.ts e un paio di helper. È tutto pensato per restare 100% dentro i dati del DB (supabase.ts) e per funzionare con player + team + referee.

Uso Poisson come base per conteggi (shots/fouls/corners/cards…) e “percent model” per percentuali (possesso, pass accuracy). Poisson e Negative Binomial sono standard per count data; NegBin la mettiamo come upgrade quando serve overdispersion.
Per l’effetto arbitro su cartellini/falli, ha senso applicare un fattore contestuale: c’è letteratura che mostra variazioni sistematiche nelle decisioni disciplinari.

## Assunzioni minime (pratiche)

C'è un client Supabase in db con .from(...).select(...).eq(...).in(...).order(...).limit(...).

C'è:

fixtures con league_id, season_id, home_team_id, away_team_id, referee_id

team_general_stats (per team+league+season)

player_general_stats_per90 (per player+league+season) oppure player_general_stats come fallback

player_stats_match per rolling recent

match_statistics per rolling recent team e per match (se già popolato)

referee_statistics e referee_team_statistics

Se qualche tabella/colonna ha nome leggermente diverso, basta cambiare i select() (l’engine non cambia).

## 1) buildContext.ts

Costruisce il contesto match (league/season, team ids, referee).

export type MatchContext = {
fixtureId: number;
leagueId: number | null;
seasonId: number | null;
homeTeamId: number;
awayTeamId: number;
refereeId: number | null;
};

export async function buildContext(db: any, fixtureId: number, homeTeamId: number, awayTeamId: number, refereeId: number | null): Promise<MatchContext> {
// Se fixture già noto in input puoi evitare query, ma io preferisco avere league/season certi.
const { data: fix, error } = await db
.from("fixtures")
.select("id, league_id, season_id, home_team_id, away_team_id, referee_id")
.eq("id", fixtureId)
.maybeSingle();

if (error || !fix) {
// fallback: usa params
return { fixtureId, leagueId: null, seasonId: null, homeTeamId, awayTeamId, refereeId };
}

return {
fixtureId,
leagueId: fix.league_id ?? null,
seasonId: fix.season_id ?? null,
homeTeamId: fix.home_team_id ?? homeTeamId,
awayTeamId: fix.away_team_id ?? awayTeamId,
refereeId: fix.referee_id ?? refereeId ?? null,
};
}

## 2) Helper comuni: rolling, shrinkage, clamp

export function clamp(x: number, a: number, b: number) {
return Math.max(a, Math.min(b, x));
}

export function safeNum(v: any, d = 0) {
const n = Number(v);
return Number.isFinite(n) ? n : d;
}

// shrinkage semplice: combina prior (season) e recent in base alla “forza” recent
export function shrink(prior: number, recent: number, wRecent: number) {
const w = clamp(wRecent, 0, 1);
return prior _ (1 - w) + recent _ w;
}

// media per90 da conteggi+minuti
export function per90(total: number, minutes: number) {
if (!minutes || minutes <= 0) return 0;
return (total / minutes) \* 90;
}

// Abramowitz–Stegun approximation (riutilizzata nei percent model)
export function erf(x: number) {
const s = Math.sign(x);
const a1 = 0.254829592;
const a2 = -0.284496736;
const a3 = 1.421413741;
const a4 = -1.453152027;
const a5 = 1.061405429;
const p = 0.3275911;
const t = 1 / (1 + p _ Math.abs(x));
const y = 1 - ((((a5 _ t + a4) _ t + a3) _ t + a2) _ t + a1) _ t _ Math.exp(-x _ x);
return s \* y;
}

## 3) buildPlayerPack.ts

Per ogni player+market produce:

lambda per mercati count

expectedPct + funzione probOverPct(line) per percent

probYes per boolean cards

metriche di supporto per confidence/reasons

Nota: per count useremo player_general_stats_per90 (season prior) + recent rolling da player_stats_match + context multipliers (team/ref).

import { MarketDef } from "../types";
import { MatchContext } from "./buildContext";
import { clamp, safeNum, shrink, per90, erf } from "./utils";

export type PlayerPack = {
playerId: number;
teamId: number | null;

expectedMinutes: number; // stimato dai recent
sampleMatches: number; // recent sample size
seasonMinutes: number; // se disponibile (o 0)
roleHint?: string | null;

lambda?: number; // per count
expectedPct?: number; // per percent
probOverPct?: (line: number) => number;

probYes?: number; // per boolean
debug?: Record<string, any>;
};

export async function buildPlayerPack(db: any, m: MarketDef, ctx: MatchContext, playerId: number): Promise<PlayerPack> {
// 1) recent rolling (last N matches)
const N = 10;

const { data: recentRows } = await db
.from("player_stats_match")
.select("fixture_id, date, minutes_played, team_id, shots_total, shots_on_target, fouls, fouls_drawn, tackles, interceptions, key_passes, passes, accurate_passes_percentage, dribble_attempts, successful_dribbles, duels_won, aerials_won, offsides, yellow_cards, red_cards, saves, expected_goals, expected_assists")
.eq("player_id", playerId)
.order("date", { ascending: false })
.order("fixture_id", { ascending: false })
.limit(N);

const recent = Array.isArray(recentRows) ? recentRows : [];
const sampleMatches = recent.length;

const teamId = sampleMatches > 0 ? (recent[0].team_id ?? null) : null;

// expected minutes: media minuti recent con clamp
const minutesArr = recent.map(r => safeNum(r.minutes_played, 0)).filter(x => x > 0);
const expectedMinutes = clamp(
minutesArr.length ? minutesArr.reduce((a,b)=>a+b,0) / minutesArr.length : 60,
15,
90
);

// 2) season prior (per90 o avg)
// Preferisco per90; se tu hai solo player_general_stats (avg per match), adattiamo.
const { data: seasonPer90 } = await db
.from("player_general_stats_per90")
.select(`       player_id,
      minutes_played,
      shots_total_per90,
      shots_on_target_per90,
      fouls_per90,
      fouls_drawn_per90,
      tackles_per90,
      interceptions_per90,
      key_passes_per90,
      passes_per90,
      accurate_passes_percentage,
      dribble_attempts_per90,
      successful_dribbles_per90,
      duels_won_per90,
      aerials_won_per90,
      offsides_per90,
      yellow_cards_per90,
      red_cards_per90,
      saves_per90,
      expected_goals_per90,
      expected_assists_per90
    `)
.eq("player_id", playerId)
.eq("league_id", ctx.leagueId)
.eq("season_id", ctx.seasonId)
.maybeSingle();

const seasonMinutes = safeNum(seasonPer90?.minutes_played, 0);

// 3) team/ref context multipliers (lightweight)
// Per semplicità: solo per foul/cards usiamo ref factor; per shots possiamo usare team environment (for/against) se vuoi (lo aggiungiamo nel team pack e lo passiamo).
const refFactor = await computeRefFactor(db, ctx, m, teamId);

// 4) costruzione lambda / prob
const pack: PlayerPack = {
playerId,
teamId,
expectedMinutes,
sampleMatches,
seasonMinutes,
};

// Recent per90 per stat (da match rows)
const recentTotals = sumRecent(recent);
const recentMinutes = safeNum(recentTotals.minutes, 0);

const recentPer90Map: Record<string, number> = {
shots_total: per90(recentTotals.shots_total, recentMinutes),
shots_on_target: per90(recentTotals.shots_on_target, recentMinutes),
fouls: per90(recentTotals.fouls, recentMinutes),
fouls_drawn: per90(recentTotals.fouls_drawn, recentMinutes),
tackles: per90(recentTotals.tackles, recentMinutes),
interceptions: per90(recentTotals.interceptions, recentMinutes),
key_passes: per90(recentTotals.key_passes, recentMinutes),
passes: per90(recentTotals.passes, recentMinutes),
dribble_attempts: per90(recentTotals.dribble_attempts, recentMinutes),
successful_dribbles: per90(recentTotals.successful_dribbles, recentMinutes),
duels_won: per90(recentTotals.duels_won, recentMinutes),
aerials_won: per90(recentTotals.aerials_won, recentMinutes),
offsides: per90(recentTotals.offsides, recentMinutes),
saves: per90(recentTotals.saves, recentMinutes),
xg: per90(recentTotals.expected_goals, recentMinutes),
xa: per90(recentTotals.expected_assists, recentMinutes),
};

// helper per prendere prior per90 dal record season
const priorPer90 = (key: string): number => {
if (!seasonPer90) return 0;
const map: Record<string, any> = {
shots_total: seasonPer90.shots_total_per90,
shots_on_target: seasonPer90.shots_on_target_per90,
fouls: seasonPer90.fouls_per90,
fouls_drawn: seasonPer90.fouls_drawn_per90,
tackles: seasonPer90.tackles_per90,
interceptions: seasonPer90.interceptions_per90,
key_passes: seasonPer90.key_passes_per90,
passes: seasonPer90.passes_per90,
dribble_attempts: seasonPer90.dribble_attempts_per90,
successful_dribbles: seasonPer90.successful_dribbles_per90,
duels_won: seasonPer90.duels_won_per90,
aerials_won: seasonPer90.aerials_won_per90,
offsides: seasonPer90.offsides_per90,
saves: seasonPer90.saves_per90,
xg: seasonPer90.expected_goals_per90,
xa: seasonPer90.expected_assists_per90,
};
return safeNum(map[key], 0);
};

// weight recent in base al sample
const wRecent = clamp(sampleMatches / 10, 0, 1);

if (m.model === "count") {
const statKey = marketToStatKey(m.key);
const basePer90 = shrink(priorPer90(statKey), recentPer90Map[statKey] ?? 0, wRecent);

    // lambda match = per90 * expectedMinutes/90 * contextFactor
    const lambda = basePer90 * (expectedMinutes / 90) * refFactor.mult;

    pack.lambda = clamp(lambda, 0, 999);
    pack.debug = { basePer90, expectedMinutes, wRecent, refFactor };
    return pack;

}

if (m.model === "percent") {
// es: accurate_passes_percentage
const seasonPct = safeNum(seasonPer90?.accurate_passes_percentage, 0);
const recentPct = avgRecentPct(recent, "accurate_passes_percentage");
const expectedPct = shrink(seasonPct, recentPct, wRecent);

    pack.expectedPct = clamp(expectedPct, 0, 100);
    pack.probOverPct = (line: number) => pctProbHeuristic(pack.expectedPct!, line, sampleMatches);
    pack.debug = { seasonPct, recentPct, expectedPct, wRecent };
    return pack;

}

// boolean cards: prob di “almeno 1”
if (m.model === "boolean") {
const statKey = m.key === "player*yellow_card" ? "yellow_cards" : "red_cards";
const basePer90 = shrink(priorPer90(statKey as any), recentPer90Map[statKey] ?? 0, wRecent);
const lambda = basePer90 * (expectedMinutes / 90) \_ (refFactor?.mult ?? 1);

    // P(X>=1) = 1 - e^-lambda (Poisson)
    const probYes = 1 - Math.exp(-clamp(lambda, 0, 20));

    pack.probYes = clamp(probYes, 0, 1);
    pack.debug = { basePer90, lambda, expectedMinutes, refFactor };
    return pack;

}

return pack;
}

function sumRecent(rows: any[]) {
const acc = {
minutes: 0,
shots_total: 0, shots_on_target: 0,
fouls: 0, fouls_drawn: 0,
tackles: 0, interceptions: 0,
key_passes: 0, passes: 0,
dribble_attempts: 0, successful_dribbles: 0,
duels_won: 0, aerials_won: 0,
offsides: 0, saves: 0,
expected_goals: 0, expected_assists: 0,
};
for (const r of rows) {
acc.minutes += safeNum(r.minutes_played, 0);
acc.shots_total += safeNum(r.shots_total, 0);
acc.shots_on_target += safeNum(r.shots_on_target, 0);
acc.fouls += safeNum(r.fouls, 0);
acc.fouls_drawn += safeNum(r.fouls_drawn, 0);
acc.tackles += safeNum(r.tackles, 0);
acc.interceptions += safeNum(r.interceptions, 0);
acc.key_passes += safeNum(r.key_passes, 0);
acc.passes += safeNum(r.passes, 0);
acc.dribble_attempts += safeNum(r.dribble_attempts, 0);
acc.successful_dribbles += safeNum(r.successful_dribbles, 0);
acc.duels_won += safeNum(r.duels_won, 0);
acc.aerials_won += safeNum(r.aerials_won, 0);
acc.offsides += safeNum(r.offsides, 0);
acc.saves += safeNum(r.saves, 0);
acc.expected_goals += safeNum(r.expected_goals, 0);
acc.expected_assists += safeNum(r.expected_assists, 0);
}
return acc;
}

function avgRecentPct(rows: any[], col: string) {
const vals = rows.map(r => safeNum(r[col], NaN)).filter(v => Number.isFinite(v));
if (!vals.length) return 0;
return vals.reduce((a,b)=>a+b,0) / vals.length;
}

// euristica per %: più sample => più “stretta”
function pctProbHeuristic(expectedPct: number, line: number, sampleMatches: number) {
// approssimazione normale con sigma che decresce con sample
const sigma = clamp(12 / Math.sqrt(Math.max(1, sampleMatches)), 2.5, 12);
const z = (expectedPct - line) / sigma;
// approx CDF normale
const prob = 0.5 \* (1 + erf(z / Math.SQRT2));
return clamp(prob, 0, 1);
}

function marketToStatKey(marketKey: string) {
switch (marketKey) {
case "player_shots": return "shots_total";
case "player_shots_on_target": return "shots_on_target";
case "player_fouls_committed": return "fouls";
case "player_fouls_drawn": return "fouls_drawn";
case "player_tackles": return "tackles";
case "player_interceptions": return "interceptions";
case "player_key_passes": return "key_passes";
case "player_passes": return "passes";
case "player_dribble_attempts": return "dribble_attempts";
case "player_successful_dribbles": return "successful_dribbles";
case "player_duels_won": return "duels_won";
case "player_aerials_won": return "aerials_won";
case "player_offsides": return "offsides";
case "player_saves": return "saves";
case "player_xg": return "xg";
case "player_xa": return "xa";
default: return "shots_total";
}
}

async function computeRefFactor(db: any, ctx: MatchContext, m: MarketDef, teamId: number | null) {
// Default: no effect
let mult = 1;
const MIN_REF_MATCHES = 5;
const MIN_TEAM_REF_MATCHES = 3;

const isDiscipline = [
"player_fouls_committed",
"player_yellow_card",
"player_red_card",
].includes(m.key);

if (!isDiscipline || !ctx.refereeId) return { mult, source: "none" };

// referee base
const { data: ref } = await db
.from("referee_statistics")
.select("referee_id, matches_count, avg_fouls_per_match, avg_yellow_cards_per_match, avg_red_cards_per_match")
.eq("referee_id", ctx.refereeId)
.maybeSingle();

// referee vs team (se disponibile)
let teamAdj = null as any;
if (teamId) {
const { data: rt } = await db
.from("referee_team_statistics")
.select("matches_count, avg_fouls, avg_yellow_cards, avg_red_cards")
.eq("referee_id", ctx.refereeId)
.eq("team_id", teamId)
.maybeSingle();
teamAdj = rt ?? null;
}

const refMatches = safeNum(ref?.matches_count, 0);
const teamMatches = safeNum(teamAdj?.matches_count, 0);
if (refMatches < MIN_REF_MATCHES && teamMatches < MIN_TEAM_REF_MATCHES) {
return { mult, source: "referee_small_sample" };
}

// costruisci un moltiplicatore soft (clamp)
if (m.key === "player_fouls_committed") {
const base = safeNum(ref?.avg_fouls_per_match, 0);
const adj = safeNum(teamAdj?.avg_fouls, 0);
mult = clamp(1 + (adj ? (adj - base) / Math.max(1, base) : 0), 0.85, 1.15);
}
if (m.key === "player_yellow_card") {
const base = safeNum(ref?.avg_yellow_cards_per_match, 0);
const adj = safeNum(teamAdj?.avg_yellow_cards, 0);
mult = clamp(1 + (adj ? (adj - base) / Math.max(0.5, base) : 0), 0.80, 1.25);
}
if (m.key === "player_red_card") {
const base = safeNum(ref?.avg_red_cards_per_match, 0);
const adj = safeNum(teamAdj?.avg_red_cards, 0);
mult = clamp(1 + (adj ? (adj - base) / Math.max(0.2, base) : 0), 0.80, 1.30);
}

return { mult, source: teamAdj ? "referee_team" : "referee_base" };
}

## 4) buildTeamPack.ts

Stima team lambda usando team_general_stats + rolling da match_statistics.

import { MarketDef } from "../types";
import { MatchContext } from "./buildContext";
import { clamp, safeNum, shrink, erf } from "./utils";

export type TeamPack = {
teamId: number;
isHome: boolean;

sampleMatches: number;
lambda?: number;
expectedPct?: number;
probOverPct?: (line: number) => number;

debug?: Record<string, any>;
};

export async function buildTeamPack(db: any, m: MarketDef, ctx: MatchContext, teamId: number, isHome: boolean): Promise<TeamPack> {
const safeTeamId = Number(teamId);
if (!Number.isFinite(safeTeamId)) return { teamId, isHome, sampleMatches: 0 };
// season prior from team_general_stats (avg_for/avg_against)
const { data: tgs } = await db
.from("team_general_stats")
.select("\*")
.eq("team_id", safeTeamId)
.eq("league_id", ctx.leagueId)
.eq("season_id", ctx.seasonId)
.maybeSingle();

// rolling from match_statistics: last N matches for this team
const N = 10;
const colPrefix = isHome ? "home" : "away";

const { data: recent } = await db
.from("match_statistics")
.select(`       fixture_id,
      date,
      shots_home, shots_away,
      shots_on_target_home, shots_on_target_away,
      corners_home, corners_away,
      fouls_home, fouls_away,
      offsides_home, offsides_away,
      yellow_cards_home, yellow_cards_away,
      red_cards_home, red_cards_away,
      possession_home, possession_away,
      expected_goals_home, expected_goals_away,
      big_chances_home, big_chances_away
    `)
.or(`team_id.eq.${safeTeamId}`) // se NON hai team_id in match_statistics, allora devi joinare via fixtures
.order("date", { ascending: false })
.order("fixture_id", { ascending: false })
.limit(N);

const sampleMatches = Array.isArray(recent) ? recent.length : 0;
const wRecent = clamp(sampleMatches / 10, 0, 1);

// prior map (avg\*for) dal team*general_stats
const prior = (k: string) => safeNum(tgs?.[`avg*${k}\_for`], 0);
const priorPoss = safeNum(tgs?.possession_avg_for ?? tgs?.avg_possession_for ?? 0, 0); // dipende dal naming che hai

// recent map
const recentAvg = avgTeamRecent(recent ?? [], colPrefix);

const pack: TeamPack = { teamId, isHome, sampleMatches };

if (m.model === "count") {
const statKey = teamMarketToStatKey(m.key); // e.g. "shots", "corners"
const priorVal = statKey === "xg" ? safeNum(tgs?.avg_expected_goals_for ?? 0, 0) : prior(statKey);
const recentVal = safeNum(recentAvg[statKey], 0);

    const lambda = shrink(priorVal, recentVal, wRecent);
    pack.lambda = clamp(lambda, 0, 999);
    pack.debug = { priorVal, recentVal, wRecent };
    return pack;

}

if (m.model === "percent") {
const expectedPct = shrink(priorPoss, safeNum(recentAvg.possession, 0), wRecent);
pack.expectedPct = clamp(expectedPct, 0, 100);
pack.probOverPct = (line: number) => pctProbHeuristic(pack.expectedPct!, line, sampleMatches);
pack.debug = { priorPoss, recent: recentAvg.possession, wRecent };
return pack;
}

return pack;
}

function teamMarketToStatKey(key: string) {
switch (key) {
case "team_shots": return "shots";
case "team_shots_on_target": return "shots_on_target";
case "team_corners": return "corners";
case "team_fouls": return "fouls";
case "team_offsides": return "offsides";
case "team_cards_yellow": return "yellow_cards";
case "team_cards_red": return "red_cards";
case "team_xg": return "xg";
case "team_big_chances": return "big_chances";
default: return "shots";
}
}

function avgTeamRecent(rows: any[], prefix: "home" | "away") {
// prefix decide quale lato prendere nel match_statistics
const pick = (r: any, base: string) =>
prefix === "home" ? safeNum(r[`${base}_home`], 0) : safeNum(r[`${base}_away`], 0);

const out = {
shots: 0, shots_on_target: 0, corners: 0, fouls: 0, offsides: 0,
yellow_cards: 0, red_cards: 0, possession: 0, xg: 0, big_chances: 0,
};
if (!rows.length) return out;

for (const r of rows) {
out.shots += pick(r, "shots");
out.shots_on_target += pick(r, "shots_on_target");
out.corners += pick(r, "corners");
out.fouls += pick(r, "fouls");
out.offsides += pick(r, "offsides");
out.yellow_cards += pick(r, "yellow_cards");
out.red_cards += pick(r, "red_cards");
out.possession += pick(r, "possession");
out.xg += pick(r, "expected_goals");
out.big_chances += pick(r, "big_chances");
}
for (const k of Object.keys(out) as (keyof typeof out)[]) out[k] /= rows.length;
return out;
}

function pctProbHeuristic(expectedPct: number, line: number, sampleMatches: number) {
const sigma = clamp(12 / Math.sqrt(Math.max(1, sampleMatches)), 2.5, 12);
const z = (expectedPct - line) / sigma;
const prob = 0.5 \* (1 + erf(z / Math.SQRT2));
return clamp(prob, 0, 1);
}

## 5) buildRefereePack.ts

Referee match-level: λ cards/fouls “attesi” usando:

referee base avg

aggiustamento vs teams (se presente)

contesto match (es: somma foul attesi teams, se vuoi)

import { MarketDef } from "../types";
import { MatchContext } from "./buildContext";
import { clamp, safeNum } from "./utils";

export type RefPack = {
refereeId: number;
lambda?: number;
debug?: Record<string, any>;
};

export async function buildRefereePack(db: any, m: MarketDef, ctx: MatchContext): Promise<RefPack> {
const refereeId = ctx.refereeId!;
const { data: ref } = await db
.from("referee_statistics")
.select("referee_id, avg_fouls_per_match, avg_yellow_cards_per_match, avg_red_cards_per_match")
.eq("referee_id", refereeId)
.maybeSingle();

// team-specific adjustment (home+away)
const { data: rHome } = await db
.from("referee_team_statistics")
.select("avg_fouls, avg_yellow_cards, avg_red_cards")
.eq("referee_id", refereeId)
.eq("team_id", ctx.homeTeamId)
.maybeSingle();

const { data: rAway } = await db
.from("referee_team_statistics")
.select("avg_fouls, avg_yellow_cards, avg_red_cards")
.eq("referee_id", refereeId)
.eq("team_id", ctx.awayTeamId)
.maybeSingle();

const pack: RefPack = { refereeId };

if (m.key === "ref_match_fouls") {
const base = safeNum(ref?.avg_fouls_per_match, 0);
const adjHome = safeNum(rHome?.avg_fouls, base);
const adjAway = safeNum(rAway?.avg_fouls, base);
// media dei due team adjustment
pack.lambda = clamp((adjHome + adjAway) / 2, 0, 60);
pack.debug = { base, adjHome, adjAway };
return pack;
}

if (m.key === "ref_match_yellow_cards") {
const base = safeNum(ref?.avg_yellow_cards_per_match, 0);
const adjHome = safeNum(rHome?.avg_yellow_cards, base);
const adjAway = safeNum(rAway?.avg_yellow_cards, base);
pack.lambda = clamp((adjHome + adjAway) / 2, 0, 15);
pack.debug = { base, adjHome, adjAway };
return pack;
}

if (m.key === "ref_match_red_cards") {
const base = safeNum(ref?.avg_red_cards_per_match, 0);
const adjHome = safeNum(rHome?.avg_red_cards, base);
const adjAway = safeNum(rAway?.avg_red_cards, base);
pack.lambda = clamp((adjHome + adjAway) / 2, 0, 3);
pack.debug = { base, adjHome, adjAway };
return pack;
}

return pack;
}

## 6) confidence.ts

Confidence = combinazione di:

minutes reliability (expectedMinutes)

sample size recent

season minutes (stabilità)

“rarità evento” (red card => sempre bassa confidence)

per percent: sigma (campione)

import { MarketDef } from "../types";
import { clamp } from "../features/utils";

export function scoreConfidence(m: MarketDef, pack: any, ctx: any): number {
let c = 50;

// minuti previsti
const em = clamp(pack.expectedMinutes ?? 60, 0, 90);
c += (em - 60) \* 0.4; // sopra 60 aumenta

// sample recent
const n = clamp(pack.sampleMatches ?? 0, 0, 10);
c += n _ 2.5;
if (n < 3) {
c -= 6 + (3 - n) _ 2;
}

// season minutes
const sm = clamp(pack.seasonMinutes ?? 0, 0, 3000);
c += Math.min(12, sm / 250); // max +12

// mercati rari
if (m.key.includes("red_card")) c -= 18;
if (m.key.includes("yellow_card")) c -= 4;

// percent model (più incerto)
if (m.model === "percent") c -= 6;

// referee markets: dipende da quante partite arbitrate (se la colonna esiste, la useremo dopo)
if (m.scope === "referee") c -= 4;

return clamp(Math.round(c), 0, 100);
}

## 7) rank.ts (dedup + top)

Ordina per (prob - 0.5) \* confidence e dedup per (fixture, scope, entity, market, line).

import { Prediction } from "../types";

export function rankPredictions(preds: Prediction[], max = 80): Prediction[] {
const uniq = new Map<string, Prediction>();

for (const p of preds) {
uniq.set(p.id, p);
}

const arr = Array.from(uniq.values());

arr.sort((a,b) => score(b) - score(a));

return arr.slice(0, max);
}

function score(p: Prediction) {
const edge = Math.abs(p.prob - 0.5); // distanza da 50/50
return edge _ (p.confidence / 100) _ 100; // scala
}

8. Collegamento nell’engine (player+team+referee)

Tu hai già lo scheletro. Qui la parte importante: per TEAM devi chiamare due volte (home/away), e per PLAYER devi passare playerIds (XI probabile o roster).

9. Upgrade già previsto (ma non obbligatorio)

NegBin per passaggi (spesso overdispersi): facile da inserire in models/count.ts. Count data overdispersi → NegBin è lo standard.

Percentuali con Beta (pass accuracy, possession): più corretto del normal-heuristic. La Beta è la distribuzione naturale per probabilità/proporzioni.

Referee effect: puoi fare anche un moltiplicatore su team cards/fouls e non solo player. Ci sono lavori recenti su differenze sistematiche nelle decisioni arbitrali.
il rolling team va fatto via fixtures → match_statistics (perché match_statistics non ha team_id). Qui sotto ti lascio una versione corretta e robusta di buildTeamPack che:

prende gli ultimi N fixtures dove il team ha giocato (home OR away)

fa una query IN (...) su match_statistics.fixture_id (Supabase .in(...))

per ogni match capisce se il team era home o away e usa le colonne giuste (_\_home o _\_away)

calcola medie recent + shrink con season prior

Nota: la query home_team_id = teamId OR away_team_id = teamId si fa con .or(...) (sintassi PostgREST) e poi match_statistics con .in('fixture_id', ids)

## buildTeamPack.ts (versione FIX per “no team_id”)

import { MarketDef } from "../types";
import { MatchContext } from "./buildContext";
import { clamp, safeNum, shrink, erf } from "./utils";

export type TeamPack = {
teamId: number;
// true = stai predicendo la performance del team quando gioca in casa NEL fixture corrente
// false = performance quando gioca fuori NEL fixture corrente
isHomeInCurrentFixture: boolean;

sampleMatches: number;
lambda?: number;

expectedPct?: number;
probOverPct?: (line: number) => number;

debug?: Record<string, any>;
};

export async function buildTeamPack(
db: any,
m: MarketDef,
ctx: MatchContext,
teamId: number,
isHomeInCurrentFixture: boolean
): Promise<TeamPack> {

const safeTeamId = Number(teamId);
if (!Number.isFinite(safeTeamId)) {
return buildFromPriorOnly(m, teamId, isHomeInCurrentFixture, null);
}

// 1) season prior
const { data: tgs } = await db
.from("team_general_stats")
.select("\*")
.eq("team_id", safeTeamId)
.eq("league_id", ctx.leagueId)
.eq("season_id", ctx.seasonId)
.maybeSingle();

// 2) ultimi N fixtures del team (home OR away)
const N = 10;

const { data: fixtures, error: fixErr } = await db
.from("fixtures")
.select("id, home_team_id, away_team_id, date")
.eq("league_id", ctx.leagueId)
.eq("season_id", ctx.seasonId)
.or(`home_team_id.eq.${safeTeamId},away_team_id.eq.${safeTeamId}`) // PostgREST OR
.order("date", { ascending: false })
.order("id", { ascending: false })
.limit(N);

const fixRows = Array.isArray(fixtures) ? fixtures : [];
const fixtureIds = fixRows.map(f => f.id);

// mappa fixture_id -> team era home?
const sideByFixtureId = new Map<number, "home" | "away">();
for (const f of fixRows) {
if (f.home_team_id === safeTeamId) sideByFixtureId.set(f.id, "home");
else if (f.away_team_id === safeTeamId) sideByFixtureId.set(f.id, "away");
}

if (!fixtureIds.length || fixErr) {
// niente recent: usa solo prior
return buildFromPriorOnly(m, teamId, isHomeInCurrentFixture, tgs);
}

// 3) match_statistics per quei fixture_id (IN)
// Supabase: .in('fixture_id', ids) :contentReference[oaicite:2]{index=2}
const { data: msRows } = await db
.from("match_statistics")
.select(`       fixture_id,
      shots_home, shots_away,
      shots_on_target_home, shots_on_target_away,
      corners_home, corners_away,
      fouls_home, fouls_away,
      offsides_home, offsides_away,
      yellow_cards_home, yellow_cards_away,
      red_cards_home, red_cards_away,
      possession_home, possession_away,
      expected_goals_home, expected_goals_away,
      big_chances_home, big_chances_away
    `)
.in("fixture_id", fixtureIds);

const ms = Array.isArray(msRows) ? msRows : [];
const sampleMatches = ms.length;

const wRecent = clamp(sampleMatches / 10, 0, 1);

// 4) prior getters (team\*general*stats)
const priorFor = (k: string) => safeNum(tgs?.[`avg*${k}\_for`], 0);

// alcuni campi nel tuo team_general_stats potrebbero avere naming diverso:
const priorPoss =
safeNum(tgs?.avg_possession_for, NaN) ??
safeNum(tgs?.possession_avg_for, NaN) ??
0;

const priorXg =
safeNum(tgs?.avg_expected_goals_for, NaN) ??
safeNum(tgs?.avg_xg_for, NaN) ??
0;

const priorBigChances =
safeNum(tgs?.avg_big_chances_for, NaN) ??
0;

// 5) recent avg calcolata correttamente per side (home/away) PER OGNI fixture
const recentAvg = avgTeamRecentByRealSide(ms, sideByFixtureId);

const pack: TeamPack = {
teamId,
isHomeInCurrentFixture,
sampleMatches,
};

if (m.model === "count") {
const statKey = teamMarketToStatKey(m.key);

    const priorVal =
      statKey === "xg" ? priorXg :
      statKey === "big_chances" ? priorBigChances :
      priorFor(statKey);

    const recentVal = safeNum(recentAvg[statKey], 0);

    const lambda = shrink(priorVal, recentVal, wRecent);
    pack.lambda = clamp(lambda, 0, 999);
    pack.debug = { priorVal, recentVal, wRecent, sampleMatches };
    return pack;

}

if (m.model === "percent") {
const expectedPct = shrink(priorPoss, safeNum(recentAvg.possession, 0), wRecent);
pack.expectedPct = clamp(expectedPct, 0, 100);
pack.probOverPct = (line: number) => pctProbHeuristic(pack.expectedPct!, line, sampleMatches);
pack.debug = { priorPoss, recent: recentAvg.possession, wRecent, sampleMatches };
return pack;
}

return pack;
}

// ---------- helpers ----------

function buildFromPriorOnly(m: MarketDef, teamId: number, isHomeInCurrentFixture: boolean, tgs: any): TeamPack {
const priorFor = (k: string) => safeNum(tgs?.[`avg_${k}_for`], 0);

const priorPoss =
safeNum(tgs?.avg_possession_for, NaN) ??
safeNum(tgs?.possession_avg_for, NaN) ??
0;

const priorXg =
safeNum(tgs?.avg_expected_goals_for, NaN) ??
safeNum(tgs?.avg_xg_for, NaN) ??
0;

const priorBigChances =
safeNum(tgs?.avg_big_chances_for, NaN) ??
0;

const pack: TeamPack = { teamId, isHomeInCurrentFixture, sampleMatches: 0 };

if (m.model === "count") {
const statKey = teamMarketToStatKey(m.key);
pack.lambda =
statKey === "xg" ? priorXg :
statKey === "big_chances" ? priorBigChances :
priorFor(statKey);
} else if (m.model === "percent") {
pack.expectedPct = clamp(priorPoss, 0, 100);
pack.probOverPct = (line: number) => pctProbHeuristic(pack.expectedPct!, line, 0);
}

return pack;
}

function teamMarketToStatKey(key: string) {
switch (key) {
case "team_shots": return "shots";
case "team_shots_on_target": return "shots_on_target";
case "team_corners": return "corners";
case "team_fouls": return "fouls";
case "team_offsides": return "offsides";
case "team_cards_yellow": return "yellow_cards";
case "team_cards_red": return "red_cards";
case "team_xg": return "xg";
case "team_big_chances": return "big_chances";
default: return "shots";
}
}

function avgTeamRecentByRealSide(rows: any[], sideByFixtureId: Map<number, "home" | "away">) {
const out = {
shots: 0, shots_on_target: 0, corners: 0, fouls: 0, offsides: 0,
yellow_cards: 0, red_cards: 0, possession: 0, xg: 0, big_chances: 0,
};
if (!rows.length) return out;

for (const r of rows) {
const side = sideByFixtureId.get(r.fixture_id) ?? "home";

    const pick = (base: string) =>
      side === "home" ? safeNum(r[`${base}_home`], 0) : safeNum(r[`${base}_away`], 0);

    out.shots += pick("shots");
    out.shots_on_target += pick("shots_on_target");
    out.corners += pick("corners");
    out.fouls += pick("fouls");
    out.offsides += pick("offsides");
    out.yellow_cards += pick("yellow_cards");
    out.red_cards += pick("red_cards");
    out.possession += pick("possession");
    out.xg += pick("expected_goals");
    out.big_chances += pick("big_chances");

}

for (const k of Object.keys(out) as (keyof typeof out)[]) out[k] /= rows.length;
return out;
}

function pctProbHeuristic(expectedPct: number, line: number, sampleMatches: number) {
const sigma = clamp(12 / Math.sqrt(Math.max(1, sampleMatches)), 2.5, 12);
const z = (expectedPct - line) / sigma;
const prob = 0.5 \* (1 + erf(z / Math.SQRT2));
return clamp(prob, 0, 1);
}

Due note importanti (per non beccarci bug “fantasma”)

Rolling: usa date (o fixture_id se monotono)
Io ho ordinato per date nei fixtures (molto più corretto). Se in alcuni campionati hai date null, allora fallback su id.

match_statistics potrebbe non avere tutte le righe per fixtures recenti
sampleMatches potrebbe essere < N: va benissimo, il peso wRecent si adatta.

Prossimo step immediato

Ora che buildTeamPack è a posto, possiamo fare la stessa cosa per:

rolling referee (se vuoi aggiungere “last N matches arbitrati” oltre alle avg)

rolling player (già ok)

nei Team markets generiamo SEMPRE 2 “entità” distinte (home/away) nello stesso fixture. Ti do subito la convenzione migliore (per non impazzire in UI) + la patch minima all’engine.

In più ti lascio due note “Supabase-safe” su .or() e .in() (perché lì nascono spesso bug) con riferimenti ufficiali.

## Convenzione consigliata: TeamPrediction con side

Non usare solo entityId=teamId, perché nello stesso match il “team” può essere sia home che away a seconda del fixture corrente e in UI ti serve la distinzione.

Modifica a types.ts

Aggiungi side solo per scope "team" (o anche per player se un domani ti serve, ma ora basta team):

export type Side = "home" | "away";

export type Prediction = {
id: string;
scope: "player" | "team" | "referee";
marketKey: MarketKey;

fixtureId: number;

entityId: number; // playerId/teamId/refereeId
side?: Side; // ✅ solo per team

line: number | null;
expected: number | null;
prob: number;
confidence: number;

reasons: string[];
tags: string[];
};

ID univoco

Metti side nell’id, così non collidono:

team_shots:19425095:TEAMID:home:9.5

team_shots:19425095:TEAMID:away:9.5

## Patch all’engine: generazione Team = 2 chiamate

Tu avevi detto “corretto” => quindi nel tuo engine fai:

// TEAM markets
for (const m of MARKETS.filter(x => x.scope === "team")) {
// HOME team
const homePack = await buildTeamPack(db, m, ctx, ctx.homeTeamId, true);
out.push(...evalMarket(m, ctx, homePack, {
fixtureId: ctx.fixtureId,
entityId: ctx.homeTeamId,
side: "home",
}));

// AWAY team
const awayPack = await buildTeamPack(db, m, ctx, ctx.awayTeamId, false);
out.push(...evalMarket(m, ctx, awayPack, {
fixtureId: ctx.fixtureId,
entityId: ctx.awayTeamId,
side: "away",
}));
}

E aggiorna evalMarket per propagare side:

function evalMarket(
m: MarketDef,
ctx: any,
pack: any,
meta: { fixtureId: number; entityId: number; side?: "home" | "away" }
): Prediction[] {
...
preds.push({
id: `${m.key}:${meta.fixtureId}:${meta.entityId}:${meta.side ?? "na"}:${lineOrYes}`,
scope: m.scope,
marketKey: m.key,
fixtureId: meta.fixtureId,
entityId: meta.entityId,
side: meta.side, // ✅
...
})
}

3. Conferma: buildTeamPack che ti ho dato è già compatibile

Nella versione che ti ho passato (join fixtures → match_statistics), il parametro isHomeInCurrentFixture lo usi solo per “contesto del match corrente”.

Importantissimo: nel rolling recente io NON uso isHomeInCurrentFixture, ma la side reale di ciascun fixture passato (home/away) tramite sideByFixtureId. Questo è il modo giusto, perché altrimenti calcoli male quando il team alterna casa/trasferta.

4. Due note “anti-bug” su Supabase

.or() vuole sintassi PostgREST raw e va sanitizzata se ci metti input esterno.

per la query su match_statistics uso .in("fixture_id", fixtureIds) (ok, è proprio il filtro standard).

5. Prossimo step (che ti conviene fare subito)

Ora che abbiamo:

Team rolling corretto (senza team_id in match_statistics)

Side separata in output

il prossimo punto “critico” è reasons (perché in UI fa la differenza): ti preparo render/reasons.ts che spiega perché la predizione è alta/bassa usando SOLO:

prior stagione (team_general_stats / player_general_stats_per90)

recent last N (player_stats_match / match_statistics)

referee factor (referee_statistics / referee_team_statistics)

Perfetto. Qui sotto ti preparo render/reasons.ts (spiegazioni robuste e “data-driven”) + una rank.ts migliorata che:

evita spam di linee (es: per lo stesso mercato ti tiene solo le migliori 1–3 linee)

dedup correttamente includendo side per i team

filtra predizioni “non utili” (prob ~ 50% o confidence bassa)

In più: nei commenti ti segno i punti “Supabase-safe” (es. .or(...) usa sintassi PostgREST raw, quindi va sanitizzato).

## render/reasons.ts

Obiettivo: reasons brevi, consistenti e comparabili tra mercati diversi, usando SOLO:

season prior (per90/avg)

recent last N (rolling)

expected minutes (player)

referee factor (se applicato)

(team) prior vs recent

(ref) base vs team-adjusted

Nota: non metto testo “marketing”, ma reasons tecnici che puoi i18n-izzare quando vuoi.

import { MarketDef } from "../types";
import { clamp } from "../features/utils";

/\*\*

- pack.debug atteso (dai builder):
- - player count: { basePer90, expectedMinutes, wRecent, refFactor }
- - player percent: { seasonPct, recentPct, expectedPct, wRecent }
- - team count: { priorVal, recentVal, wRecent, sampleMatches }
- - team percent: { priorPoss, recent, wRecent, sampleMatches }
- - referee count: { base, adjHome, adjAway }
    \*/
    export function buildReasons(m: MarketDef, pack: any, ctx: any): string[] {
    const r: string[] = [];
    const d = pack?.debug ?? {};

if (m.scope === "player") {
// Minutes reliability
if (Number.isFinite(pack.expectedMinutes)) {
const em = clamp(pack.expectedMinutes, 0, 90);
if (em >= 80) r.push(`Minuti attesi alti (~${Math.round(em)}')`);
else if (em <= 55) r.push(`Minuti attesi bassi (~${Math.round(em)}')`);
else r.push(`Minuti attesi ~${Math.round(em)}'`);
}

    // Recent sample
    if (Number.isFinite(pack.sampleMatches)) {
      r.push(`Forma recente: last ${pack.sampleMatches} match`);
    }

    if (m.model === "count") {
      if (Number.isFinite(d.basePer90)) {
        r.push(`Base stimata: ${fmt(d.basePer90)}/90`);
      }

      // Referee effect (solo se presente e ≠ 1)
      if (d.refFactor?.mult && Math.abs(d.refFactor.mult - 1) > 0.03) {
        const pct = Math.round((d.refFactor.mult - 1) * 100);
        const sign = pct >= 0 ? "+" : "";
        r.push(`Fattore arbitro: ${sign}${pct}% (${d.refFactor.source})`);
      }

      // Expected (lambda)
      if (Number.isFinite(pack.lambda)) {
        r.push(`Atteso (λ): ${fmt(pack.lambda)}`);
      }

    } else if (m.model === "percent") {
      if (Number.isFinite(d.seasonPct)) r.push(`Stagione: ${fmtPct(d.seasonPct)}`);
      if (Number.isFinite(d.recentPct)) r.push(`Recente: ${fmtPct(d.recentPct)}`);
      if (Number.isFinite(pack.expectedPct)) r.push(`Atteso: ${fmtPct(pack.expectedPct)}`);

    } else if (m.model === "boolean") {
      // cards yes/no
      if (Number.isFinite(d.lambda)) r.push(`Rischio atteso (λ): ${fmt(d.lambda)}`);
      if (Number.isFinite(pack.probYes)) r.push(`Probabilità evento: ${fmtProb(pack.probYes)}`);
    }

    return tidy(r);

}

if (m.scope === "team") {
// Side is crucial
if (pack.isHomeInCurrentFixture !== undefined) {
r.push(pack.isHomeInCurrentFixture ? "Squadra nel match: HOME" : "Squadra nel match: AWAY");
}
if (Number.isFinite(pack.sampleMatches)) {
r.push(`Trend recente: ${pack.sampleMatches} match con stats disponibili`);
}

    if (m.model === "count") {
      if (Number.isFinite(d.priorVal)) r.push(`Stagione (avg): ${fmt(d.priorVal)}`);
      if (Number.isFinite(d.recentVal) && pack.sampleMatches > 0) r.push(`Recente (avg): ${fmt(d.recentVal)}`);
      if (Number.isFinite(pack.lambda)) r.push(`Atteso (λ): ${fmt(pack.lambda)}`);
    } else if (m.model === "percent") {
      if (Number.isFinite(d.priorPoss)) r.push(`Stagione: ${fmtPct(d.priorPoss)}`);
      if (Number.isFinite(d.recent) && pack.sampleMatches > 0) r.push(`Recente: ${fmtPct(d.recent)}`);
      if (Number.isFinite(pack.expectedPct)) r.push(`Atteso: ${fmtPct(pack.expectedPct)}`);
    }

    return tidy(r);

}

if (m.scope === "referee") {
// referee pack: base + adjHome/adjAway
if (Number.isFinite(d.base)) r.push(`Media arbitro: ${fmt(d.base)}`);
if (Number.isFinite(d.adjHome) || Number.isFinite(d.adjAway)) {
const h = Number.isFinite(d.adjHome) ? fmt(d.adjHome) : "n/a";
const a = Number.isFinite(d.adjAway) ? fmt(d.adjAway) : "n/a";
r.push(`Vs squadre: home ${h} / away ${a}`);
}
if (Number.isFinite(pack.lambda)) r.push(`Atteso (λ): ${fmt(pack.lambda)}`);
return tidy(r);
}

return [];
}

function tidy(arr: string[]) {
// elimina duplicati vicini e vuoti, limita a 5 reasons
const out: string[] = [];
for (const x of arr) {
const t = String(x ?? "").trim();
if (!t) continue;
if (out.length && out[out.length - 1] === t) continue;
out.push(t);
}
return out.slice(0, 5);
}

function fmt(x: number) {
return Number.isFinite(x) ? (Math.round(x _ 100) / 100).toFixed(2) : "0.00";
}
function fmtPct(x: number) {
const v = Number.isFinite(x) ? x : 0;
return `${Math.round(v)}%`;
}
function fmtProb(p: number) {
const v = clamp(p, 0, 1);
return `${Math.round(v _ 100)}%`;
}

## 2) rank.ts (versione “smart”: top lines per mercato + filtri)

Idee chiave

dedup per id (già ok) ma includiamo side nei team id (come hai impostato).

filtri:

scarta confidence < 45 (configurabile)

scarta predizioni con prob troppo vicina a 0.5 (edge minimo)

compressione linee:

per ogni gruppo (fixtureId, scope, entityId, side, marketKey):

ordina per score

tieni max 2–3 linee

evita linee “ridondanti” (es: 0.5 e 1.5 entrambe forti: ok; ma 1.5 e 2.5 quasi uguali: tieni solo la migliore)

import { Prediction } from "../types";

type RankOptions = {
maxTotal?: number; // totale output
minConfidence?: number; // filtro
minEdge?: number; // |p-0.5|
maxLinesPerMarket?: number;
};

export function rankPredictions(preds: Prediction[], opts: RankOptions = {}): Prediction[] {
const {
maxTotal = 120,
minConfidence = 45,
minEdge = 0.06, // ~56% o ~44%
maxLinesPerMarket = 3,
} = opts;

// 1) filtro base
const filtered = preds.filter(p =>
(p.confidence ?? 0) >= minConfidence &&
Math.abs((p.prob ?? 0.5) - 0.5) >= minEdge
);

// 2) raggruppa per mercato (con side per team)
const groups = new Map<string, Prediction[]>();
for (const p of filtered) {
const gk = groupKey(p);
const arr = groups.get(gk) ?? [];
arr.push(p);
groups.set(gk, arr);
}

// 3) per gruppo: ordina e comprimi linee
const compacted: Prediction[] = [];
for (const arr of groups.values()) {
arr.sort((a,b) => score(b) - score(a));

    const kept: Prediction[] = [];
    for (const p of arr) {
      if (kept.length >= maxLinesPerMarket) break;

      // regola anti-ridondanza: se la linea è troppo vicina a una già tenuta, scarta
      if (p.line !== null) {
        const tooClose = kept.some(k => k.line !== null && Math.abs((k.line as number) - (p.line as number)) < minLineGap(p));
        if (tooClose) continue;
      }

      kept.push(p);
    }

    compacted.push(...kept);

}

// 4) ranking globale
compacted.sort((a,b) => score(b) - score(a));
return compacted.slice(0, maxTotal);
}

function groupKey(p: Prediction) {
const side = p.scope === "team" ? (p.side ?? "na") : "na";
return `${p.fixtureId}|${p.scope}|${p.entityId}|${side}|${p.marketKey}`;
}

function score(p: Prediction) {
// score = edge _ confidence _ (bonus per prob estreme)
const edge = Math.abs(p.prob - 0.5); // 0..0.5
const conf = (p.confidence ?? 0) / 100; // 0..1
const extreme = Math.abs(p.prob - 0.5) >= 0.18 ? 1.1 : 1.0; // >68% o <32%
return edge _ conf _ extreme \* 100;
}

function minLineGap(p: Prediction) {
// mercati con linee strette (xG/xA) => gap piccolo
const k = p.marketKey;
if (String(k).includes("xg") || String(k).includes("xa")) return 0.25;
// standard count
return 1.0;
}

## 3) Mini-patch: ricordati side nell’id dei Team (anti-collisione)

Te lo ribadisco perché è la causa #1 di bug “perché sparisce una predizione”:
id: `${m.key}:${fixtureId}:${teamId}:${side}:${line}`

4. Nota Supabase (per evitare injection / query rotte)

Quando usi .or(...), Supabase ti dice chiaramente che la stringa dei filtri è usata “as-is” e deve seguire sintassi PostgREST, quindi va sanitizzata se arriva da input utente.
E i filtri (incluso .in(...)) si applicano su select/update/upsert/delete come da doc ufficiale.

Qui sotto trovi:

render/text.ts (i18n-ready, player/team/referee, con side per team)

models/count.ts migliorato (Poisson CDF stabile senza factorial, quindi ok anche per linee grandi tipo passaggi)

registry estesa: aggiungo un set di mercati “nuovi” che il tuo DB ora consente (team attacks/dangerous_attacks/crosses ecc. + player pens/clean sheet… solo se le colonne esistono nel tuo DB).

piccole note supabase .or() / .in() con fonte ufficiale.

## text.ts (output testo pulito, pronto per i18n)

Non hardcodiamo frasi in giro: qui centralizzi tutto.

Puoi decidere se vuoi IT o già keys i18n.

import { Prediction, MarketKey } from "../types";

type TextCtx = {
// opzionale: nomi per UI
playerName?: string;
teamName?: string;
refereeName?: string;
};

export function renderPredictionText(p: Prediction, ctx: TextCtx = {}): string {
const market = marketLabel(p.marketKey);
const entity = entityLabel(p, ctx);
const linePart = p.line !== null ? ` over ${fmtLine(p.line, p.marketKey)}` : ""; // boolean => no line
const prob = ` (${Math.round(p.prob * 100)}%)`;

// esempi: "Inter over 5.5 corners (62%)"
// "Barella: falli commessi over 1.5 (64%)"
// "Arbitro: cartellini gialli match over 4.5 (59%)"
return `${entity}${market}${linePart}${prob}`;
}

export function marketLabel(key: MarketKey): string {
switch (key) {
// PLAYER
case "player_shots": return ": tiri";
case "player_shots_on_target": return ": tiri in porta";
case "player_fouls_committed": return ": falli commessi";
case "player_fouls_drawn": return ": falli subiti";
case "player_tackles": return ": contrasti";
case "player_interceptions": return ": intercetti";
case "player_key_passes": return ": passaggi chiave";
case "player_passes": return ": passaggi tentati";
case "player_accurate_pass_pct": return ": % passaggi riusciti";
case "player_dribble_attempts": return ": dribbling tentati";
case "player_successful_dribbles": return ": dribbling riusciti";
case "player_duels_won": return ": duelli vinti";
case "player_aerials_won": return ": duelli aerei vinti";
case "player_offsides": return ": fuorigioco";
case "player_yellow_card": return ": ammonizione (sì)";
case "player_red_card": return ": espulsione (sì)";
case "player_saves": return ": parate";
case "player_xg": return ": xG";
case "player_xa": return ": xA";

    // TEAM
    case "team_shots": return ": tiri squadra";
    case "team_shots_on_target": return ": tiri in porta squadra";
    case "team_corners": return ": corner squadra";
    case "team_fouls": return ": falli squadra";
    case "team_offsides": return ": fuorigioco squadra";
    case "team_cards_yellow": return ": gialli squadra";
    case "team_cards_red": return ": rossi squadra";
    case "team_possession_pct": return ": possesso palla";
    case "team_xg": return ": xG squadra";
    case "team_big_chances": return ": big chances squadra";

    // REFEREE
    case "ref_match_yellow_cards": return ": gialli match (arbitro)";
    case "ref_match_red_cards": return ": rossi match (arbitro)";
    case "ref_match_fouls": return ": falli match (arbitro)";

    default:
      return "";

}
}

export function entityLabel(p: Prediction, ctx: TextCtx): string {
if (p.scope === "player") {
const name = ctx.playerName ?? `Player ${p.entityId}`;
return `${name}`;
}
if (p.scope === "team") {
const name = ctx.teamName ?? `Team ${p.entityId}`;
const side = p.side ? ` (${p.side.toUpperCase()})` : "";
return `${name}${side}`;
}
// referee
const name = ctx.refereeName ?? `Ref ${p.entityId}`;
return `${name}`;
}

function fmtLine(line: number, marketKey: MarketKey): string {
// percent markets: line come 70,75...
if (marketKey === "player_accurate_pass_pct" || marketKey === "team_possession_pct") {
return `${Math.round(line)}%`;
}
// xG/xA: 2 decimali
if (marketKey === "player_xg" || marketKey === "player_xa" || marketKey === "team_xg") {
return (Math.round(line \* 100) / 100).toFixed(2);
}
// standard half-lines
return line % 1 === 0 ? `${line.toFixed(0)}` : `${line.toFixed(1)}`;
}

## count.ts migliorato (Poisson stabile, niente factorial)

Questa è la versione che ti evita overflow e resta veloce.

PMF iterativa: term \*= λ / k

CDF somma iterativa fino a k

Over: 1 - CDF(k-1)

Per λ grandi e k grandi puoi aggiungere una normal-approx in futuro, ma già così regge bene per i tuoi use-case.

Il legame CDF↔gamma/incomplete gamma è noto, ma noi qui usiamo una somma stabile e semplice (più che sufficiente in app).

import { clamp } from "../features/utils";

export function poissonCdf(k: number, lambda: number): number {
// P(X <= k)
if (lambda <= 0) return k >= 0 ? 1 : 0;
if (k < 0) return 0;

// term0 = e^-lambda \* lambda^0/0! = e^-lambda
let term = Math.exp(-lambda);
let sum = term;

for (let i = 1; i <= k; i++) {
term _= lambda / i; // e^-λ _ λ^i / i! via recurrence
sum += term;

    // micro clamp per stabilità floating
    if (!Number.isFinite(sum)) return 1;

}

return clamp(sum, 0, 1);
}

export function probOverLinePoisson(lambda: number, line: number): number {
// line 1.5 => over => X >= 2
const k = Math.floor(line) + 1;
const cdf = poissonCdf(k - 1, lambda);
return clamp(1 - cdf, 0, 1);
}

export function probYesFromLambda(lambda: number): number {
// P(X>=1) per Poisson
return clamp(1 - Math.exp(-clamp(lambda, 0, 50)), 0, 1);
}

## 3) Registry estesa (team+player+ref) “nuovi mercati” basati sul DB aggiornato

Qui ti aggiungo SOLO mercati che hai davvero (da quello che mi hai detto che ora esiste: attacks/dangerous_attacks/crosses + GK avanzati + pens + cleansheets).

Nota: se un campo manca, non inserirlo nel registry. La regola d’oro resta: “solo DB”.

A) Linee aggiuntive (solo quelle nuove) (aggiunte)
export const LINES = {
// ...
count: {
// ...
teamAttacks: [65.5, 75.5, 85.5, 95.5, 105.5],
teamDangerousAttacks: [25.5, 30.5, 35.5, 40.5, 45.5],
teamCrosses: [12.5, 15.5, 18.5, 21.5, 24.5],

    playerPensTaken: [0.5],
    playerPensScored: [0.5],
    playerPensMissed: [0.5],
    playerCleanSheet: [0.5],      // boolean sarebbe meglio, ma se hai colonna 0/1 va bene come count

},
percent: {
// ...
teamPassAccuracy: [70,75,80,85,90],
}
} as const;

B) Mercati nuovi in markets.ts (aggiunte)
import { LINES } from "./lines";

export const MARKETS: MarketDef[] = [
// ... quelli che hai già

// TEAM (nuovi)
{ key:"team_attacks" as any, scope:"team", model:"count", lines:LINES.count.teamAttacks, sourceCols:["match_statistics.attacks_home/away"] },
{ key:"team_dangerous_attacks" as any, scope:"team", model:"count", lines:LINES.count.teamDangerousAttacks, sourceCols:["match_statistics.dangerous_attacks_home/away"] },
{ key:"team_crosses" as any, scope:"team", model:"count", lines:LINES.count.teamCrosses, sourceCols:["match_statistics.total_crosses_home/away"] },
{ key:"team_pass_accuracy_pct" as any, scope:"team", model:"percent", lines:LINES.percent.teamPassAccuracy, sourceCols:["match_statistics.accurate_passes_percentage_home/away"] },

// PLAYER (nuovi: pens / clean sheet / GK advanced)
{ key:"player_penalties_taken" as any, scope:"player", model:"count", lines:LINES.count.playerPensTaken, sourceCols:["player_stats_match.penalties_taken"] },
{ key:"player_penalties_scored" as any, scope:"player", model:"count", lines:LINES.count.playerPensScored, sourceCols:["player_stats_match.penalties_scored"] },
{ key:"player_penalties_missed" as any, scope:"player", model:"count", lines:LINES.count.playerPensMissed, sourceCols:["player_stats_match.penalties_missed"] },

// Se cleensheets è 0/1 per match: meglio come boolean, ma count con linea 0.5 funziona uguale
{ key:"player_cleansheet" as any, scope:"player", model:"count", lines:LINES.count.playerCleanSheet, sourceCols:["player_stats_match.cleansheets"] },

{ key:"player_goals_conceded" as any, scope:"player", model:"count", lines:[0.5,1.5,2.5,3.5], sourceCols:["player_stats_match.goals_conceded"] },
{ key:"player_expected_goals_prevented" as any, scope:"player", model:"count", lines:[0.1,0.25,0.5,0.75,1.0], sourceCols:["player_stats_match.expected_goals_prevented"] },
{ key:"player_saves_inside_box" as any, scope:"player", model:"count", lines:[0.5,1.5,2.5,3.5], sourceCols:["player_stats_match.saves_inside_box"] },
];

C) Patch builders per leggere i campi nuovi

Team builder: aggiungi select colonne nuove in match_statistics (attacks, dangerous_attacks, total_crosses, accurate_passes_percentage).

Player builder: aggiungi penalties\_\*, cleansheets, goals_conceded, expected_goals_prevented, saves_inside_box.

(Stesso identico pattern già usato: prior per90 + recent rolling + shrink.)

4. Nota supabase: .or() e .in() (anti-bug)

.or() usa sintassi PostgREST raw e “filters is used as-is” quindi va sanitizzata se ci metti roba esterna.

.in() è il filtro corretto per fixture_id IN (...)

In generale i filtri si usano su select/update/upsert/delete.

## Ok, allora aggiungiamo la versione “long” (titolo + dettagli) senza duplicare logica: useremo renderPredictionText() per la riga compatta e reasons.ts per i bullet.

In più: ti metto una piccola protezione su side e una “nota” su definizioni (shot on target) e sui filtri Supabase .or()/.in() (perché lì nascono i bug).

## longText.ts (compact + dettagli)

import { Prediction } from "../types";
import { renderPredictionText } from "./text";

type LongTextCtx = {
playerNameById?: Record<number, string>;
teamNameById?: Record<number, string>;
refereeNameById?: Record<number, string>;
};

export type RenderedPrediction = {
title: string; // compact
subtitle: string; // expected + confidence (opzionale)
bullets: string[]; // reasons
};

export function renderPredictionLong(
p: Prediction,
reasons: string[],
ctx: LongTextCtx = {}
): RenderedPrediction {
const title = renderPredictionText(p, {
playerName: p.scope === "player" ? ctx.playerNameById?.[p.entityId] : undefined,
teamName: p.scope === "team" ? ctx.teamNameById?.[p.entityId] : undefined,
refereeName: p.scope === "referee" ? ctx.refereeNameById?.[p.entityId] : undefined,
});

const expectedPart =
p.expected === null ? "" :
isPercentMarket(p) ? `Atteso: ${Math.round(p.expected)}%` :
`Atteso: ${fmt(p.expected)}`;

const confPart = `Conf: ${p.confidence}%`;

const subtitle = [expectedPart, confPart].filter(Boolean).join(" · ");

// bullet puliti (max 4) + fallback minimo
const bullets = (reasons ?? []).filter(Boolean).slice(0, 4);
if (!bullets.length) bullets.push("Dati insufficienti: predizione a bassa affidabilità.");

return { title, subtitle, bullets };
}

function isPercentMarket(p: Prediction) {
return p.marketKey === "player_accurate_pass_pct" || p.marketKey === "team_possession_pct";
}

function fmt(x: number) {
return (Math.round(x \* 100) / 100).toFixed(2);
}

Come usarlo in UI

Card compatta: title

Sub: subtitle

Expand: bullets

2. Esempio di output (mentale)

Inter (HOME): corner squadra over 5.5 (62%)
Atteso: 6.10 · Conf: 74%

Squadra nel match: HOME

Trend recente: 9 match con stats disponibili

Stagione (avg): 5.80

Recente (avg): 6.30

3. Mini-fix: definizioni “Shot on target” coerenti (per UI/FAQ)

Quando mostri o spieghi i mercati “tiri in porta”, usa la definizione Opta: include goal, parate GK e “last line blocks” che avrebbero portato in rete. Questo evita discussioni e mismatch con provider/book.

4. Mini-fix: reminder supabase query (or/in)

.or() usa sintassi PostgREST as-is e va sanitizzata se ci finiscono input esterni.

.in('fixture_id', ids) è il modo standard per IN (...).

I filtri si applicano su select/update/upsert/delete.

5. (Consigliato) Aggiungi details direttamente in Prediction

Se ti piace, puoi evitare di passare reasons separati: metti in Prediction anche textLong (o rendered) dopo il ranking. Ma non è obbligatorio: la pipeline “engine -> reasons -> render long” è già pulita.

Perfetto: chiudiamo il modulo con un’unica funzione “da UI” che ti ritorna cards pronte (compact + long), già ordinate e filtrate.

Di seguito ti metto i file finali da aggiungere/aggiornare:

buildPredictionCards.ts (API unica per il frontend)

patch a index.ts (per usare rankPredictions smart + passare side)

note (brevissime) su Supabase query .or()/.in() e definizioni Opta per SOT

Per .or() e filtri: Supabase specifica che or() usa sintassi PostgREST “as-is” e va sanitizzata; i filtri (incluso .in()) si usano su select/update/upsert/delete.
Per “shot on target”: definizione Opta (include goal, parate GK e last-line blocks).

## buildPredictionCards.ts (chiusura modulo: una chiamata e basta)

import { generatePredictions } from "./index";
import { buildReasons } from "./render/reasons";
import { renderPredictionLong, RenderedPrediction } from "./render/longText";
import { rankPredictions } from "./scoring/rank";
import { Prediction } from "./types";

type NameMaps = {
playerNameById?: Record<number, string>;
teamNameById?: Record<number, string>;
refereeNameById?: Record<number, string>;
};

export type PredictionCard = {
prediction: Prediction; // raw (per debug / click)
ui: RenderedPrediction; // title/subtitle/bullets
};

export async function buildPredictionCards(params: {
fixtureId: number;
homeTeamId: number;
awayTeamId: number;
refereeId: number | null;
playerIds: number[];
db: any;

// opzionali
names?: NameMaps;
rank?: {
maxTotal?: number;
minConfidence?: number;
minEdge?: number;
maxLinesPerMarket?: number;
};
}): Promise<PredictionCard[]> {

// 1) genera TUTTO (player+team+ref) dal tuo engine
const predsAll = await generatePredictions({
fixtureId: params.fixtureId,
homeTeamId: params.homeTeamId,
awayTeamId: params.awayTeamId,
refereeId: params.refereeId,
playerIds: params.playerIds,
db: params.db,
});

// 2) ranking smart (line compression + filtri)
const ranked = rankPredictions(predsAll, params.rank);

// 3) render UI (compact+long) per ogni prediction
const cards: PredictionCard[] = ranked.map((p) => {
const reasons = buildReasons(({} as any) /_ MarketDef non serve qui se già in reasons _/,
// 👇 Noi abbiamo già reasons builder che richiede MarketDef + pack + ctx,
// ma nel nostro engine lo chiamiamo dentro evalMarket.
// Se preferisci usare questa funzione standalone, passa direttamente p.reasons
// e salta buildReasons qui.
// Per mantenere la pipeline semplice: useremo p.reasons già presenti.
null,
null
);

    const ui = renderPredictionLong(
      p,
      // ✅ usa direttamente p.reasons (già costruite in evalMarket)
      p.reasons ?? reasons,
      {
        playerNameById: params.names?.playerNameById,
        teamNameById: params.names?.teamNameById,
        refereeNameById: params.names?.refereeNameById,
      }
    );

    return { prediction: p, ui };

});

return cards;
}

Nota importante (pulizia)

Nel tuo engine, tu già metti reasons: buildReasons(...) dentro ogni Prediction. Quindi qui sopra ho impostato l’uso di p.reasons e ho lasciato un commento: puoi rimuovere del tutto la chiamata a buildReasons in questo file (io la lascerei fuori per evitare doppioni).

Versione pulita (consigliata): sostituisci p.reasons ?? reasons con solo p.reasons e elimina la variabile reasons.

## 2) Patch a index.ts: fai in modo che Prediction contenga SEMPRE reasons

Tu l’avevi già fatto. Ti ricordo solo 2 cose:

A) Nei team markets: side in id + side nel prediction

Per evitare collisioni tra home/away:
id: `${m.key}:${fixtureId}:${teamId}:${side}:${line}`
side: "home" | "away"

B) Usa il rankPredictions “smart” (quello con line compression)

Dopo che hai prodotto out, fai:
return rankPredictions(out);

(oppure demandi il ranking a buildPredictionCards come sopra; scegli una sola delle due per non ordinare due volte).

## 3) Mini-fix consigliato: buildPredictionCards senza doppia reasons

Versione davvero “finale” (più pulita) del map:

const ui = renderPredictionLong(
p,
p.reasons ?? [],
{
playerNameById: params.names?.playerNameById,
teamNameById: params.names?.teamNameById,
refereeNameById: params.names?.refereeNameById,
}
);

## 4) Due note finali (che ti evitano problemi dopo)

Supabase .or(): il filtro viene usato “as-is” e deve rispettare sintassi PostgREST, quindi se mai ci metti input dinamico, sanitizza.

Supabase filters (incl. .in()): sono applicabili su select/update/upsert/delete.

Shot on target: se fai UI/FAQ sui mercati, usa definizione Opta (include goal, parate, last-line blocks).

Uso lato app (esempio)
const cards = await buildPredictionCards({
fixtureId,
homeTeamId,
awayTeamId,
refereeId,
playerIds: probableXIPlayerIds,
db: supabase,
names: {
playerNameById,
teamNameById,
refereeNameById,
},
rank: { maxTotal: 80, minConfidence: 50, minEdge: 0.07, maxLinesPerMarket: 3 }
});

// cards[i].ui.title / subtitle / bullets pronti da mostrare

Se vuoi, l'ultimo step “nice to have” (ma super utile) è: aggiungere un campo group (Shots/Fouls/Passing/Defensive/Discipline…) nel MarketDef, così in UI fai filtri e sezioni senza hardcodare.
