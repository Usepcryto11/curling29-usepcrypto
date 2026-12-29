// The Gold skip: reads the house and picks a guard, draw, freeze or takeout,
// with human-sized error so ends stay winnable.
import { CENTRE_Y, HACK, HOUSE, STONE_R, clamp, distance } from './sheet-layout.js';
import { closestStone, speedForDistance } from './stones-physics.js';

function aimAt(from, tx, ty, spin) {
  // Compensate for the curl the stone will take on its way down the sheet.
  const dist = distance(from.x, from.y, tx, ty);
  const curlDrift = spin * clamp(dist * 0.075, 0, 62);
  const angle = Math.atan2(ty - curlDrift - from.y, tx - from.x);
  return { angle, dist };
}

function jitter(amount) {
  // Sum of uniforms: mostly small, occasionally a real miss.
  return ((Math.random() + Math.random() + Math.random()) / 1.5 - 1) * amount;
}

export function chooseAiShot(state) {
  const stones = state.stones.filter((s) => !s.out);
  const thrown = state.thrown[1];
  const stonesLeft = 8 - thrown;
  const mine = closestStone(stones, 1);
  const theirs = closestStone(stones, 0);
  const counting = mine && (!theirs || mine.d < theirs.d) ? 1 : theirs ? 0 : -1;
  const lastStone = stonesLeft === 1;
  const hasHammer = state.hammer === 1;

  // 1) Takeout: Ruby is counting with a stone in the house and we can hit it.
  if (theirs && theirs.d <= HOUSE.r + STONE_R && (counting === 0) && (stonesLeft <= 4 || theirs.d < 58)) {
    const target = theirs.stone;
    const spin = target.y >= CENTRE_Y ? -0.5 : 0.5;
    const { angle, dist } = aimAt(HACK, target.x, target.y, spin);
    const arrive = lastStone && hasHammer ? 150 : 185;
    return finish({
      kind: 'takeout',
      label: 'TAKEOUT!',
      angle: angle + jitter(0.006),
      speed: speedForDistance(dist, arrive) * (1 + jitter(0.02)),
      spin,
      sweep: Math.random() < 0.7,
    });
  }

  // 2) Guard: we are counting, so hide the shot stone behind a centre guard.
  if (counting === 1 && mine && mine.d < 96 && stonesLeft >= 2 && Math.random() < 0.75) {
    const gx = HOUSE.x - HOUSE.r - 58 + jitter(16);
    const gy = CENTRE_Y + clamp(mine.stone.y - CENTRE_Y, -46, 46) + jitter(12);
    const spin = gy >= CENTRE_Y ? 0.5 : -0.5;
    const { angle, dist } = aimAt(HACK, gx, gy, spin);
    return finish({
      kind: 'guard',
      label: 'Centre guard',
      angle: angle + jitter(0.007),
      speed: speedForDistance(dist) * (1 + jitter(0.018)),
      spin,
      sweep: Math.random() < 0.5,
    });
  }

  // 3) Freeze: snuggle up against Ruby's counting stone when it sits deep.
  if (theirs && theirs.d < 70 && theirs.d > 26 && stonesLeft >= 2 && Math.random() < 0.45) {
    const t = theirs.stone;
    const fx = t.x - STONE_R * 2 - 3;
    const fy = t.y + jitter(8);
    const spin = fy >= CENTRE_Y ? 0.5 : -0.5;
    const { angle, dist } = aimAt(HACK, fx, fy, spin);
    return finish({
      kind: 'freeze',
      label: 'Freeze!',
      angle: angle + jitter(0.006),
      speed: speedForDistance(dist, 26) * (1 + jitter(0.015)),
      spin,
      sweep: true,
    });
  }

  // 4) Draw to the button, shaded to the open side of the house. With the
  // hammer and the last stone, the draw is for the win: extra care, less error.
  const shade = theirs && theirs.stone.y < CENTRE_Y ? 34 : -34;
  const tx = HOUSE.x + jitter(lastStone && hasHammer ? 12 : 26);
  const ty = CENTRE_Y + (counting === 1 ? jitter(30) : shade + jitter(18));
  const spin = ty >= CENTRE_Y ? 0.5 : -0.5;
  const { angle, dist } = aimAt(HACK, tx, ty, spin);
  return finish({
    kind: 'draw',
    label: lastStone && hasHammer ? 'Hammer draw for the end' : 'Draw to the button',
    angle: angle + jitter(lastStone && hasHammer ? 0.004 : 0.008),
    speed: speedForDistance(dist) * (1 + jitter(0.016)),
    spin,
    sweep: Math.random() < 0.65,
  });
}

function finish(shot) {
  shot.speed = clamp(shot.speed, 190, 500);
  shot.angle = clamp(shot.angle, -0.30, 0.30);
  return shot;
}

// A one-line read of the house for the shot banner, in skip's language.
export function describeHouse(state) {
  const stones = state.stones.filter((s) => !s.out);
  const ruby = closestStone(stones, 0);
  const gold = closestStone(stones, 1);
  if (!ruby && !gold) return 'Empty house — first stone sets the end';
  if (ruby && (!gold || ruby.d < gold.d)) return ruby.d < 40 ? 'Ruby sits on the button' : 'Ruby is counting';
  if (gold && (!ruby || gold.d < ruby.d)) return gold.d < 40 ? 'Gold sits on the button' : 'Gold is counting';
  return 'Shot stone is up for grabs';
}
