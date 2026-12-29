// Scoreboard and overlays: end, hammer, score and stones remaining are on
// screen at all times, plus the weight meter, shot banner and title card.
import { STONES_PER_END, TEAMS, VIEW_H, VIEW_W, clamp } from './sheet-layout.js';
import { roundRect } from './sweeping.js';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';

export function drawHammerIcon(ctx, x, y, scale = 1, colour = '#facc15') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#b45309';
  roundRect(ctx, -3, -2, 6, 26, 3);
  ctx.fill();
  ctx.fillStyle = colour;
  roundRect(ctx, -13, -13, 26, 12, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(-13, -13, 26, 4);
  ctx.restore();
}

function teamPanel(ctx, state, teamId, x, alignRight) {
  const team = TEAMS[teamId];
  const w = 330;
  const px = alignRight ? x - w : x;
  ctx.save();
  ctx.fillStyle = 'rgba(6, 30, 48, 0.88)';
  roundRect(ctx, px, 12, w, 76, 14);
  ctx.fill();
  ctx.strokeStyle = team.main;
  ctx.lineWidth = 3;
  roundRect(ctx, px, 12, w, 76, 14);
  ctx.stroke();
  // Stone-colour disc
  ctx.fillStyle = team.main;
  ctx.beginPath();
  ctx.arc(px + 36, 50, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(px + 24, 50);
  ctx.quadraticCurveTo(px + 36, 36, px + 48, 50);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(team.name, px + 68, 38);
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = '#bae6fd';
  ctx.fillText(team.who, px + 69, 64);
  // Big score
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 52px ${FONT}`;
  ctx.fillText(String(state.score[teamId]), px + w - 84, 50);
  // Stones remaining as pips
  const left = STONES_PER_END - state.thrown[teamId];
  for (let i = 0; i < STONES_PER_END; i++) {
    ctx.fillStyle = i < left ? team.light : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(px + w - 128 + i * 15, 76, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.hammer === teamId) {
    drawHammerIcon(ctx, px + w - 38, 32, 1.05);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde68a';
    ctx.font = `bold 11px ${FONT}`;
    ctx.fillText('HAMMER', px + w - 38, 66);
  }
  if (state.turn === teamId && (state.mode === 'aim' || state.mode === 'aiThink' || state.mode === 'charging')) {
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(px + w - 16, 22, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawScoreboard(ctx, state) {
  // Top bar
  const bar = ctx.createLinearGradient(0, 0, 0, 100);
  bar.addColorStop(0, 'rgba(4, 24, 40, 0.96)');
  bar.addColorStop(1, 'rgba(4, 24, 40, 0.82)');
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, VIEW_W, 100);
  teamPanel(ctx, state, 0, 18, false);
  teamPanel(ctx, state, 1, VIEW_W - 18, true);
  // Centre: title + end
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = `bold 25px ${FONT}`;
  ctx.fillText('🏮 LENTERA SHEET', VIEW_W / 2, 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText(`END ${state.end} / ${state.totalEnds}`, VIEW_W / 2, 64);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = `bold 13px ${FONT}`;
  const hammerTeam = TEAMS[state.hammer];
  ctx.fillText(`${hammerTeam.name} HAS THE HAMMER · LAST STONE`, VIEW_W / 2, 90);
  ctx.restore();
}

export function drawBottomBar(ctx, state) {
  ctx.save();
  const y = 622;
  ctx.fillStyle = 'rgba(4, 24, 40, 0.92)';
  ctx.fillRect(0, y, VIEW_W, VIEW_H - y);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(0, y, VIEW_W, 3);

  // Shot banner / instruction, left
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 27px ${FONT}`;
  ctx.fillText(state.banner, 24, y + 30);
  ctx.fillStyle = '#bae6fd';
  ctx.font = `16px ${FONT}`;
  ctx.fillText(state.hint, 24, y + 62);

  drawWeightMeter(ctx, state, 742, y + 18);
  drawCurlDial(ctx, state, 1152, y + 48);
  ctx.restore();
}

function drawWeightMeter(ctx, state, x, y) {
  const w = 330;
  const h = 26;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillText('WEIGHT', x, y - 2);
  // Zones: guard, draw, takeout
  const zones = [
    { to: 0.34, colour: '#38bdf8', label: 'GUARD' },
    { to: 0.68, colour: '#4ade80', label: 'DRAW' },
    { to: 1.0, colour: '#f87171', label: 'TAKEOUT' },
  ];
  let from = 0;
  for (const zone of zones) {
    ctx.fillStyle = zone.colour;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(x + from * w, y + 8, (zone.to - from) * w, h);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#082f49';
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(zone.label, x + ((from + zone.to) / 2) * w, y + 8 + h / 2);
    from = zone.to;
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y + 8, w, h);
  // Needle
  const p = clamp(state.power, 0, 1);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x + p * w, y + 2);
  ctx.lineTo(x + p * w - 8, y - 10);
  ctx.lineTo(x + p * w + 8, y - 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x + p * w - 2, y + 6, 4, h + 4);
  ctx.restore();
}

