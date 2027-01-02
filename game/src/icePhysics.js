/**
 * Solstice Rink — 2D ice physics: friction, persistent glaze, sweeping, lateral curl,
 * elastic stone-to-stone collisions, out-of-bounds, and trajectory prediction.
 */

import { SHEET, STONE } from './constants.js';

export function createStone({ id, team, x, y, vx = 0, vy = 0, spin = 1 }) {
  return {
    id,
    team,
    x,
    y,
    vx,
    vy,
    spin: spin >= 0 ? 1 : -1,
    angle: 0,
    alive: true,
    swept: false,
  };
}

export function stepPhysics(stones, dt, options = {}) {
  const {
    sweepTrail = null,
    isSweeping = false,
    activeStoneId = null,
    recordTrail = true,
  } = options;

  const collisions = [];
  let moving = false;

  for (let i = 0; i < stones.length; i++) {
    const s = stones[i];
    if (!s.alive) continue;

    const speed = Math.hypot(s.vx, s.vy);
    if (speed <= STONE.stopSpeed) {
      s.vx = 0;
      s.vy = 0;
      s.swept = false;
      continue;
    }

    moving = true;
    const isActivelySwept = Boolean(isSweeping && s.id === activeStoneId);
    s.swept = isActivelySwept;

    const glaze = sweepTrail ? sweepTrail.getGlazeAt(s.x, s.y) : 0;
    let friction = STONE.baseFriction;
    if (isActivelySwept) {
      friction *= STONE.sweptFrictionFactor;
    } else if (glaze > 0) {
      friction *= 1 - glaze * (1 - STONE.glazeFrictionFactor);
    }

    const ux = s.vx / speed;
    const uy = s.vy / speed;
    const newSpeed = Math.max(0, speed - friction * dt);

    const curlFactor = isActivelySwept ? STONE.sweptCurlFactor : 1;
    const speedRatio = Math.min(1, speed / 95);
    const curlMag = STONE.curlAccel * curlFactor * speedRatio * dt;
    const perpX = -uy * s.spin;
    const perpY = ux * s.spin;

    s.vx = ux * newSpeed + perpX * curlMag;
    s.vy = uy * newSpeed + perpY * curlMag;

    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * (newSpeed / 120) * dt * 2.5;

    if (isActivelySwept && sweepTrail && recordTrail) {
      sweepTrail.addMark(s.x, s.y, ux, uy, s.team);
    }

    if (Math.hypot(s.vx, s.vy) <= STONE.stopSpeed) {
      s.vx = 0;
      s.vy = 0;
      s.swept = false;
    }
  }

  const minDist = STONE.radius * 2;
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (!a.alive) continue;

    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (!b.alive) continue;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 0 && dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (minDist - dist) * 0.5;

        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const vn = rvx * nx + rvy * ny;

        if (vn < 0) {
          const impulse = -(1 + STONE.restitution) * vn * 0.5;
          a.vx -= impulse * nx;
          a.vy -= impulse * ny;
          b.vx += impulse * nx;
          b.vy += impulse * ny;

          moving = true;
          collisions.push({
            x: (a.x + b.x) * 0.5,
            y: (a.y + b.y) * 0.5,
            speed: -vn,
            targetId: a.id === activeStoneId || b.id === activeStoneId
              ? (a.id === activeStoneId ? b.id : a.id)
              : null,
          });
        }
      }
    }
  }

  for (let i = 0; i < stones.length; i++) {
    const s = stones[i];
    if (!s.alive) continue;

    if (
      s.x - STONE.radius < 0 ||
      s.x + STONE.radius > SHEET.width ||
      s.y + STONE.radius < SHEET.backLineY ||
      s.y - STONE.radius > SHEET.length
    ) {
      s.alive = false;
      s.vx = 0;
      s.vy = 0;
      s.swept = false;
    }
  }

  return { moving, collisions };
}

/**
 * Predict both natural (no-sweep) and counterfactual full-sweep trajectories
 * using the exact physics integrator so players see how sweeping bends and extends the line.
 */
export function predictAimPath({ aimX, weight, spin, sweepTrail = null, stones = [] }) {
  const runSim = (sweeping) => {
    const dx = aimX - SHEET.centerX;
    const dy = SHEET.teeY - SHEET.deliveryY;
    const len = Math.hypot(dx, dy) || 1;

    const ghost = createStone({
      id: '__preview__',
      team: 'player',
      x: SHEET.centerX,
      y: SHEET.deliveryY,
      vx: (dx / len) * weight,
      vy: (dy / len) * weight,
      spin,
    });

    const simStones = stones
      .filter((s) => s.alive)
      .map((s) => ({ ...s }));
    simStones.push(ghost);

    const points = [{ x: ghost.x, y: ghost.y }];
    const dt = 1 / 60;
    let hitPoint = null;
    let targetHint = null;

    for (let step = 0; step < 380; step++) {
      const activeSweep = sweeping && ghost.y < SHEET.deliveryY - 24 && ghost.y > SHEET.backLineY;
      const { moving, collisions } = stepPhysics(simStones, dt, {
        sweepTrail,
        isSweeping: activeSweep,
        activeStoneId: '__preview__',
        recordTrail: false,
      });

      if (step % 2 === 0 && !hitPoint) {
        points.push({ x: ghost.x, y: ghost.y });
      }

      if (collisions.length > 0 && !hitPoint) {
        const c = collisions[0];
        hitPoint = { x: c.x, y: c.y };
        const target = simStones.find((st) => st.id === c.targetId);
        if (target) {
          const ts = Math.hypot(target.vx, target.vy) || 1;
          targetHint = {
            x: target.x,
            y: target.y,
            dx: (target.vx / ts) * Math.min(82, ts * 0.16),
            dy: (target.vy / ts) * Math.min(82, ts * 0.16),
          };
        }
        points.push({ x: ghost.x, y: ghost.y });
        const gs = Math.hypot(ghost.vx, ghost.vy);
        if (gs > 12) {
          points.push({
            x: ghost.x + (ghost.vx / gs) * Math.min(48, gs * 0.12),
            y: ghost.y + (ghost.vy / gs) * Math.min(48, gs * 0.12),
          });
        }
        break;
      }

      if (!ghost.alive || !moving) break;
    }

    if (!hitPoint) {
      points.push({ x: ghost.x, y: ghost.y });
    }

    return {
      points,
      endX: ghost.x,
      endY: ghost.y,
      alive: ghost.alive && !hitPoint,
      hitPoint,
      targetHint,
    };
  };

  const natural = runSim(false);
  const swept = runSim(true);
  const gainUnits = Math.hypot(swept.endX - natural.endX, swept.endY - natural.endY);
  const sweepGainM = Math.max(0, gainUnits * (1.8288 / SHEET.houseRadii[0]));

  return {
    ...natural,
    sweptPoints: swept.points,
    sweptEndX: swept.endX,
    sweptEndY: swept.endY,
    sweptAlive: swept.alive,
    sweepGainM,
  };
}
