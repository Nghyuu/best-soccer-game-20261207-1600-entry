// Alley Cup — render: pitch, walls, players, ball, scoreboard, menus.
import { PITCH, TEAMS, VIEW_W, VIEW_H } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawPitch(ctx, time) {
  // Night alley backdrop.
  ctx.fillStyle = '#101623';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Brick walls above and below the pitch.
  ctx.fillStyle = '#5a3a2e';
  ctx.fillRect(0, 0, VIEW_W, PITCH.top - 14);
  ctx.fillRect(0, PITCH.bottom + 14, VIEW_W, VIEW_H - PITCH.bottom - 14);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  for (let y = 8; y < PITCH.top - 14; y += 18) {
    for (let x = (y % 36 ? 0 : 22); x < VIEW_W; x += 44) {
      ctx.strokeRect(x, y, 42, 16);
    }
  }
  for (let y = PITCH.bottom + 22; y < VIEW_H - 8; y += 18) {
    for (let x = (y % 36 ? 0 : 22); x < VIEW_W; x += 44) {
      ctx.strokeRect(x, y, 42, 16);
    }
  }
  // String lights over the alley.
  ctx.strokeStyle = 'rgba(255,214,120,0.5)';
  ctx.beginPath();
  ctx.moveTo(0, 52);
  ctx.quadraticCurveTo(640, 92, VIEW_W, 52);
  ctx.stroke();
  for (let i = 0; i < 16; i++) {
    const x = 40 + i * 76;
    const y = 52 + Math.sin((i / 15) * Math.PI) * 26;
    ctx.fillStyle = i % 3 === 0 ? '#ffd23f' : i % 3 === 1 ? '#ff7a1a' : '#17b8a6';
    ctx.beginPath();
    ctx.arc(x, y + 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Concrete pitch with mow stripes.
  ctx.fillStyle = '#2e7d4f';
  ctx.fillRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = '#358a58';
    ctx.fillRect(PITCH.left + i * 142.5, PITCH.top, 142.5, PITCH.bottom - PITCH.top);
  }
  // Chalk lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  ctx.beginPath();
  ctx.moveTo(640, PITCH.top);
  ctx.lineTo(640, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(640, 375, 62, 0, Math.PI * 2);
  ctx.stroke();
  // Penalty arcs / boxes.
  ctx.strokeRect(PITCH.left, 255, 110, 240);
  ctx.strokeRect(PITCH.right - 110, 255, 110, 240);
  ctx.beginPath();
  ctx.arc(PITCH.left + 110, 375, 46, -Math.PI / 3, Math.PI / 3);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.right - 110, 375, 46, Math.PI - Math.PI / 3, Math.PI + Math.PI / 3);
  ctx.stroke();
  // Centre spot and penalty spots.
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(640, 375, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(PITCH.left + 78, 375, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(PITCH.right - 78, 375, 4, 0, Math.PI * 2);
  ctx.fill();

  // Goals: white posts and net behind the line.
  drawGoal(ctx, PITCH.left, 'left');
  drawGoal(ctx, PITCH.right, 'right');

  // Alley name painted on the lower wall, clear of the scoreboard.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('— ALLEY CUP · BRICK LANE —', 640, 700);
}

function drawGoal(ctx, x, side) {
  const dir = side === 'left' ? -1 : 1;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(
    side === 'left' ? x - 26 : x,
    PITCH.goalTop,
    26,
    PITCH.goalBottom - PITCH.goalTop,
  );
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  for (let gy = PITCH.goalTop; gy < PITCH.goalBottom; gy += 14) {
    ctx.beginPath();
    ctx.moveTo(side === 'left' ? x - 26 : x, gy);
    ctx.lineTo(side === 'left' ? x : x + 26, gy);
    ctx.stroke();
  }
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, PITCH.goalTop);
  ctx.lineTo(x, PITCH.goalBottom);
  ctx.stroke();
  ctx.fillStyle = '#ffdf3d';
  ctx.beginPath();
  ctx.arc(x, PITCH.goalTop, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, PITCH.goalBottom, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, p, isControlled, time) {
  const team = TEAMS[p.team];
  const shirt = p.role === 'keeper' ? team.keeperShirt : team.shirt;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 14, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring.
  if (isControlled) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 22 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 34);
    ctx.lineTo(p.x - 6, p.y - 24);
    ctx.lineTo(p.x + 6, p.y - 24);
    ctx.closePath();
    ctx.fill();
  }
  // Body: shirt circle, head, number.
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y + 2, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.shorts;
  ctx.fillRect(p.x - 9, p.y + 10, 18, 8);
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 13, 8, 0, Math.PI * 2);
  ctx.fill();
  // Facing tick.
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y + 2);
  ctx.lineTo(p.x + Math.cos(p.face) * 14, p.y + 2 + Math.sin(p.face) * 14);
  ctx.stroke();
  // Number.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(p.number), p.x, p.y + 6);
  // Stamina bar under the controlled player.
  if (isControlled) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(p.x - 18, p.y + 24, 36, 5);
    ctx.fillStyle = p.stamina > 30 ? '#7CFC9A' : '#ff5a4d';
    ctx.fillRect(p.x - 18, p.y + 24, 36 * (p.stamina / 100), 5);
  }
}

