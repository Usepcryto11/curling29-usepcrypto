// Lentera Sheet — Senja Curling Club. Match state machine, input, the throw
// (aim, curl, weight), sweeping while the stone slides, the AI skip's turns,
// end scoring with the hammer changing hands, and demo states for screenshots.
import { CENTRE_Y, HACK, HOUSE, STONE_R, TEAMS, VIEW_H, VIEW_W, clamp } from './sheet-layout.js';
import { drawArena, drawSheet, drawStone } from './ice-rink.js';
import {
  MAX_SPEED, MIN_SPEED, anyMoving, createStone, launchStone, scoreEnd,
  settleStones, speedForDistance, stepStones, stoneSpeed,
} from './stones-physics.js';
import { BrushTrail, drawSweepers } from './sweeping.js';
import { chooseAiShot, describeHouse } from './ai-opponent.js';
import {
  drawBottomBar, drawEndScoreCard, drawHelpCard, drawMatchCard,
  drawScoreboard, drawSweepCall, drawTitleCard,
} from './scoreboard.js';
import { RinkSound } from './sound.js';

const canvas = document.getElementById('rink');
const ctx = canvas.getContext('2d');
const sound = new RinkSound();
const trail = new BrushTrail();

const state = {
  mode: 'title', // title | aim | charging | sliding | aiThink | endScore | matchEnd
  stones: [],
  liveStone: null,
  end: 1,
  totalEnds: 4,
  score: [0, 0],
  thrown: [0, 0],
  hammer: 0, // Ruby starts with the hammer
  turn: 0,
  power: 0.52,
  chargeDir: 1,
  spin: 0.5,
  aimX: HOUSE.x,
  aimY: CENTRE_Y - 40,
  sweeping: false,
  banner: 'Welcome to Lentera Sheet',
  hint: 'Mouse aim · A/D curl · hold to charge · release to throw · hold Space to sweep',
  lastEnd: null,
  aiShot: null,
  aiTimer: 0,
  settleTimer: 0,
  help: false,
  demo: null,
  shotLabel: '',
  time: 0,
};

function banner(text, hint) {
  state.banner = text;
  if (hint) state.hint = hint;
}

function resetMatch() {
  state.end = 1;
  state.score = [0, 0];
  state.hammer = 0;
  startEnd();
}

function startEnd() {
  state.stones = [];
  state.thrown = [0, 0];
  state.liveStone = null;
  state.lastEnd = null;
  trail.clear();
  // The team without the hammer throws first; hammer throws last.
  state.turn = 1 - state.hammer;
  banner(
    `End ${state.end} — ${TEAMS[state.turn].name} to throw`,
    `${TEAMS[state.hammer].name} has the hammer (last stone). ${describeHouse(state)}.`,
  );
  beginTurn();
}

function beginTurn() {
  if (state.thrown[0] >= 8 && state.thrown[1] >= 8) {
    finishEnd();
    return;
  }
  state.power = 0.52;
  state.chargeDir = 1;
  if (state.turn === 1) {
    state.mode = 'aiThink';
    state.aiShot = chooseAiShot(state);
    state.aiTimer = 1.15;
    banner(`Gold skip: “${state.aiShot.label}”`, describeHouse(state) + ' · watch the line…');
  } else {
    state.mode = 'aim';
    const left = 8 - state.thrown[0];
    banner(
      left === 1 && state.hammer === 0 ? 'HAMMER STONE — last of the end!' : `Ruby stone ${state.thrown[0] + 1} of 8`,
      describeHouse(state) + ' · aim with the mouse, A/D for curl, hold to charge.',
    );
  }
}

function aimAngle() {
  const raw = Math.atan2(state.aimY - HACK.y, state.aimX - HACK.x);
  return clamp(raw, -0.32, 0.32);
}

function throwStone(team, angle, speed, spin, label) {
  const stone = createStone(team, HACK.x, HACK.y);
  stone.isLive = true;
  state.stones.push(stone);
  state.liveStone = stone;
  state.thrown[team]++;
  state.shotLabel = label || '';
  launchStone(stone, angle, speed, spin);
  state.mode = 'sliding';
  state.settleTimer = 0;
  trail.clear();
  sound.release();
  banner(
    label || (team === 0 ? 'Ruby stone away!' : 'Gold stone away!'),
    team === 0
      ? 'HOLD SPACE or mouse to SWEEP — farther, straighter!'
      : 'Gold sweepers are working it…',
  );
  return stone;
}

