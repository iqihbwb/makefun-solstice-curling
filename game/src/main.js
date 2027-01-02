/**
 * Solstice Rink — Main game controller, input handling, fixed-cap loop, and state wiring.
 */

import { AI_LEVELS, SHEET, STONE } from './constants.js';
import { createStone, predictAimPath, stepPhysics } from './icePhysics.js';
import { SweepTrail } from './sweepTrail.js';
import { advanceTurn, createMatchState, getHouseRankings, isInFreeGuardZone, startNextEnd } from './curlingRules.js';
import { chooseAiShot } from './aiSkip.js';
import { measureHouseCaliper } from './caliper.js';
import { buildShotCall } from './shotCalls.js';
import { SoundEngine } from './soundEngine.js';
import { computeViewport, renderRink, screenToSheet } from './rinkRenderer.js';
import { getHudHitRegions, renderHud } from './hudBoard.js';

const canvas = document.getElementById('rink-canvas');
const ctx = canvas.getContext('2d');

const sweepTrail = new SweepTrail();
const sound = new SoundEngine();

const state = {
  match: createMatchState(),
  stones: [],
  activeStone: null,
  nextStoneId: 1,
  aimX: SHEET.centerX,
  weight: STONE.defaultWeight,
  spin: 1,
  aimPreview: null,
  isSweeping: false,
  sweepHeld: false,
  sweepTrail,
  sparks: [],
  ripples: [],
  shotRockId: null,
  shotRockTeam: null,
  shotRockCount: 0,
  caliper: { ranked: [], shot: null, runnerUp: null, isTightMeasure: false },
  activeShotCall: 'draw',
  preShotGuards: [],
  statusBanner: '',
  bannerTimer: 0,
  skipCallout: '',
  skipCalloutTimer: 0,
  skipCalloutTeam: 'ai',
  releaseTimer: 0,
  celebrateTimer: 0,
  lastEventTeam: 'ai',
  crowdExcitement: 0,
  aiTimer: 0,
  sweepSoundTimer: 0,
  timeSec: 0,
  muted: false,
};

let viewW = window.innerWidth;
let viewH = window.innerHeight;
let dpr = Math.min(2, window.devicePixelRatio || 1);
let viewport = computeViewport(viewW, viewH);

function resize() {
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  canvas.style.width = `${viewW}px`;
  canvas.style.height = `${viewH}px`;
  viewport = computeViewport(viewW, viewH);
}

window.addEventListener('resize', resize);
resize();

function setBanner(msg, duration = 2.0) {
  state.statusBanner = msg;
  state.bannerTimer = duration;
}

function setSkipCallout(msg, team, duration = 2.1) {
  state.skipCallout = msg;
  state.skipCalloutTeam = team;
  state.skipCalloutTimer = duration;
}

function spawnRipple(x, y, maxR = 46, color = 'rgba(251, 191, 36, {a})') {
  state.ripples.push({
    x,
    y,
    startR: STONE.radius * 0.8,
    maxR,
    life: 0.52,
    maxLife: 0.52,
    color,
  });
}

function updateHouseStatus() {
  const rankings = getHouseRankings(state.stones);
  state.caliper = measureHouseCaliper(state.stones);
  if (rankings.length === 0) {
    state.shotRockId = null;
    state.shotRockTeam = null;
    state.shotRockCount = 0;
    return;
  }
  const leadTeam = rankings[0].team;
  let count = 0;
  for (let i = 0; i < rankings.length; i++) {
    if (rankings[i].team === leadTeam) count += 1;
    else break;
  }
  state.shotRockId = rankings[0].stone.id;
  state.shotRockTeam = leadTeam;
  state.shotRockCount = count;
}

function applyShotCall(callId) {
  const call = buildShotCall(callId, state.stones, state.spin);
  state.activeShotCall = call.callId;
  state.aimX = call.aimX;
  state.weight = call.weight;
  state.spin = call.spin;
  refreshAimPreview();
  setSkipCallout(call.label === 'FREEZE' ? 'FREEZE IT!' : call.label === 'TAKEOUT' ? 'TAKE IT OUT!' : call.label === 'GUARD' ? 'GUARD CENTER' : 'DRAW BUTTON!', 'player', 1.4);
}

function cycleAiLevel() {
  const idx = AI_LEVELS.findIndex((l) => l.id === state.match.aiLevel);
  const next = AI_LEVELS[(idx + 1) % AI_LEVELS.length];
  state.match.aiLevel = next.id;
  setBanner(`AI SKIP DIFFICULTY: ${next.label}`, 1.5);
}

