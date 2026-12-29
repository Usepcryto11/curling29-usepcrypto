// Stone physics: ice friction, spin curl, elastic stone-on-stone collisions,
// hog-line and out-of-play removal, and real end scoring.
import { BACK_X, HOG_X, HOUSE, SHEET, SHEET_BOTTOM, STONE_R, houseDistance, inHouse } from './sheet-layout.js';

export const ICE_FRICTION = 72; // px/s^2 of sliding deceleration on unswept ice
export const MIN_SPEED = 150;
export const MAX_SPEED = 485;

let nextStoneId = 1;

export function createStone(team, x, y) {
  return {
    id: nextStoneId++,
    team,
    x, y,
    vx: 0, vy: 0,
    spin: 0, // -1 curls up-screen, +1 curls down-screen
    angle: team === 0 ? -0.5 : 0.6, // handle rotation, purely visual
    moving: false,
    touched: false, // has it struck another stone?
    out: false,
    bornAt: 0,
  };
}

export function launchStone(stone, angle, speed, spin) {
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = spin;
  stone.moving = true;
  stone.touched = false;
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

// Speed needed to slide `dist` px and arrive with `arriveSpeed` left.
export function speedForDistance(dist, arriveSpeed = 0, friction = ICE_FRICTION) {
  return Math.sqrt(Math.max(0, 2 * friction * Math.max(0, dist) + arriveSpeed * arriveSpeed));
}

// One physics step. `sweeping` is true while brushes work the moving stone:
// swept ice is slicker, so the stone runs farther and its line straightens.
export function stepStones(stones, dt, sweeping, onCollide) {
  const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / sub;
  for (let s = 0; s < sub; s++) {
    for (const stone of stones) {
      if (!stone.moving || stone.out) continue;
      const speed = stoneSpeed(stone);
      if (speed <= 0) { stone.moving = false; continue; }
      const ux = stone.vx / speed;
      const uy = stone.vy / speed;
      const friction = sweeping && stone.isLive ? ICE_FRICTION * 0.70 : ICE_FRICTION;
      // Curl grows as the stone slows: the classic late bend onto the button.
      const curlGain = 13.5 * (1.18 - Math.min(1, speed / 520));
      const curl = stone.spin * curlGain * (sweeping && stone.isLive ? 0.32 : 1);
      stone.vx += (-uy * curl - ux * friction) * h;
      stone.vy += (ux * curl - uy * friction) * h;
      const newSpeed = stoneSpeed(stone);
      if (newSpeed < 4 || (speed > 4 && newSpeed > speed + 30)) {
        stone.vx = 0; stone.vy = 0; stone.moving = false;
        continue;
      }
      stone.x += stone.vx * h;
      stone.y += stone.vy * h;
      stone.angle += stone.spin * h * 1.5 + h * 0.25;
      if (stone.y < SHEET.y + 6 || stone.y > SHEET_BOTTOM - 6 || stone.x > BACK_X + 14) {
        stone.out = true;
        stone.moving = false;
      }
    }
    collideStones(stones, onCollide);
  }
}

export function collideStones(stones, onCollide) {
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i];
      const b = stones[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = STONE_R * 2;
      if (dist === 0 || dist >= minDist) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      // Separate the overlap so stones never sit inside each other.
      const push = (minDist - dist) / 2 + 0.05;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      // Equal-mass elastic exchange along the line of centres, slightly lossy:
      // a square hit transfers almost everything (the takeout), a glancing
      // hit leaves the shooter rolling out to the side.
      const avn = a.vx * nx + a.vy * ny;
      const bvn = b.vx * nx + b.vy * ny;
      const rel = avn - bvn;
      if (rel <= 0) continue;
      const restitution = 0.93;
      const impulse = ((1 + restitution) / 2) * rel;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = stoneSpeed(a) > 4;
      b.moving = stoneSpeed(b) > 4;
      a.touched = true;
      b.touched = true;
      // A struck stone picks up a whisper of the shooter's turn.
      b.spin = Math.max(-1, Math.min(1, b.spin + a.spin * 0.25));
      if (onCollide) onCollide(Math.min(1, rel / 260), a, b);
    }
  }
}

// After everything rests: stones that never crossed the hog line (and hit
// nothing) are burned, as are stones driven out of the sheet.
export function settleStones(stones) {
  const removed = [];
  for (const stone of stones) {
    if (stone.out) { removed.push(stone); continue; }
    if (stone.x < HOG_X && !stone.touched) {
      stone.out = true;
      removed.push(stone);
    }
  }
  return removed;
}

export function anyMoving(stones) {
  return stones.some((s) => s.moving && !s.out);
}

// Real curling scoring: only the team with the closest stone to the button
// scores, one point per stone inside the house that beats the other team's best.
export function scoreEnd(stones) {
  const counting = stones
    .filter((s) => !s.out && inHouse(s))
    .map((s) => ({ stone: s, d: houseDistance(s) }))
    .sort((p, q) => p.d - q.d);
  if (counting.length === 0) return { team: -1, points: 0, counting: [] };
  const winner = counting[0].stone.team;
  const rivalBest = counting.find((c) => c.stone.team !== winner);
  const limit = rivalBest ? rivalBest.d : Infinity;
  const scorers = counting.filter((c) => c.stone.team === winner && c.d < limit);
  return { team: winner, points: scorers.length, counting: scorers.map((c) => c.stone) };
}

export function closestStone(stones, team) {
  let best = null;
  let bestD = Infinity;
  for (const s of stones) {
    if (s.out || (team !== undefined && s.team !== team)) continue;
    const d = houseDistance(s);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best ? { stone: best, d: bestD } : null;
}

export { HOUSE };
