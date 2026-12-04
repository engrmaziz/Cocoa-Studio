// Scroll-scrubbed image sequence on a <canvas> (Apple-style). Frames are rendered offline in Blender/Cycles.
// Loads a coarse pass first (every Nth frame) so scrubbing works immediately, then fills in the rest.
export class Sequence {
  constructor(canvas, manifest, variant) {
    this.c = canvas; this.ctx = canvas.getContext('2d', { alpha: false });
    this.v = manifest[variant]; this.base = `seq/${variant}/`;
    this.clips = this.v.clips; // [{name, count}]
    this.frames = []; // flat list of {src, img, ok}
    for (const cl of this.clips) for (let i = 1; i <= cl.count; i++) this.frames.push({ src: `${this.base}${cl.name}/${String(i).padStart(3, '0')}.${this.v.ext}`, img: null, ok: false, clip: cl.name });
    this.n = this.frames.length; this.cur = -1; this.want = 0; this.loaded = 0;
    this.resize();
  }
  load(i) {
    const f = this.frames[i]; if (!f || f.img) return Promise.resolve();
    return new Promise((res) => { const im = new Image(); im.decoding = 'async'; im.onload = () => { f.ok = true; this.loaded++; if (this.cur < 0 || Math.abs(i - this.want) < Math.abs(this.cur - this.want)) this.draw(this.want, true); res(); }; im.onerror = () => res(); im.src = f.src; f.img = im; });
  }
  async preload(onProgress, firstPassOnly = false) {
    const order = []; const seen = new Set();
    for (const step of [12, 4, 2, 1]) for (let i = 0; i < this.n; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
    const first = order.filter((i) => i % 12 === 0);
    let done = 0; const total = first.length;
    const pool = async (list, k, cb) => { let p = 0; await Promise.all(Array.from({ length: k }, async () => { while (p < list.length) { const i = list[p++]; await this.load(i); cb && cb(); } })); };
    await pool(first, 6, () => onProgress && onProgress(++done / total));
    if (!firstPassOnly) this.rest = pool(order.filter((i) => i % 12 !== 0), 4);
  }
  nearest(i) {
    for (let d = 0; d < this.n; d++) { if (this.frames[i - d]?.ok) return i - d; if (this.frames[i + d]?.ok) return i + d; }
    return -1;
  }
  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2); const r = this.c.getBoundingClientRect();
    this.c.width = Math.max(2, Math.round(r.width * dpr)); this.c.height = Math.max(2, Math.round(r.height * dpr)); this.cur = -1; this.draw(this.want, true);
  }
  setProgress(p) { this.want = Math.max(0, Math.min(this.n - 1, Math.round(p * (this.n - 1)))); this.draw(this.want); }
  draw(i, force) {
    const k = this.nearest(i); if (k < 0 || (k === this.cur && !force)) return; this.cur = k;
    const im = this.frames[k].img, cw = this.c.width, ch = this.c.height;
    const s = Math.max(cw / im.naturalWidth, ch / im.naturalHeight) * (this.zoom || 1);
    const w = im.naturalWidth * s, h = im.naturalHeight * s;
    this.ctx.drawImage(im, (cw - w) / 2 + (this.ox || 0) * cw, (ch - h) / 2 + (this.oy || 0) * ch, w, h);
  }
}
