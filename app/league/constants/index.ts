// League constants
export const LEAGUE_TABS = {
  GIORNATA: "giornata",
  CLASSIFICA: "classifica",
  SQUADRE: "squadre",
  RENDIMENTI: "rendimenti",
  ARBITRI: "arbitri",
  QUOTE: "quote",
} as const;

export const VIEW_MODES = {
  GENERALE: "generale",
  CASA: "casa",
  TRASFERTA: "trasferta",
  SEMPLICE: "semplice",
  COMPLETA: "completa",
} as const;

// Dummy default export to prevent Expo Router from treating this as a route
export default function LeagueConstants() {
  return null;
}
