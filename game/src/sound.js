// Synthesised rink sound with WebAudio: granite rumble, stone clicks,
// brush swish and a small crowd cheer. No audio files, no network.
export class RinkSound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.rumbleGain = null;
    this.lastSwish = 0;
  }

  wake() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.ctx.destination);
    this.startRumble();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    return this.muted;
  }

  noiseBuffer(seconds = 1) {
    const rate = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, rate * seconds, rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  startRumble() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(2);
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;
    this.rumbleGain = this.ctx.createGain();
    this.rumbleGain.gain.value = 0;
    src.connect(filter).connect(this.rumbleGain).connect(this.master);
    src.start();
  }

  setRumble(speed) {
    if (!this.ctx || !this.rumbleGain) return;
    const level = Math.min(0.20, Math.max(0, speed / 2600));
    this.rumbleGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.08);
  }

  tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  stoneClick(intensity) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(0.12);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1900 + intensity * 1400;
    filter.Q.value = 7;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.10 + intensity * 0.30, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
    this.tone(620 + intensity * 420, 0.09, 'triangle', 0.05 + intensity * 0.08);
  }

  sweepSwish() {
    if (!this.ctx) return;
    const now = performance.now();
    if (now - this.lastSwish < 170) return;
    this.lastSwish = now;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(0.22);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.1;
    filter.frequency.setValueAtTime(900, t);
    filter.frequency.linearRampToValueAtTime(2100, t + 0.10);
    filter.frequency.linearRampToValueAtTime(800, t + 0.20);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.10, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.21);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
  }

  release() { this.tone(300, 0.16, 'triangle', 0.10, 520); }
  uiBlip() { this.tone(740, 0.07, 'sine', 0.07); }
  hogBurn() { this.tone(220, 0.28, 'sawtooth', 0.06, 130); }

  cheer(big = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(1.6);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100;
    filter.Q.value = 0.55;
    const g = this.ctx.createGain();
    const peak = big ? 0.30 : 0.17;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (big ? 1.7 : 1.1));
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
    [523, 659, 784].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.35, 'triangle', 0.07), i * 130);
    });
  }
}