function drawCurlDial(ctx, state, cx, cy) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText('CURL  A / D', cx, cy - 34);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy + 4, 26, 0, Math.PI * 2);
  ctx.stroke();
  // Curving arrow showing which way the stone will bend
  const spin = state.spin;
  ctx.strokeStyle = spin === 0 ? '#94a3b8' : '#4ade80';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy + 4);
  ctx.quadraticCurveTo(cx + 2, cy + 4 + spin * 20, cx + 17, cy + 4 + spin * 15);
  ctx.stroke();
  ctx.fillStyle = ctx.strokeStyle;
  ctx.beginPath();
  ctx.arc(cx + 17, cy + 4 + spin * 15, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e0f2fe';
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText(spin < 0 ? 'UP' : spin > 0 ? 'DOWN' : 'STRAIGHT', cx, cy + 42);
  ctx.restore();
}

export function drawSweepCall(ctx, state, time) {
  if (!state.sweeping) return;
  ctx.save();
  const pulse = 1 + Math.sin(time * 10) * 0.04;
  ctx.translate(VIEW_W / 2, 150);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = 'rgba(2, 132, 199, 0.92)';
  roundRect(ctx, -190, -26, 380, 52, 26);
  ctx.fill();
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 3;
  roundRect(ctx, -190, -26, 380, 52, 26);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🧹 SWEEP! SWEEP!', 0, 1);
  ctx.restore();
}

function overlayCard(ctx, w, h, centreX = VIEW_W / 2) {
  const x = centreX - w / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = 'rgba(3, 18, 32, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#0c3552');
  grad.addColorStop(1, '#071f33');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 22);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 22);
  ctx.stroke();
  return { x, y, w, h };
}

export function drawTitleCard(ctx, state, time) {
  const { y } = overlayCard(ctx, 760, 470);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = `bold 58px ${FONT}`;
  ctx.fillText('🏮 LENTERA SHEET', VIEW_W / 2, y + 66);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('SENJA CURLING CLUB · RUBY (YOU) vs GOLD (AI SKIP)', VIEW_W / 2, y + 112);
  ctx.fillStyle = '#f1f5f9';
  ctx.font = `19px ${FONT}`;
  const lines = [
    'Eight stones each per end. Closest to the button scores —',
    'every stone of yours inside the house that beats theirs counts.',
    'The hammer throws last, and changes hands when a team scores.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, y + 156 + i * 28));
  ctx.fillStyle = '#bae6fd';
  ctx.font = `bold 18px ${FONT}`;
  const controls = [
    'MOUSE aim  ·  A / D curl  ·  HOLD mouse or SPACE charge weight',
    'RELEASE to throw  ·  HOLD SPACE while sliding to SWEEP',
    'Sweeping runs the stone farther and straightens its line.',
  ];
  controls.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, y + 262 + i * 27));
  // Ends selector
  ctx.fillStyle = '#fef3c7';
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText('MATCH LENGTH — press 1 · 2 · 3 · 4', VIEW_W / 2, y + 356);
  [2, 4, 6, 8].forEach((n, i) => {
    const bx = VIEW_W / 2 - 168 + i * 88;
    const active = state.totalEnds === n;
    ctx.fillStyle = active ? '#f59e0b' : 'rgba(255,255,255,0.12)';
    roundRect(ctx, bx, y + 376, 72, 40, 10);
    ctx.fill();
    ctx.fillStyle = active ? '#451a03' : '#e2e8f0';
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(`${n} ENDS`, bx + 36, y + 397);
  });
  const blink = Math.sin(time * 3.4) > -0.25;
  if (blink) {
    ctx.fillStyle = '#4ade80';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText('CLICK or press ENTER to play', VIEW_W / 2, y + 446 - 8);
  }
  ctx.restore();
}

