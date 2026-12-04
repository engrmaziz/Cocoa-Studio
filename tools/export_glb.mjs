import { launch } from './pw.mjs'; import fs from 'fs';
const out = '/workspace/cocoa-studio-by-esha/blender/glb'; fs.mkdirSync(out, { recursive: true });
const b = await launch(); const p = await b.newPage();
p.on('pageerror', (e) => console.log('[pageerror]', e.message));
await p.goto('http://127.0.0.1:5173/export.html'); await p.waitForFunction(() => window.__export);
const n = await p.evaluate(() => window.__n);
for (const i of [...Array(n).keys(), 'gift']) {
  const d = await p.evaluate((i) => window.__export(i), i);
  fs.writeFileSync(`${out}/${i === 'gift' ? 'gift' : String(i + 1).padStart(2, '0')}.glb`, Buffer.from(d, 'base64')); console.log('ok', i);
}
await b.close();
