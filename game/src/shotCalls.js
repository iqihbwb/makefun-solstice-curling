/**
 * Solstice Rink — Tactical called-shot presets (Draw, Guard, Freeze, Takeout).
 * Computes physics-aware aimX, weight, and spin suggestions for the active board.
 */

import { SHEET, STONE } from './constants.js';
import { getHouseRankings } from './curlingRules.js';

export const SHOT_CALLS = Object.freeze([
  { id: 'draw', key: '1', label: 'DRAW', desc: 'Button draw' },
  { id: 'guard', key: '2', label: 'GUARD', desc: 'Center shield' },
  { id: 'freeze', key: '3', label: 'FREEZE', desc: 'Tap & rest' },
  { id: 'takeout', key: '4', label: 'TAKEOUT', desc: 'Clear rival' },
]);

/**
 * Compute recommended delivery parameters for a chosen tactical shot call.
 */
export function buildShotCall(callId, stones, currentSpin = 1) {
  const spin = currentSpin >= 0 ? 1 : -1;
  const rankings = getHouseRankings(stones);
  const rivalShot = rankings.find((r) => r.team === 'ai')?.stone ?? null;
  const rivalAny =
    rivalShot ??
    stones.find((s) => s.alive && s.team === 'ai' && s.y <= SHEET.hogLineY) ??
    null;

  if (callId === 'guard') {
    return {
      callId: 'guard',
      label: 'GUARD',
      aimX: SHEET.centerX - spin * 38,
      weight: 326,
      spin,
    };
  }

  if (callId === 'freeze' && rivalAny) {
    const dx = rivalAny.x - SHEET.centerX;
    const dy = rivalAny.y - SHEET.deliveryY;
    const scale = (SHEET.teeY - SHEET.deliveryY) / (dy || -1);
    const projectedX = SHEET.centerX + dx * scale;
    // Slight lighter weight than direct draw so the stone kisses the front edge of the rival rock
    const targetDist = Math.max(260, SHEET.deliveryY - (rivalAny.y + STONE.radius * 1.9));
    const estWeight = Math.sqrt(2 * STONE.baseFriction * targetDist);
    return {
      callId: 'freeze',
      label: 'FREEZE',
      aimX: Math.max(26, Math.min(SHEET.width - 26, projectedX - spin * 42)),
      weight: Math.max(STONE.minWeight, Math.min(430, estWeight)),
      spin,
    };
  }

  if (callId === 'takeout' && rivalAny) {
    const dx = rivalAny.x - SHEET.centerX;
    const dy = rivalAny.y - SHEET.deliveryY;
    const scale = (SHEET.teeY - SHEET.deliveryY) / (dy || -1);
    const directAimX = SHEET.centerX + dx * scale;
    return {
      callId: 'takeout',
      label: 'TAKEOUT',
      aimX: Math.max(26, Math.min(SHEET.width - 26, directAimX - spin * 10)),
      weight: 605,
      spin,
    };
  }

  // Default: DRAW to the button
  return {
    callId: 'draw',
    label: 'DRAW',
    aimX: SHEET.centerX - spin * 46,
    weight: 376,
    spin,
  };
}
