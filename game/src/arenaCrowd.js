/**
 * Solstice Rink — Rich festival arena atmosphere around the curling sheet.
 */

import { TEAMS } from './constants.js';

const JACKET_COLORS = [
  '#dc3545', '#e11d48', '#2563eb', '#0284c7',
  '#d97706', '#059669', '#7c3aed', '#475569',
  '#f59e0b', '#0d9488', '#be123c', '#1d4ed8',
];
const HAT_COLORS = [
  '#fef3c7', '#fee2e2', '#dbeafe', '#e0f2fe',
  '#fde68a', '#f1f5f9', '#fecaca', '#bfdbfe',
];
const SKIN_COLORS = ['#f6d0b1', '#e8b48e', '#c6865c', '#f8dcc4', '#d8a07a'];

function seeded(i) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function drawBoardBanners(ctx, viewport) {
  const { offsetX, offsetY, sheetWidthPx, sheetHeightPx, rail } = viewport;

  const drawStrip = (y, h, slogans, bg) => {
    ctx.save();
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(offsetX + 4, y, sheetWidthPx - 8, h, 3);
    ctx.fill();

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    const segW = (sheetWidthPx - 16) / slogans.length;
    ctx.font = '800 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < slogans.length; i++) {
      const sx = offsetX + 8 + segW * (i + 0.5);
      const item = slogans[i];
      if (i > 0) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
        ctx.fillRect(offsetX + 8 + segW * i - 0.5, y + 2, 1, h - 4);
      }
      ctx.fillStyle = item.color;
      ctx.fillText(item.text, sx, y + h * 0.5 + 0.5);
    }
    ctx.restore();
  };

  drawStrip(
    offsetY - rail + 1.5,
    13,
    [
      { text: '★ SOLSTICE CUP', color: '#fde047' },
      { text: 'CRIMSON vs COBALT', color: '#f8fafc' },
      { text: 'SWEEP HARD!', color: '#7dd3fc' },
      { text: 'HOLD THE LINE', color: '#fca5a5' },
      { text: 'FINAL RINK ★', color: '#fde047' },
    ],
    'rgba(18, 32, 56, 0.94)'
  );

  drawStrip(
    offsetY + sheetHeightPx + 1.5,
    13,
    [
      { text: 'DRAW THE BUTTON', color: '#7dd3fc' },
      { text: '★ HAMMER TIME', color: '#fde047' },
      { text: 'TAKE IT OUT!', color: '#fca5a5' },
      { text: 'GLAZE THE ICE', color: '#e0f2fe' },
      { text: 'WINTER SERIES ★', color: '#fde047' },
    ],
    'rgba(22, 29, 48, 0.94)'
  );
}

