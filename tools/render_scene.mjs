import { launch } from './pw.mjs';
import fs from 'fs';
const [base, which, w, h, out, optsJson] = process.argv.slice(2);
const b = await launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('pageerror', (e) => console.log('[pageerror]', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('[err]', m.text()));
await p.goto(`${base}/render.html`); await p.evaluate(() => window.__ready);
const d = await p.evaluate(([which, w, h, o]) => window.__renderScene(which, w, h, o), [which, +w, +h, JSON.parse(optsJson || '{}')]);
fs.writeFileSync(out, Buffer.from(d.split(',')[1], 'base64')); await b.close(); console.log('ok', out);
