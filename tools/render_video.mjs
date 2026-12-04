// node render_video.mjs <base> <w> <h> <fps> <outdir> [from] [to] [stepFrames]
import { launch } from './pw.mjs';
import fs from 'fs';
const [base, w, h, fps, out, from = '0', to = '', step = '1'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const b = await launch(); const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
p.on('pageerror', (e) => console.log('[pageerror]', e.message));
p.on('console', (m) => m.type() === 'error' && console.log('[err]', m.text()));
await p.goto(`${base}/video.html?w=${w}&h=${h}`); await p.evaluate(() => window.__ready);
const dur = await p.evaluate(() => window.__duration);
const total = Math.round(dur * +fps); const end = to ? +to : total;
const t0 = Date.now();
for (let f = +from; f < end; f += +step) {
  await p.evaluate((t) => window.__seek(t), f / +fps);
  await p.screenshot({ path: `${out}/f${String(f).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 93 });
  if (f % 60 === 0) console.log('frame', f, '/', end, ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
await b.close(); console.log('done', end - +from, 'frames in', ((Date.now() - t0) / 1000).toFixed(0), 's');
