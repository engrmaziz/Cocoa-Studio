import './style.css';
import './product.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { PRODUCTS, CATEGORIES, formatPrice, WHATSAPP_NUMBER } from './data.js';
import { DETAILS } from './details.js';
import { Ambient } from './audio.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('reduced');
const coarse = matchMedia('(pointer: coarse)').matches;
const slug = new URLSearchParams(location.search).get('p') || location.hash.slice(1);
let idx = PRODUCTS.findIndex((p) => p.slug === slug); if (idx < 0) idx = 0;
const P = PRODUCTS[idx], D = DETAILS[P.slug];
const N = PRODUCTS.length, prev = PRODUCTS[(idx - 1 + N) % N], next = PRODUCTS[(idx + 1) % N];
const CAT = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]));
const title = P.name.replace(/ \(.+\)$/, '');
const img = (p, w) => p.photo || `products/${p.slug}${w === 640 ? '-640' : ''}.webp`;
const no = (i) => String(i + 1).padStart(2, '0');
const words = (t) => t.split(' ').map((w) => `<span class="w"><span>${w}</span></span>`).join(' ');
const audio = new Ambient();
let qty = 1;

document.title = `${title} · Cocoa Studio by Esha`;
$('meta[name="description"]').setAttribute('content', `${D.tagline} ${D.intro[0]}`.slice(0, 300));

$('#pp').innerHTML = `
<section class="pp-hero" aria-labelledby="pp-title">
  <div class="pp-bg" aria-hidden="true"><img src="${img(P, 640)}" alt="" /></div>
  <div class="pp-glow" aria-hidden="true"></div>
  <div class="pp-specks" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--y:${(i * 53) % 100}%;--d:${6 + (i % 5) * 2}s;--s:${2 + (i % 4)}px"></i>`).join('')}</div>
  <div class="pp-stage"><div class="pp-tilt"><img class="pp-img" src="${img(P, 1000)}" srcset="${P.photo ? '' : `${img(P, 640)} 640w, ${img(P, 1000)} 1000w`}" sizes="(max-width: 800px) 92vw, 46vw" alt="${P.name}, studio render" width="1000" height="1075" fetchpriority="high" /><span class="pp-glare"></span></div></div>
  <div class="pp-head">
    <p class="eyebrow">No. ${no(idx)} / ${N} · ${CAT[P.cat]}</p>
    <h1 id="pp-title" class="pp-title">${words(title)}</h1>
    ${P.sub ? `<p class="pp-sub">${P.sub}</p>` : ''}
    <p class="pp-tag">${D.tagline}</p>
    <div class="pp-ctas"><a class="btn btn-gold" href="#pp-order">Order this piece</a><a class="btn btn-ghost" href="#pp-story">Discover</a></div>
  </div>
  <div class="pp-cue" aria-hidden="true"><span>Scroll to taste</span><i></i></div>
</section>

<section class="pp-story" id="pp-story" aria-label="About ${title}">
  <p class="eyebrow">The piece</p>
  <p class="pp-lead">${words(D.intro[0])}</p>
  <p class="pp-body">${D.intro[1]}</p>
</section>

<section class="pp-inside" id="pp-inside" aria-labelledby="pp-inside-t">
  <div class="pp-inside-media"><div class="pp-crop"><img src="${img(P, 1000)}" alt="" loading="lazy" /></div><p class="pp-texture"><span>Texture</span>${D.texture}</p></div>
  <div class="pp-inside-copy">
    <p class="eyebrow">What’s inside</p>
    <h2 id="pp-inside-t" class="pp-h2">Made with <em>good things.</em></h2>
    <ul class="pp-ingr">${D.ingredients.map((x) => `<li>${x}</li>`).join('')}</ul>
    <h3 class="pp-h3">Taste notes</h3>
    <ul class="pp-notes">${D.taste.map((t) => `<li><div class="pp-note-top"><strong>${t.n}</strong><span>${Math.round(t.v * 10)}/10</span></div><div class="pp-meter"><i style="--v:${t.v}"></i></div><p>${t.d}</p></li>`).join('')}</ul>
  </div>
