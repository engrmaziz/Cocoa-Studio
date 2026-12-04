import { launch } from './pw.mjs';
const b = await launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); await p.goto('http://127.0.0.1:5173/'); await p.waitForFunction(() => window.__siteReady, null, { timeout: 120000 });
await p.waitForTimeout(3000); await p.screenshot({path:'logs/m-top-'+Date.now()+'.png'}); console.log(await p.evaluate(() => [[195,830],[195,756]].map(([x,y])=>document.elementsFromPoint(x, y).slice(0,12).map(e=>e.tagName+'.'+e.className+'#'+e.id).join(' > ')).join(' || '))); console.log(await p.evaluate(() => { const r = (s) => { const e = document.querySelector(s); const b = e.getBoundingClientRect(); return s + ' ' + Math.round(b.top) + '..' + Math.round(b.bottom); }; return [innerHeight, r('.hero-pin'), r('#seq'), r('.scroll-cue'), r('.hero-ctas'), getComputedStyle(document.querySelector('#seq')).transform].join(' | '); }));
await b.close();
