// render.js — one job: draw everything.
// Pitch, stands, crowd, goal, players, ball, scoreboard, clock, banners.
// It reads Match and never changes it.

// Crowd dots, laid out once from a fixed seed so they never reshuffle.
const CROWD = (function buildCrowd() {
  const dots = [];
  const local = makeRng(7);
  const palette = ['#ffd23f', '#ff6b6b', '#4ecdc4', '#ffffff', '#ff9f43', '#a78bfa', '#f472b6', '#7dd3fc'];
  for (let row = 0; row < CROWD_ROWS; row++) {
    for (let col = 0; col < CROWD_COLS; col++) {
      dots.push({
        x: CROWD_LEFT + col * CROWD_COL_GAP + local() * 10,
        y: CROWD_TOP + row * CROWD_ROW_GAP + local() * 8,
        r: 5 + local() * 3,
        color: palette[Math.floor(local() * palette.length)],
        phase: local() * Math.PI * 2
      });
    }
  }
  return dots;
})();

function drawScene(ctx, now) {
  drawStands(ctx, now);
  drawPitch(ctx);
  drawGoal(ctx);
  drawPlayers(ctx, now);
  drawBall(ctx);
  drawAimReticle(ctx);
  drawPowerMeter(ctx);
  drawHud(ctx, now);
  drawBanner(ctx, now);
  drawHint(ctx);
  if (Match.phase === 'title') drawTitle(ctx);
  if (Match.phase === 'over') drawGameOver(ctx);
}

// --- Stands and crowd -------------------------------------------------

function drawStands(ctx, now) {
  ctx.fillStyle = COLORS.standBase;
  ctx.fillRect(0, 0, GAME_W, STANDS_BOTTOM);
  ctx.fillStyle = COLORS.standStep;
  for (let row = 0; row < CROWD_ROWS; row++) {
    ctx.fillRect(0, CROWD_TOP + row * CROWD_ROW_GAP + 18, GAME_W, 4);
  }
  const cheer = Match.cheer;
  for (const dot of CROWD) {
    const jump = cheer > 0.02 ? Math.abs(Math.sin(now * 0.009 + dot.phase)) * 11 * cheer : 0;
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y - jump, dot.r + cheer * 1.5, 0, Math.PI * 2);
    ctx.fill();
    if (cheer > 0.5 && (dot.phase % 1) < 0.4) {
      // A few fans throw their arms up.
      ctx.strokeStyle = dot.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dot.x - 3, dot.y - jump - dot.r);
      ctx.lineTo(dot.x - 6, dot.y - jump - dot.r - 7);
      ctx.moveTo(dot.x + 3, dot.y - jump - dot.r);
      ctx.lineTo(dot.x + 6, dot.y - jump - dot.r - 7);
      ctx.stroke();
    }
  }
  // Advertising hoardings between the stands and the pitch.
  ctx.fillStyle = '#f5f5f5';
  ctx.fillRect(0, 148, GAME_W, 20);
  ctx.fillStyle = '#123f8f';
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SPOT-KICK DUEL  •  GARUDA FC  •  KOMODO UNITED  •  FIVE ROUNDS, THEN SUDDEN DEATH', 640, 158);
}

// --- Pitch ------------------------------------------------------------

