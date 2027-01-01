/**
 * Solstice Rink — Overhead 2D athletes and expressive sideline character interactions.
 */

import { SHEET, STONE, getTeamMeta } from './constants.js';
import { sheetToScreen } from './rinkRenderer.js';

function drawAthleteFigure(ctx, {
  x,
  y,
  facingAngle,
  team,
  role = 'sweeper',
  sweepPhase = 0,
  isSweeping = false,
  crouch = 0,
  celebrate = 0,
  hasBroom = true,
  broomOffset = 10,
}) {
  const meta = getTeamMeta(team);
  const bodyPrimary = team === 'player' ? '#dc3545' : '#2474f0';
  const bodyDark = team === 'player' ? '#7d1622' : '#134291';
  const helmetColor = team === 'player' ? '#2c1218' : '#0f203d';
  const skinColor = '#f1c7a6';

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(facingAngle);
  ctx.scale(1.18, 1.18);

  ctx.fillStyle = 'rgba(11, 20, 36, 0.3)';
  ctx.beginPath();
  ctx.ellipse(2, 2, 12.5, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const slideStretch = crouch * 6;
  const cheerLift = celebrate > 0 ? Math.sin(celebrate * 16) * 2.6 : 0;

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.ellipse(-6 - slideStretch, -4.5, 5.2 + slideStretch * 0.4, 2.8, 0.1, 0, Math.PI * 2);
  ctx.ellipse(-3 - slideStretch * 0.3, 4.5, 4.8, 2.8, -0.1, 0, Math.PI * 2);
  ctx.fill();

  const armReach = isSweeping ? Math.sin(sweepPhase) * 3.8 : 0;
  ctx.strokeStyle = bodyPrimary;
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';

  if (celebrate > 0.2 && role === 'skip') {
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(7, -14 - cheerLift);
    ctx.moveTo(0, 8);
    ctx.lineTo(7, 14 + cheerLift);
    ctx.stroke();

    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.arc(8, -14 - cheerLift, 2.6, 0, Math.PI * 2);
    ctx.arc(8, 14 + cheerLift, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(2, -7.5);
    ctx.lineTo(10 + crouch * 4 + armReach * 0.5, -5.5 + armReach * 0.3);
    ctx.moveTo(2, 7.5);
    ctx.lineTo(10 + crouch * 4 - armReach * 0.5, 5.5 + armReach * 0.3);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(10.5 + crouch * 4 + armReach * 0.5, -5.5 + armReach * 0.3, 2.5, 0, Math.PI * 2);
    ctx.arc(10.5 + crouch * 4 - armReach * 0.5, 5.5 + armReach * 0.3, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = bodyPrimary;
  ctx.strokeStyle = bodyDark;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(-1, 0, 7.8 + crouch * 1.4, 9.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = role === 'skip' ? '#fde047' : 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = role === 'skip' ? 2.2 : 1.7;
  ctx.beginPath();
  ctx.arc(-1, 0, 6.2, Math.PI * 0.55, Math.PI * 1.45);
  ctx.stroke();

  if (hasBroom) {
    const bx = 13 + broomOffset + (isSweeping ? Math.sin(sweepPhase) * 2.5 : 0);
    const by = isSweeping ? Math.cos(sweepPhase) * 4.5 : 0;

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(6, -6);
    ctx.lineTo(bx, by);
    ctx.stroke();

    ctx.strokeStyle = role === 'skip' ? '#fbbf24' : '#e2e8f0';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(6, -6);
    ctx.lineTo(bx, by);
    ctx.stroke();

    if (role === 'skip') {
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = meta.ring;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(bx - 2, by - 5.5, 4.5, 11, 1.5);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.arc(1.2, 0, 4.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = helmetColor;
  ctx.beginPath();
  ctx.arc(0.3, 0, 4.7, Math.PI * 0.35, Math.PI * 1.65);
  ctx.fill();

  ctx.fillStyle = role === 'skip' ? '#fbbf24' : meta.ring;
  ctx.beginPath();
  ctx.arc(-1.8, 0, 1.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCaptainPortraitCard(ctx, { x, y, w, h, team, name, title, mood, isActive, timeSec }) {
  const meta = getTeamMeta(team);
  const skin = team === 'player' ? '#f5cba7' : '#d6a27c';
  const hair = team === 'player' ? '#3b1f16' : '#1e293b';
  const hat = team === 'player' ? '#dc3545' : '#2474f0';
  const scarf = team === 'player' ? '#fef3c7' : '#e0f2fe';
  const bounce = mood === 'cheer' ? Math.abs(Math.sin(timeSec * 10)) * -4 : mood === 'shout' ? Math.sin(timeSec * 16) * -1.8 : Math.sin(timeSec * 2.5) * -1;

  ctx.save();
  ctx.fillStyle = isActive ? 'rgba(20, 32, 54, 0.96)' : 'rgba(12, 20, 34, 0.88)';
  ctx.strokeStyle = isActive ? meta.ring : 'rgba(148, 179, 214, 0.24)';
  ctx.lineWidth = isActive ? 1.8 : 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 4, w - 8, h - 34, 8);
  ctx.clip();

  const bg = ctx.createRadialGradient(x + w * 0.5, y + h * 0.42, 6, x + w * 0.5, y + h * 0.42, w * 0.72);
  bg.addColorStop(0, team === 'player' ? 'rgba(220, 53, 69, 0.32)' : 'rgba(36, 116, 240, 0.34)');
  bg.addColorStop(1, 'rgba(15, 23, 42, 0.9)');
  ctx.fillStyle = bg;
  ctx.fillRect(x + 4, y + 4, w - 8, h - 34);

  const cx = x + w * 0.5;
  const cy = y + 54 + bounce;

  ctx.fillStyle = hat;
  ctx.beginPath();
  ctx.roundRect(cx - 26, cy + 16, 52, 34, 14);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fillRect(cx - 24, cy + 29, 48, 5);

  ctx.fillStyle = scarf;
  ctx.beginPath();
  ctx.roundRect(cx - 16, cy + 14, 32, 9, 4);
  ctx.fill();

  if (mood === 'cheer') {
    ctx.strokeStyle = hat;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 22, cy + 24);
    ctx.lineTo(cx + 30, cy - 2);
    ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(cx + 30, cy - 5, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 2, 17, 18.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.arc(cx - 15, cy - 5, 5.5, 0, Math.PI * 2);
  ctx.arc(cx + 15, cy - 5, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = hat;
  ctx.beginPath();
  ctx.arc(cx, cy - 9, 17.8, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = scarf;
  ctx.beginPath();
  ctx.roundRect(cx - 18.5, cy - 13, 37, 6.5, 3);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(cx, cy - 28, 4.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1e293b';
  if (mood === 'cheer') {
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx - 6.5, cy - 2, 3.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 6.5, cy - 2, 3.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx - 6.5, cy - 2.5, mood === 'shout' ? 2.6 : 2.3, 0, Math.PI * 2);
    ctx.arc(cx + 6.5, cy - 2.5, mood === 'shout' ? 2.6 : 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 7.2, cy - 3.3, 0.9, 0, Math.PI * 2);
    ctx.arc(cx + 5.8, cy - 3.3, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = hair;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  const browTilt = mood === 'shout' ? 2.5 : mood === 'focus' ? 1.5 : -1;
  ctx.beginPath();
  ctx.moveTo(cx - 11, cy - 8 - browTilt * 0.4);
  ctx.lineTo(cx - 3, cy - 7 + browTilt);
  ctx.moveTo(cx + 11, cy - 8 - browTilt * 0.4);
  ctx.lineTo(cx + 3, cy - 7 + browTilt);
  ctx.stroke();

  ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
  ctx.beginPath();
  ctx.ellipse(cx - 10, cy + 3, 3.5, 2, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 10, cy + 3, 3.5, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  if (mood === 'shout') {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 7.5, 5.2, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f87171';
    ctx.beginPath();
    ctx.arc(cx, cy + 9.2, 2.8, Math.PI, Math.PI * 2);
    ctx.fill();
  } else if (mood === 'cheer') {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.arc(cx, cy + 5.5, 5.8, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 4.2, cy + 5.5, 8.4, 2.2);
  } else {
    ctx.strokeStyle = '#6b2c2c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy + 5.5, 4.2, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  ctx.restore();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 10.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(name, x + w * 0.5, y + h - 18);

  ctx.fillStyle = isActive ? meta.ring : '#94a3b8';
  ctx.font = '700 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(title, x + w * 0.5, y + h - 7);

  ctx.restore();
}

export function drawAthletesOnIce(ctx, state) {
  const { match, activeStone, isSweeping, timeSec, aimX, releaseTimer, celebrateTimer } = state;

  const throwTeam =
    match.phase === 'aim' || match.phase === 'end_summary' || match.phase === 'match_over'
      ? 'player'
      : match.turn;

  const isDelivering = match.phase === 'sliding' && releaseTimer > 0;
  const pushProgress = isDelivering ? Math.min(1, (0.55 - releaseTimer) / 0.55) : 0;
  const throwerY = isDelivering
    ? SHEET.hackY - 12 - pushProgress * 78
    : match.phase === 'aim'
      ? SHEET.deliveryY + 26
      : SHEET.hackY - 10;
  const aimAngleOffset =
    match.phase === 'aim'
      ? Math.atan2(aimX - SHEET.centerX, SHEET.deliveryY - SHEET.teeY) * 0.55
      : 0;
  const throwerAngle = -Math.PI * 0.5 + aimAngleOffset;

  drawAthleteFigure(ctx, {
    x: SHEET.centerX + (match.phase === 'aim' ? (SHEET.centerX - aimX) * 0.04 : 0),
    y: throwerY,
    facingAngle: throwerAngle,
    team: throwTeam,
    role: 'thrower',
    crouch: match.phase === 'aim' ? 0.85 : isDelivering ? 1 - pushProgress * 0.5 : 0.15,
    hasBroom: match.phase !== 'aim' && !isDelivering,
    broomOffset: 4,
    celebrate: celebrateTimer > 0 && state.lastEventTeam === throwTeam ? celebrateTimer : 0,
  });

  const skipTeam = match.phase === 'ai_think' ? 'ai' : match.turn;
  const skipTargetX =
    match.phase === 'aim'
      ? aimX
      : activeStone && activeStone.alive
        ? activeStone.x
        : SHEET.centerX;
  const clampedSkipX = Math.max(46, Math.min(SHEET.width - 46, skipTargetX));
  const skipY = SHEET.backLineY - 26;
  const skipBob = isSweeping ? Math.sin(timeSec * 14) * 2.5 : Math.sin(timeSec * 2.5) * 1.2;

  drawAthleteFigure(ctx, {
    x: clampedSkipX + skipBob,
    y: skipY,
    facingAngle: Math.PI * 0.5,
    team: skipTeam,
    role: 'skip',
    hasBroom: true,
    broomOffset: 8,
    celebrate: celebrateTimer > 0 && state.lastEventTeam === skipTeam ? celebrateTimer : 0,
  });

  if (match.phase === 'sliding' && activeStone && activeStone.alive) {
    const speed = Math.hypot(activeStone.vx, activeStone.vy);
    const ux = speed > 2 ? activeStone.vx / speed : 0;
    const uy = speed > 2 ? activeStone.vy / speed : -1;
    const perpX = -uy;
    const perpY = ux;
    const moveAngle = Math.atan2(uy, ux);
    const sweepPhase = timeSec * 28;
    const distAhead = isSweeping ? STONE.radius + 16 : STONE.radius + 6;
    const lateralSpread = isSweeping ? 24 : 32;

    const leftX = Math.max(20, Math.min(SHEET.width - 20, activeStone.x + ux * distAhead - perpX * lateralSpread));
    const leftY = Math.max(SHEET.backLineY - 8, Math.min(SHEET.length - 20, activeStone.y + uy * distAhead - perpY * lateralSpread));
    const rightX = Math.max(20, Math.min(SHEET.width - 20, activeStone.x + ux * distAhead + perpX * lateralSpread));
    const rightY = Math.max(SHEET.backLineY - 8, Math.min(SHEET.length - 20, activeStone.y + uy * distAhead + perpY * lateralSpread));

    drawAthleteFigure(ctx, {
      x: leftX,
      y: leftY,
      facingAngle: moveAngle + (isSweeping ? 0.52 : 0.12),
      team: activeStone.team,
      role: 'sweeper',
      isSweeping,
      sweepPhase,
      crouch: isSweeping ? 0.45 : 0.1,
      hasBroom: true,
      broomOffset: 2,
    });

    drawAthleteFigure(ctx, {
      x: rightX,
      y: rightY,
      facingAngle: moveAngle - (isSweeping ? 0.52 : 0.12),
      team: activeStone.team,
      role: 'sweeper',
      isSweeping,
      sweepPhase: sweepPhase + Math.PI,
      crouch: isSweeping ? 0.45 : 0.1,
      hasBroom: true,
      broomOffset: 2,
    });
  } else {
    const waitTeam = match.phase === 'aim' ? 'player' : match.turn;
    const oppTeam = waitTeam === 'player' ? 'ai' : 'player';
    drawAthleteFigure(ctx, {
      x: 24,
      y: SHEET.hogLineY + 72,
      facingAngle: 0.25,
      team: waitTeam,
      role: 'sweeper',
      hasBroom: true,
      broomOffset: 0,
    });
    drawAthleteFigure(ctx, {
      x: SHEET.width - 24,
      y: SHEET.hogLineY + 128,
      facingAngle: Math.PI - 0.25,
      team: oppTeam,
      role: 'sweeper',
      hasBroom: true,
      broomOffset: 0,
    });
  }
}

export function drawCalloutBubble(ctx, state, viewport) {
  const { skipCallout, skipCalloutTimer, skipCalloutTeam, match, aimX, activeStone, isSweeping, celebrateTimer, lastEventTeam, timeSec } = state;
  const { offsetX, offsetY, sheetHeightPx, rail } = viewport;

  if (offsetX - rail >= 84) {
    const cardW = Math.min(92, offsetX - rail - 12);
    const cardH = 128;
    const cardX = Math.max(8, offsetX - rail - cardW - 6);

    const crimsonMood =
      celebrateTimer > 0 && lastEventTeam === 'player'
        ? 'cheer'
        : isSweeping && match.turn === 'player'
          ? 'shout'
          : 'focus';
    const cobaltMood =
      celebrateTimer > 0 && lastEventTeam === 'ai'
        ? 'cheer'
        : isSweeping && match.turn === 'ai'
          ? 'shout'
          : 'focus';

    drawCaptainPortraitCard(ctx, {
      x: cardX,
      y: offsetY + 8,
      w: cardW,
      h: cardH,
      team: 'player',
      name: 'MAYA',
      title: match.hammer === 'player' ? 'SKIP · HAMMER' : 'CRIMSON SKIP',
      mood: crimsonMood,
      isActive: match.turn === 'player',
      timeSec,
    });

    drawCaptainPortraitCard(ctx, {
      x: cardX,
      y: offsetY + sheetHeightPx - cardH - 8,
      w: cardW,
      h: cardH,
      team: 'ai',
      name: 'TOREN',
      title: match.hammer === 'ai' ? 'SKIP · HAMMER' : 'COBALT SKIP',
      mood: cobaltMood,
      isActive: match.turn === 'ai',
      timeSec,
    });
  }

  if (!skipCallout || skipCalloutTimer <= 0) return;

  const anchorSheetX =
    match.phase === 'aim'
      ? Math.max(52, Math.min(SHEET.width - 52, aimX))
      : activeStone && activeStone.alive
        ? Math.max(52, Math.min(SHEET.width - 52, activeStone.x))
        : SHEET.centerX;
  const anchorSheetY = SHEET.backLineY - 26;
  const pos = sheetToScreen(anchorSheetX, anchorSheetY, viewport);

  const meta = getTeamMeta(skipCalloutTeam || match.turn);
  const fade = Math.min(1, skipCalloutTimer * 2.5);

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.font = '800 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  const tw = ctx.measureText(skipCallout).width + 24;
  const th = 26;

  const bx = Math.min(viewport.offsetX + viewport.sheetWidthPx - tw - 12, Math.max(viewport.offsetX + 12, pos.x - tw * 0.72));
  const by = Math.max(viewport.offsetY + 12, Math.min(viewport.offsetY + viewport.sheetHeightPx - th - 12, pos.y - 38));

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = meta.primary;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bx, by, tw, th, 13);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = meta.primary;
  ctx.beginPath();
  ctx.arc(pos.x, by + th + 4, 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(skipCallout, bx + tw * 0.5, by + th * 0.5 + 0.5);
  ctx.restore();
}
