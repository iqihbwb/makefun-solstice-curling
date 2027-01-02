/**
 * Solstice Rink — Tactical AI Skip.
 * Evaluates Draw, Guard, and Takeout candidates via full stepPhysics rollout.
 */

import { SHEET, STONE, getAiLevelMeta } from './constants.js';
import { createStone, stepPhysics } from './icePhysics.js';
import { getHouseRankings, scoreEnd } from './curlingRules.js';

function evaluateCandidate(candidate, existingStones, sweepTrail, match) {
  const dx = candidate.aimX - SHEET.centerX;
  const dy = SHEET.teeY - SHEET.deliveryY;
  const len = Math.hypot(dx, dy) || 1;

  const shotStone = createStone({
    id: '__ai_sim__',
    team: 'ai',
    x: SHEET.centerX,
    y: SHEET.deliveryY,
    vx: (dx / len) * candidate.weight,
    vy: (dy / len) * candidate.weight,
    spin: candidate.spin,
  });

  const simStones = existingStones
    .filter((s) => s.alive)
    .map((s) => ({ ...s }));
  simStones.push(shotStone);

  const dt = 1 / 45;
  for (let step = 0; step < 300; step++) {
    const { moving } = stepPhysics(simStones, dt, {
      sweepTrail,
      isSweeping: false,
      activeStoneId: null,
      recordTrail: false,
    });
    if (!moving) break;
  }

  for (let i = 0; i < simStones.length; i++) {
    const s = simStones[i];
    if (s.alive && s.y - STONE.radius > SHEET.hogLineY) {
      s.alive = false;
    }
  }

  const endScore = scoreEnd(simStones);
  const rankings = getHouseRankings(simStones);

  let utility = 0;
  if (endScore.winner === 'ai') {
    utility += endScore.points * 120;
  } else if (endScore.winner === 'player') {
    utility -= endScore.points * 125;
  }

  for (let i = 0; i < rankings.length; i++) {
    const r = rankings[i];
    const closeness = Math.max(0, 1 - r.dist / SHEET.houseRadii[0]);
    if (r.team === 'ai') {
      utility += closeness * (i === 0 ? 48 : 22);
    } else {
      utility -= closeness * (i === 0 ? 44 : 18);
    }
  }

  const aiHoldsShot = rankings.length > 0 && rankings[0].team === 'ai';
  if (candidate.type === 'guard' && shotStone.alive) {
    const inGuardZone = shotStone.y > SHEET.teeY + SHEET.houseRadii[0] + 10 && shotStone.y < SHEET.hogLineY - 12;
    if (inGuardZone) {
      const centerBonus = Math.max(0, 1 - Math.abs(shotStone.x - SHEET.centerX) / 80);
      utility += aiHoldsShot ? 38 + centerBonus * 26 : 10 + centerBonus * 8;
    }
  }

  if (!shotStone.alive && candidate.type !== 'takeout') {
    utility -= 24;
  }

  if (shotStone.alive) {
    utility += Math.max(0, 1 - Math.abs(shotStone.x - SHEET.centerX) / 145) * 4;
  }

  const isLastStone = match.thrown.ai + 1 >= match.stonesPerTeam && match.hammer === 'ai';
  if (isLastStone && candidate.type === 'guard') {
    utility -= 35;
  }

  return utility;
}

export function chooseAiShot(stones, sweepTrail, match) {
  const candidates = [];

  const drawOffsets = [-46, -22, 0, 22, 46];
  const drawWeights = [362, 376, 390, 405];
  for (const offset of drawOffsets) {
    for (const weight of drawWeights) {
      for (const spin of [-1, 1]) {
        candidates.push({
          type: 'draw',
          label: 'DRAW',
          aimX: SHEET.centerX + offset,
          weight,
          spin,
        });
      }
    }
  }

  const guardOffsets = [-34, 0, 34];
  const guardWeights = [318, 336];
  for (const offset of guardOffsets) {
    for (const weight of guardWeights) {
      candidates.push({
        type: 'guard',
        label: 'GUARD',
        aimX: SHEET.centerX + offset,
        weight,
        spin: offset >= 0 ? -1 : 1,
      });
    }
  }

  const playerStones = stones.filter(
    (s) => s.alive && s.team === 'player' && s.y <= SHEET.hogLineY
  );
  for (const target of playerStones) {
    const dx = target.x - SHEET.centerX;
    const dy = target.y - SHEET.deliveryY;
    const scale = (SHEET.teeY - SHEET.deliveryY) / (dy || -1);
    const directAimX = SHEET.centerX + dx * scale;

    for (const spin of [-1, 1]) {
      candidates.push({
        type: 'takeout',
        label: 'TAKEOUT',
        aimX: Math.max(24, Math.min(SHEET.width - 24, directAimX - spin * 12)),
        weight: 575,
        spin,
      });
      candidates.push({
        type: 'takeout',
        label: 'TAKEOUT',
        aimX: Math.max(24, Math.min(SHEET.width - 24, directAimX - spin * 8)),
        weight: 650,
        spin,
      });
    }
  }

  const levelMeta = getAiLevelMeta(match.aiLevel);
  let best = candidates[0];
  let bestScore = -Infinity;

  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    let score = evaluateCandidate(c, stones, sweepTrail, match);
    if (c.type === 'takeout') {
      score -= levelMeta.takeoutPenalty;
    }
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }

  const jitterX = (Math.random() - 0.5) * levelMeta.jitterX;
  const jitterW = (Math.random() - 0.5) * levelMeta.jitterW;

  return {
    type: best.type,
    label: best.label,
    aimX: Math.max(20, Math.min(SHEET.width - 20, best.aimX + jitterX)),
    weight: Math.max(STONE.minWeight, Math.min(STONE.maxWeight, best.weight + jitterW)),
    spin: best.spin,
  };
}
