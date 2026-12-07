// render.js — everything the eye sees: pitch, crowd, players, ball, scoreboard, screens.
// One job: draw the current game state onto the canvas. No logic, no sound.
import { CANVAS_W, CANVAS_H, PITCH, GOAL_Y, GOAL_H, GOAL_W, PLAYER_RADIUS, BALL_RADIUS } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrowd(ctx, time, excitement) {
  // A ring of tiny supporters around the pitch; they bounce when the crowd is excited.
  const cols = 46;
  const rows = 3;
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < cols; i++) {
      for (let r = 0; r < rows; r++) {
        let x, y;
        const t = i / (cols - 1);
        if (side === 0) { x = 20 + t * (CANVAS_W - 40); y = 14 + r * 9; }
        else if (side === 1) { x = 20 + t * (CANVAS_W - 40); y = CANVAS_H - 16 - r * 9; }
        else if (side === 2) { x = 14 + r * 9; y = 90 + t * (CANVAS_H - 120); }
        else { x = CANVAS_W - 16 - r * 9; y = 90 + t * (CANVAS_H - 120); }
        const bounce = excitement > 0.15
          ? Math.abs(Math.sin(time * 9 + i * 0.7 + r)) * 7 * excitement : 0;
        const hue = (i * 37 + r * 91 + side * 53) % 360;
        ctx.fillStyle = `hsl(${hue} 70% ${58 + (i % 3) * 6}%)`;
        ctx.beginPath();
        ctx.arc(x, y - bounce, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawPitch(ctx) {
  // Grass stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2b8a3e';
    ctx.fillRect(PITCH.x + (i * PITCH.w) / 10, PITCH.y, PITCH.w / 10, PITCH.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const left of [true, false]) {
    const bx = left ? PITCH.x : PITCH.x + PITCH.w - 150;
    ctx.strokeRect(bx, PITCH.y + PITCH.h / 2 - 130, 150, 260);
    const sx = left ? PITCH.x : PITCH.x + PITCH.w - 62;
    ctx.strokeRect(sx, PITCH.y + PITCH.h / 2 - 72, 62, 144);
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(left ? PITCH.x + 108 : PITCH.x + PITCH.w - 108, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    const cx = left ? PITCH.x : PITCH.x + PITCH.w;
    for (const cy of [PITCH.y, PITCH.y + PITCH.h]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Goals: white frames with net mesh, drawn outside the pitch.
  for (const left of [true, false]) {
    const gx = left ? PITCH.x - GOAL_W : PITCH.x + PITCH.w;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(gx, GOAL_Y, GOAL_W, GOAL_H);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx, GOAL_Y, GOAL_W, GOAL_H);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (i * GOAL_W) / 4, GOAL_Y);
      ctx.lineTo(gx + (i * GOAL_W) / 4, GOAL_Y + GOAL_H);
      ctx.stroke();
    }
    for (let i = 1; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, GOAL_Y + (i * GOAL_H) / 8);
      ctx.lineTo(gx + GOAL_W, GOAL_Y + (i * GOAL_H) / 8);
      ctx.stroke();
    }
  }
}

function drawPlayer(ctx, p, time) {
  const bob = p.sprinting ? Math.sin(time * 18 + p.index) * 1.5 : 0;
  // Drop shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_RADIUS - 2, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring.
  if (p.controlled) {
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, PLAYER_RADIUS + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Body: shirt circle with trim ring.
  ctx.fillStyle = p.team.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.team.trim;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Head.
  ctx.fillStyle = '#f1c27d';
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob - 4, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + bob + 6);
  // Stamina bar under the controlled player.
  if (p.controlled) {
    const w = 40;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, p.x - w / 2, p.y + PLAYER_RADIUS + 8, w, 6, 3);
    ctx.fill();
    ctx.fillStyle = p.stamina > 25 ? '#69db7c' : '#ffa94d';
    roundRect(ctx, p.x - w / 2, p.y + PLAYER_RADIUS + 8, w * (p.stamina / 100), 6, 3);
    ctx.fill();
  }
}

function drawBall(ctx, ball, time) {
  // Shadow grows smaller as the ball rises; the ball itself lifts with z.
  const lift = ball.z;
  const shadowScale = Math.max(0.45, 1 - lift / 320);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL_RADIUS, BALL_RADIUS * shadowScale, 4 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  const bx = ball.x, by = ball.y - lift;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bx, by, BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c1c1c';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Classic pentagon patches, rotating with the ball's spin.
  const a = time * 2 + ball.spin;
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(bx, by, 3.4, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const ang = a + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(bx + Math.cos(ang) * 6.5, by + Math.sin(ang) * 6.5, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Speed trail: the ball reads at speed.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 380) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx - (ball.vx / speed) * 26, by - (ball.vy / speed) * 26);
    ctx.lineTo(bx - (ball.vx / speed) * 6, by - (ball.vy / speed) * 6);
    ctx.stroke();
  }
}

