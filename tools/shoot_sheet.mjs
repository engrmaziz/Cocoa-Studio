import { launch } from './pw.mjs';
const R='/workspace/cocoa-studio-by-esha';
const b = await launch(['--allow-file-access-from-files']); const p = await b.newPage({ viewport: { width: 1600, height: 2263 }, deviceScaleFactor: 1.5 });
await p.goto(`file://${R}/brand/sheet/brand-kit-sheet.html`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
await p.screenshot({ path: `${R}/brand/cocoa-studio-brand-kit.png` });
await p.pdf({ path: `${R}/brand/cocoa-studio-brand-kit.pdf`, width: '1600px', height: '2263px', printBackground: true });
await b.close();
