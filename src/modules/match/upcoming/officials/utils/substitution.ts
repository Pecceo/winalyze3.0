// File: src/modules/match/upcoming/officials/utils/substitution.ts
// Descrizione: Motore puro di sostituzione "miglior disponibile" per l'XI stimato.
// Dato l'XI ideale + la rosa (con posizione e importanza) + gli indisponibili,
// rimpiazza ogni titolare indisponibile col miglior giocatore disponibile nello stesso
// ruolo (position_id 24 GK / 25 DEF / 26 MID / 27 FWD), ordinato per importanza.
// Se non c'è un sostituto disponibile nel ruolo, lo slot resta invariato (verrà marcato in UI).

export const POSITION_GK = 24;
export const POSITION_DEF = 25;
export const POSITION_MID = 26;
export const POSITION_FWD = 27;

export type RosterPlayer = {
  id: string;
  positionId: number | null;
  name: string | null;
  jersey: string | number | null;
  photo: string | null;
  importance: number;
};

export type XiSlot = {
  playerId: string | null;
  positionId: number | null;
  row: number;
  col: number;
  name?: string | null;
  jersey?: string | number | null;
  photo?: string | null;
};

export type Replacement = { outId: string; inId: string };

export type BuildAvailableXiResult = {
  xi: XiSlot[];
  replacements: Replacement[];
};

export function buildAvailableXi(params: {
  xi: XiSlot[];
  roster: RosterPlayer[];
  unavailableIds: Iterable<string>;
}): BuildAvailableXiResult {
  const unavailable = new Set(params.unavailableIds);
  const starterIds = new Set(
    params.xi.map((slot) => slot.playerId).filter((id): id is string => Boolean(id)),
  );
  const usedSubs = new Set<string>();

  // Rosa raggruppata per ruolo, ordinata per importanza (decrescente).
  const rosterByPosition = new Map<number, RosterPlayer[]>();
  for (const player of params.roster) {
    if (player.positionId === null || player.positionId === undefined) continue;
    const group = rosterByPosition.get(player.positionId);
    if (group) group.push(player);
    else rosterByPosition.set(player.positionId, [player]);
  }
  for (const group of rosterByPosition.values()) {
    group.sort((a, b) => b.importance - a.importance);
  }

  const replacements: Replacement[] = [];
  const xi = params.xi.map((slot) => {
    if (!slot.playerId || !unavailable.has(slot.playerId)) return slot;
    if (slot.positionId === null || slot.positionId === undefined) return slot;

    const candidates = rosterByPosition.get(slot.positionId) ?? [];
    const sub = candidates.find(
      (candidate) =>
        !unavailable.has(candidate.id) &&
        !starterIds.has(candidate.id) &&
        !usedSubs.has(candidate.id),
    );
    if (!sub) return slot;

    usedSubs.add(sub.id);
    replacements.push({ outId: slot.playerId, inId: sub.id });
    return {
      ...slot,
      playerId: sub.id,
      name: sub.name ?? slot.name ?? null,
      jersey: sub.jersey ?? slot.jersey ?? null,
      photo: sub.photo ?? slot.photo ?? null,
    };
  });

  return { xi, replacements };
}
