/**
 * Solstice Rink — House-Cam precision caliper & distance-to-button measurement.
 */

import { SHEET, STONE } from './constants.js';

// Regulation 12-foot ring radius = 6 ft = 1.8288 m
export const METERS_PER_UNIT = 1.8288 / SHEET.houseRadii[0];

/**
 * Convert sheet distance in world units to formatted meters string (e.g. "0.42m").
 */
export function unitsToMeters(units) {
  return Math.max(0, units * METERS_PER_UNIT);
}

/**
 * Compute sorted distance-to-button caliper measurements for stones inside or touching the house.
 * Also reports whether the top opposing stones are close enough to trigger a broadcast measure.
 */
export function measureHouseCaliper(stones) {
  const maxDist = SHEET.houseRadii[0] + STONE.radius;
  const entries = [];

  for (let i = 0; i < stones.length; i++) {
    const s = stones[i];
    if (!s.alive) continue;
    const distUnits = Math.hypot(s.x - SHEET.centerX, s.y - SHEET.teeY);
    if (distUnits <= maxDist) {
      const edgeUnits = Math.max(0, distUnits - STONE.radius * 0.45);
      entries.push({
        stone: s,
        id: s.id,
        team: s.team,
        distUnits,
        distMeters: unitsToMeters(edgeUnits),
      });
    }
  }

  entries.sort((a, b) => a.distUnits - b.distUnits);

  const ranked = entries.map((e, idx) => ({
    ...e,
    rank: idx + 1,
    label: `${e.distMeters.toFixed(2)}m`,
  }));

  let isTightMeasure = false;
  if (ranked.length >= 2) {
    const leadTeam = ranked[0].team;
    const rival = ranked.find((r) => r.team !== leadTeam);
    if (rival && Math.abs(rival.distMeters - ranked[0].distMeters) <= 0.22) {
      isTightMeasure = true;
    }
  }

  return {
    ranked,
    shot: ranked[0] ?? null,
    runnerUp: ranked[1] ?? null,
    isTightMeasure,
  };
}