</section>

<section class="pp-why" id="pp-why" aria-labelledby="pp-why-t">
  <p class="eyebrow">Why it’s worth it</p>
  <h2 id="pp-why-t" class="pp-h2">Three reasons <em>to say yes.</em></h2>
  <ol class="pp-reasons">${D.why.map((w, i) => `<li class="pp-reason"><span class="pp-num">0${i + 1}</span><h3>${w.t}</h3><p>${w.d}</p></li>`).join('')}</ol>
</section>

<section class="pp-moments" aria-labelledby="pp-mom-t">
  <div class="pp-occ"><p class="eyebrow">Made for</p><h2 id="pp-mom-t" class="pp-h2">${D.occasions.map((o) => `<span>${o}</span>`).join('<i>✦</i>')}</h2></div>
  <div class="pp-cards">
    <div class="pp-card"><p class="eyebrow">Freshness &amp; care</p><p>${D.fresh}</p></div>
    <div class="pp-card"><p class="eyebrow">Lovely with</p><ul>${D.pairings.map((x) => `<li>${x}</li>`).join('')}</ul></div>
  </div>
</section>

<section class="pp-order" id="pp-order" aria-labelledby="pp-order-t">
  <div class="pp-order-img"><img src="${img(P, 640)}" alt="" loading="lazy" /></div>
  <div class="pp-order-copy">
    <p class="eyebrow">Order</p>
    <h2 id="pp-order-t" class="pp-h2">${title}</h2>
    <p class="pp-price">${formatPrice(P.price)} <small><span class="ph">Placeholder</span> · ${P.unit}</small></p>
    <div class="pp-qty" role="group" aria-label="Quantity"><button type="button" data-q="-1" aria-label="One less">−</button><output aria-live="polite">1</output><button type="button" data-q="1" aria-label="One more">+</button></div>
    <div class="pp-ctas"><a class="btn btn-gold wa" href="#" target="_blank" rel="noopener">Order on WhatsApp</a><a class="btn btn-ghost" href="index.html#gift">Build a gift box</a></div>
    <p class="pp-fine">Small batches, made to order. Prices and the WhatsApp number are placeholders until launch. Allergens: please ask; our kitchen handles nuts, milk, gluten and eggs.</p>
  </div>
</section>

<nav class="pp-pn" aria-label="More pieces">
  <a class="pp-pn-item prev" href="product.html?p=${prev.slug}"><img src="${img(prev, 640)}" alt="" loading="lazy" /><span class="pp-pn-dir">← Previous</span><span class="pp-pn-name">${prev.name.replace(/ \(.+\)$/, '')}</span></a>
  <a class="pp-pn-item next" href="product.html?p=${next.slug}"><img src="${img(next, 640)}" alt="" loading="lazy" /><span class="pp-pn-dir">Next →</span><span class="pp-pn-name">${next.name.replace(/ \(.+\)$/, '')}</span></a>
