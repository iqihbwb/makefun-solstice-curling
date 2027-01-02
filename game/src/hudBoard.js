/**
 * Solstice Rink — Broadcast-style top HUD bar for the wide landscape 16:9 viewport.
 * Renders Scoreboard, Delivery Telemetry, zoomed House Cam, bottom prompt, and modals.
 */

import { LAYOUT, SHEET, STONE, TEAMS, getAiLevelMeta, getTeamMeta, getWeightZone } from './constants.js';
import { SHOT_CALLS } from './shotCalls.js';

function drawPanel(ctx, x, y, w, h, radius = 12, highlight = null) {
  ctx.save();
  const bg = ctx.createLinearGradient(x, y, x, y + h);
  bg.addColorStop(0, 'rgba(16, 26, 43, 0.94)');
  bg.addColorStop(1, 'rgba(10, 17, 29, 0.94)');
  ctx.fillStyle = bg;
  ctx.strokeStyle = highlight || 'rgba(148, 179, 214, 0.24)';
  ctx.lineWidth = highlight ? 1.4 : 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawStonePips(ctx, x, y, remaining, color) {
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(x + i * 11.5, y, 4.1, 0, Math.PI * 2);
    if (i < remaining) {
      ctx.fillStyle = color;
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
}

export function getHudLayout(width, height) {
  const isCompact = height < 620 || width < 980;
  const padX = isCompact ? 14 : 18;
  const y = LAYOUT.topMargin;
  const h = isCompact ? 110 : LAYOUT.topBarHeight;
  const gap = isCompact ? 10 : 14;
  const innerW = width - padX * 2;

  const camW = isCompact ? Math.min(136, Math.round(innerW * 0.16)) : 162;
  const restW = innerW - camW - gap * 2;
  const scoreW = Math.round(restW * 0.48);
  const telW = restW - scoreW;

  const scoreRect = { x: padX, y, w: scoreW, h };
  const telRect = { x: padX + scoreW + gap, y, w: telW, h };
  const camRect = { x: padX + scoreW + gap + telW + gap, y, w: camW, h };

  const spinBtn = {
    x: telRect.x + telRect.w - 178,
    y: telRect.y + 38,
    w: 164,
    h: 32,
  };

  const bottomY = height - (isCompact ? 34 : 38);
  const soundBtn = { x: width - padX - 96, y: bottomY, w: 96, h: 28 };
  const resetBtn = { x: width - padX - 184, y: bottomY, w: 80, h: 28 };

  const aiBtn = {
    x: scoreRect.x + 206,
    y: scoreRect.y + 8,
    w: 76,
    h: 20,
  };

  const callBtnGap = 8;
  const callBtnW = Math.floor((telRect.w - 28 - callBtnGap * 3) / 4);
  const callBtns = SHOT_CALLS.map((sc, idx) => ({
    id: sc.id,
    key: sc.key,
    label: sc.label,
    x: telRect.x + 14 + idx * (callBtnW + callBtnGap),
    y: telRect.y + 86,
    w: callBtnW,
    h: 26,
  }));

  return { scoreRect, telRect, camRect, spinBtn, soundBtn, resetBtn, aiBtn, callBtns, isCompact };
}

export function getHudHitRegions(width, height) {
  const layout = getHudLayout(width, height);
  return {
    spin: layout.spinBtn,
    sound: layout.soundBtn,
    reset: layout.resetBtn,
    aiLevel: layout.aiBtn,
    shotCalls: layout.callBtns,
  };
}

function renderScoreboard(ctx, state, rect) {
  const { match, shotRockTeam, shotRockCount } = state;
  const { x, y, w, h } = rect;
  drawPanel(ctx, x, y, w, h);

  ctx.fillStyle = '#f1f5f9';
  ctx.font = '800 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SOLSTICE CUP', x + 14, y + 22);

  const livePulse = 0.55 + Math.sin(state.timeSec * 4.2) * 0.35;
  ctx.fillStyle = `rgba(239, 68, 68, ${livePulse.toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(x + 118, y + 17.5, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#7dd3fc';
  ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  const endText = match.isExtraEnd ? 'EXTRA END' : `END ${match.end}/${match.totalEnds}`;
  ctx.fillText(endText, x + 128, y + 21);

  // Clickable AI Skip level chip
  const aiMeta = getAiLevelMeta(match.aiLevel);
  const aiBtn = { x: x + 206, y: y + 8, w: 76, h: 20 };
  ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(aiBtn.x, aiBtn.y, aiBtn.w, aiBtn.h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#bae6fd';
  ctx.font = '700 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`AI: ${aiMeta.label}`, aiBtn.x + aiBtn.w * 0.5, aiBtn.y + 13.5);

  // FGZ Active amber indicator
  if (match.fgzActive) {
    ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x + 288, y + 8, 52, 20, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.fillText('FGZ ON', x + 314, y + 21.5);
  }

  const badgeText = shotRockTeam
    ? `SHOT: ${getTeamMeta(shotRockTeam).name} +${shotRockCount}`
    : 'SHOT: OPEN HOUSE';
  const badgeColor = shotRockTeam ? getTeamMeta(shotRockTeam).ring : '#94a3b8';
  const badgeBg = shotRockTeam
    ? shotRockTeam === 'player'
      ? 'rgba(220, 53, 69, 0.18)'
      : 'rgba(36, 116, 240, 0.2)'
    : 'rgba(148, 163, 184, 0.12)';
  ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
  const bw = Math.min(182, ctx.measureText(badgeText).width + 18);
  const bx = x + w - bw - 12;
  ctx.fillStyle = badgeBg;
  ctx.strokeStyle = badgeColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(bx, y + 8, bw, 20, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = badgeColor;
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, bx + bw * 0.5, y + 21.5);

  ctx.strokeStyle = 'rgba(148, 179, 214, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 34);
  ctx.lineTo(x + w - 12, y + 34);
  ctx.stroke();

  const boxW = Math.min(186, Math.max(150, Math.round(w * 0.36)));
  const rowW = w - boxW - 30;
  const rows = [
    { meta: TEAMS.CRIMSON, score: match.scores.player, rem: match.stonesPerTeam - match.thrown.player, team: 'player' },
    { meta: TEAMS.COBALT, score: match.scores.ai, rem: match.stonesPerTeam - match.thrown.ai, team: 'ai' },
  ];

  rows.forEach((row, idx) => {
    const ry = y + 40 + idx * 36;
    const isTurn =
      match.turn === row.team &&
      (match.phase === 'aim' || match.phase === 'ai_think' || match.phase === 'sliding');

    if (isTurn) {
      ctx.fillStyle =
        row.team === 'player' ? 'rgba(220, 53, 69, 0.12)' : 'rgba(36, 116, 240, 0.14)';
      ctx.strokeStyle =
        row.team === 'player' ? 'rgba(255, 138, 149, 0.38)' : 'rgba(135, 186, 255, 0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x + 12, ry, rowW, 32, 7);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.beginPath();
      ctx.roundRect(x + 12, ry, rowW, 32, 7);
      ctx.fill();
    }

    ctx.fillStyle = row.meta.primary;
    ctx.beginPath();
    ctx.arc(x + 25, ry + 16.5, 6.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(row.meta.name, x + 38, ry + 14);

    if (match.hammer === row.team) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.18)';
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.roundRect(x + 102, ry + 4, 52, 13, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.font = '800 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('HAMMER', x + 128, ry + 13.5);
    }

    drawStonePips(ctx, x + 42, ry + 25, row.rem, row.meta.mid);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(String(row.score), x + 12 + rowW - 12, ry + 24);
  });

  const tx = x + w - boxW - 12;
  const ty = y + 40;
  const th = 68;
  ctx.fillStyle = 'rgba(8, 14, 24, 0.7)';
  ctx.strokeStyle = 'rgba(148, 179, 214, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(tx, ty, boxW, th, 8);
  ctx.fill();
  ctx.stroke();

  const colW = boxW / match.totalEnds;
  for (let e = 1; e <= match.totalEnds; e++) {
    const cx = tx + colW * (e - 0.5);
    const active = e === match.end && match.phase !== 'match_over';

    if (active) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.fillRect(tx + colW * (e - 1) + 2, ty + 2, colW - 4, th - 4);
    }

    ctx.fillStyle = active ? '#7dd3fc' : '#64748b';
    ctx.font = '700 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`E${e}`, cx, ty + 16);

    const hist = match.endHistory.find((entry) => entry.end === e);
    ctx.font = '800 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    if (hist) {
      const pPts = hist.winner === 'player' ? hist.points : 0;
      const aPts = hist.winner === 'ai' ? hist.points : 0;
      ctx.fillStyle = pPts > 0 ? TEAMS.CRIMSON.ring : '#475569';
      ctx.fillText(String(pPts), cx, ty + 38);
      ctx.fillStyle = aPts > 0 ? TEAMS.COBALT.ring : '#475569';
      ctx.fillText(String(aPts), cx, ty + 59);
    } else {
      ctx.fillStyle = active ? '#94a3b8' : '#334155';
      ctx.fillText(active ? '•' : '—', cx, ty + 38);
      ctx.fillText(active ? '•' : '—', cx, ty + 59);
    }
  }
}

function renderTelemetry(ctx, state, rect, spinBtn, callBtns) {
  const { x, y, w, h } = rect;
  drawPanel(ctx, x, y, w, h);

  const weight = state.weight;
  const norm = Math.max(0, Math.min(1, (weight - STONE.minWeight) / (STONE.maxWeight - STONE.minWeight)));
  const pct = Math.round(norm * 100);
  const zone = getWeightZone(weight);
  const zoneColor =
    zone === 'GUARD' ? '#38bdf8' : zone === 'DRAW' ? '#fbbf24' : '#f87171';

  ctx.fillStyle = '#f1f5f9';
  ctx.font = '800 12.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DELIVERY TELEMETRY', x + 14, y + 22);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.strokeStyle = zoneColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + w - 102, y + 8, 88, 20, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = zoneColor;
  ctx.font = '800 10px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${zone} · ${pct}%`, x + w - 58, y + 21.5);

  const barX = x + 14;
  const barW = Math.max(120, spinBtn.x - barX - 16);
  const barY = y + 52;
  const barH = 12;

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`WEIGHT ${Math.round(weight)}`, barX, y + 45);

  ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 6);
  ctx.fill();

  const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  barGrad.addColorStop(0, '#38bdf8');
  barGrad.addColorStop(0.32, '#fbbf24');
  barGrad.addColorStop(0.68, '#f97316');
  barGrad.addColorStop(1, '#ef4444');
  ctx.fillStyle = barGrad;
  ctx.beginPath();
  ctx.roundRect(barX, barY, Math.max(10, barW * norm), barH, 6);
  ctx.fill();

  const guardTick = barX + barW * ((STONE.guardMaxWeight - STONE.minWeight) / (STONE.maxWeight - STONE.minWeight));
  const drawTick = barX + barW * ((STONE.drawMaxWeight - STONE.minWeight) / (STONE.maxWeight - STONE.minWeight));
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(guardTick, barY);
  ctx.lineTo(guardTick, barY + barH);
  ctx.moveTo(drawTick, barY);
  ctx.lineTo(drawTick, barY + barH);
  ctx.stroke();

  const knobX = barX + barW * norm;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(knobX, barY + barH * 0.5, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const isCW = state.spin > 0;
  ctx.fillStyle = isCW ? 'rgba(56, 189, 248, 0.16)' : 'rgba(251, 191, 36, 0.15)';
  ctx.strokeStyle = isCW ? 'rgba(56, 189, 248, 0.65)' : 'rgba(251, 191, 36, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(spinBtn.x, spinBtn.y, spinBtn.w, spinBtn.h, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isCW ? '#7dd3fc' : '#fde047';
  ctx.font = '800 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    isCW ? '↻ IN-TURN (CW ↓)' : '↺ OUT-TURN (CCW ↑)',
    spinBtn.x + spinBtn.w * 0.5,
    spinBtn.y + 19.5
  );

  ctx.strokeStyle = 'rgba(148, 179, 214, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 79);
  ctx.lineTo(x + w - 14, y + 79);
  ctx.stroke();

  // 4 Clickable Tactical Shot Call buttons (1-4)
  for (let i = 0; i < callBtns.length; i++) {
    const btn = callBtns[i];
    const active = state.activeShotCall === btn.id;
    ctx.fillStyle = active ? 'rgba(220, 53, 69, 0.24)' : 'rgba(15, 23, 42, 0.72)';
    ctx.strokeStyle = active ? 'rgba(255, 138, 149, 0.85)' : 'rgba(148, 179, 214, 0.26)';
    ctx.lineWidth = active ? 1.4 : 1;
    ctx.beginPath();
    ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = active ? '#ffffff' : '#cbd5e1';
    ctx.font = '800 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`[${btn.key}] ${btn.label}`, btn.x + btn.w * 0.5, btn.y + 16.5);
  }
}