export function drawBall(ctx, ball) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 10, 9, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(ball.x, ball.y);
  ctx.rotate(ball.spin);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 3.5, Math.sin(a) * 3.5);
    ctx.lineTo(Math.cos(a) * 8, Math.sin(a) * 8);
    ctx.stroke();
  }
  ctx.restore();
}

function clockText(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function drawScoreboard(ctx, state) {
  const cx = 640;
  ctx.fillStyle = 'rgba(8,12,20,0.85)';
  roundRect(ctx, cx - 210, 8, 420, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#ff7a1a';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('FOX', cx - 58, 38);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${state.score.home}  –  ${state.score.away}`, cx, 39);
  ctx.fillStyle = '#17b8a6';
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('RAT', cx + 58, 38);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = state.suddenDeath ? 'GOLDEN GOAL' : clockText(state.timeLeft);
  ctx.fillText(label, cx, 66);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(state.suddenDeath ? 'Next goal wins the Alley Cup' : 'First to 3 · 2:00 match', cx, 84);
}

export function drawBanner(ctx, text, sub, color) {
  ctx.fillStyle = 'rgba(8,12,20,0.72)';
  ctx.fillRect(0, 290, VIEW_W, 140);
  ctx.fillStyle = color || '#ffd23f';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 640, 350);
  if (sub) {
    ctx.fillStyle = '#fff';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText(sub, 640, 392);
  }
}

export function drawMenu(ctx, time) {
  ctx.fillStyle = 'rgba(8,12,20,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ALLEY CUP', 640, 190);
  ctx.fillStyle = '#ff7a1a';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('3 v 3  STREET  SOCCER', 640, 240);
  ctx.fillStyle = '#fff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Alley Foxes  vs  Dock Rats  ·  first to 3, or most goals in 2:00', 640, 292);
  ctx.fillText('Walls are in play — bounce the ball off the bricks.', 640, 322);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = '#7CFC9A';
  ctx.fillText('WASD move · Shift sprint · Tab switch · Z pass · Space shoot · Click shoot', 640, 380);
  const pulse = 0.55 + Math.sin(time * 4) * 0.45;
  ctx.fillStyle = `rgba(255,210,63,${pulse})`;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to kick off', 640, 450);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('M mute · a tiny game, made from scratch for the Alley Cup bounty', 640, 500);
}

export function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(8,12,20,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const homeWon = state.score.home > state.score.away;
  const draw = state.score.home === state.score.away;
  ctx.fillStyle = draw ? '#ffd23f' : homeWon ? '#ff7a1a' : '#17b8a6';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(draw ? 'DRAW!' : homeWon ? 'FOXES WIN!' : 'RATS WIN!', 640, 260);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(`${state.score.home}  –  ${state.score.away}`, 640, 330);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(
    draw
      ? 'Nobody takes the alley tonight.'
      : homeWon
        ? 'The Alley Foxes own Brick Lane.'
        : 'The Dock Rats steal the alley.',
    640,
    380,
  );
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press R for a rematch', 640, 450);
}

export function drawWorld(ctx, state, time) {
  drawPitch(ctx, time);
  for (const p of state.players) {
    drawPlayer(ctx, p, p === state.controlled, time);
  }
  drawBall(ctx, state.ball);
  drawScoreboard(ctx, state);
  if (state.phase === 'menu') drawMenu(ctx, time);
  else if (state.phase === 'countdown') {
    drawBanner(ctx, String(Math.ceil(state.phaseT)), 'Kick off…', '#fff');
  } else if (state.phase === 'goal') {
    const scorer = state.lastGoal === 'home' ? 'FOXES' : 'RATS';
    drawBanner(ctx, 'GOAL!', `${scorer} score — ${state.score.home} : ${state.score.away}`, '#ffd23f');
  } else if (state.phase === 'fulltime') {
    drawFullTime(ctx, state);
  }
}