function drawFestoonLights(ctx, viewport, timeSec, crowdExcitement) {
  const { offsetX, offsetY, sheetWidthPx, sheetHeightPx, rail } = viewport;
  const bulbColors = ['#fde047', '#ff9aa4', '#7dd3fc', '#ffffff'];

  const drawStrand = (yBase, sag) => {
    ctx.save();
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.25)';
    ctx.lineWidth = 1;
    const count = 18;
    ctx.beginPath();
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const x = offsetX + t * sheetWidthPx;
      const y = yBase + Math.sin(t * Math.PI * 3) * sag;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    for (let i = 1; i < count; i++) {
      const t = i / count;
      const x = offsetX + t * sheetWidthPx;
      const y = yBase + Math.sin(t * Math.PI * 3) * sag;
      const col = bulbColors[i % bulbColors.length];
      const twinkle = 0.65 + 0.35 * Math.sin(timeSec * 3.5 + i * 1.1) + crowdExcitement * 0.25;

      ctx.globalAlpha = Math.min(1, twinkle * 0.32);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = Math.min(1, twinkle);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  drawStrand(offsetY - rail - 26, 2.5);
  drawStrand(offsetY + sheetHeightPx + rail + 26, 2.5);
}

function drawSpectatorRow(ctx, { startX, endX, baseY, direction, timeSec, crowdExcitement, seedOffset, skipCenter }) {
  const spacing = 22;
  const count = Math.floor((endX - startX) / spacing);

  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = startX + 11 + i * spacing + (seeded(i + seedOffset) - 0.5) * 4;
    if (skipCenter && Math.abs(x - 640) < 235) continue;

    const r1 = seeded(i * 3.1 + seedOffset);
    const r2 = seeded(i * 5.7 + seedOffset);
    const r3 = seeded(i * 7.3 + seedOffset);
    const jacket = JACKET_COLORS[Math.floor(r1 * JACKET_COLORS.length)];
    const hat = HAT_COLORS[Math.floor(r2 * HAT_COLORS.length)];
    const skin = SKIN_COLORS[Math.floor(r3 * SKIN_COLORS.length)];

    const waveAmp = crowdExcitement > 0.08 ? 2.2 + crowdExcitement * 4.2 : 0.7;
    const bounce = Math.sin(timeSec * (crowdExcitement > 0.08 ? 10 : 2.1) + i * 0.85) * waveAmp;
    const y = baseY + bounce * direction;

    ctx.fillStyle = jacket;
    ctx.beginPath();
    ctx.roundRect(x - 7.5, y - 3, 15, 11, 4);
    ctx.fill();

    ctx.fillStyle = r2 > 0.5 ? '#fde047' : '#ffffff';
    ctx.fillRect(x - 4.5, y - 3.5, 9, 2.5);

    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(x, y - 7.5, 4.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hat;
    ctx.beginPath();
    ctx.arc(x, y - 9, 4.5, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = jacket;
    ctx.beginPath();
    ctx.arc(x, y - 13.8, 1.6, 0, Math.PI * 2);
    ctx.fill();

    if (i % 5 === 1) {
      const sway = Math.sin(timeSec * (crowdExcitement > 0.08 ? 14 : 3.2) + i) * (0.28 + crowdExcitement * 0.35);
      const teamFlag = i % 10 === 1 ? '#dc3545' : '#2474f0';
      ctx.save();
      ctx.translate(x + 6, y - 6);
      ctx.rotate(sway);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -13);
      ctx.stroke();

      ctx.fillStyle = teamFlag;
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(10, -10);
      ctx.lineTo(0, -7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawRightSidelineWidget(ctx, state, viewport) {
  const { width, offsetX, offsetY, sheetWidthPx, sheetHeightPx, rail } = viewport;
  const startX = offsetX + sheetWidthPx + rail + 8;
  const availW = width - startX - 8;
  if (availW < 64) return;

  const { crowdExcitement = 0, match, shotRockTeam, shotRockCount, timeSec } = state;
  const x = startX;
  const y = offsetY + 8;
  const w = Math.min(92, availW);
  const h = sheetHeightPx - 16;

  ctx.save();
  ctx.fillStyle = 'rgba(13, 22, 38, 0.9)';
  ctx.strokeStyle = 'rgba(148, 179, 214, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.font = '800 9px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('CROWD', x + w * 0.5, y + 18);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('ENERGY', x + w * 0.5, y + 30);

  const barW = 18;
  const barH = Math.min(180, Math.max(96, h - 180));
  const barX = x + (w - barW) * 0.5;
  const barY = y + 44;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.strokeStyle = 'rgba(148, 179, 214, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 9);
  ctx.fill();
  ctx.stroke();

  const hypeLevel = Math.max(0.24, Math.min(1, 0.28 + crowdExcitement * 0.72 + (shotRockCount > 0 ? 0.16 : 0) + Math.sin(timeSec * 3) * 0.04));
  const fillH = Math.max(18, barH * hypeLevel);
  const grad = ctx.createLinearGradient(0, barY + barH, 0, barY);
  grad.addColorStop(0, '#38bdf8');
  grad.addColorStop(0.55, '#fbbf24');
  grad.addColorStop(1, '#ef4444');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(barX + 2, barY + barH - fillH + 2, barW - 4, Math.max(12, fillH - 4), 7);
  ctx.fill();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '800 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(`${Math.round(hypeLevel * 100)}%`, x + w * 0.5, barY + barH + 18);

  const dy = barY + barH + 34;
  ctx.strokeStyle = 'rgba(148, 179, 214, 0.18)';
  ctx.beginPath();
  ctx.moveTo(x + 10, dy);
  ctx.lineTo(x + w - 10, dy);
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('HAMMER', x + w * 0.5, dy + 18);

  const hamMeta = match.hammer === 'player' ? TEAMS.CRIMSON : TEAMS.COBALT;
  ctx.fillStyle = hamMeta.primary;
  ctx.beginPath();
  ctx.roundRect(x + 10, dy + 26, w - 20, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 9px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(hamMeta.name, x + w * 0.5, dy + 39);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('HOUSE', x + w * 0.5, dy + 68);

  const leadColor = shotRockTeam === 'player' ? TEAMS.CRIMSON.ring : shotRockTeam === 'ai' ? TEAMS.COBALT.ring : '#cbd5e1';
  ctx.fillStyle = leadColor;
  ctx.font = '800 12px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(shotRockTeam ? `+${shotRockCount}` : 'OPEN', x + w * 0.5, dy + 86);

  const sfy = y + h - 22;
  ctx.fillStyle = 'rgba(125, 211, 252, 0.72)';
  ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('❄ RINK 1', x + w * 0.5, sfy);

  ctx.restore();
}

function drawSpareStoneRacks(ctx, state, viewport) {
  const { offsetX, offsetY, sheetHeightPx, rail } = viewport;
  const { match } = state;
  const crimsonRem = Math.max(0, match.stonesPerTeam - match.thrown.player);
  const cobaltRem = Math.max(0, match.stonesPerTeam - match.thrown.ai);

  const rackW = 86;
  const rackH = 26;
  const rx = Math.max(8, offsetX - rail - rackW - 6);
  if (offsetX - rail < 74) return;

  const drawRack = (y, remaining, meta) => {
    ctx.save();
    ctx.fillStyle = 'rgba(13, 22, 38, 0.88)';
    ctx.strokeStyle = 'rgba(148, 179, 214, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(rx, y, rackW, rackH, 7);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      const cx = rx + 13 + i * 20;
      const cy = y + rackH * 0.5;
      if (i < remaining) {
        ctx.fillStyle = meta.granite;
        ctx.beginPath();
        ctx.arc(cx, cy, 7.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = meta.primary;
        ctx.beginPath();
        ctx.arc(cx, cy, 4.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  const midY = offsetY + sheetHeightPx * 0.5;
  drawRack(midY - 30, crimsonRem, TEAMS.CRIMSON);
  drawRack(midY + 4, cobaltRem, TEAMS.COBALT);
}

export function drawArenaAtmosphere(ctx, state, viewport) {
  const { offsetX, offsetY, sheetWidthPx, sheetHeightPx, rail } = viewport;
  const { timeSec, crowdExcitement = 0 } = state;

  ctx.save();
  ctx.fillStyle = 'rgba(15, 25, 42, 0.85)';
  ctx.fillRect(offsetX - 4, offsetY - rail - 34, sheetWidthPx + 8, 34);
  ctx.fillRect(offsetX - 4, offsetY + sheetHeightPx + rail, sheetWidthPx + 8, 34);
  ctx.restore();

  drawBoardBanners(ctx, viewport);
  drawFestoonLights(ctx, viewport, timeSec, crowdExcitement);

  drawSpectatorRow(ctx, {
    startX: offsetX + 6,
    endX: offsetX + sheetWidthPx - 6,
    baseY: offsetY - rail - 10,
    direction: -1,
    timeSec,
    crowdExcitement,
    seedOffset: 11,
    skipCenter: false,
  });

  drawSpectatorRow(ctx, {
    startX: offsetX + 6,
    endX: offsetX + sheetWidthPx - 6,
    baseY: offsetY + sheetHeightPx + rail + 22,
    direction: 1,
    timeSec,
    crowdExcitement,
    seedOffset: 47,
    skipCenter: false,
  });

  drawSpareStoneRacks(ctx, state, viewport);
  drawRightSidelineWidget(ctx, state, viewport);
}

export function drawAmbientFrost(ctx, viewport, timeSec) {
  const { offsetX, offsetY, sheetWidthPx, sheetHeightPx } = viewport;
  ctx.save();
  for (let i = 0; i < 18; i++) {
    const rx = seeded(i * 11 + 5);
    const ry = seeded(i * 17 + 9);
    const driftX = (rx * sheetWidthPx + timeSec * (6 + (i % 5) * 2)) % sheetWidthPx;
    const driftY = (ry * sheetHeightPx + Math.sin(timeSec * 0.8 + i) * 14 + sheetHeightPx) % sheetHeightPx;
    const alpha = 0.08 + 0.08 * Math.sin(timeSec * 1.9 + i * 2.1);
    ctx.fillStyle = `rgba(215, 240, 255, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(offsetX + driftX, offsetY + driftY, 1.3 + (i % 2) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