function refreshAimPreview() {
  if (state.match.phase !== 'aim') {
    state.aimPreview = null;
    return;
  }
  state.aimPreview = predictAimPath({
    aimX: state.aimX,
    weight: state.weight,
    spin: state.spin,
    sweepTrail,
    stones: state.stones,
  });
}

function spawnImpactSparks(x, y, speed) {
  const count = Math.min(18, Math.max(6, Math.round(speed / 28)));
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 28 + Math.random() * 88;
    const life = 0.35 + Math.random() * 0.25;
    state.sparks.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      life,
      maxLife: life,
      size: 2.2 + Math.random() * 1.4,
      color: i % 2 === 0 ? 'rgba(255, 214, 102, {a})' : 'rgba(186, 238, 255, {a})',
    });
  }
}

function spawnSweepFrost(stone) {
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < STONE.stopSpeed) return;
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  const perpX = -uy;
  const perpY = ux;
  const ox = Math.sin(state.timeSec * 30) * 11;
  const fx = stone.x + ux * (STONE.radius + 14) + perpX * ox;
  const fy = stone.y + uy * (STONE.radius + 14) + perpY * ox;

  for (let i = 0; i < 2; i++) {
    const spread = (Math.random() - 0.5) * 42;
    const life = 0.22 + Math.random() * 0.16;
    state.sparks.push({
      x: fx,
      y: fy,
      vx: perpX * spread - ux * 18,
      vy: perpY * spread - uy * 18,
      life,
      maxLife: life,
      size: 1.9,
      color: i === 0 ? 'rgba(255, 255, 255, {a})' : 'rgba(56, 189, 248, {a})',
    });
  }
}

function resetMatch() {
  const keepLevel = state.match.aiLevel || 'pro';
  state.match = createMatchState(keepLevel);
  state.stones = [];
  state.activeStone = null;
  state.nextStoneId = 1;
  state.aimX = SHEET.centerX;
  state.weight = STONE.defaultWeight;
  state.spin = 1;
  state.activeShotCall = 'draw';
  state.preShotGuards = [];
  state.aimPreview = null;
  state.isSweeping = false;
  state.sweepHeld = false;
  state.sparks = [];
  state.ripples = [];
  state.releaseTimer = 0;
  state.celebrateTimer = 0;
  state.crowdExcitement = 0;
  state.aiTimer = 0;
  sweepTrail.clear();
  updateHouseStatus();
  setBanner('NEW MATCH — COBALT LEADS END 1', 1.8);
  setSkipCallout('GOOD ICE!', 'ai', 2.0);
}

function throwStone(team, aimX, weight, spin) {
  const dx = aimX - SHEET.centerX;
  const dy = SHEET.teeY - SHEET.deliveryY;
  const len = Math.hypot(dx, dy) || 1;
  sweepTrail.resetStroke();

  state.preShotGuards = state.stones
    .filter((s) => isInFreeGuardZone(s))
    .map((s) => ({ id: s.id, team: s.team, x: s.x, y: s.y }));

  const stone = createStone({
    id: `${team}_${state.nextStoneId++}`,
    team,
    x: SHEET.centerX,
    y: SHEET.deliveryY,
    vx: (dx / len) * weight,
    vy: (dy / len) * weight,
    spin,
  });

  state.stones.push(stone);
  state.activeStone = stone;
  state.match.thrown[team] += 1;
  state.match.phase = 'sliding';
  state.aimPreview = null;
  state.sweepHeld = false;
  state.isSweeping = false;
  state.releaseTimer = 0.55;
  state.lastEventTeam = team;
  sound.playLaunch(weight);
}

function handleActionTrigger() {
  const { phase } = state.match;
  if (phase === 'aim') {
    throwStone('player', state.aimX, state.weight, state.spin);
  } else if (phase === 'end_summary') {
    state.stones = [];
    state.activeStone = null;
    state.isSweeping = false;
    state.sweepHeld = false;
    state.aiTimer = 0;
    sweepTrail.fadeAfterEnd(0.55);
    startNextEnd(state.match);
    updateHouseStatus();
    refreshAimPreview();
    setBanner(`END ${state.match.end} START`, 1.6);
  } else if (phase === 'match_over') {
    resetMatch();
  }
}