</nav>
<footer class="pp-foot"><a href="index.html#collection">← All fifteen pieces</a><span>Cocoa Studio by Esha · © <span class="year"></span></span></footer>`;
$('.year').textContent = new Date().getFullYear();

// ── order ──
const wa = () => { const msg = `Hello Cocoa Studio! I'd like to order ${qty} × ${P.name} (${P.unit}).`; return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`; };
const setQty = (q) => { qty = Math.max(1, Math.min(20, q)); $('.pp-qty output').textContent = qty; $('.wa').href = wa(); };
$('.pp-qty').addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (!b) return; setQty(qty + +b.dataset.q); gsap.fromTo('.pp-qty output', { scale: 1.4 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1,0.4)' }); });
setQty(1);

// ── smooth scroll + anchors ──
let lenis = null;
if (!reduced) { lenis = new Lenis({ lerp: 0.085, smoothWheel: true }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return; const h = a.getAttribute('href'); if (h.length < 2) return;
  const el = $(h); if (!el) return; e.preventDefault(); lenis ? lenis.scrollTo(el, { duration: 1.5 }) : el.scrollIntoView({ behavior: 'smooth' });
});
// ── page transitions: curtain lifts on arrival, drops before leaving ──
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]'); if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  const href = a.getAttribute('href'); if (href.startsWith('#') || /^(https?:|mailto:|tel:)/.test(href)) return;
  e.preventDefault();
  gsap.timeline({ onComplete: () => (location.href = href) }).set('.curtain', { display: 'grid', yPercent: 100 }).to('.curtain', { yPercent: 0, duration: 0.65, ease: 'power4.inOut' });
});
addEventListener('pageshow', (e) => { if (e.persisted) gsap.set('.curtain', { display: 'none' }); });

// ── music ──
const snd = $('.sound');
const setSnd = (on) => { snd.setAttribute('aria-pressed', on); $('.sound-label').textContent = on ? 'Music on' : 'Music off'; snd.setAttribute('aria-label', on ? 'Music on. Turn background music off' : 'Music off. Turn background music on'); };
snd.addEventListener('click', async () => setSnd(await audio.toggle()));
audio.resumeOnGesture(setSnd);
let lastY = 0;
const onScroll = (y) => { $('.nav').classList.toggle('scrolled', y > 40); $('.nav').classList.toggle('hide', y > lastY + 4 && y > innerHeight * 0.6); if (y < lastY - 4) $('.nav').classList.remove('hide'); lastY = y; };
lenis ? lenis.on('scroll', ({ scroll }) => onScroll(scroll)) : addEventListener('scroll', () => onScroll(scrollY), { passive: true });

// ── hero: 3D tilt + glare follow the pointer; idle float on touch ──
const tilt = $('.pp-tilt');
if (!reduced) {
  if (!coarse) {
    const rx = gsap.quickTo(tilt, 'rotationX', { duration: 0.9, ease: 'power3' }), ry = gsap.quickTo(tilt, 'rotationY', { duration: 0.9, ease: 'power3' });
    const bx = gsap.quickTo('.pp-bg img', 'x', { duration: 1.4, ease: 'power3' }), by = gsap.quickTo('.pp-bg img', 'y', { duration: 1.4, ease: 'power3' });
    addEventListener('pointermove', (e) => {
      const px = e.clientX / innerWidth - 0.5, py = e.clientY / innerHeight - 0.5;
      rx(-py * 12); ry(px * 16); bx(-px * 40); by(-py * 30);
      $('.pp-glare').style.setProperty('--gx', `${(px + 0.5) * 100}%`); $('.pp-glare').style.setProperty('--gy', `${(py + 0.5) * 100}%`);
    });
  } else gsap.to(tilt, { rotationY: 7, rotationX: -4, duration: 3.2, yoyo: true, repeat: -1, ease: 'sine.inOut' });
}

