// File: src/modules/player/synopsis/constants/thresholds.ts
// Soglie dominio per generazione Pros/Cons (tuning centralizzato)

export const THRESHOLDS = {
  dribble: {
    successRateGood: 0.5, // >50%
  },
  passing: {
    accuracyGood: 85,
    accuracyLow: 70,
    minPassesVolume: 30,
  },
  minutes: {
    avgPerMatchHigh: 75,
    minMatches: 10,
  },
  goalAssist: {
    minMatches: 10,
    goalsAvgHigh: 0.5,
    assistsAvgHigh: 0.5,
  },
  sidelined: {
    highCount: 8,
  },
  // Soglie per ruolo (GK/DEF/MID/FWD) per personalizzare Pros/Cons
  byRole: {
    GK: {
      passingAccuracyGood: 80,
      passingAccuracyLow: 65,
      minPassesVolume: 20,
      duelsWinRateGood: 0.5,
      duelsWinRateLow: 0.35,
      dribbleSuccessGood: 0.4,
      recoveryVsLossDeltaGood: 0.5,
      foulsPerMatchHigh: 1.2,
    },
    DEF: {
      passingAccuracyGood: 85,
      passingAccuracyLow: 70,
      minPassesVolume: 25,
      duelsWinRateGood: 0.6,
      duelsWinRateLow: 0.4,
      dribbleSuccessGood: 0.45,
      recoveryVsLossDeltaGood: 0.8,
      foulsPerMatchHigh: 1.5,
    },
    MID: {
      passingAccuracyGood: 88,
      passingAccuracyLow: 72,
      minPassesVolume: 35,
      duelsWinRateGood: 0.55,
      duelsWinRateLow: 0.4,
      dribbleSuccessGood: 0.55,
      recoveryVsLossDeltaGood: 0.6,
      foulsPerMatchHigh: 1.8,
    },
    FWD: {
      passingAccuracyGood: 82,
      passingAccuracyLow: 68,
      minPassesVolume: 20,
      duelsWinRateGood: 0.5,
      duelsWinRateLow: 0.35,
      dribbleSuccessGood: 0.6,
      recoveryVsLossDeltaGood: 0.4,
      foulsPerMatchHigh: 1.6,
    },
  },
};