function playerThrow() {
  const speed = MIN_SPEED + (MAX_SPEED - MIN_SPEED) * state.power;
  const kind = state.power < 0.34 ? 'Guard weight…' : state.power > 0.72 ? 'TAKEOUT weight!' : 'Draw weight…';
  throwStone(0, aimAngle(), speed, state.spin, kind);
}

function finishThrow() {
  const removed = settleStones(state.stones);
  if (state.liveStone) state.liveStone.isLive = false;
  state.liveStone = null;
  state.sweeping = false;
  sound.setRumble(0);
  const burned = removed.length > 0;
  if (burned) sound.hogBurn();
  const result = scoreEnd(state.stones);
  if (result.team >= 0) {
    banner(
      `${TEAMS[result.team].name} counting ${result.points}`,
      (burned ? 'A stone was burned at the hog line. ' : '') + describeHouse(state) + '.',
    );
  } else {
    banner('House is empty', (burned ? 'Burned at the hog line! ' : '') + 'First stone in sets the end.');
  }
  state.turn = 1 - state.turn;
  // If one side is out of stones the other keeps throwing (hammer order).
  if (state.thrown[state.turn] >= 8 && state.thrown[1 - state.turn] < 8) state.turn = 1 - state.turn;
  setTimeout(() => { if (!state.demo) beginTurn(); }, 650);
  state.mode = 'between';
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  state.lastEnd = result;
  if (result.team >= 0) {
    state.score[result.team] += result.points;
    // Scoring team gives up the hammer; a blank end keeps it.
    state.hammer = 1 - result.team;
    if (result.points >= 2) sound.cheer(true);
    else sound.cheer(false);
  }
  state.mode = 'endScore';
  banner(
    result.team >= 0 ? `${TEAMS[result.team].name} scores ${result.points}` : 'Blank end',
    `Score Ruby ${state.score[0]} — ${state.score[1]} Gold.`,
  );
}

function nextAfterEnd() {
  if (state.end >= state.totalEnds) {
    state.mode = 'matchEnd';
    if (state.score[0] > state.score[1]) sound.cheer(true);
    banner('Match complete', `Final: Ruby ${state.score[0]} — ${state.score[1]} Gold. Press R for a rematch.`);
  } else {
    state.end++;
    startEnd();
  }
}

// ------------------------------------------------------------ prediction
function predictedPath(angle, speed, spin) {
  // Cheap forward simulation for the dotted aim line: same friction and curl.
  const pts = [];
  let x = HACK.x;
  let y = HACK.y;
  let vx = Math.cos(angle) * speed;
  let vy = Math.sin(angle) * speed;
  const h = 1 / 60;
  for (let i = 0; i < 420; i++) {
    const sp = Math.hypot(vx, vy);
    if (sp < 5) break;
    const curl = spin * 13.5 * (1.18 - Math.min(1, sp / 520));
    vx += (-(vy / sp) * curl - (vx / sp) * 72) * h;
    vy += ((vx / sp) * curl - (vy / sp) * 72) * h;
    x += vx * h;
    y += vy * h;
    if (i % 7 === 0) pts.push({ x, y });
    if (x > 1220 || y < 116 || y > 610) break;
  }
  pts.push({ x, y });
  return pts;
}