function drawScoreboard(ctx, s) {
  const cx = CANVAS_W / 2;
  ctx.fillStyle = 'rgba(12,20,16,0.92)';
  roundRect(ctx, cx - 330, 12, 660, 64, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, cx - 330, 12, 660, 64, 12);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('KAMPUNG CUP FINAL', cx, 30);

  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#ff6b81';
  ctx.textAlign = 'right';
  ctx.fillText('GARUDA', cx - 70, 60);
  ctx.fillStyle = '#7aa8ff';
  ctx.textAlign = 'left';
  ctx.fillText('KOMODO', cx + 70, 60);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 28px monospace';
  ctx.fillText(`${s.score.home}  -  ${s.score.away}`, cx, 60);

  const t = Math.max(0, Math.ceil(s.timeLeft));
  const mm = String(Math.floor(t / 60)).padStart(2, '0');
  const ss = String(t % 60).padStart(2, '0');
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${mm}:${ss}`, CANVAS_W - 60, 44);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = '#adb5bd';
  ctx.textAlign = 'left';
  ctx.fillText(s.phase === 'play' ? '2nd half — live' : s.phase, 60, 44);
}

function drawChargeBar(ctx, power) {
  if (power <= 0) return;
  const w = 220, h = 16;
  const x = CANVAS_W / 2 - w / 2, y = CANVAS_H - 46;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(ctx, x - 4, y - 4, w + 8, h + 8, 6);
  ctx.fill();
  const hue = power < 0.5 ? 120 : power < 0.8 ? 45 : 0;
  ctx.fillStyle = `hsl(${hue} 85% 55%)`;
  roundRect(ctx, x, y, w * power, h, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SHOT POWER — release SPACE', CANVAS_W / 2, y - 12);
}

function drawBanner(ctx, text, sub, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, CANVAS_H / 2 - 90, CANVAS_W, 180);
  ctx.fillStyle = color;
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, CANVAS_W / 2, CANVAS_H / 2 - 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = '24px sans-serif';
  ctx.fillText(sub, CANVAS_W / 2, CANVAS_H / 2 + 38);
}

function drawMenu(ctx) {
  ctx.fillStyle = '#123524';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawCrowd(ctx, 0, 0.2);
  ctx.fillStyle = '#ffd43b';
  ctx.font = 'bold 78px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KAMPUNG CUP', CANVAS_W / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('FINAL', CANVAS_W / 2, 250);
  ctx.font = '24px sans-serif';
  ctx.fillStyle = '#d3f9d8';
  ctx.fillText('Garuda (red)  vs  Komodo (blue)  —  5-a-side, 3 minutes, village glory on the line', CANVAS_W / 2, 310);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  const lines = [
    'Move: WASD or Arrow keys      Sprint: hold SHIFT (drains stamina)',
    'Shoot: hold SPACE to charge, release to strike      Pass: X or click the pitch',
    'Pause: P      Restart: R',
    '',
    'Shape the move: pass to a team-mate, drag the keeper out, then finish.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, CANVAS_W / 2, 380 + i * 32));
  ctx.fillStyle = '#ffd43b';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('Press ENTER to kick off', CANVAS_W / 2, 600);
}

function drawFullTime(ctx, s) {
  ctx.fillStyle = 'rgba(8,20,14,0.88)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const home = s.score.home, away = s.score.away;
  const result = home > away ? 'GARUDA WIN THE CUP!' : away > home ? 'KOMODO WIN THE CUP!' : 'A DRAW — SHARED GLORY!';
  ctx.fillStyle = '#ffd43b';
  ctx.font = 'bold 56px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FULL TIME', CANVAS_W / 2, 200);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 84px monospace';
  ctx.fillText(`${home}  -  ${away}`, CANVAS_W / 2, 320);
  ctx.fillStyle = home === away ? '#ffffff' : '#69db7c';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText(result, CANVAS_W / 2, 420);
  ctx.fillStyle = '#d3f9d8';
  ctx.font = '22px sans-serif';
  ctx.fillText(`Goals: ${s.goalLog.join('  •  ') || 'none — a goalkeeper masterclass'}`, CANVAS_W / 2, 480);
  ctx.fillStyle = '#ffd43b';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Press R to play again', CANVAS_W / 2, 560);
}

export function render(ctx, s) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  if (s.phase === 'menu') { drawMenu(ctx); return; }
  ctx.fillStyle = '#123524';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawCrowd(ctx, s.time, s.excitement);
  drawPitch(ctx);
  for (const key of ['home', 'away']) {
    for (const p of s.teams[key].players) drawPlayer(ctx, p, s.time);
  }
  drawBall(ctx, s.ball, s.time);
  drawScoreboard(ctx, s);
  if (s.phase === 'play') drawChargeBar(ctx, s.shotPower);
  if (s.phase === 'goal') {
    drawBanner(ctx, 'GOAL!', s.goalText, s.lastScorer === 'home' ? '#ff6b81' : '#7aa8ff');
  }
  if (s.phase === 'paused') {
    drawBanner(ctx, 'PAUSED', 'Press P to resume — R restarts the match', '#ffd43b');
  }
  if (s.phase === 'fulltime') drawFullTime(ctx, s);
}