function renderHouseCam(ctx, state, rect) {
  const { x, y, w, h } = rect;
  drawPanel(ctx, x, y, w, h);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '800 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('HOUSE CAM', x + 12, y + 17);

  ctx.fillStyle = '#38bdf8';
  ctx.textAlign = 'right';
  ctx.fillText('LIVE', x + w - 12, y + 17);

  const camCx = x + w * 0.5;
  const camCy = y + h * 0.52;
  const camRadius = Math.min(39, (h - 46) * 0.5);
  const zoomScale = camRadius / SHEET.houseRadii[0];

  ctx.save();
  ctx.beginPath();
  ctx.arc(camCx, camCy, camRadius + 5, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = '#e6f1fb';
  ctx.fillRect(camCx - camRadius - 6, camCy - camRadius - 6, (camRadius + 6) * 2, (camRadius + 6) * 2);

  const colors = ['#1f5ec7', '#f7fbff', '#d93545', '#ffffff'];
  for (let i = 0; i < SHEET.houseRadii.length; i++) {
    ctx.beginPath();
    ctx.arc(camCx, camCy, SHEET.houseRadii[i] * zoomScale, 0, Math.PI * 2);
    ctx.fillStyle = colors[i];
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(22, 48, 84, 0.35)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(camCx - camRadius - 6, camCy);
  ctx.lineTo(camCx + camRadius + 6, camCy);
  ctx.moveTo(camCx, camCy - camRadius - 6);
  ctx.lineTo(camCx, camCy + camRadius + 6);
  ctx.stroke();

  if (state.sweepTrail && state.sweepTrail.marks.length > 0) {
    for (let i = 0; i < state.sweepTrail.marks.length; i += 2) {
      const m = state.sweepTrail.marks[i];
      const mx = camCx + (SHEET.teeY - m.y) * zoomScale;
      const my = camCy + (m.x - SHEET.centerX) * zoomScale;
      ctx.fillStyle = `rgba(125, 226, 255, ${0.28 * m.intensity})`;
      ctx.beginPath();
      ctx.arc(mx, my, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Precision caliper lines from button to top 2 closest stones
  const caliper = state.caliper;
  if (caliper && caliper.ranked.length > 0) {
    const topN = Math.min(2, caliper.ranked.length);
    for (let i = 0; i < topN; i++) {
      const entry = caliper.ranked[i];
      const sx = camCx + (SHEET.teeY - entry.stone.y) * zoomScale;
      const sy = camCy + (entry.stone.x - SHEET.centerX) * zoomScale;
      ctx.strokeStyle = i === 0 ? '#fbbf24' : 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = i === 0 ? 1.5 : 1;
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.moveTo(camCx, camCy);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  for (let i = 0; i < state.stones.length; i++) {
    const s = state.stones[i];
    if (!s.alive) continue;
    const sx = camCx + (SHEET.teeY - s.y) * zoomScale;
    const sy = camCy + (s.x - SHEET.centerX) * zoomScale;
    const meta = getTeamMeta(s.team);

    ctx.fillStyle = meta.primary;
    ctx.beginPath();
    ctx.arc(sx, sy, STONE.radius * zoomScale, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = s.id === state.shotRockId ? '#fbbf24' : '#ffffff';
    ctx.lineWidth = s.id === state.shotRockId ? 2 : 0.9;
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(148, 179, 214, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(camCx, camCy, camRadius + 5, 0, Math.PI * 2);
  ctx.stroke();

  // Caliper distance readout footer inside House Cam card
  ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  if (caliper && caliper.shot) {
    const c1 = caliper.shot.label;
    const c2 = caliper.runnerUp ? ` · ${caliper.runnerUp.label}` : '';
    ctx.fillStyle = caliper.isTightMeasure ? '#fde047' : '#cbd5e1';
    ctx.fillText(caliper.isTightMeasure ? `MEASURE ${c1}` : `CAL ${c1}${c2}`, x + w * 0.5, y + h - 6);
  } else {
    ctx.fillStyle = '#64748b';
    ctx.fillText('CALIPER: OPEN', x + w * 0.5, y + h - 6);
  }
}

function renderBottomBar(ctx, state, viewport, layout) {
  const { width } = viewport;
  const { match, isSweeping, statusBanner, muted } = state;

  let text = '';
  let accent = '#7dd3fc';
  let border = 'rgba(148, 179, 214, 0.25)';

  if (statusBanner) {
    text = statusBanner;
    accent = '#fde047';
    border = 'rgba(251, 191, 36, 0.55)';
  } else if (match.phase === 'aim') {
    text = 'YOUR SHOT — Aim with Mouse / ↑↓ · Click or SPACE to Deliver';
    accent = '#fca5a5';
    border = 'rgba(252, 165, 165, 0.45)';
  } else if (match.phase === 'ai_think') {
    text = 'AI SKIP READING THE ICE...';
    accent = '#93c5fd';
    border = 'rgba(147, 197, 253, 0.4)';
  } else if (match.phase === 'sliding') {
    if (match.turn === 'player') {
      text = isSweeping
        ? 'SWEEPING HARD — GLAZING TRAIL & HOLDING LINE'
        : 'HOLD SPACE OR CLICK TO SWEEP';
      accent = isSweeping ? '#38bdf8' : '#fde047';
      border = isSweeping ? 'rgba(56, 189, 248, 0.72)' : 'rgba(253, 224, 71, 0.55)';
    } else {
      text = isSweeping ? 'COBALT SWEEPING FOR DISTANCE...' : 'COBALT STONE IN MOTION';
      accent = '#93c5fd';
      border = 'rgba(56, 189, 248, 0.42)';
    }
  } else if (match.phase === 'end_summary') {
    text = 'END COMPLETE — Press SPACE or Click to Continue';
    accent = '#fde047';
    border = 'rgba(251, 191, 36, 0.55)';
  }

  if (text) {
    ctx.save();
    ctx.font = '800 11.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    const tw = ctx.measureText(text).width + 38;
    const x = (width - tw) * 0.5;
    const y = layout.soundBtn.y - 2;
    drawPanel(ctx, x, y, tw, 31, 15, border);
    ctx.fillStyle = accent;
    ctx.textAlign = 'center';
    ctx.fillText(text, width * 0.5, y + 19.5);
    ctx.restore();
  }

  const { resetBtn, soundBtn } = layout;
  drawPanel(ctx, resetBtn.x, resetBtn.y, resetBtn.w, resetBtn.h, 8);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('RESET [R]', resetBtn.x + resetBtn.w * 0.5, resetBtn.y + 17.5);

  drawPanel(
    ctx,
    soundBtn.x,
    soundBtn.y,
    soundBtn.w,
    soundBtn.h,
    8,
    muted ? 'rgba(248, 113, 113, 0.4)' : 'rgba(56, 189, 248, 0.35)'
  );
  ctx.fillStyle = muted ? '#fca5a5' : '#7dd3fc';
  ctx.fillText(
    muted ? 'AUDIO: OFF' : 'AUDIO: ON',
    soundBtn.x + soundBtn.w * 0.5,
    soundBtn.y + 17.5
  );
}

function renderModal(ctx, state, viewport) {
  const { match } = state;
  if (match.phase !== 'end_summary' && match.phase !== 'match_over') return;

  const { width, height, offsetY, sheetHeightPx } = viewport;
  const w = 420;
  const h = 218;
  const x = (width - w) * 0.5;
  const y = Math.max(offsetY + (sheetHeightPx - h) * 0.5, (height - h) * 0.5);

  ctx.save();
  ctx.fillStyle = 'rgba(5, 10, 18, 0.56)';
  ctx.fillRect(0, 0, width, height);

  drawPanel(ctx, x, y, w, h, 18, 'rgba(56, 189, 248, 0.55)');
  ctx.textAlign = 'center';

  if (match.phase === 'end_summary') {
    const res = match.lastEndResult;
    const headline =
      res && res.winner
        ? `${getTeamMeta(res.winner).name} SCORES ${res.points}!`
        : 'BLANK END — NO SCORE';
    const nextHammer = getTeamMeta(match.hammer).name;

    ctx.fillStyle = '#7dd3fc';
    ctx.font = '800 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`END ${match.end} COMPLETE`, width * 0.5, y + 36);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(headline, width * 0.5, y + 78);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 15px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `CRIMSON ${match.scores.player}  —  ${match.scores.ai} COBALT`,
      width * 0.5,
      y + 114
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 11.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`HAMMER NEXT END: ${nextHammer}`, width * 0.5, y + 142);

    ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(width * 0.5 - 150, y + 162, 300, 34, 17);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.font = '800 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('CLICK OR PRESS SPACE FOR NEXT END', width * 0.5, y + 183.5);
  } else {
    const p = match.scores.player;
    const a = match.scores.ai;
    const resultText =
      p > a
        ? 'VICTORY — CRIMSON WINS'
        : a > p
          ? 'COBALT TAKES THE MATCH'
          : 'DRAW MATCH';

    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('FINAL SCORE', width * 0.5, y + 36);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(resultText, width * 0.5, y + 78);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 16px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`CRIMSON ${p}  —  ${a} COBALT`, width * 0.5, y + 116);

    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(width * 0.5 - 160, y + 158, 320, 34, 17);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#7dd3fc';
    ctx.font = '800 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('CLICK OR PRESS SPACE / R TO PLAY AGAIN', width * 0.5, y + 179.5);
  }
  ctx.restore();
}

export function renderHud(ctx, state, viewport) {
  const layout = getHudLayout(viewport.width, viewport.height);
  renderScoreboard(ctx, state, layout.scoreRect);
  renderTelemetry(ctx, state, layout.telRect, layout.spinBtn, layout.callBtns);
  renderHouseCam(ctx, state, layout.camRect);
  renderBottomBar(ctx, state, viewport, layout);
  renderModal(ctx, state, viewport);
}
