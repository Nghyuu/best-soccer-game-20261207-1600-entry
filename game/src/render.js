// All drawing for Beach Volley Soccer: the beach, the pitch, the players,
// the ball, the crowd and every screen of the match. Nothing here changes
// game state — it only reads it.

import { VIEW, PITCH, COLORS, TEAM_NAMES, MATCH, PHYSICS } from './config.js';

// A fixed crowd so the stands look the same every run: dots along the top
// and bottom edges with a shirt colour, a seat and a bob phase.
const CROWD = [];
(function seedCrowd() {
  let seed = 20261208;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const shirts = ['#ff5d8f', '#ffd166', '#4cc9f0', '#80ed99', '#f72585', '#ffffff', '#ff9e00', '#90e0ef'];
  for (let i = 0; i < 150; i++) {
    const top = i < 75;
    CROWD.push({
      x: 60 + rand() * (VIEW.width - 120),
      y: top ? 78 + rand() * 26 : 648 + rand() * 46,
      r: 4 + rand() * 3.5,
      color: shirts[Math.floor(rand() * shirts.length)],
      phase: rand() * Math.PI * 2,
      speed: 3 + rand() * 4,
    });
  }
})();

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSea(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, 74);
  grad.addColorStop(0, COLORS.sky);
  grad.addColorStop(0.45, COLORS.sea);
  grad.addColorStop(1, COLORS.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, 74);
  // Rolling wave lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 3; row++) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 16) {
      const y = 18 + row * 18 + Math.sin(x * 0.02 + time * 1.6 + row * 2) * 3;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.fillStyle = '#fff8e0';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SUNSET BAY  •  BEACH SOCCER', 16, 24);
}

function drawSand(ctx) {
  ctx.fillStyle = COLORS.sandA;
  ctx.fillRect(0, 74, VIEW.width, VIEW.height - 74);
  // Mown stripes across the sand.
  ctx.fillStyle = COLORS.sandB;
  for (let i = 0; i < 6; i++) {
    if (i % 2 === 0) ctx.fillRect(PITCH.left + i * (PITCH.right - PITCH.left) / 6, PITCH.top, (PITCH.right - PITCH.left) / 6, PITCH.bottom - PITCH.top);
  }
  // Speckles for texture.
  ctx.fillStyle = 'rgba(120, 80, 20, 0.12)';
  for (let i = 0; i < 220; i++) {
    const x = PITCH.left + ((i * 137) % 1088);
    const y = PITCH.top + ((i * 89) % 518);
    ctx.fillRect(x, y, 2, 2);
  }
}

