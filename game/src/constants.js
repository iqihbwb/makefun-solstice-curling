/**
 * Solstice Rink — Game constants, sheet geometry, layout metrics, physics tuning, and team definitions.
 */

export const SHEET = Object.freeze({
  width: 372,
  length: 920,
  centerX: 186,
  teeY: 200,
  backLineY: 68,
  hogLineY: 420,
  hackY: 856,
  deliveryY: 800,
  houseRadii: [132, 90, 48, 14],
});

export const LAYOUT = Object.freeze({
  padX: 112,
  rail: 16,
  topMargin: 8,
  topBarHeight: 120,
  topGap: 42,
  bottomReserved: 82,
});

export const STONE = Object.freeze({
  radius: 14,
  restitution: 0.88,
  baseFriction: 118,
  sweptFrictionFactor: 0.56,
  glazeFrictionFactor: 0.78,
  curlAccel: 22,
  sweptCurlFactor: 0.42,
  stopSpeed: 3.2,
  minWeight: 250,
  maxWeight: 690,
  defaultWeight: 376,
  guardMaxWeight: 348,
  drawMaxWeight: 452,
});

export const MATCH = Object.freeze({
  totalEnds: 4,
  stonesPerTeam: 4,
  fgzStones: 3, // Free Guard Zone active during the first 3 stones of each end
});

export const AI_LEVELS = Object.freeze([
  { id: 'club', label: 'CLUB', jitterX: 11, jitterW: 14, takeoutPenalty: 25 },
  { id: 'pro', label: 'PRO', jitterX: 4.5, jitterW: 6, takeoutPenalty: 0 },
  { id: 'champ', label: 'CHAMP', jitterX: 1.4, jitterW: 2, takeoutPenalty: -18 },
]);

export function getAiLevelMeta(levelId) {
  return AI_LEVELS.find((l) => l.id === levelId) ?? AI_LEVELS[1];
}

export const TEAMS = Object.freeze({
  CRIMSON: {
    id: 'player',
    name: 'CRIMSON',
    label: 'YOU · CRIMSON',
    primary: '#dc3545',
    mid: '#ef5362',
    dark: '#7d1622',
    ring: '#ff9aa4',
    granite: '#848b97',
    graniteDark: '#5b626e',
    glow: 'rgba(220, 53, 69, 0.42)',
  },
  COBALT: {
    id: 'ai',
    name: 'COBALT',
    label: 'AI SKIP · COBALT',
    primary: '#2474f0',
    mid: '#4d94ff',
    dark: '#134291',
    ring: '#8fc0ff',
    granite: '#7c8491',
    graniteDark: '#555d6a',
    glow: 'rgba(36, 116, 240, 0.42)',
  },
});

export function getTeamMeta(teamId) {
  return teamId === 'player' ? TEAMS.CRIMSON : TEAMS.COBALT;
}

export function getWeightZone(weight) {
  if (weight < STONE.guardMaxWeight) return 'GUARD';
  if (weight < STONE.drawMaxWeight) return 'DRAW';
  return 'TAKEOUT';
}