function drawAimGuide() {
  if (state.mode !== 'aim' && state.mode !== 'charging' && state.mode !== 'aiThink') return;
  let angle;
  let speed;
  let spin;
  if (state.mode === 'aiThink' && state.aiShot) {
    ({ angle, speed, spin } = state.aiShot);
  } else {
    angle = aimAngle();
    speed = MIN_SPEED + (MAX_SPEED - MIN_SPEED) * state.power;
    spin = state.spin;
  }
  const pts = predictedPath(angle, speed, spin);
  ctx.save();
  ctx.fillStyle = 'rgba(2, 132, 199, 0.85)';
  pts.forEach((p, i) => {
    ctx.globalAlpha = 0.35 + 0.6 * (i / Math.max(1, pts.length - 1));
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.6, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  const end = pts[pts.length - 1];
  if (end) {
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(end.x, end.y, STONE_R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(end.x - 10, end.y);
    ctx.lineTo(end.x + 10, end.y);
    ctx.moveTo(end.x, end.y - 10);
    ctx.lineTo(end.x, end.y + 10);
    ctx.stroke();
  }
  // Ghost stone in the hack, ready to throw.
  const ghost = createStone(state.turn, HACK.x, HACK.y);
  ghost.angle = spin >= 0 ? 0.7 : -0.7;
  drawStone(ctx, ghost, { glow: true, time: state.time });
  ctx.restore();
}

function drawCountingRings() {
  if (state.mode !== 'endScore' && state.mode !== 'matchEnd' && state.demo !== 'score') return;
  const result = state.lastEnd || scoreEnd(state.stones);
  ctx.save();
  for (const stone of result.counting || []) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, STONE_R + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(stone.x, stone.y);
    ctx.lineTo(HOUSE.x, HOUSE.y);
    ctx.stroke();
  }
  ctx.restore();
}

// ------------------------------------------------------------ update
let lastTs = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  state.time += dt;
  update(dt);
  render();
}

function update(dt) {
  if (state.demo) {
    trail.update(dt * 0.25);
    return; // demo states hold their pose for screenshots
  }
  if (state.mode === 'charging') {
    state.power += state.chargeDir * dt * 0.72;
    if (state.power >= 1) { state.power = 1; state.chargeDir = -1; }
    if (state.power <= 0.05) { state.power = 0.05; state.chargeDir = 1; }
  }
  if (state.mode === 'aiThink') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0 && state.aiShot) {
      const shot = state.aiShot;
      // Swept stones carry farther, so the skip throws a touch lighter.
      throwStone(1, shot.angle, shot.speed * (shot.sweep ? 0.962 : 1), shot.spin, `Gold: ${shot.label}`);
    }
  }
  if (state.mode === 'sliding') {
    const live = state.liveStone;
    // Gold's sweepers work late, as real sweepers do: enough to carry the
    // stone to its spot, not so early that a draw sails through the house.
    const aiSweeping = live && live.team === 1 && state.aiShot && state.aiShot.sweep
      && stoneSpeed(live) > 45 && stoneSpeed(live) < 195;
    const sweepingNow = !!(live && live.moving && (state.sweeping || aiSweeping));
    state.sweepingVisual = sweepingNow;
    stepStones(state.stones, dt, sweepingNow, (intensity) => {
      sound.stoneClick(intensity);
      if (intensity > 0.45) banner('TAKEOUT! Granite on granite!', 'Hold Space to sweep the shooter out — or let it roll.');
    });
    if (live && live.moving) {
      if (sweepingNow) {
        trail.layMark(live.x - live.vx * 0.06, live.y - live.vy * 0.06);
        sound.sweepSwish();
      }
      sound.setRumble(stoneSpeed(live));
    } else {
      sound.setRumble(0);
    }
    if (!anyMoving(state.stones)) {
      state.settleTimer += dt;
      if (state.settleTimer > 0.45) finishThrow();
    } else {
      state.settleTimer = 0;
    }
  }
  trail.update(dt);
}

function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawArena(ctx, state.time);
  drawSheet(ctx, state.time);
  trail.draw(ctx);
  drawCountingRings();
  drawAimGuide();
  const live = state.liveStone;
  for (const stone of state.stones) {
    if (stone.out) continue;
    drawStone(ctx, stone, { glow: stone === live && stone.moving, time: state.time });
  }
  if (live && !live.out && (live.moving || state.demo)) {
    drawSweepers(ctx, live, state.time, !!(state.sweepingVisual || state.sweeping || state.demo));
  }
  drawScoreboard(ctx, state);
  drawBottomBar(ctx, state);
  drawSweepCall(ctx, { sweeping: state.sweepingVisual || (state.demo && state.sweeping) }, state.time);
  if (state.mode === 'title') drawTitleCard(ctx, state, state.time);
  if (state.mode === 'endScore') drawEndScoreCard(ctx, state);
  if (state.mode === 'matchEnd') drawMatchCard(ctx, state);
  if (state.help) drawHelpCard(ctx);
}

