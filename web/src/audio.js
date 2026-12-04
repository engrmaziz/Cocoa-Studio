// Background music: "Slow Pour", an original piano & strings piece (rendered with FluidSynth + FluidR3_GM, MIT).
// Off by default (browsers block autoplay). Fades in/out; remembers the choice across pages.
const KEY = 'cs-sound';
export class Ambient {
  constructor(src = 'music/cocoa-slow-pour.m4a') { this.src = src; this.el = null; this.on = false; this.vol = 0.6; this.raf = 0; }
  get wanted() { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } }
  remember(v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch {} }
  ensure() {
    if (this.el) return this.el;
    const a = (this.el = new Audio()); a.src = this.src; a.loop = true; a.preload = 'auto'; a.volume = 0; a.setAttribute('playsinline', '');
    return a;
  }
  fade(to, ms) {
    cancelAnimationFrame(this.raf); const a = this.el, from = a.volume, t0 = performance.now();
    return new Promise((res) => { const step = (t) => { const k = Math.min(1, (t - t0) / ms); a.volume = from + (to - from) * k * k * (3 - 2 * k); if (k < 1) this.raf = requestAnimationFrame(step); else res(); }; this.raf = requestAnimationFrame(step); });
  }
  async play() {
    const a = this.ensure();
    try { await a.play(); } catch { this.on = false; return false; }
    this.on = true; this.fade(this.vol, 2200); return true;
  }
  async pause() { this.on = false; if (!this.el) return; await this.fade(0, 600); if (!this.on) this.el.pause(); }
  async toggle() { if (this.on) { await this.pause(); this.remember(false); return false; } const ok = await this.play(); this.remember(ok); return ok; }
  // If the visitor turned music on earlier, resume on their first interaction with this page.
  resumeOnGesture(cb) {
    if (!this.wanted) return;
    const go = async () => { off(); if (!this.on && (await this.play())) cb && cb(true); };
    const off = () => ['pointerdown', 'keydown', 'touchend'].forEach((e) => removeEventListener(e, go, true));
    ['pointerdown', 'keydown', 'touchend'].forEach((e) => addEventListener(e, go, { capture: true, once: true }));
  }
  tick() {} plop() {}
}