export function drawEndScoreCard(ctx, state) {
  // Card sits left of centre so the house and counting stones stay visible.
  const { y } = overlayCard(ctx, 640, 380, 430);
  const result = state.lastEnd;
  ctx.save();
  ctx.translate(-210, 0);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#7dd3fc';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText(`END ${state.end} COMPLETE`, VIEW_W / 2, y + 48);
  if (result && result.team >= 0) {
    const team = TEAMS[result.team];
    ctx.fillStyle = team.light;
    ctx.font = `bold 54px ${FONT}`;
    ctx.fillText(`${team.name} SCORES ${result.points}!`, VIEW_W / 2, y + 108);
    ctx.fillStyle = '#f1f5f9';
    ctx.font = `19px ${FONT}`;
    ctx.fillText(
      result.points === 1 ? 'One stone closer than every rival stone.' : `${result.points} stones counting inside the house.`,
      VIEW_W / 2, y + 152,
    );
  } else {
    ctx.fillStyle = '#f8fafc';
    ctx.font = `bold 48px ${FONT}`;
    ctx.fillText('BLANK END', VIEW_W / 2, y + 108);
    ctx.fillStyle = '#f1f5f9';
    ctx.font = `19px ${FONT}`;
    ctx.fillText('No stone in the house. The hammer stays put.', VIEW_W / 2, y + 152);
  }
  // Score line with hammer for the next end
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillStyle = TEAMS[0].light;
  ctx.fillText(`RUBY ${state.score[0]}`, VIEW_W / 2 - 150, y + 212);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('—', VIEW_W / 2, y + 212);
  ctx.fillStyle = TEAMS[1].light;
  ctx.fillText(`${state.score[1]} GOLD`, VIEW_W / 2 + 150, y + 212);
  const nextHammer = TEAMS[state.hammer];
  ctx.fillStyle = '#fde68a';
  ctx.font = `bold 19px ${FONT}`;
  const label = state.end >= state.totalEnds ? 'That was the final end.' : `${nextHammer.name} takes the hammer into end ${state.end + 1}.`;
  ctx.fillText(label, VIEW_W / 2, y + 262);
  if (state.end < state.totalEnds) drawHammerIcon(ctx, VIEW_W / 2, y + 302, 1.1);
  ctx.fillStyle = '#4ade80';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText(state.end >= state.totalEnds ? 'CLICK for the result' : 'CLICK for the next end', VIEW_W / 2, y + 344);
  ctx.restore();
}

export function drawMatchCard(ctx, state) {
  const { y } = overlayCard(ctx, 720, 400);
  const [a, b] = state.score;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#7dd3fc';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('MATCH RESULT', VIEW_W / 2, y + 52);
  ctx.font = `bold 56px ${FONT}`;
  if (a === b) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('A DRAWN MATCH', VIEW_W / 2, y + 118);
  } else {
    const winner = TEAMS[a > b ? 0 : 1];
    ctx.fillStyle = winner.light;
    ctx.fillText(a > b ? '🏆 RUBY WINS!' : 'GOLD WINS', VIEW_W / 2, y + 118);
  }
  ctx.font = `bold 40px ${FONT}`;
  ctx.fillStyle = TEAMS[0].light;
  ctx.fillText(`RUBY ${a}`, VIEW_W / 2 - 160, y + 196);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('—', VIEW_W / 2, y + 196);
  ctx.fillStyle = TEAMS[1].light;
  ctx.fillText(`${b} GOLD`, VIEW_W / 2 + 160, y + 196);
  ctx.fillStyle = '#f1f5f9';
  ctx.font = `19px ${FONT}`;
  ctx.fillText(
    a > b ? 'The lanterns are lit for Ruby tonight. Beautiful curling.' :
    a < b ? 'The Gold skip takes the club trophy. Run it back?' :
    'Honours even under the lanterns.',
    VIEW_W / 2, y + 252,
  );
  ctx.fillStyle = '#4ade80';
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillText('Press R or CLICK for a rematch', VIEW_W / 2, y + 330);
  ctx.restore();
}

export function drawHelpCard(ctx) {
  const { x, y } = overlayCard(ctx, 700, 430);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText('HOW TO CURL', x + 44, y + 52);
  ctx.fillStyle = '#f1f5f9';
  ctx.font = `19px ${FONT}`;
  const rows = [
    ['Aim', 'Move the mouse — the dotted line bends with your curl.'],
    ['Curl', 'A bends the stone up-screen, D bends it down-screen.'],
    ['Weight', 'Hold mouse / Space to charge, release to throw.'],
    ['Sweep', 'Hold Space (or mouse) while your stone slides:'],
    ['', 'it runs farther and holds a straighter line.'],
    ['Guard', 'Park a stone in front of the house to hide behind.'],
    ['Takeout', 'Full weight into their counting stone.'],
    ['Hammer', 'Last stone of the end. Score and you give it up;'],
    ['', 'blank the end and you keep it.'],
    ['Keys', 'R restart · M mute · H help · 1-4 match length'],
  ];
  rows.forEach(([k, v], i) => {
    ctx.fillStyle = '#fbbf24';
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(k, x + 44, y + 104 + i * 31);
    ctx.fillStyle = '#f1f5f9';
    ctx.font = `18px ${FONT}`;
    ctx.fillText(v, x + 150, y + 104 + i * 31);
  });
  ctx.restore();
}