// ------------------------------------------------------------ input
function canvasPos(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((evt.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((evt.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

let mouseDown = false;
canvas.addEventListener('mousemove', (evt) => {
  const p = canvasPos(evt);
  state.aimX = Math.max(p.x, HACK.x + 60);
  state.aimY = clamp(p.y, 140, 590);
});
canvas.addEventListener('mousedown', (evt) => {
  sound.wake();
  mouseDown = true;
  pressAction();
  evt.preventDefault();
});
window.addEventListener('mouseup', () => {
  if (!mouseDown) return;
  mouseDown = false;
  releaseAction();
});

function pressAction() {
  if (state.demo) return;
  if (state.mode === 'title') { resetMatch(); sound.uiBlip(); return; }
  if (state.mode === 'endScore') { nextAfterEnd(); sound.uiBlip(); return; }
  if (state.mode === 'matchEnd') { state.mode = 'title'; banner('Welcome to Lentera Sheet'); return; }
  if (state.mode === 'aim' && state.turn === 0) {
    state.mode = 'charging';
    state.power = 0.08;
    state.chargeDir = 1;
    banner('Charging weight… release to throw!', 'Guard low · draw middle · takeout high. Watch the meter!');
  } else if (state.mode === 'sliding') {
    state.sweeping = true;
  }
}

function releaseAction() {
  if (state.demo) return;
  if (state.mode === 'charging') playerThrow();
  state.sweeping = false;
}

const keysDown = new Set();
window.addEventListener('keydown', (evt) => {
  if (evt.repeat) return;
  keysDown.add(evt.code);
  sound.wake();
  if (evt.code === 'KeyA' || evt.code === 'ArrowLeft') {
    state.spin = clamp(state.spin - 0.5, -1, 1);
    sound.uiBlip();
  } else if (evt.code === 'KeyD' || evt.code === 'ArrowRight') {
    state.spin = clamp(state.spin + 0.5, -1, 1);
    sound.uiBlip();
  } else if (evt.code === 'Space') {
    evt.preventDefault();
    pressAction();
  } else if (evt.code === 'Enter') {
    pressAction();
    releaseAction();
  } else if (evt.code === 'KeyR') {
    state.demo = null;
    state.mode = 'title';
    state.stones = [];
    state.score = [0, 0];
    state.end = 1;
    state.thrown = [0, 0];
    banner('Welcome to Lentera Sheet', 'Click or press Enter to play. 1-4 chooses match length.');
  } else if (evt.code === 'KeyM') {
    banner(sound.toggleMute() ? 'Sound off' : 'Sound on');
  } else if (evt.code === 'KeyH') {
    state.help = !state.help;
  } else if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(evt.code)) {
    state.totalEnds = [2, 4, 6, 8][Number(evt.code.slice(-1)) - 1];
    banner(`Match length: ${state.totalEnds} ends`);
    sound.uiBlip();
  }
});
window.addEventListener('keyup', (evt) => {
  keysDown.delete(evt.code);
  if (evt.code === 'Space') releaseAction();
});

// ------------------------------------------------------------ demo states
// Real game states posed for screenshots: ?demo=house | sweep | aim | score
function place(team, x, y, angle = 0.4) {
  const s = createStone(team, x, y);
  s.angle = angle;
  state.stones.push(s);
  return s;
}

function curveTrail(fromX, fromY, toX, toY, bend) {
  const pts = [];
  for (let i = 0; i <= 46; i++) {
    const t = i / 46;
    pts.push({
      x: fromX + (toX - fromX) * t,
      y: fromY + (toY - fromY) * t + Math.sin(t * Math.PI) * bend,
      a: 0.85,
    });
  }
  trail.layCurve(pts);
}

function setupDemo(name) {
  state.demo = name;
  state.end = 2;
  state.totalEnds = 4;
  state.score = [3, 2];
  state.hammer = 1;
  state.stones = [];
  trail.clear();
  if (name === 'house') {
    state.thrown = [5, 4];
    state.turn = 0;
    state.mode = 'sliding';
    state.power = 0.86;
    state.spin = -0.5;
    state.sweeping = true;
    state.sweepingVisual = true;
    place(1, HOUSE.x - 18, HOUSE.y - 30, 0.9); // gold counting near button
    place(0, HOUSE.x + 44, HOUSE.y + 38, -0.6);
    place(0, HOUSE.x - 86, HOUSE.y + 62, 0.2);
    place(1, HOUSE.x + 96, HOUSE.y - 74, 1.4);
    place(0, HOUSE.x - 196, CENTRE_Y - 12, 0.5); // centre guard
    place(1, HOUSE.x - 150, CENTRE_Y + 96, -1.1);
    const live = place(0, 742, CENTRE_Y - 58, -0.8);
    live.vx = 300; live.vy = 26; live.moving = true; live.isLive = true;
    state.liveStone = live;
    curveTrail(430, CENTRE_Y - 128, 726, CENTRE_Y - 62, -26);
    banner('TAKEOUT! Ruby drives at the button', 'HOLD SPACE to SWEEP — Gold counting 1, hammer with Gold');
  } else if (name === 'sweep') {
    state.thrown = [3, 3];
    state.turn = 0;
    state.mode = 'sliding';
    state.power = 0.57;
    state.spin = 0.5;
    state.sweeping = true;
    state.sweepingVisual = true;
    place(1, HOUSE.x - 30, HOUSE.y + 24, 0.8);
    place(0, HOUSE.x + 62, HOUSE.y - 48, -0.4);
    place(1, HOUSE.x - 205, CENTRE_Y + 8, 1.2); // guard
    place(0, HOUSE.x - 118, HOUSE.y - 104, 0.1);
    const live = place(0, 628, CENTRE_Y + 66, 0.9);
    live.vx = 265; live.vy = -18; live.moving = true; live.isLive = true;
    state.liveStone = live;
    curveTrail(300, CENTRE_Y + 150, 612, CENTRE_Y + 70, 34);
    banner('Draw to the button — SWEEP!', 'Sweeping: farther + straighter · A/D curl · Gold has the hammer');
  } else if (name === 'aim') {
    state.thrown = [6, 6];
    state.turn = 0;
    state.mode = 'charging';
    state.power = 0.62;
    state.spin = -0.5;
    state.aimX = HOUSE.x - 30;
    state.aimY = CENTRE_Y + 66;
    place(1, HOUSE.x - 12, HOUSE.y - 22, 0.7);
    place(0, HOUSE.x + 58, HOUSE.y + 30, -0.9);
    place(1, HOUSE.x - 92, HOUSE.y + 74, 1.6);
    place(0, HOUSE.x - 198, CENTRE_Y - 6, 0.3);
    place(1, HOUSE.x - 156, CENTRE_Y - 112, -0.2);
    place(0, HOUSE.x + 118, HOUSE.y + 58, 2.0);
    banner('Charging weight… release to throw!', 'Dotted line bends with curl · draw weight to beat Gold on the button');
  } else if (name === 'score') {
    state.thrown = [8, 8];
    state.turn = 1;
    state.mode = 'endScore';
    state.power = 0.5;
    state.spin = 0.5;
    place(0, HOUSE.x - 20, HOUSE.y - 26, 0.6);
    place(0, HOUSE.x + 48, HOUSE.y + 30, -0.7);
    place(1, HOUSE.x - 96, HOUSE.y + 58, 1.3);
    place(1, HOUSE.x + 104, HOUSE.y - 66, -1.5);
    place(0, HOUSE.x - 204, CENTRE_Y + 14, 0.2);
    place(1, HOUSE.x - 142, CENTRE_Y - 118, 0.9);
    state.lastEnd = scoreEnd(state.stones);
    state.score = [5, 2];
    state.hammer = 1;
    banner('Ruby scores 2 in end 2', 'Counting stones ringed in gold · Gold takes the hammer');
  }
}

const params = new URLSearchParams(location.search);
const demoName = params.get('demo');
if (demoName && ['house', 'sweep', 'aim', 'score'].includes(demoName)) {
  setupDemo(demoName);
} else {
  // A dressed title rink: a few stones in the house behind the card.
  state.thrown = [0, 0];
  place(0, HOUSE.x - 26, HOUSE.y - 34, 0.5);
  place(1, HOUSE.x + 52, HOUSE.y + 40, -0.8);
  place(0, HOUSE.x - 210, CENTRE_Y, 0.1);
}

// Handle for automated play-testing (not used by the game itself).
window.__LENTERA__ = {
  state,
  start: () => { state.demo = null; resetMatch(); },
  throwAt: (power = 0.58, spin = 0) => {
    state.power = power;
    state.spin = spin;
    state.aimX = HOUSE.x;
    state.aimY = CENTRE_Y;
    playerThrow();
  },
  scoreNow: () => scoreEnd(state.stones),
  drawSpeed: () => speedForDistance(HOUSE.x - HACK.x),
};

requestAnimationFrame(frame);
