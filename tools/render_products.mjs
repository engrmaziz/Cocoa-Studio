import { launch } from './pw.mjs';
import fs from 'fs';
const base = process.argv[2] || 'http://127.0.0.1:5173';
const out = process.argv[3] || '/tmp/prod';
const w = +(process.argv[4] || 600);
const only = process.argv[5] ? process.argv[5].split(',').map(Number) : null;
fs.mkdirSync(out, { recursive: true });
const b = await launch(); const p = await b.newPage({ viewport: { width: w, height: Math.round(w * 1.25) } });
p.on('console', (m) => console.log('[console]', m.type(), m.text()));
p.on('pageerror', (e) => console.log('[pageerror]', e.message));
await p.goto(`${base}/render.html?w=${w}`); await p.evaluate(() => window.__ready);
const n = await p.evaluate(() => window.__count);
for (let i = 0; i < n; i++) {
  if (only && !only.includes(i)) continue;
  const t = Date.now();
  for (const [suffix, bg] of [['', '#1d120c'], ['-cutout', 'transparent']]) {
    const d = await p.evaluate(([i, bg]) => window.__renderProduct(i, bg), [i, bg]);
    fs.writeFileSync(`${out}/${String(i + 1).padStart(2, '0')}${suffix}.png`, Buffer.from(d.split(',')[1], 'base64'));
  }
  console.log('rendered', i + 1, Date.now() - t, 'ms');
}
await b.close();
