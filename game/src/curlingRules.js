/**
 * Solstice Rink — Curling match rules, house ranking, end scoring, and turn progression.
 */

import { MATCH, SHEET, STONE } from './constants.js';

export function createMatchState() {
  return {
    end: 1,
    totalEnds: MATCH.totalEnds,
    stonesPerTeam: MATCH.stonesPerTeam,
    hammer: 'player',
    turn: 'ai',
    phase: 'ai_think',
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

export function advanceTurn(match, stones) {
  for (let i = 0; i < stones.length; i++) {
    const s = stones[i];
    if (s.alive && s.y - STONE.radius > SHEET.hogLineY) {
      s.alive = false;
    }
  }

  const totalThrown = match.thrown.player + match.thrown.ai;
  const totalPerEnd = match.stonesPerTeam * 2;

  if (totalThrown >= totalPerEnd) {
    const result = scoreEnd(stones);
    if (result.winner === 'player') {
      match.scores.player += result.points;
    } else if (result.winner === 'ai') {
      match.scores.ai += result.points;
    }

    const summary = {
      end: match.end,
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

    match.phase = match.end >= match.totalEnds ? 'match_over' : 'end_summary';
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
  match.end += 1;
  match.thrown.player = 0;
  match.thrown.ai = 0;
  match.lastEndResult = null;
  match.turn = match.hammer === 'player' ? 'ai' : 'player';
  match.phase = match.turn === 'ai' ? 'ai_think' : 'aim';
}