function drawPitch(ctx) {
  ctx.fillStyle = COLORS.pitchLight;
  ctx.fillRect(0, PITCH_TOP, GAME_W, GAME_H - PITCH_TOP);
  // Mowing stripes.
  ctx.fillStyle = COLORS.pitchDark;
  for (let x = 0; x < GAME_W; x += 160) {
    ctx.fillRect(x, PITCH_TOP, 80, GAME_H - PITCH_TOP);
  }
  ctx.strokeStyle = COLORS.lineWhite;
  ctx.lineWidth = 3;
  // Touchline along the top of the pitch.
  ctx.beginPath();
  ctx.moveTo(0, PITCH_TOP + 2);
  ctx.lineTo(GAME_W, PITCH_TOP + 2);
  ctx.stroke();
  // Penalty box.
  ctx.strokeRect(BOX.left, BOX.top, BOX.right - BOX.left, BOX.bottom - BOX.top);
  // Six-yard box.
  ctx.strokeRect(500, GOAL.lineY, 280, 60);
  // The arc.
  ctx.beginPath();
  ctx.arc(ARC.x, ARC.y, ARC.r, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Penalty spot.
  ctx.fillStyle = COLORS.lineWhite;
  ctx.beginPath();
  ctx.arc(SPOT.x, SPOT.y, 5, 0, Math.PI * 2);
  ctx.fill();
}

// --- Goal and net ------------------------------------------------------

function drawGoal(ctx) {
  // Back of the net, slightly inset for depth.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(GOAL.left, GOAL.lineY);
  ctx.lineTo(GOAL.backLeft, GOAL.backBottomY);
  ctx.lineTo(GOAL.backRight, GOAL.backBottomY);
  ctx.lineTo(GOAL.right, GOAL.lineY);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(GOAL.left, GOAL.crossbarY);
  ctx.lineTo(GOAL.backLeft, GOAL.backTopY);
  ctx.lineTo(GOAL.backRight, GOAL.backTopY);
  ctx.lineTo(GOAL.right, GOAL.crossbarY);
  ctx.closePath();
  ctx.fill();
  // Net mesh.
  ctx.strokeStyle = COLORS.netLine;
  ctx.lineWidth = 1;
  for (let x = GOAL.left + 20; x < GOAL.right; x += 20) {
    ctx.beginPath();
    ctx.moveTo(x, GOAL.crossbarY);
    ctx.lineTo(x - 14, GOAL.lineY);
    ctx.stroke();
  }
  for (let y = GOAL.crossbarY + 22; y < GOAL.lineY; y += 22) {
    ctx.beginPath();
    ctx.moveTo(GOAL.left, y);
    ctx.lineTo(GOAL.right, y - 6);
    ctx.stroke();
  }
  // Posts and crossbar.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(GOAL.left, GOAL.lineY);
  ctx.lineTo(GOAL.left, GOAL.crossbarY);
  ctx.lineTo(GOAL.right, GOAL.crossbarY);
  ctx.lineTo(GOAL.right, GOAL.lineY);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

// --- Players -----------------------------------------------------------

function drawPlayers(ctx, now) {
  const playerKick = Match.phase === 'aim' || Match.phase === 'power' || Match.phase === 'flight';
  const keeperKick = Match.phase === 'keeperReady' || Match.phase === 'keeperFlight';
  if (Match.phase === 'title' || playerKick) {
    // Garuda shoots; Komodo keeps goal.
    const kicking = Match.phase === 'flight' && Match.flightT < 0.25;
    drawPlayer(ctx, SHOOTER_SPOT.x, SHOOTER_SPOT.y, TEAMS.you, kicking ? 'kick' : 'stand', 0.9);
    drawKeeper(ctx, TEAMS.opp, now);
  } else if (keeperKick) {
    // Komodo shoots; Garuda keeps goal.
    drawPlayer(ctx, SHOOTER_SPOT.x, SHOOTER_SPOT.y, TEAMS.opp, 'stand', 0.9);
    drawKeeper(ctx, TEAMS.you, now);
  } else if (Match.phase === 'result') {
    // The result scene shows whoever just kicked and whoever kept goal.
    const shooterTeam = Match.outcomeSide === 'you' ? TEAMS.you : TEAMS.opp;
    const keeperTeam = Match.outcomeSide === 'you' ? TEAMS.opp : TEAMS.you;
    drawPlayer(ctx, SHOOTER_SPOT.x, SHOOTER_SPOT.y, shooterTeam, 'stand', 0.9);
    drawKeeper(ctx, keeperTeam, now);
  } else if (Match.phase === 'over') {
    drawKeeper(ctx, TEAMS.you, now);
  }
}

// A simple readable footballer: head, shirt, shorts, legs, arms.
function drawPlayer(ctx, x, y, team, pose, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const legSwing = pose === 'kick' ? 26 : 0;
  // Legs.
  ctx.strokeStyle = team.shorts === '#ffffff' ? '#222222' : team.shorts;
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -34);
  ctx.lineTo(-10 - legSwing * 0.4, 0);
  ctx.moveTo(6, -34);
  ctx.lineTo(10 + legSwing, -4);
  ctx.stroke();
  // Socks.
  ctx.strokeStyle = team.socks;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-9, -12);
  ctx.lineTo(-10 - legSwing * 0.4, 0);
  ctx.moveTo(9, -12);
  ctx.lineTo(10 + legSwing, -4);
  ctx.stroke();
  // Shirt.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.moveTo(-16, -62);
  ctx.lineTo(16, -62);
  ctx.lineTo(12, -32);
  ctx.lineTo(-12, -32);
  ctx.closePath();
  ctx.fill();
  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(team.key === 'you' ? '9' : '10', 0, -48);
  // Arms.
  ctx.strokeStyle = team.shirtDark;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-15, -58);
  ctx.lineTo(-24, -38);
  ctx.moveTo(15, -58);
  ctx.lineTo(24, -38);
  ctx.stroke();
  // Head.
  ctx.fillStyle = team.skin;
  ctx.beginPath();
  ctx.arc(0, -74, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(0, -78, 11, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The goalkeeper: upright on his line, or stretched out in a dive.
function drawKeeper(ctx, team, now) {
  const k = Match.keeper;
  ctx.save();
  if (k.diving && k.diveT > 0) {
    const dir = k.diveX >= 640 ? 1 : -1;
    const lean = easeOut(Math.min(k.diveT, 1)) * 1.25 * dir;
    ctx.translate(k.x, k.y - 20);
    ctx.rotate(lean);
    ctx.translate(0, 20);
    drawPlayer(ctx, 0, 0, team, 'stand', 1.05);
    // Outstretched glove towards the dive.
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(dir * 26, -58, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Set position: a little crouch, arms out, ready.
    const sway = Math.sin(now * 0.002) * 3;
    ctx.translate(k.x + sway, k.y);
    drawPlayer(ctx, 0, 0, team, 'stand', 1.05);
    ctx.strokeStyle = team.shirtDark;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-15, -58);
    ctx.lineTo(-30, -46);
    ctx.moveTo(15, -58);
    ctx.lineTo(30, -46);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(-30, -46, 6, 0, Math.PI * 2);
    ctx.arc(30, -46, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// --- Ball --------------------------------------------------------------

function drawBall(ctx) {
  const b = Match.ball;
  if (!b.visible) return;
  // Trail of fading ghosts while the ball flies.
  for (let i = 0; i < b.trail.length; i++) {
    const g = b.trail[i];
    ctx.fillStyle = 'rgba(255,255,255,' + (0.05 + 0.05 * i) + ')';
    ctx.beginPath();
    ctx.arc(g.x, g.y, 12 * g.s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ground shadow under the ball.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + 4, 16 * b.scale, 5 * b.scale, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself, lifted by its height above the ground.
  const cy = b.y - b.z;
  ctx.fillStyle = COLORS.ballWhite;
  ctx.beginPath();
  ctx.arc(b.x, cy, 13 * b.scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#999999';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = COLORS.ballPanel;
  ctx.beginPath();
  ctx.arc(b.x, cy, 4 * b.scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(b.x - 8 * b.scale, cy - 5 * b.scale, 2.2 * b.scale, 0, Math.PI * 2);
  ctx.arc(b.x + 8 * b.scale, cy - 5 * b.scale, 2.2 * b.scale, 0, Math.PI * 2);
  ctx.arc(b.x - 6 * b.scale, cy + 7 * b.scale, 2.2 * b.scale, 0, Math.PI * 2);
  ctx.arc(b.x + 6 * b.scale, cy + 7 * b.scale, 2.2 * b.scale, 0, Math.PI * 2);
  ctx.fill();
}

// --- Aim reticle and power meter ---------------------------------------

function drawAimReticle(ctx) {
  if (Match.phase !== 'aim' && Match.phase !== 'power') return;
  const a = Match.aim;
  const inside = a.x > GOAL.left && a.x < GOAL.right && a.y > GOAL.crossbarY && a.y < GOAL.lineY;
  ctx.strokeStyle = inside ? '#ffd23f' : '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(a.x, a.y, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(a.x - 24, a.y);
  ctx.lineTo(a.x - 8, a.y);
  ctx.moveTo(a.x + 8, a.y);
  ctx.lineTo(a.x + 24, a.y);
  ctx.moveTo(a.x, a.y - 24);
  ctx.lineTo(a.x, a.y - 8);
  ctx.moveTo(a.x, a.y + 8);
  ctx.lineTo(a.x, a.y + 24);
  ctx.stroke();
  ctx.fillStyle = inside ? '#ffd23f' : '#ffffff';
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AIM', a.x, a.y - 30);
}

function drawPowerMeter(ctx) {
  if (Match.phase !== 'power') return;
  const x = 1120;
  const y = 260;
  const h = 170;
  const w = 26;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 8, y - 30, w + 16, h + 56);
  // Green sweet spot between 55 and 85.
  ctx.fillStyle = '#37b24d';
  ctx.fillRect(x, y + h * (1 - POWER_MAX_GOOD / 100), w, h * ((POWER_MAX_GOOD - POWER_MIN_GOOD) / 100));
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(x, y + h * (1 - Match.power / 100), w, h * (Match.power / 100));
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POWER', x + w / 2, y - 12);
  ctx.fillText(Math.round(Match.power) + '', x + w / 2, y + h + 18);
}

// --- Scoreboard, clock, banners ----------------------------------------

function drawHud(ctx, now) {
  // Top bar.
  ctx.fillStyle = COLORS.hudBg;
  roundRect(ctx, 16, 8, GAME_W - 32, 52, 10);
  ctx.fill();
  ctx.textBaseline = 'middle';
  // Garuda side.
  ctx.fillStyle = TEAMS.you.shirt;
  ctx.beginPath();
  ctx.arc(44, 34, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('GARUDA FC', 60, 35);
  // Score.
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(Match.youScore + '  –  ' + Match.oppScore, 400, 35);
  // Komodo side.
  ctx.fillStyle = TEAMS.opp.shirt;
  ctx.beginPath();
  ctx.arc(520, 34, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('KOMODO UNITED', 536, 35);
  // Round.
  ctx.textAlign = 'center';
  ctx.font = 'bold 18px Arial, sans-serif';
  const roundLabel = Match.suddenDeath
    ? 'SUDDEN DEATH — ROUND ' + Match.round
    : 'ROUND ' + Match.round + ' / ' + ROUNDS_PER_MATCH;
  ctx.fillText(roundLabel, 830, 35);
  // Shot clock.
  const secs = Math.max(0, Math.ceil(Match.clock));
  const low = Match.clockRunning && Match.clock <= 3;
  ctx.fillStyle = low ? '#ff6b6b' : COLORS.hudAccent;
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('0:' + (secs < 10 ? '0' : '') + secs, 1248, 35);
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText('SHOT CLOCK', 1180, 20);
  drawKickDots(ctx);
}

function drawKickDots(ctx) {
  // Two rows of kick results under the top bar, one per team.
  const cx = 640;
  const rows = [
    { label: 'YOU', team: TEAMS.you, results: Match.kicks.map(function (k) { return k.you; }) },
    { label: 'KOMODO', team: TEAMS.opp, results: Match.kicks.map(function (k) { return k.opp; }) }
  ];
  ctx.fillStyle = 'rgba(8, 24, 16, 0.65)';
  roundRect(ctx, cx - 190, 66, 380, 46, 8);
  ctx.fill();
  rows.forEach(function (row, ri) {
    const y = 78 + ri * 22;
    ctx.fillStyle = row.team.shirt;
    ctx.beginPath();
    ctx.arc(cx - 168, y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(row.label, cx - 156, y);
    row.results.forEach(function (r, i) {
      const x = cx - 96 + i * 26;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      if (r === 'goal') {
        ctx.fillStyle = '#37b24d';
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✓', x, y + 0.5);
      } else if (r === null || r === undefined) {
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.fillStyle = '#ff6b6b';
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✕', x, y + 0.5);
      }
    });
  });
}

function drawBanner(ctx, now) {
  if (!Match.banner || Match.bannerTimer <= 0) return;
  const pop = 1 + 0.25 * Math.max(0, Match.bannerTimer - 1.3);
  ctx.save();
  ctx.translate(640, 210);
  ctx.scale(pop, pop);
  ctx.font = 'bold 64px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.strokeText(Match.banner, 0, 0);
  ctx.fillStyle = Match.outcome === 'goal' ? '#ffd23f' : '#ffffff';
  ctx.fillText(Match.banner, 0, 0);
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.lineWidth = 6;
  ctx.strokeText(Match.bannerSub, 0, 48);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(Match.bannerSub, 0, 48);
  ctx.restore();
}

function drawHint(ctx) {
  let text = '';
  if (Match.phase === 'aim') text = 'YOU SHOOT — move the mouse to aim, click or press SPACE to strike';
  else if (Match.phase === 'power') text = 'POWER — click or press SPACE again to lock it in. Green is the sweet spot!';
  else if (Match.phase === 'keeperReady') text = 'YOU KEEP — move the mouse along the line. The dive goes where you point!';
  else if (Match.phase === 'flight' || Match.phase === 'keeperFlight') text = '';
  else if (Match.phase === 'result') text = Match.suddenDeath ? 'Sudden death — next goal wins the duel!' : '';
  if (!text) return;
  ctx.fillStyle = 'rgba(8, 24, 16, 0.8)';
  const w = ctx.measureText(text).width + 36;
  roundRect(ctx, 640 - w / 2, 668, w, 34, 9);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 640, 686);
}

// --- Title and game-over screens ----------------------------------------

function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(6, 20, 12, 0.72)';
  ctx.fillRect(0, 0, GAME_W, GAME_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 78px Arial, sans-serif';
  ctx.fillText('SPOT-KICK DUEL', 640, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillText('Garuda FC  vs  Komodo United', 640, 252);
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText('A penalty shootout duel. Five rounds, then sudden death.', 640, 300);
  ctx.fillText('Shoot: aim with the mouse, click to strike, lock the power.', 640, 336);
  ctx.fillText('Keep: guard the line with the mouse — your dive follows your pointer.', 640, 366);
  ctx.fillText('Beat the clock: every kick has 10 seconds.', 640, 396);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 26px Arial, sans-serif';
  const blink = Math.floor(Date.now() / 500) % 2 === 0;
  if (blink || Match.frozen) ctx.fillText('Click or press ENTER to kick off', 640, 470);
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px Arial, sans-serif';
  ctx.fillText('Mouse + keyboard  •  Arrows aim, SPACE shoots, R restarts', 640, 520);
}

function drawGameOver(ctx) {
  ctx.fillStyle = 'rgba(6, 20, 12, 0.72)';
  ctx.fillRect(0, 0, GAME_W, GAME_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const youWon = Match.winner === 'you';
  ctx.fillStyle = youWon ? '#ffd23f' : '#7dd3fc';
  ctx.font = 'bold 64px Arial, sans-serif';
  ctx.fillText(youWon ? 'GARUDA FC WIN!' : 'KOMODO WIN THE DUEL', 640, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px Arial, sans-serif';
  ctx.fillText('Garuda FC  ' + Match.youScore + '  –  ' + Match.oppScore + '  Komodo United', 640, 300);
  ctx.font = '22px Arial, sans-serif';
  ctx.fillText(
    youWon
      ? 'Five rounds of nerve — and the shootout is yours.'
      : 'The Komodo keeper had your number today. Run it back!',
    640, 356
  );
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('Press R to play again', 640, 440);
}

// Small helper: a filled rounded rectangle.
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