function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }

  if (e.code === 'ArrowUp' || e.code === 'KeyW') {
    state.aimX = Math.max(18, state.aimX - 7);
    refreshAimPreview();
  } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
    state.aimX = Math.min(SHEET.width - 18, state.aimX + 7);
    refreshAimPreview();
  } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    state.weight = Math.min(STONE.maxWeight, state.weight + 14);
    refreshAimPreview();
  } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
    state.weight = Math.max(STONE.minWeight, state.weight - 14);
    refreshAimPreview();
  } else if (e.code === 'KeyQ') {
    state.spin = -1;
    refreshAimPreview();
  } else if (e.code === 'KeyE') {
    state.spin = 1;
    refreshAimPreview();
  } else if (e.code === 'Digit1' && state.match.phase === 'aim') {
    applyShotCall('draw');
  } else if (e.code === 'Digit2' && state.match.phase === 'aim') {
    applyShotCall('guard');
  } else if (e.code === 'Digit3' && state.match.phase === 'aim') {
    applyShotCall('freeze');
  } else if (e.code === 'Digit4' && state.match.phase === 'aim') {
    applyShotCall('takeout');
  } else if (e.code === 'KeyM') {
    state.muted = !state.muted;
    sound.muted = state.muted;
  } else if (e.code === 'Space') {
    if (state.match.phase === 'sliding' && state.match.turn === 'player') {
      state.sweepHeld = true;
    } else if (!e.repeat) {
      handleActionTrigger();
    }
  } else if (e.code === 'KeyR') {
    resetMatch();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    state.sweepHeld = false;
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (state.match.phase !== 'aim') return;
  const rect = canvas.getBoundingClientRect();
  const px = e.clientX - rect.left;
  const py = e.clientY - rect.top;
  const sheet = screenToSheet(px, py, viewport);

  if (sheet.y < SHEET.deliveryY - 25) {
    const t = (SHEET.teeY - SHEET.deliveryY) / (sheet.y - SHEET.deliveryY);
    const projectedX = SHEET.centerX + (sheet.x - SHEET.centerX) * t;
    state.aimX = Math.max(18, Math.min(SHEET.width - 18, projectedX));
    refreshAimPreview();
  }
});

canvas.addEventListener(
  'wheel',
  (e) => {
    if (state.match.phase !== 'aim') return;
    state.weight = Math.max(
      STONE.minWeight,
      Math.min(STONE.maxWeight, state.weight - Math.sign(e.deltaY) * 14)
    );
    refreshAimPreview();
  },
  { passive: true }
);

canvas.addEventListener('pointerdown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const px = e.clientX - rect.left;
  const py = e.clientY - rect.top;
  const hits = getHudHitRegions(viewW, viewH);

  if (pointInRect(px, py, hits.spin)) {
    state.spin = state.spin > 0 ? -1 : 1;
    refreshAimPreview();
    return;
  }
  if (pointInRect(px, py, hits.sound)) {
    state.muted = !state.muted;
    sound.muted = state.muted;
    return;
  }
  if (pointInRect(px, py, hits.reset)) {
    resetMatch();
    return;
  }
  if (pointInRect(px, py, hits.aiLevel)) {
    cycleAiLevel();
    return;
  }
  if (state.match.phase === 'aim' && hits.shotCalls) {
    for (let i = 0; i < hits.shotCalls.length; i++) {
      if (pointInRect(px, py, hits.shotCalls[i])) {
        applyShotCall(hits.shotCalls[i].id);
        return;
      }
    }
  }

  sound.ensureContext();
  if (state.match.phase === 'sliding' && state.match.turn === 'player') {
    state.sweepHeld = true;
  } else {
    handleActionTrigger();
  }
});

