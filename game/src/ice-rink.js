// The rink itself: pebbled glossy ice, the house rings, hog and tee lines,
// boards with lantern banners, and the crowd behind the glass.
import {
  BACK_X, CENTRE_Y, HACK, HOG_X, HOUSE, SHEET, SHEET_BOTTOM, SHEET_RIGHT,
  STONE_R, TEAMS, VIEW_H, VIEW_W, seededDots,
} from './sheet-layout.js';
import { roundRect } from './sweeping.js';

const PEBBLES = seededDots(900, 20261229);
const CROWD = seededDots(340, 112358);
const CROWD_COLOURS = ['#fda4af', '#fcd34d', '#7dd3fc', '#a7f3d0', '#e9d5ff', '#fdba74', '#f8fafc'];

export function drawArena(ctx, time) {
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  bg.addColorStop(0, '#0a2e44');
  bg.addColorStop(0.55, '#071826');
  bg.addColorStop(1, '#0b2436');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Aurora wash over the far boards, the club's dusk signature.
  for (let i = 0; i < 3; i++) {
    const grad = ctx.createLinearGradient(0, 84 + i * 14, VIEW_W, 60 + i * 10);
    grad.addColorStop(0, 'rgba(45,212,191,0)');
    grad.addColorStop(0.45, `rgba(45,212,191,${0.10 - i * 0.025})`);
    grad.addColorStop(0.75, `rgba(244,114,182,${0.07 - i * 0.015})`);
    grad.addColorStop(1, 'rgba(45,212,191,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 104 + i * 12 + Math.sin(time * 0.4 + i) * 4);
    ctx.quadraticCurveTo(VIEW_W * 0.5, 66 + i * 12, VIEW_W, 100 + i * 12);
    ctx.lineTo(VIEW_W, 122 + i * 12);
    ctx.quadraticCurveTo(VIEW_W * 0.5, 92 + i * 12, 0, 126 + i * 12);
    ctx.closePath();
    ctx.fill();
  }
  drawCrowd(ctx, time);
}

function drawCrowd(ctx, time) {
  // Two shallow grandstand strips hugging the sheet, heads bobbing.
  for (const stripY of [SHEET.y - 20, SHEET_BOTTOM + 4]) {
    ctx.fillStyle = '#0e344d';
    ctx.fillRect(SHEET.x - 8, stripY - 2, SHEET.w + 16, 18);
    for (let i = 0; i < CROWD.length; i++) {
      const d = CROWD[i];
      const x = SHEET.x + d.u * SHEET.w;
      const y = stripY + 3 + d.v * 11 + Math.sin(time * 2.2 + i * 1.7) * 1.1;
      ctx.fillStyle = CROWD_COLOURS[i % CROWD_COLOURS.length];
      ctx.globalAlpha = 0.55 + d.a * 0.45;
      ctx.beginPath();
      ctx.arc(x, y, 2.6 + d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

export function drawSheet(ctx, time) {
  ctx.save();
  // Boards around the ice.
  ctx.fillStyle = '#f8fafc';
  roundRect(ctx, SHEET.x - 12, SHEET.y - 12, SHEET.w + 24, SHEET.h + 24, 16);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(SHEET.x - 12, SHEET_BOTTOM + 6, SHEET.w + 24, 6);
  ctx.fillRect(SHEET.x - 12, SHEET.y - 12, SHEET.w + 24, 6);

  // Ice base with a long sheen from the hack to the house.
  const ice = ctx.createLinearGradient(SHEET.x, SHEET.y, SHEET_RIGHT, SHEET_BOTTOM);
  ice.addColorStop(0, '#e8f4fb');
  ice.addColorStop(0.38, '#f7fcff');
  ice.addColorStop(0.72, '#dceef9');
  ice.addColorStop(1, '#eef7fd');
  ctx.fillStyle = ice;
  ctx.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);

  ctx.beginPath();
  ctx.rect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  ctx.clip();

  // Faint lane lines the length of the sheet.
  ctx.strokeStyle = 'rgba(56, 130, 180, 0.16)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 8; i++) {
    const y = SHEET.y + (SHEET.h / 8) * i;
    ctx.beginPath();
    ctx.moveTo(SHEET.x, y);
    ctx.lineTo(SHEET_RIGHT, y);
    ctx.stroke();
  }
  // Pebble texture.
  for (const p of PEBBLES) {
    ctx.fillStyle = `rgba(125, 175, 210, ${0.10 + p.a * 0.16})`;
    ctx.beginPath();
    ctx.arc(SHEET.x + p.u * SHEET.w, SHEET.y + p.v * SHEET.h, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Diagonal gloss bands, slowly breathing like arena light on ice.
  for (let i = 0; i < 3; i++) {
    const x0 = SHEET.x + 180 + i * 360 + Math.sin(time * 0.25 + i * 2) * 14;
    const gloss = ctx.createLinearGradient(x0, SHEET.y, x0 + 190, SHEET_BOTTOM);
    gloss.addColorStop(0, 'rgba(255,255,255,0)');
    gloss.addColorStop(0.5, 'rgba(255,255,255,0.34)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gloss;
    ctx.beginPath();
    ctx.moveTo(x0, SHEET.y);
    ctx.lineTo(x0 + 130, SHEET.y);
    ctx.lineTo(x0 + 300, SHEET_BOTTOM);
    ctx.lineTo(x0 + 170, SHEET_BOTTOM);
    ctx.closePath();
    ctx.fill();
  }
  // Lantern reflections: warm pools along the near board.
  for (let i = 0; i < 9; i++) {
    const x = SHEET.x + 90 + i * 128;
    const glow = ctx.createRadialGradient(x, SHEET_BOTTOM - 26, 2, x, SHEET_BOTTOM - 26, 62);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.20)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 64, SHEET_BOTTOM - 92, 128, 92);
  }

  drawIceArt(ctx, time);
  drawHouse(ctx);
  drawSheetLines(ctx);
  ctx.restore();
  drawBoardBanners(ctx);
}

// Painted club art frozen into the ice, so the long sheet reads as a rink
// with character even before stones reach the house.
function drawIceArt(ctx, time) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(37, 99, 235, 0.15)';
  ctx.font = 'bold 56px "Trebuchet MS", sans-serif';
  ctx.fillText('LENTERA', 330, 200);
  ctx.fillStyle = 'rgba(194, 65, 12, 0.20)';
  ctx.font = 'bold 23px "Trebuchet MS", sans-serif';
  ctx.fillText('S E N J A   C U R L I N G   C L U B', 330, 240);
  // Lantern roundels painted either side of the centre line.
  for (const [cx, cy] of [[300, 486], [560, 516], [150, 486]]) {
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.35)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 33, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = '38px "Trebuchet MS", sans-serif';
    ctx.globalAlpha = 0.55;
    ctx.fillText('🏮', cx, cy + 2);
    ctx.globalAlpha = 1;
  }
  // Faded tracks of earlier stones curving down the sheet.
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = `rgba(100, 160, 200, ${0.16 + i * 0.03})`;
    ctx.lineWidth = 9 - i;
    ctx.beginPath();
    ctx.moveTo(190, CENTRE_Y + (i - 1.5) * 26);
    ctx.bezierCurveTo(420, CENTRE_Y - 90 + i * 52, 640, CENTRE_Y + 80 - i * 44, 856, CENTRE_Y - 40 + i * 30);
    ctx.stroke();
  }
  // Distance ticks along the near edge.
  ctx.fillStyle = 'rgba(51, 85, 120, 0.65)';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  for (let d = 1; d <= 7; d++) {
    const x = HACK.x + d * 100;
    ctx.fillRect(x - 1.5, SHEET_BOTTOM - 26, 3, 14);
    ctx.fillText(`${d * 10}`, x, SHEET_BOTTOM - 38);
  }
  ctx.fillText('FEET TO THE TEE →', 470, SHEET_BOTTOM - 58);
  // Aurora reflection streaks on the far half of the ice.
  for (let i = 0; i < 3; i++) {
    const y = 150 + i * 34 + Math.sin(time * 0.5 + i * 2) * 5;
    const grad = ctx.createLinearGradient(120, y, 760, y);
    grad.addColorStop(0, 'rgba(45,212,191,0)');
    grad.addColorStop(0.5, `rgba(45,212,191,${0.13 - i * 0.03})`);
    grad.addColorStop(1, 'rgba(244,114,182,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(120, y, 640, 13);
  }
  ctx.restore();
}

function drawHouse(ctx) {
  const rings = [
    { r: HOUSE.r, fill: '#2563eb' },
    { r: 110, fill: '#f8fafc' },
    { r: 72, fill: '#dc2626' },
    { r: 38, fill: '#f8fafc' },
    { r: 17, fill: '#2563eb' },
  ];
  for (const ring of rings) {
    ctx.fillStyle = ring.fill;
    ctx.beginPath();
    ctx.arc(HOUSE.x, HOUSE.y, ring.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 45, 75, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // Ring labels, readable in a shrunk screenshot.
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('12', HOUSE.x, HOUSE.y - 129);
  ctx.fillStyle = '#334155';
  ctx.fillText('8', HOUSE.x, HOUSE.y - 91);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.fillText('4', HOUSE.x, HOUSE.y - 55);
}

function drawSheetLines(ctx) {
  // Centre line hack to house.
  ctx.strokeStyle = 'rgba(220, 38, 38, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(SHEET.x + 8, CENTRE_Y);
  ctx.lineTo(SHEET_RIGHT - 8, CENTRE_Y);
  ctx.stroke();
  // Hog line: a stone must cross it or be burned.
  ctx.fillStyle = 'rgba(220, 38, 38, 0.78)';
  ctx.fillRect(HOG_X - 5, SHEET.y, 10, SHEET.h);
  ctx.save();
  ctx.translate(HOG_X, SHEET.y + 44);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', 0, 6);
  ctx.restore();
  // Tee line through the button and the back line behind the house.
  ctx.strokeStyle = 'rgba(30, 64, 175, 0.55)';
  ctx.lineWidth = 3;
  for (const x of [HOUSE.x, BACK_X]) {
    ctx.beginPath();
    ctx.moveTo(x, SHEET.y + 6);
    ctx.lineTo(x, SHEET_BOTTOM - 6);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(30, 64, 175, 0.8)';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TEE', HOUSE.x, SHEET.y + 20);
  ctx.fillText('BACK', BACK_X, SHEET.y + 20);
  // The hack: two footholds the thrower pushes from.
  for (const dy of [-16, 16]) {
    ctx.fillStyle = '#334155';
    roundRect(ctx, HACK.x - 26, HACK.y + dy - 7, 52, 14, 6);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    roundRect(ctx, HACK.x - 20, HACK.y + dy - 3, 40, 6, 3);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(51, 65, 85, 0.85)';
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
  ctx.fillText('HACK', HACK.x, HACK.y + 52);
  // Guard zone shading in front of the house.
  ctx.fillStyle = 'rgba(37, 99, 235, 0.06)';
  ctx.fillRect(HOG_X + 5, SHEET.y, HOUSE.x - HOUSE.r - HOG_X - 5, SHEET.h);
  ctx.fillStyle = 'rgba(30, 64, 175, 0.55)';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText('GUARD ZONE', (HOG_X + HOUSE.x - HOUSE.r) / 2, SHEET_BOTTOM - 18);
}

function drawBoardBanners(ctx) {
  const banners = [
    { word: 'SENJA CURLING CLUB', x: 268 },
    { word: 'SWEEP!', x: 548 },
    { word: 'AURORA SHEET', x: 760 },
    { word: 'HAMMER TIME', x: 982 },
  ];
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  banners.forEach(({ word, x }, i) => {
    const w = ctx.measureText(word).width + 36;
    ctx.fillStyle = i % 2 ? '#0e4a66' : '#7c2d12';
    roundRect(ctx, x - w / 2, SHEET.y - 11, w, 20, 5);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.fillText(word, x, SHEET.y - 0.5);
  });
}

// One glossy granite stone with its team handle, shadow and turning sheen.
export function drawStone(ctx, stone, opts = {}) {
  const team = TEAMS[stone.team];
  ctx.save();
  ctx.fillStyle = 'rgba(8, 47, 73, 0.30)';
  ctx.beginPath();
  ctx.ellipse(stone.x + 5, stone.y + 8, STONE_R + 2, STONE_R * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  if (opts.glow) {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.95)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, STONE_R + 7 + Math.sin(opts.time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  const body = ctx.createRadialGradient(stone.x - 8, stone.y - 9, 3, stone.x, stone.y, STONE_R + 2);
  body.addColorStop(0, '#cbd5e1');
  body.addColorStop(0.55, '#64748b');
  body.addColorStop(1, '#334155');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, STONE_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Speckled granite band.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 10; i++) {
    const a = stone.angle * 0.4 + i * 2.4;
    ctx.beginPath();
    ctx.arc(stone.x + Math.cos(a) * (STONE_R - 4), stone.y + Math.sin(a) * (STONE_R - 4), 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Team-coloured top and the handle the skip turns.
  const top = ctx.createRadialGradient(stone.x - 5, stone.y - 6, 2, stone.x, stone.y, STONE_R - 5);
  top.addColorStop(0, team.light);
  top.addColorStop(1, team.main);
  ctx.fillStyle = top;
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, STONE_R - 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.save();
  ctx.translate(stone.x, stone.y);
  ctx.rotate(stone.angle);
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.quadraticCurveTo(0, -13, 11, 0);
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Glassy highlight.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(stone.x - 8, stone.y - 10, 7, 4, -0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
