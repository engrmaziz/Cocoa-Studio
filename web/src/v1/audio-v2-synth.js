// Ambient sound, generated live with WebAudio (no audio files). Off by default.
export class Ambient {
  constructor() { this.ctx = null; this.on = false; }
  init() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain(); this.master.gain.value = 0; this.master.connect(ctx.destination);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.4; lp.connect(this.master);
    // warm pad: Dmaj9 voicing, slowly breathing
    [73.42, 146.83, 220.0, 277.18, 329.63, 440.0].forEach((f, i) => {
      const o = ctx.createOscillator(); o.type = i % 2 ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = (i - 2.5) * 4;
      const g = ctx.createGain(); g.gain.value = 0.05 / (1 + i * 0.4);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05 + i * 0.023; const lg = ctx.createGain(); lg.gain.value = 0.025 / (1 + i * 0.4);
      lfo.connect(lg).connect(g.gain); o.connect(g).connect(lp); o.start(); lfo.start();
    });
    // a soft "molten" texture: brown noise through a moving band-pass
    const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    const n = ctx.createBufferSource(); n.buffer = buf; n.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 320; bp.Q.value = 0.8;
    const ng = ctx.createGain(); ng.gain.value = 0.16;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.08; const lg = ctx.createGain(); lg.gain.value = 140; lfo.connect(lg).connect(bp.frequency); lfo.start();
    n.connect(bp).connect(ng).connect(this.master); n.start();
    return true;
  }
  async toggle() {
    if (!this.ctx && !this.init()) return false;
    const t = this.ctx.currentTime;
    this.on = !this.on;
    if (this.on) { await this.ctx.resume(); this.master.gain.cancelScheduledValues(t); this.master.gain.setTargetAtTime(0.55, t, 0.8); }
    else { this.master.gain.cancelScheduledValues(t); this.master.gain.setTargetAtTime(0, t, 0.25); }
    return this.on;
  }
  plop(strength = 1) {
    if (!this.on) return; const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine'; const g = ctx.createGain();
    o.frequency.setValueAtTime(520 + Math.random() * 120, t); o.frequency.exponentialRampToValueAtTime(110, t + 0.18);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25 * strength, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.35);
  }
  tick() {
    if (!this.on) return; const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 1320; const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.15);
  }
}
