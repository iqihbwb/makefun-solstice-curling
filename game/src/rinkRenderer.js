/**
 * Solstice Rink — Wide landscape (left-to-right) overhead 2D Canvas renderer.
 * Maps physics sheet space (hack y=856 -> tee y=200 -> back y=68, across x=0..372)
 * via a rigid +90° rotation so hack sits on the left and the large House sits on the right.
 */

import { LAYOUT, SHEET, STONE, getTeamMeta } from './constants.js';
import { drawArenaAtmosphere, drawAmbientFrost } from './arenaCrowd.js';
import { drawAthletesOnIce, drawCalloutBubble } from './athletes.js';

let pebblePatternCanvas = null;

function getPebbleCanvas() {
  if (pebblePatternCanvas) return pebblePatternCanvas;
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const g = c.getContext('2d');
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 240; i++) {
    const px = rand() * 96;
    const py = rand() * 96;
    const r = 0.6 + rand() * 1.1;
    g.fillStyle = rand() > 0.45 ? 'rgba(255, 255, 255, 0.36)' : 'rgba(148, 189, 224, 0.14)';
    g.beginPath();
    g.arc(px, py, r, 0, Math.PI * 2);
    g.fill();
  }
  pebblePatternCanvas = c;
  return c;
}

export function computeViewport(width, height) {
  const isCompact = height < 620 || width < 980;
  const rail = LAYOUT.rail;
  const padX = isCompact ? 14 : LAYOUT.padX;
  const topBarH = isCompact ? 112 : LAYOUT.topBarHeight;
  const topReserve = LAYOUT.topMargin + topBarH + (isCompact ? 10 : LAYOUT.topGap);
  const bottomReserve = isCompact ? 42 : LAYOUT.bottomReserved;

  const availW = Math.max(280, width - padX * 2 - rail * 2);
  const availH = Math.max(180, height - topReserve - bottomReserve - rail * 2);

  const scale = Math.min(availW / SHEET.length, availH / SHEET.width);
  const sheetWidthPx = SHEET.length * scale;
  const sheetHeightPx = SHEET.width * scale;
  const offsetX = (width - sheetWidthPx) * 0.5;
  const bandCenterY = topReserve + (height - topReserve - bottomReserve) * 0.5;
  const offsetY = bandCenterY - sheetHeightPx * 0.5;

  return {
    width,
    height,
    scale,
    offsetX,
    offsetY,
    sheetWidthPx,
    sheetHeightPx,
    topBarH,
    topReserve,
    bottomReserve,
    padX,
    rail,
  };
}

export function sheetToScreen(x, y, viewport) {
  return {
    x: viewport.offsetX + (SHEET.length - y) * viewport.scale,
    y: viewport.offsetY + x * viewport.scale,
  };
}

export function screenToSheet(px, py, viewport) {
  const lx = (px - viewport.offsetX) / viewport.scale;
  const ly = (py - viewport.offsetY) / viewport.scale;
  return {
    x: ly,
    y: SHEET.length - lx,
  };
}

function drawArenaBackdrop(ctx, viewport) {
  const { width, height, offsetX, offsetY, sheetWidthPx, sheetHeightPx } = viewport;

  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#09101c');
  bg.addColorStop(0.5, '#0f1a2b');
  bg.addColorStop(1, '#070c15');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const cx = offsetX + sheetWidthPx * 0.52;
  const cy = offsetY + sheetHeightPx * 0.5;
  const halo = ctx.createRadialGradient(
    cx,
    cy,
    sheetHeightPx * 0.25,
    cx,
    cy,
    sheetWidthPx * 0.64
  );
  halo.addColorStop(0, 'rgba(72, 152, 236, 0.2)');
  halo.addColorStop(0.6, 'rgba(32, 82, 148, 0.08)');
  halo.addColorStop(1, 'rgba(7, 12, 21, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(130, 165, 205, 0.05)';
  ctx.lineWidth = 1;
  for (let gx = 60; gx < width; gx += 120) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }
}

