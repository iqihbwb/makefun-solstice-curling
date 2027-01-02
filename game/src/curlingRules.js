/**
 * Solstice Rink — Curling match rules, house ranking, end scoring, and turn progression.
 */

import { MATCH, SHEET, STONE } from './constants.js';

export function createMatchState(aiLevel = 'pro') {
  return {
    end: 1,
    totalEnds: MATCH.totalEnds,
    stonesPerTeam: MATCH.stonesPerTeam,
    hammer: 'player',
    turn: 'ai',
    phase: 'ai_think',
    aiLevel,
    isExtraEnd: false,
    fgzActive: true,
    fgzViolation: false,
    scores: {
      player: 0,
      ai: 0,
    },
    endHistory: [],
    thrown: {
      player: 0,
      ai: 0,
    },
    lastEndResult: null,
  };
}

/**
 * Determine whether a stone is positioned inside the Free Guard Zone
 * (across the hog line, short of the tee line, and outside the 12-ft house).
 */
export function isInFreeGuardZone(stone) {
  if (!stone || !stone.alive) return false;
  if (stone.y - STONE.radius > SHEET.hogLineY) return false;
  if (stone.y <= SHEET.teeY) return false;
  const dist = Math.hypot(stone.x - SHEET.centerX, stone.y - SHEET.teeY);
  return dist > SHEET.houseRadii[0] + STONE.radius;
}

export function getHouseRankings(stones) {
  const maxHouseDist = SHEET.houseRadii[0] + STONE.radius;
  const inHouse = [];

  for (let i = 0; i < stones.length; i++) {
    const s = stones[i];
    if (!s.alive) continue;
    const dist = Math.hypot(s.x - SHEET.centerX, s.y - SHEET.teeY);
    if (dist <= maxHouseDist) {
      inHouse.push({
        stone: s,
        team: s.team,
        dist,
      });
    }
  }

  inHouse.sort((a, b) => a.dist - b.dist);
  return inHouse;
}

export function scoreEnd(stones) {
  const rankings = getHouseRankings(stones);
  if (rankings.length === 0) {
    return {
      winner: null,
      points: 0,
      shotTeam: null,
      rankings,
    };
  }

  const shotTeam = rankings[0].team;
  let points = 0;
  for (let i = 0; i < rankings.length; i++) {
    if (rankings[i].team === shotTeam) {
      points += 1;
    } else {
      break;
    }
  }

  return {
    winner: shotTeam,
    points,
    shotTeam,
    rankings,
  };
}

export function advanceTurn(match, stones, preShotGuards = []) {
  for (let i = 0; i < stones.length; i++) {
    const s = stones[i];
    if (s.alive && s.y - STONE.radius > SHEET.hogLineY) {
      s.alive = false;
    }
  }

  // Enforce Free Guard Zone: an opponent guard in the FGZ removed during early stones is restored
  match.fgzViolation = false;
  if (match.fgzActive && preShotGuards.length > 0) {
    for (let i = 0; i < preShotGuards.length; i++) {
      const snap = preShotGuards[i];
      if (snap.team === match.turn) continue;
      const live = stones.find((s) => s.id === snap.id);
      if (live && !live.alive) {
        live.alive = true;
        live.x = snap.x;
        live.y = snap.y;
        live.vx = 0;
        live.vy = 0;
        match.fgzViolation = true;
      }
    }
  }

  const totalThrown = match.thrown.player + match.thrown.ai;
  const totalPerEnd = match.stonesPerTeam * 2;
  match.fgzActive = totalThrown < MATCH.fgzStones;

  if (totalThrown >= totalPerEnd) {
    const result = scoreEnd(stones);
    if (result.winner === 'player') {
      match.scores.player += result.points;
    } else if (result.winner === 'ai') {
      match.scores.ai += result.points;
    }

    const summary = {
      end: match.end,
      isExtraEnd: match.isExtraEnd,
      winner: result.winner,
      points: result.points,
      playerScore: match.scores.player,
      aiScore: match.scores.ai,
    };

    match.endHistory.push(summary);
    match.lastEndResult = summary;

    if (result.winner === 'player') {
      match.hammer = 'ai';
    } else if (result.winner === 'ai') {
      match.hammer = 'player';
    }

    const tiedAtRegulation = match.end >= match.totalEnds && match.scores.player === match.scores.ai;
    if (tiedAtRegulation) {
      match.phase = 'end_summary';
    } else {
      match.phase = match.end >= match.totalEnds ? 'match_over' : 'end_summary';
    }
    return summary;
  }

  const nextTurn = match.turn === 'player' ? 'ai' : 'player';
  const nextRemaining = match.stonesPerTeam - match.thrown[nextTurn];
  if (nextRemaining > 0) {
    match.turn = nextTurn;
  }

  match.phase = match.turn === 'ai' ? 'ai_think' : 'aim';
  return null;
}

export function startNextEnd(match) {
  const goingExtra = match.end >= match.totalEnds && match.scores.player === match.scores.ai;
  match.end += 1;
  match.isExtraEnd = goingExtra;
  match.thrown.player = 0;
  match.thrown.ai = 0;
  match.fgzActive = true;
  match.fgzViolation = false;
  match.lastEndResult = null;
  match.turn = match.hammer === 'player' ? 'ai' : 'player';
  match.phase = match.turn === 'ai' ? 'ai_think' : 'aim';
}