window.addEventListener('pointerup', () => {
  state.sweepHeld = false;
});

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.033, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  state.timeSec += dt;

  if (state.bannerTimer > 0) {
    state.bannerTimer -= dt;
    if (state.bannerTimer <= 0) state.statusBanner = '';
  }
  if (state.skipCalloutTimer > 0) {
    state.skipCalloutTimer -= dt;
    if (state.skipCalloutTimer <= 0) state.skipCallout = '';
  }
  if (state.releaseTimer > 0) {
    state.releaseTimer = Math.max(0, state.releaseTimer - dt);
  }
  if (state.celebrateTimer > 0) {
    state.celebrateTimer = Math.max(0, state.celebrateTimer - dt);
  }
  if (state.crowdExcitement > 0) {
    state.crowdExcitement = Math.max(0, state.crowdExcitement - dt * 0.65);
  }

  const phase = state.match.phase;
  if (phase === 'ai_think') {
    state.aiTimer += dt;
    if (state.aiTimer >= 0.65) {
      state.aiTimer = 0;
      const shot = chooseAiShot(state.stones, sweepTrail, state.match);
      throwStone('ai', shot.aimX, shot.weight, shot.spin);
      setBanner(`COBALT CALL: ${shot.label}`, 1.7);
      setSkipCallout(
        shot.label === 'TAKEOUT' ? 'TAKE IT OUT!' : shot.label === 'GUARD' ? 'GUARD CENTER' : 'DRAW BUTTON!',
        'ai',
        2.0
      );
    }
  } else if (phase === 'sliding') {
    const active = state.activeStone;
    let sweeping = false;

    if (active && active.alive) {
      const spd = Math.hypot(active.vx, active.vy);
      if (active.team === 'player') {
        sweeping = state.sweepHeld && spd > STONE.stopSpeed && active.y < SHEET.deliveryY - 24;
      } else {
        sweeping =
          spd > 18 &&
          spd < 285 &&
          active.y > SHEET.teeY + 18 &&
          active.y < SHEET.hogLineY + 150;
      }
    }

    state.isSweeping = sweeping;
    if (sweeping && active) {
      state.sweepSoundTimer += dt;
      if (state.sweepSoundTimer > 0.085) {
        state.sweepSoundTimer = 0;
        sound.playSweepTick();
      }
      spawnSweepFrost(active);
      if (state.skipCalloutTimer < 0.25) {
        setSkipCallout('HARD! HARD!', active.team, 0.9);
      }
    }

    const { moving, collisions } = stepPhysics(state.stones, dt, {
      sweepTrail,
      isSweeping: sweeping,
      activeStoneId: active ? active.id : null,
      recordTrail: true,
    });

    if (collisions.length > 0) {
      for (let i = 0; i < collisions.length; i++) {
        const c = collisions[i];
        sound.playCollide(c.speed);
        spawnImpactSparks(c.x, c.y, c.speed);
        spawnRipple(c.x, c.y, c.speed > 180 ? 58 : 38);
        state.crowdExcitement = Math.min(1, state.crowdExcitement + (c.speed > 180 ? 0.85 : 0.4));
        if (c.speed > 180) {
          setBanner('SOLID HIT — TAKEOUT!', 1.3);
          setSkipCallout('NICE HIT!!', active ? active.team : state.match.turn, 1.5);
          state.celebrateTimer = 1.4;
          state.lastEventTeam = active ? active.team : state.match.turn;
        }
      }
    }

    updateHouseStatus();

    if (!moving) {
      state.activeStone = null;
      state.isSweeping = false;
      state.sweepHeld = false;
      const summary = advanceTurn(state.match, state.stones, state.preShotGuards);
      state.preShotGuards = [];
      if (state.match.fgzViolation) {
        setBanner('FGZ VIOLATION — GUARD RESTORED', 2.0);
      }
      updateHouseStatus();
      refreshAimPreview();
      if (summary) {
        sound.playEndChime(summary.winner === 'player');
        state.crowdExcitement = 1.0;
        state.celebrateTimer = 3.0;
        state.lastEventTeam = summary.winner || 'player';
        setSkipCallout(
          summary.winner ? `YES! +${summary.points}` : 'BLANK END',
          summary.winner || 'player',
          2.6
        );
      } else if (state.match.phase === 'aim') {
        setSkipCallout('TO MY BROOM!', 'player', 1.6);
      }
    }
  }

  for (let i = state.sparks.length - 1; i >= 0; i--) {
    const sp = state.sparks[i];
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
    sp.life -= dt;
    if (sp.life <= 0) state.sparks.splice(i, 1);
  }
  for (let i = state.ripples.length - 1; i >= 0; i--) {
    const rp = state.ripples[i];
    rp.life -= dt;
    if (rp.life <= 0) state.ripples.splice(i, 1);
  }

  ctx.save();
  ctx.scale(dpr, dpr);
  renderRink(ctx, state, viewport);
  renderHud(ctx, state, viewport);
  ctx.restore();

  requestAnimationFrame(loop);
}

updateHouseStatus();
requestAnimationFrame(loop);