function drawTimberRails(ctx, viewport) {
  const rail = viewport.rail;
  const x = viewport.offsetX - rail;
  const y = viewport.offsetY - rail;
  const w = viewport.sheetWidthPx + rail * 2;
  const h = viewport.sheetHeightPx + rail * 2;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.62)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 8;

  const wood = ctx.createLinearGradient(0, y, 0, y + h);
  wood.addColorStop(0, '#5a3a24');
  wood.addColorStop(0.08, '#754b2f');
  wood.addColorStop(0.5, '#4b2f1c');
  wood.addColorStop(0.92, '#69432a');
  wood.addColorStop(1, '#3b2415');
  ctx.fillStyle = wood;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(222, 181, 122, 0.42)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(viewport.offsetX - 1.5, viewport.offsetY - 1.5, viewport.sheetWidthPx + 3, viewport.sheetHeightPx + 3, 2);
  ctx.stroke();

  const rivets = [
    [x + 7, y + 7],
    [x + w - 7, y + 7],
    [x + 7, y + h - 7],
    [x + w - 7, y + h - 7],
  ];
  ctx.fillStyle = '#c89b62';
  for (let i = 0; i < rivets.length; i++) {
    ctx.beginPath();
    ctx.arc(rivets[i][0], rivets[i][1], 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawIceSheet(ctx) {
  const ice = ctx.createLinearGradient(0, SHEET.length, 0, 0);
  ice.addColorStop(0, '#dceaf7');
  ice.addColorStop(0.28, '#e8f3fd');
  ice.addColorStop(0.68, '#f0f7ff');
  ice.addColorStop(1, '#e1eefb');
  ctx.fillStyle = ice;
  ctx.fillRect(0, 0, SHEET.width, SHEET.length);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.fillRect(SHEET.centerX - 58, 0, 116, SHEET.length);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(SHEET.centerX - 24, 0, 48, SHEET.length);

  const leftShade = ctx.createLinearGradient(0, 0, 28, 0);
  leftShade.addColorStop(0, 'rgba(130, 168, 206, 0.28)');
  leftShade.addColorStop(1, 'rgba(130, 168, 206, 0)');
  ctx.fillStyle = leftShade;
  ctx.fillRect(0, 0, 28, SHEET.length);

  const rightShade = ctx.createLinearGradient(SHEET.width - 28, 0, SHEET.width, 0);
  rightShade.addColorStop(0, 'rgba(130, 168, 206, 0)');
  rightShade.addColorStop(1, 'rgba(130, 168, 206, 0.28)');
  ctx.fillStyle = rightShade;
  ctx.fillRect(SHEET.width - 28, 0, 28, SHEET.length);

  const pattern = ctx.createPattern(getPebbleCanvas(), 'repeat');
  if (pattern) {
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, SHEET.width, SHEET.length);
  }
}

function drawHouseAndLines(ctx) {
  const cx = SHEET.centerX;
  const ty = SHEET.teeY;

  ctx.strokeStyle = 'rgba(30, 64, 118, 0.08)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, (SHEET.hogLineY + SHEET.deliveryY) * 0.5, 42, 0, Math.PI * 2);
  ctx.stroke();

  const ringColors = ['#1f5ec7', '#f7fbff', '#d93545', '#ffffff'];
  for (let i = 0; i < SHEET.houseRadii.length; i++) {
    ctx.beginPath();
    ctx.arc(cx, ty, SHEET.houseRadii[i], 0, Math.PI * 2);
    ctx.fillStyle = ringColors[i];
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(18, 38, 66, 0.26)';
  ctx.lineWidth = 1.1;
  for (let i = 0; i < SHEET.houseRadii.length; i++) {
    ctx.beginPath();
    ctx.arc(cx, ty, SHEET.houseRadii[i], 0, Math.PI * 2);
    ctx.stroke();
  }

  const houseSheen = ctx.createRadialGradient(cx - 28, ty - 32, 8, cx, ty, SHEET.houseRadii[0]);
  houseSheen.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
  houseSheen.addColorStop(0.6, 'rgba(255, 255, 255, 0.04)');
  houseSheen.addColorStop(1, 'rgba(12, 32, 64, 0.08)');
  ctx.fillStyle = houseSheen;
  ctx.beginPath();
  ctx.arc(cx, ty, SHEET.houseRadii[0], 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(26, 62, 112, 0.42)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx, 12);
  ctx.lineTo(cx, SHEET.hackY + 12);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(30, 68, 120, 0.22)';
  ctx.lineWidth = 1;
  for (let y = SHEET.hogLineY + 60; y < SHEET.deliveryY - 25; y += 60) {
    ctx.beginPath();
    ctx.moveTo(cx - 8, y);
    ctx.lineTo(cx + 8, y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(28, 56, 94, 0.72)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, SHEET.backLineY);
  ctx.lineTo(SHEET.width, SHEET.backLineY);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(28, 56, 94, 0.56)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, SHEET.teeY);
  ctx.lineTo(SHEET.width, SHEET.teeY);
  ctx.stroke();

  ctx.fillStyle = 'rgba(198, 42, 58, 0.16)';
  ctx.fillRect(0, SHEET.hogLineY - 5, SHEET.width, 10);
  ctx.strokeStyle = 'rgba(198, 42, 58, 0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, SHEET.hogLineY);
  ctx.lineTo(SHEET.width, SHEET.hogLineY);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(20, 38, 66, 0.75)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - 5, ty);
  ctx.lineTo(cx + 5, ty);
  ctx.moveTo(cx, ty - 5);
  ctx.lineTo(cx, ty + 5);
  ctx.stroke();

  ctx.fillStyle = '#1b2638';
  ctx.strokeStyle = 'rgba(148, 179, 214, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(cx - 24, SHEET.hackY - 5, 17, 10, 2);
  ctx.roundRect(cx + 7, SHEET.hackY - 5, 17, 10, 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(30, 68, 120, 0.42)';
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(cx, SHEET.deliveryY, STONE.radius + 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawUprightLabels(ctx, viewport) {
  const s = viewport.scale;
  ctx.save();
  ctx.textBaseline = 'top';

  const wm = sheetToScreen(SHEET.centerX, (SHEET.hogLineY + SHEET.deliveryY) * 0.5, viewport);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(28, 62, 110, 0.11)';
  ctx.font = `800 ${Math.round(14 * s)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.fillText('SOLSTICE', wm.x, wm.y - 6 * s);
  ctx.font = `700 ${Math.round(8 * s)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillText('CURLING CLUB', wm.x, wm.y + 8 * s);

  ctx.textBaseline = 'top';
  const labels = [
    { text: 'HACK', y: SHEET.hackY - 4, align: 'right', color: 'rgba(27, 46, 74, 0.58)' },
    { text: 'HOG LINE', y: SHEET.hogLineY - 7, align: 'right', color: 'rgba(176, 32, 48, 0.85)' },
    { text: 'TEE', y: SHEET.teeY - 5, align: 'right', color: 'rgba(22, 48, 84, 0.72)' },
    { text: 'BACK', y: SHEET.backLineY - 5, align: 'right', color: 'rgba(22, 48, 84, 0.78)' },
  ];
  ctx.font = `800 ${Math.max(10, Math.round(9 * s))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  for (let i = 0; i < labels.length; i++) {
    const lb = labels[i];
    const p = sheetToScreen(10, lb.y, viewport);
    ctx.textAlign = lb.align;
    ctx.fillStyle = lb.color;
    ctx.fillText(lb.text, p.x - 4, p.y);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.max(9, Math.round(8 * s))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  const r12 = sheetToScreen(SHEET.centerX + 112, SHEET.teeY, viewport);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.fillText("12'", r12.x, r12.y);

  const r4 = sheetToScreen(SHEET.centerX + 32, SHEET.teeY, viewport);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fillText("4'", r4.x, r4.y);

  ctx.restore();
}

function drawGlazeTrail(ctx, sweepTrail) {
  if (!sweepTrail || sweepTrail.marks.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const marks = sweepTrail.marks;
  let segStart = 0;
  while (segStart < marks.length) {
    const sid = marks[segStart].strokeId;
    const team = marks[segStart].team;
    let segEnd = segStart + 1;
    while (segEnd < marks.length && marks[segEnd].strokeId === sid) {
      segEnd += 1;
    }

    const avgIntensity = marks[Math.floor((segStart + segEnd - 1) * 0.5)].intensity;

    if (segEnd - segStart >= 2) {
      ctx.beginPath();
      ctx.moveTo(marks[segStart].x, marks[segStart].y);
      for (let i = segStart + 1; i < segEnd; i++) {
        ctx.lineTo(marks[i].x, marks[i].y);
      }

      ctx.strokeStyle =
        team === 'ai'
          ? `rgba(56, 152, 248, ${0.3 * avgIntensity})`
          : `rgba(14, 198, 255, ${0.38 * avgIntensity})`;
      ctx.lineWidth = 26;
      ctx.stroke();

      ctx.strokeStyle = `rgba(125, 226, 255, ${0.52 * avgIntensity})`;
      ctx.lineWidth = 14;
      ctx.stroke();

      ctx.strokeStyle = `rgba(244, 252, 255, ${0.72 * avgIntensity})`;
      ctx.lineWidth = 5;
      ctx.stroke();
    }

    for (let i = segStart; i < segEnd; i++) {
      const m = marks[i];
      const px = -m.uy;
      const py = m.ux;
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.42 * m.intensity})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(m.x - px * 8.5, m.y - py * 8.5);
      ctx.lineTo(m.x + px * 8.5, m.y + py * 8.5);
      ctx.stroke();

      if (i % 3 === 0) {
        ctx.fillStyle = `rgba(56, 189, 248, ${0.34 * m.intensity})`;
        ctx.beginPath();
        ctx.arc(m.x + px * 9, m.y + py * 9, 1.4, 0, Math.PI * 2);
        ctx.arc(m.x - px * 9, m.y - py * 9, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    segStart = segEnd;
  }

  ctx.restore();
}

function drawAimPreview(ctx, aimPreview, timeSec) {
  if (!aimPreview || !aimPreview.points || aimPreview.points.length < 2) return;

  ctx.save();

  // 1. Counterfactual SWEEP GHOST arc (straighter, longer cyan curve showing sweeping effect)
  if (aimPreview.sweptPoints && aimPreview.sweptPoints.length >= 2) {
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.58)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([4, 4]);
    ctx.lineDashOffset = -timeSec * 34;
    ctx.beginPath();
    ctx.moveTo(aimPreview.sweptPoints[0].x, aimPreview.sweptPoints[0].y);
    for (let i = 1; i < aimPreview.sweptPoints.length; i++) {
      ctx.lineTo(aimPreview.sweptPoints[i].x, aimPreview.sweptPoints[i].y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    if (aimPreview.sweptAlive) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.strokeStyle = 'rgba(2, 132, 199, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(aimPreview.sweptEndX, aimPreview.sweptEndY, STONE.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // 2. Natural NO-SWEEP trajectory (red dashed curve)
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.lineWidth = 4.2;
  ctx.setLineDash([7, 6]);
  ctx.lineDashOffset = -timeSec * 26;
  ctx.beginPath();
  ctx.moveTo(aimPreview.points[0].x, aimPreview.points[0].y);
  for (let i = 1; i < aimPreview.points.length; i++) {
    ctx.lineTo(aimPreview.points[i].x, aimPreview.points[i].y);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(220, 53, 69, 0.92)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 6]);
  ctx.lineDashOffset = -timeSec * 26;
  ctx.beginPath();
  ctx.moveTo(aimPreview.points[0].x, aimPreview.points[0].y);
  for (let i = 1; i < aimPreview.points.length; i++) {
    ctx.lineTo(aimPreview.points[i].x, aimPreview.points[i].y);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  if (aimPreview.alive) {
    ctx.fillStyle = 'rgba(220, 53, 69, 0.16)';
    ctx.strokeStyle = 'rgba(220, 53, 69, 0.92)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(aimPreview.endX, aimPreview.endY, STONE.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(aimPreview.endX, aimPreview.endY, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  if (aimPreview.hitPoint) {
    ctx.strokeStyle = '#f59e0b';
    ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(aimPreview.hitPoint.x, aimPreview.hitPoint.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (aimPreview.targetHint) {
      const th = aimPreview.targetHint;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(th.x, th.y);
      ctx.lineTo(th.x + th.dx, th.y + th.dy);
      ctx.stroke();

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(th.x + th.dx, th.y + th.dy, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawStone(ctx, stone, isShotRock = false, timeSec = 0) {
  const meta = getTeamMeta(stone.team);
  const r = STONE.radius;

  ctx.save();
  ctx.translate(stone.x, stone.y);

  ctx.fillStyle = 'rgba(9, 18, 34, 0.34)';
  ctx.beginPath();
  ctx.arc(2.2, 1.4, r + 1.2, 0, Math.PI * 2);
  ctx.fill();

  if (isShotRock) {
    const pulse = 1 + Math.sin(timeSec * 5) * 0.08;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, r + 4.2 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r + 7.2 * pulse, 0, Math.PI * 2);
    ctx.stroke();
  }

  const gran = ctx.createRadialGradient(-3.5, -3.5, 2, 0, 0, r);
  gran.addColorStop(0, '#b0b7c2');
  gran.addColorStop(0.6, meta.granite);
  gran.addColorStop(1, meta.graniteDark);
  ctx.fillStyle = gran;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(-0.5, -0.5, r - 1.5, Math.PI * 0.9, Math.PI * 1.9);
  ctx.stroke();

  const cap = ctx.createRadialGradient(-2, -2, 1, 0, 0, r * 0.68);
  cap.addColorStop(0, meta.mid);
  cap.addColorStop(0.7, meta.primary);
  cap.addColorStop(1, meta.dark);
  ctx.fillStyle = cap;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.beginPath();
  ctx.arc(-1.8, -1.8, r * 0.34, Math.PI * 0.9, Math.PI * 2.0);
  ctx.fill();

  ctx.rotate(stone.angle);
  ctx.fillStyle = meta.dark;
  ctx.beginPath();
  ctx.roundRect(-2.6, -r * 0.5, 5.2, r * 1.0, 2.6);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(0, -r * 0.3, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawBroom(ctx, stone, timeSec) {
  if (!stone || !stone.alive) return;
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < STONE.stopSpeed) return;

  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  const perpX = -uy;
  const perpY = ux;

  const osc = Math.sin(timeSec * 30) * 12.5;
  const bx = stone.x + ux * (STONE.radius + 14) + perpX * osc;
  const by = stone.y + uy * (STONE.radius + 14) + perpY * osc;

  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(Math.atan2(uy, ux) + Math.PI * 0.5);

  const spray = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
  spray.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  spray.addColorStop(0.45, 'rgba(56, 189, 248, 0.58)');
  spray.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = spray;
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(11, 20, 34, 0.32)';
  ctx.beginPath();
  ctx.roundRect(-12, -2, 26, 9, 3);
  ctx.fill();

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 5.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(22, 26);
  ctx.stroke();

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(22, 26);
  ctx.stroke();

  ctx.fillStyle = '#0c1626';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-13, -4.5, 26, 9, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#e0f7ff';
  ctx.fillRect(-10, -1.2, 20, 2.4);

  ctx.restore();
}

function drawSparks(ctx, sparks) {
  if (!sparks || sparks.length === 0) return;
  ctx.save();
  for (let i = 0; i < sparks.length; i++) {
    const sp = sparks[i];
    const alpha = Math.max(0, sp.life / sp.maxLife);
    ctx.fillStyle = sp.color
      ? sp.color.replace('{a}', alpha.toFixed(3))
      : `rgba(255, 214, 102, ${alpha})`;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, (sp.size || 2.1) * alpha + 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDeliveryGhostStone(ctx, state) {
  if (state.match.phase !== 'aim') return;
  drawStone(
    ctx,
    {
      team: 'player',
      x: SHEET.centerX,
      y: SHEET.deliveryY,
      angle: state.spin > 0 ? 0.35 : -0.35,
    },
    false,
    state.timeSec
  );
}

function drawRipples(ctx, ripples) {
  if (!ripples || ripples.length === 0) return;
  ctx.save();
  for (let i = 0; i < ripples.length; i++) {
    const rp = ripples[i];
    const t = 1 - rp.life / rp.maxLife;
    const radius = rp.startR + t * rp.maxR;
    const alpha = Math.max(0, (1 - t) * 0.72);
    ctx.strokeStyle = rp.color.replace('{a}', alpha.toFixed(3));
    ctx.lineWidth = Math.max(1, 3.2 * (1 - t));
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderRink(ctx, state, viewport) {
  drawArenaBackdrop(ctx, viewport);
  drawTimberRails(ctx, viewport);

  ctx.save();
  ctx.translate(viewport.offsetX, viewport.offsetY);
  ctx.scale(viewport.scale, viewport.scale);

  ctx.beginPath();
  ctx.rect(0, 0, SHEET.length, SHEET.width);
  ctx.clip();

  ctx.translate(SHEET.length, 0);
  ctx.rotate(Math.PI * 0.5);

  drawIceSheet(ctx);
  drawHouseAndLines(ctx);
  drawGlazeTrail(ctx, state.sweepTrail);
  drawRipples(ctx, state.ripples);

  if (state.match.phase === 'aim' && state.aimPreview) {
    drawAimPreview(ctx, state.aimPreview, state.timeSec);
  }

  for (let i = 0; i < state.stones.length; i++) {
    const s = state.stones[i];
    if (!s.alive) continue;
    drawStone(ctx, s, s.id === state.shotRockId, state.timeSec);
  }

  drawDeliveryGhostStone(ctx, state);
  drawAthletesOnIce(ctx, state);

  if (state.isSweeping && state.activeStone) {
    drawBroom(ctx, state.activeStone, state.timeSec);
  }

  drawSparks(ctx, state.sparks);
  ctx.restore();

  drawArenaAtmosphere(ctx, state, viewport);
  drawAmbientFrost(ctx, viewport, state.timeSec);
  drawUprightLabels(ctx, viewport);

  // Draw crisp upright SWEEP GHOST gain pill near the swept ghost ring when aiming
  if (state.match.phase === 'aim' && state.aimPreview && state.aimPreview.sweptAlive && state.aimPreview.sweepGainM >= 0.25) {
    const sp = sheetToScreen(state.aimPreview.sweptEndX, state.aimPreview.sweptEndY, viewport);
    const label = `SWEEP +${state.aimPreview.sweepGainM.toFixed(1)}m`;
    ctx.save();
    ctx.font = '800 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    const tw = ctx.measureText(label).width + 12;
    const lx = Math.min(viewport.offsetX + viewport.sheetWidthPx - tw - 6, Math.max(viewport.offsetX + 6, sp.x - tw * 0.5));
    const ly = Math.max(viewport.offsetY + 6, sp.y - 28);
    ctx.fillStyle = 'rgba(12, 30, 52, 0.9)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(lx, ly, tw, 16, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7dd3fc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, lx + tw * 0.5, ly + 8.5);
    ctx.restore();
  }

  drawCalloutBubble(ctx, state, viewport);
}
