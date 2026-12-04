// usage: node shoot.mjs <url> <outdir> <w> <h> [stops as comma list of selectors or px] [prefix]
import { launch } from './pw.mjs';
import fs from 'fs';
const [url, out, w, h, stopsArg, prefix = ''] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const b = await launch();
const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, hasTouch: +w < 800, isMobile: +w < 800 });
const p = await ctx.newPage();
const logs = [];
p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) logs.push(`[${m.type()}] ${m.text()}`); });
p.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
const t0 = Date.now();
await p.goto(url, { waitUntil: 'load' });
await p.waitForFunction(() => window.__siteReady, null, { timeout: 120000 });
console.log('ready in', Date.now() - t0, 'ms');
await p.waitForTimeout(3500);
const stops = (stopsArg || 'top').split(',');
let i = 0;
for (const s of stops) {
  const y = await p.evaluate((s) => {
    if (s === 'top') return 0;
    if (s.startsWith('hero:')) { const f = parseFloat(s.slice(5)); const st = document.querySelector('#hero').parentElement; return f * innerHeight * (Math.min(innerWidth, innerHeight) < 700 ? 4 : 5); }
    if (s.startsWith('gift:')) { const f = parseFloat(s.slice(5)); const el = document.querySelector('.gift-pin').parentElement; return el.getBoundingClientRect().top + scrollY + f * innerHeight * 1.2; }
    if (/^\d+$/.test(s)) return +s;
    const el = document.querySelector(s); return el.getBoundingClientRect().top + scrollY;
  }, s);
  await p.evaluate((y) => { window.__lenis ? window.__lenis.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y); }, y);
  await p.waitForTimeout(2200);
  const name = `${out}/${prefix}${String(i++).padStart(2, '0')}-${s.replace(/[^a-z0-9.]+/gi, '_')}.png`;
  await p.screenshot({ path: name });
  console.log('shot', name);
}
const fps = await p.evaluate(() => new Promise((r) => { let n = 0; const t = performance.now(); const f = () => { if (++n < 60) requestAnimationFrame(f); else r(1000 * n / (performance.now() - t)); }; requestAnimationFrame(f); }));
console.log('approx fps (swiftshader, no GPU):', fps.toFixed(1));
console.log('LOGS:\n' + (logs.join('\n') || '(none)'));
await b.close();
