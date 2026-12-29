// Sweeping: the brush trail left on the ice, the two sweepers who work the
// stone, and the sparkle of ice dust while the brushes are down.
import { TEAMS, clamp } from './sheet-layout.js';

export class BrushTrail {
  constructor() {
    this.marks = []; // {x, y, a} polished streaks behind a swept stone
    this.dust = []; // short-lived ice-dust particles
  }

  clear() {
    this.marks.length = 0;
    this.dust.length = 0;
  }

  layMark(x, y, strength = 1) {
    const last = this.marks[this.marks.length - 1];
    if (last && Math.hypot(x - last.x, y - last.y) < 9) return;
    this.marks.push({ x, y, a: 0.85 * strength });
    if (this.marks.length > 220) this.marks.shift();
    for (let i = 0; i < 3; i++) {
      this.dust.push({
        x: x + (Math.random() - 0.5) * 34,
        y: y + (Math.random() - 0.5) * 40,
        vx: -30 - Math.random() * 60,
        vy: (Math.random() - 0.5) * 70,
        life: 0.45 + Math.random() * 0.4,
      });
    }
  }

  // Pre-lay a curving trail for the attract / demo states.
  layCurve(points) {
    for (const p of points) this.marks.push({ x: p.x, y: p.y, a: p.a ?? 0.8 });
  }

  update(dt) {
    for (const m of this.marks) m.a -= dt * 0.05;
    this.marks = this.marks.filter((m) => m.a > 0.03);
    for (const d of this.dust) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.life -= dt;
    }
    this.dust = this.dust.filter((d) => d.life > 0);
  }

  draw(ctx) {
    // Wide polished lane first, then a bright centre streak: at screenshot
    // size the swept path must read as one clear brush trail.
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const pass of [
      { width: 42, style: 'rgba(2, 132, 199, 0.30)' },
      { width: 30, style: 'rgba(125, 211, 252, 0.42)' },
      { width: 16, style: 'rgba(224, 242, 254, 0.65)' },
      { width: 6, style: 'rgba(255, 255, 255, 0.85)' },
    ]) {
      ctx.strokeStyle = pass.style;
      ctx.lineWidth = pass.width;
      ctx.beginPath();
      let started = false;
      for (const m of this.marks) {
        if (!started) { ctx.moveTo(m.x, m.y); started = true; }
        else ctx.lineTo(m.x, m.y);
      }
      if (started) ctx.stroke();
    }
    // Brush-head ticks across the lane, like real broom strokes.
    ctx.strokeStyle = 'rgba(3, 105, 161, 0.38)';
    ctx.lineWidth = 3;
    for (let i = 2; i < this.marks.length; i += 4) {
      const m = this.marks[i];
      const p = this.marks[i - 2];
      const dx = m.x - p.x;
      const dy = m.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      const px = (-dy / len) * 15;
      const py = (dx / len) * 15;
      ctx.globalAlpha = clamp(m.a, 0, 0.8);
      ctx.beginPath();
      ctx.moveTo(m.x - px, m.y - py);
      ctx.lineTo(m.x + px, m.y + py);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const d of this.dust) {
      ctx.globalAlpha = clamp(d.life, 0, 0.8);
      ctx.beginPath();
      ctx.arc(d.x, d.y, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// Two sweepers flank the stone, brushes down in front of it, scrubbing hard.
export function drawSweepers(ctx, stone, time, active) {
  const team = TEAMS[stone.team];
  const speed = Math.hypot(stone.vx, stone.vy);
  const ux = speed > 1 ? stone.vx / speed : 1;
  const uy = speed > 1 ? stone.vy / speed : 0;
  const px = -uy;
  const py = ux;
  for (const side of [-1, 1]) {
    const scrub = active ? Math.sin(time * 17 + side * 2.2) * 9 : Math.sin(time * 3 + side) * 2;
    const bx = stone.x + ux * 40 + px * side * 36 + ux * scrub * 0.4;
    const by = stone.y + uy * 40 + py * side * 36 + py * scrub;
    const hx = bx - ux * 32 + px * side * 20;
    const hy = by - uy * 32 + py * side * 20;
    ctx.save();
    // soft shadow
    ctx.fillStyle = 'rgba(8, 47, 73, 0.25)';
    ctx.beginPath();
    ctx.ellipse(hx + 4, hy + 12, 17, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // brush shaft and head on the ice
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.atan2(uy, ux));
    ctx.fillStyle = active ? '#0369a1' : '#64748b';
    roundRect(ctx, -8, -22, 16, 44, 6);
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2.5;
    roundRect(ctx, -8, -22, 16, 44, 6);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    for (let i = -17; i <= 17; i += 7) ctx.fillRect(4, i, 5, 4);
    ctx.restore();
    // body: team jacket, head, cap
    // legs trailing behind, then the team jacket
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (const leg of [-8, 8]) {
      ctx.beginPath();
      ctx.moveTo(hx, hy + 6);
      ctx.lineTo(hx - ux * 24 + px * leg, hy - uy * 24 + py * leg + 8);
      ctx.stroke();
    }
    ctx.fillStyle = team.dark;
    ctx.beginPath();
    ctx.ellipse(hx, hy + 4, 17, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = team.main;
    ctx.beginPath();
    ctx.ellipse(hx, hy + 2, 14.5, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(hx, hy + 2, 14.5, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(side < 0 ? '2' : '3', hx, hy + 3);
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath();
    ctx.arc(hx, hy - 14, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = team.dark;
    ctx.beginPath();
    ctx.arc(hx, hy - 16, 10, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(hx - 10, hy - 18, 20, 3);
    ctx.restore();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