// ── choreography ──
function intro() {
  const tl = gsap.timeline({ delay: 0.05 });
  tl.to('.curtain', { yPercent: -100, duration: 0.95, ease: 'power4.inOut' }).set('.curtain', { display: 'none' });
  if (reduced) return;
  tl.fromTo('.pp-img', { scale: 1.18, filter: 'blur(14px)', autoAlpha: 0 }, { scale: 1, filter: 'blur(0px)', autoAlpha: 1, duration: 1.6, ease: 'power3.out' }, 0.35)
    .fromTo('.pp-title .w > span', { yPercent: 115 }, { yPercent: 0, duration: 1.2, stagger: 0.08, ease: 'power4.out' }, 0.5)
    .fromTo('.pp-head .eyebrow, .pp-sub, .pp-tag, .pp-head .pp-ctas, .pp-cue', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out' }, 0.8);
}
function scrollFx() {
  if (reduced) return;
  // hero: product drifts up and recedes, backdrop slower (parallax), copy lifts away
  const ht = gsap.timeline({ scrollTrigger: { trigger: '.pp-hero', start: 'top top', end: 'bottom top', scrub: true } });
  ht.to('.pp-stage', { yPercent: -18, scale: 0.86, ease: 'none' }, 0).to('.pp-bg', { yPercent: 12, ease: 'none' }, 0).to('.pp-head', { yPercent: -30, autoAlpha: 0, ease: 'none' }, 0).to('.pp-cue', { autoAlpha: 0, duration: 0.2 }, 0);
  // story: words light up as you read (scrubbed)
  gsap.fromTo('.pp-lead .w > span', { opacity: 0.14 }, { opacity: 1, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: '.pp-lead', start: 'top 80%', end: 'bottom 45%', scrub: true } });
  gsap.fromTo('.pp-body', { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.pp-body', start: 'top 88%' } });
  // inside: image zooms through, chips and meters animate in
  gsap.fromTo('.pp-crop img', { scale: 1.35, yPercent: -6 }, { scale: 1.05, yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.pp-inside', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.pp-ingr li', { y: 24, autoAlpha: 0, scale: 0.9 }, { y: 0, autoAlpha: 1, scale: 1, stagger: 0.07, duration: 0.7, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.pp-ingr', start: 'top 85%' } });
  $$('.pp-notes li').forEach((li, i) => {
    gsap.fromTo(li, { x: 40, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.9, delay: i * 0.1, ease: 'power3.out', scrollTrigger: { trigger: li, start: 'top 90%' } });
    gsap.fromTo($('.pp-meter i', li), { scaleX: 0 }, { scaleX: () => +getComputedStyle($('.pp-meter i', li)).getPropertyValue('--v'), duration: 1.6, delay: 0.2 + i * 0.12, ease: 'power3.out', scrollTrigger: { trigger: li, start: 'top 90%' } });
  });
  gsap.fromTo('.pp-texture', { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.pp-texture', start: 'top 92%' } });
  // why: cards rise with a 3D swing, numbers count in
  gsap.fromTo('.pp-reason', { y: 90, rotationX: -25, autoAlpha: 0 }, { y: 0, rotationX: 0, autoAlpha: 1, stagger: 0.14, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.pp-reasons', start: 'top 82%' } });
  // moments: occasions slide across, cards rise
  gsap.fromTo('.pp-occ h2', { xPercent: 12 }, { xPercent: -12, ease: 'none', scrollTrigger: { trigger: '.pp-moments', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.pp-card', { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.12, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.pp-cards', start: 'top 85%' } });
  // order + next/prev
  gsap.fromTo('.pp-order-img img', { scale: 1.25, rotation: -4 }, { scale: 1, rotation: 0, ease: 'none', scrollTrigger: { trigger: '.pp-order', start: 'top bottom', end: 'center center', scrub: true } });
  gsap.fromTo('.pp-order-copy > *', { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.07, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.pp-order', start: 'top 75%' } });
  gsap.fromTo('.pp-pn-item', { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.12, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.pp-pn', start: 'top 90%' } });
  $$('.pp-h2').forEach((h) => gsap.fromTo(h, { y: 50, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.1, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 88%' } }));
}
// keyboard: ← / → move between pieces
addEventListener('keydown', (e) => { if (e.target.closest('input,textarea')) return; if (e.key === 'ArrowRight') $('.pp-pn-item.next').click(); if (e.key === 'ArrowLeft') $('.pp-pn-item.prev').click(); });

(async () => {
  try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]); } catch {}
  const hero = $('.pp-img'); if (!hero.complete) await Promise.race([new Promise((r) => (hero.onload = hero.onerror = r)), new Promise((r) => setTimeout(r, 2500))]);
  intro(); scrollFx(); ScrollTrigger.refresh();
  window.__siteReady = true;
})();