function drawPitchLines(ctx) {
  ctx.strokeStyle = COLORS.sandLine;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  ctx.beginPath();
  ctx.moveTo(640, PITCH.top);
  ctx.lineTo(640, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(640, 377, 78, 0, Math.PI * 2);
  ctx.stroke();
  // Penalty arcs in front of each goal.
  ctx.beginPath();
  ctx.arc(PITCH.left, 360, 110, -Math.PI / 3, Math.PI / 3);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.right, 360, 110, Math.PI * 2 / 3, Math.PI * 4 / 3);
  ctx.stroke();
  // Centre spot and penalty spots.
  ctx.fillStyle = COLORS.sandLine;
  ctx.beginPath(); ctx.arc(640, 377, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(PITCH.left + 120, 360, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(PITCH.right - 120, 360, 4, 0, Math.PI * 2); ctx.fill();
}

function drawGoal(ctx, x, flip) {
  const top = PITCH.mouthTop;
  const bottom = PITCH.mouthBottom;
  const depth = flip ? -26 : 26;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(x, top - 6, 8, bottom - top + 12);
  // Net: a pale mesh box behind the line.
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(Math.min(x, x + depth), top, Math.abs(depth), bottom - top);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1;
  for (let gx = Math.min(x, x + depth); gx <= Math.max(x, x + depth); gx += 8) {
    ctx.beginPath(); ctx.moveTo(gx, top); ctx.lineTo(gx, bottom); ctx.stroke();
  }
  for (let gy = top; gy <= bottom; gy += 12) {
    ctx.beginPath(); ctx.moveTo(Math.min(x, x + depth), gy); ctx.lineTo(Math.max(x, x + depth), gy); ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(Math.min(x, x + depth), top, Math.abs(depth) + 8, bottom - top);
}

function drawCrowd(ctx, time, excite) {
  for (const fan of CROWD) {
    const bob = Math.sin(time * fan.speed + fan.phase) * (1 + excite * 7);
    ctx.fillStyle = fan.color;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - Math.max(0, bob), fan.r, 0, Math.PI * 2);
    ctx.fill();
    // Head.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - Math.max(0, bob) - fan.r - 3, fan.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, player, isYou, time) {
  const groundY = player.y;
  const drawY = groundY - player.z;
  const color = player.team === 'home' ? COLORS.home : COLORS.away;
  const light = player.team === 'home' ? COLORS.homeLight : COLORS.awayLight;

  // Shadow stays on the sand and shrinks as the player jumps.
  const shadowScale = Math.max(0.4, 1 - player.z / 260);
  ctx.fillStyle = COLORS.ballShadow;
  ctx.beginPath();
  ctx.ellipse(player.x, groundY + 12, 17 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body: a beach-kit circle with a lighter chest band.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(player.x, drawY, PHYSICS.playerRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(player.x, drawY, PHYSICS.playerRadius * 0.62, 0, Math.PI * 2);
  ctx.fill();
  // Head.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(player.x, drawY - 4, 7, 0, Math.PI * 2);
  ctx.fill();
  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const number = player.role === 'you' ? '10' : player.role === 'mate' ? '7' : player.role === 'chaser' ? '9' : '1';
  ctx.fillText(number, player.x, drawY + 3);

  if (isYou) {
    // Ring + stamina bar under the controlled player.
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, drawY, PHYSICS.playerRadius + 5 + Math.sin(time * 4) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    const barW = 44;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, player.x - barW / 2, drawY + 24, barW, 7, 3);
    ctx.fill();
    ctx.fillStyle = player.stamina > 30 ? '#7ee081' : '#ffb703';
    roundRect(ctx, player.x - barW / 2 + 1, drawY + 25, (barW - 2) * (player.stamina / 100), 5, 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('YOU', player.x, drawY - 30);
  }
}

function drawBall(ctx, ball) {
  const groundY = ball.y;
  const drawY = groundY - ball.z;
  const scale = 1 + ball.z / 500;
  const shadowScale = Math.max(0.35, 1 - ball.z / 320);
  ctx.fillStyle = COLORS.ballShadow;
  ctx.beginPath();
  ctx.ellipse(ball.x, groundY + 10, 12 * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ball with a spinning seam so it reads at speed.
  ctx.fillStyle = COLORS.ball;
  ctx.beginPath();
  ctx.arc(ball.x, drawY, PHYSICS.ballRadius * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#20303a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, drawY, PHYSICS.ballRadius * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#e4572e';
  ctx.beginPath();
  ctx.arc(ball.x, drawY, PHYSICS.ballRadius * 0.55 * scale, ball.spin, ball.spin + Math.PI * 1.2);
  ctx.stroke();
  ctx.fillStyle = '#20303a';
  ctx.beginPath();
  ctx.arc(ball.x + Math.cos(ball.spin) * 4, drawY + Math.sin(ball.spin) * 4, 2.4 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function formatClock(seconds) {
  const total = Math.ceil(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function drawScoreboard(ctx, state) {
  const w = 420;
  const x = (VIEW.width - w) / 2;
  const y = 8;
  ctx.fillStyle = 'rgba(16, 32, 40, 0.88)';
  roundRect(ctx, x, y, w, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${TEAM_NAMES.home}  ${state.score.home} — ${state.score.away}  ${TEAM_NAMES.away}`, VIEW.width / 2, y + 19);
  ctx.font = 'bold 16px system-ui, sans-serif';
  const clockText = state.phase === 'fulltime' ? 'FULL TIME' : formatClock(state.clock);
  ctx.fillStyle = state.clock <= 30 && state.phase === 'play' ? '#ffb703' : '#bfe8e2';
  ctx.fillText(`${clockText}   •   FIRST TO ${MATCH.targetGoals}`, VIEW.width / 2, y + 41);
}

function drawBanner(ctx, big, small, color) {
  ctx.fillStyle = 'rgba(16, 32, 40, 0.72)';
  ctx.fillRect(0, 250, VIEW.width, 130);
  ctx.fillStyle = color || COLORS.gold;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(big, VIEW.width / 2, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(small, VIEW.width / 2, 350);
}

function drawControlsHint(ctx) {
  ctx.fillStyle = 'rgba(16, 32, 40, 0.8)';
  roundRect(ctx, 330, 668, 620, 36, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD / arrows — move   •   SHIFT — sprint (stamina)   •   SPACE — jump / volley   •   CLICK or J — shoot at pointer   •   R — restart', 640, 686);
}

export function render(ctx, state, time) {
  drawSea(ctx, time);
  drawSand(ctx);
  drawPitchLines(ctx);
  drawCrowd(ctx, time, state.crowdExcite);
  drawGoal(ctx, PITCH.left - 4, false);
  drawGoal(ctx, PITCH.right - 4, true);

  // Depth order: players and ball sorted by ground y.
  const drawables = state.players.map((p) => ({ kind: 'player', y: p.y, player: p }));
  drawables.push({ kind: 'ball', y: state.ball.y, ball: state.ball });
  drawables.sort((a, b) => a.y - b.y);
  for (const item of drawables) {
    if (item.kind === 'player') drawPlayer(ctx, item.player, item.player.role === 'you', time);
    else drawBall(ctx, item.ball);
  }

  drawScoreboard(ctx, state);

  if (state.phase === 'title') {
    ctx.fillStyle = 'rgba(16, 32, 40, 0.55)';
    ctx.fillRect(0, 74, VIEW.width, VIEW.height - 74);
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 72px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BEACH VOLLEY SOCCER', VIEW.width / 2, 250);
    ctx.fillStyle = '#ffffff';
    ctx.font = '26px system-ui, sans-serif';
    ctx.fillText('2 v 2 on the sand — volleys, headers and bicycle kicks', VIEW.width / 2, 310);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('First to 5 goals, or most goals in 3 minutes, wins the Sunset Bay cup.', VIEW.width / 2, 344);
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('Press ENTER or click to kick off', VIEW.width / 2, 420);
    ctx.fillStyle = '#ffffff';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('You are number 10 in teal. Your AI teammate wears 7. The Coral Kings wear red.', VIEW.width / 2, 470);
  } else if (state.phase === 'kickoff') {
    const count = Math.ceil(MATCH.kickoffSec - state.phaseT);
    drawBanner(ctx, count > 0 ? String(count) : 'GO!', 'Kick-off — win the ball and attack the right goal', '#ffffff');
  } else if (state.phase === 'goal') {
    const scorerName = state.goalScorer === 'home' ? TEAM_NAMES.home : TEAM_NAMES.away;
    drawBanner(ctx, 'GOAL!', `${scorerName} score — the crowd is on its feet`, COLORS.gold);
  } else if (state.phase === 'fulltime') {
    const winnerText = state.winner === 'home'
      ? `${TEAM_NAMES.home} WIN THE CUP!`
      : state.winner === 'away'
        ? `${TEAM_NAMES.away} WIN THE CUP!`
        : "IT'S A DRAW!";
    const sub = state.winner === 'draw'
      ? 'Dead level after three minutes — press R for a rematch'
      : `${state.score.home} — ${state.score.away} at Sunset Bay — press ENTER or click for a rematch`;
    drawBanner(ctx, winnerText, sub, state.winner === 'home' ? COLORS.gold : '#ffffff');
  }

  drawControlsHint(ctx);
}
