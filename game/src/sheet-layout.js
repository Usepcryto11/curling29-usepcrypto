// Sheet geometry for Lentera Sheet: one horizontal sheet, hack on the left,
// house on the right, sized for a 1280x720 top-down rink.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const SHEET = { x: 62, y: 116, w: 1156, h: 494 };
export const SHEET_RIGHT = SHEET.x + SHEET.w;
export const SHEET_BOTTOM = SHEET.y + SHEET.h;
export const CENTRE_Y = SHEET.y + SHEET.h / 2;

export const HACK = { x: 172, y: CENTRE_Y };
export const HOUSE = { x: 1004, y: CENTRE_Y, r: 148 };
export const HOG_X = 706;
export const BACK_X = 1176;
export const TEE_X = HOUSE.x;

export const STONE_R = 21;
export const STONES_PER_END = 8;

// Teams: the player throws Ruby, the club skip (AI) throws Gold.
export const TEAMS = [
  { id: 0, name: 'RUBY', who: 'YOU', main: '#e11d48', light: '#fb7185', dark: '#881337', ink: '#fff1f2' },
  { id: 1, name: 'GOLD', who: 'AI SKIP', main: '#f59e0b', light: '#fcd34d', dark: '#92400e', ink: '#451a03' },
];

export function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function houseDistance(stone) {
  return distance(stone.x, stone.y, HOUSE.x, HOUSE.y);
}

export function inHouse(stone) {
  return houseDistance(stone) <= HOUSE.r + STONE_R;
}

export function seededDots(count, seed) {
  // Deterministic pebble / crowd dots: same rink every load, no assets.
  let s = seed >>> 0;
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const dots = [];
  for (let i = 0; i < count; i++) dots.push({ u: next(), v: next(), r: 0.6 + next() * 1.7, a: 0.25 + next() * 0.75 });
  return dots;
}
