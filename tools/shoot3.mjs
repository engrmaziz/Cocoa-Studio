// usage: node shoot3.mjs <url> <outdir> <w> <h> <stops comma list> [prefix]
// stops: top | <css selector> | hs:<0..1> (progress through the pinned horizontal collection) | f:<0..1> (fraction of page) | px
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
p.on('requestfailed', (r) => logs.push(`[requestfailed] ${r.url()}`));
await p.goto(url, { waitUntil: 'load' });
await p.waitForFunction(() => window.__siteReady, null, { timeout: 180000 });
await p.waitForTimeout(3000);
let i = 0;
for (const s of stopsArg.split(',')) {
  const y = await p.evaluate((s) => {
    if (s === 'top') return 0;
    if (s.startsWith('hs:')) { const f = parseFloat(s.slice(3)); const ps = document.querySelector('.hpin').parentElement; const st = ps.getBoundingClientRect().top + scrollY; const len = ps.offsetHeight - innerHeight; return st + f * len; }
    if (s.startsWith('f:')) return parseFloat(s.slice(2)) * (document.documentElement.scrollHeight - innerHeight);
    if (/^\d+$/.test(s)) return +s;
    const el = document.querySelector(s); return el.getBoundingClientRect().top + scrollY;
  }, s);
  await p.evaluate((y) => { window.__lenis ? window.__lenis.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y); }, y);
  await p.waitForTimeout(2600);
  const name = `${out}/${prefix}${String(i++).padStart(2, '0')}-${s.replace(/[^a-z0-9.]+/gi, '_')}.png`;
  await p.screenshot({ path: name }); console.log('shot', name);
}
console.log('LOGS:\n' + (logs.join('\n') || '(none)'));
await b.close();
