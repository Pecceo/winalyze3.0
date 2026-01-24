// File: src/modules/player/synopsis/constants/thresholds.ts
// Soglie dominio per generazione Pros/Cons (tuning centralizzato)

export const THRESHOLDS = {
  base: {
    minMatches: 6,
    minMinutes: 30,
  },
  reliability: {
    min: 0.35,
  },
  matches: {
    standard: 8,
    extended: 10,
  },
  volume: {
    shots: 1.2,
    shotsHigh: 2.5,
    dribbles: 1.0,
    duels: 4,
    aerials: 2,
    tackles: 1.5,
    passes: 20,
    longBalls: 2,
  },
  goals: {
    high: 0.4,
  },
  assists: {
    high: 0.25,
  },
  keyPasses: {
    high: 1.4,
    low: 0.6,
  },
  shotAccuracy: {
    good: 0.45,
    low: 0.3,
  },
  conversion: {
    good: 0.2,
  },
  dribbleSuccess: {
    good: 0.55,
    low: 0.45,
  },
  duelWin: {
    good: 0.55,
    low: 0.45,
  },
  aerialWin: {
    good: 0.55,
    low: 0.45,
  },
  tackleSuccess: {
    good: 0.55,
    low: 0.45,
  },
  longBallSuccess: {
    good: 0.55,
  },
  passingAccuracy: {
    good: 85,
    low: 70,
  },
  interceptions: {
    high: 1.5,
  },
  recoveries: {
    high: 6,
  },
  clearances: {
    high: 3,
  },
  fouls: {
    high: 1.8,
    low: 0.7,
  },
  cardsPerMatch: {
    high: 0.4,
    low: 0.2,
  },
  dribbledPast: {
    high: 1.6,
  },
  backwardRate: {
    high: 0.35,
    low: 0.25,
  },
  finalThirdRate: {
    high: 0.23,
  },
  riskIndex: {
    high: 0.6,
  },
  minutes: {
    stakanovista: 75,
  },
  sidelined: {
    highCount: 8,
  },
};
