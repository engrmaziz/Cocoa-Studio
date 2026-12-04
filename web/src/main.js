import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { PRODUCTS, CATEGORIES, formatPrice, WHATSAPP_NUMBER, CONTACT_EMAIL, INSTAGRAM_URL } from './data.js';
import { Sequence } from './seq.js';
import { Ambient } from './audio.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const params = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || params.has('reduced');
const coarse = matchMedia('(pointer: coarse)').matches;
const portrait = () => innerHeight > innerWidth * 1.05;
const small = Math.min(innerWidth, innerHeight) < 700;
const audio = new Ambient();
let lenis, seq, motes;

// ════════════════════ DOM: collection, marquee, box ════════════════════
const CAT_LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]));
function buildDOM() {
  $('#grid').innerHTML = PRODUCTS.map((p, i) => `
    <article class="card" data-cat="${p.cat}" data-i="${i}">
      <a class="stage" data-i="${i}" href="product.html?p=${p.slug}" aria-label="Open ${p.name}">
        <span class="idx">No. ${String(i + 1).padStart(2, '0')}</span><span class="cat">${CAT_LABEL[p.cat]}</span>
        <div class="shot"><img src="${p.photo || `products/${p.slug}.webp`}" srcset="${p.photo ? '' : `products/${p.slug}-640.webp 640w, products/${p.slug}.webp 1000w`}" sizes="(max-width: 700px) 78vw, (max-width: 1100px) 46vw, 30vw" alt="${p.name}, studio render" loading="${i < 4 ? 'eager' : 'lazy'}" decoding="async" width="1000" height="1075" /></div>
        <span class="glare" aria-hidden="true"></span>
        <span class="open-pill" aria-hidden="true">Discover <i>→</i></span>
      </a>
      <div class="card-body">
        <h3><a href="product.html?p=${p.slug}">${p.name.replace(/ \(.+\)$/, '')}</a>${p.sub ? `<small>${p.sub}</small>` : ''}</h3>
        <p class="desc">${p.desc}</p>
        <ul class="notes">${p.notes.map((n) => `<li>${n}</li>`).join('')}</ul>
        <div class="card-foot">
          <p class="price">${formatPrice(p.price)}<small><span class="ph">Placeholder</span> · ${p.unit}</small></p>
          <button class="add" type="button" data-slug="${p.slug}" aria-label="Add ${p.name} to gift box">Add to box +</button>
        </div>
      </div>
    </article>`).join('');
  const names = PRODUCTS.map((p) => p.name.replace(/Chocolate /, '').replace(/ \(.+\)$/, ''));
  const run = names.map((n) => `<span>${n}</span>`).join('');
  $('.marquee-track').innerHTML = run + run;
  $('.year').textContent = new Date().getFullYear();
}

const box = new Map();
function waHref() {
  const lines = [...box].map(([slug, q]) => `• ${q} × ${PRODUCTS.find((p) => p.slug === slug).name}`);
  const msg = `Hello Cocoa Studio! I'd like to order a gift box${lines.length ? ':\n' + lines.join('\n') : '. Please suggest a selection.'}`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
}
function renderBox() {
  const n = [...box.values()].reduce((a, b) => a + b, 0);
  $$('.box-count').forEach((el) => (el.textContent = n));
  $('.box-list').innerHTML = n ? [...box].map(([slug, q]) => { const p = PRODUCTS.find((x) => x.slug === slug); return `<li><span>${q} × ${p.name.replace(/ \(.+\)$/, '')}</span><button type="button" data-remove="${slug}" aria-label="Remove ${p.name}">−</button></li>`; }).join('')
    : '<li class="empty">Add pieces from the collection, or ask for our selection.</li>';
  $$('.add').forEach((b) => { const on = box.has(b.dataset.slug); b.classList.toggle('added', on); b.textContent = on ? `In box · ${box.get(b.dataset.slug)}` : 'Add to box +'; });
  $$('.wa-link').forEach((a) => (a.href = waHref()));
}
function wireBox() {
  document.addEventListener('click', (e) => {
    const add = e.target.closest('.add');
    if (add) { box.set(add.dataset.slug, (box.get(add.dataset.slug) || 0) + 1); renderBox(); audio.tick(); gsap.fromTo('.nav-cta .box-count', { scale: 1.6 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1,0.4)' }); }
    const rm = e.target.closest('[data-remove]');
    if (rm) { const s = rm.dataset.remove; const q = (box.get(s) || 0) - 1; q > 0 ? box.set(s, q) : box.delete(s); renderBox(); }
  });
  renderBox();
  $$('.mail-link').forEach((a) => { if (CONTACT_EMAIL) a.href = `mailto:${CONTACT_EMAIL}`; else { a.href = '#order'; a.title = 'Email address coming at launch'; } });
  $$('.insta-link').forEach((a) => { if (INSTAGRAM_URL) { a.href = INSTAGRAM_URL; a.target = '_blank'; a.rel = 'noopener'; } else { a.href = '#order'; a.title = 'Instagram handle coming at launch'; } });
}

// ════════════════════ loader ════════════════════
const loaderNum = $('.loader-num'), loaderFill = $('.loader-fill'), loaderWord = $('.loader-word');
let shown = 0;
function progress(p, word) {
  if (word) loaderWord.textContent = word;
  gsap.to({ v: shown }, { v: p, duration: 0.4, onUpdate() { shown = this.targets()[0].v; loaderNum.textContent = Math.round(shown); } });
  loaderFill.style.height = `${p * 0.92}%`;
}

// ════════════════════ cards: tilt + glare (pointer), parallax (scroll) ════════════════════
function wireCards() {
  $$('.card .stage').forEach((el) => {
    const img = $('.shot', el), glare = $('.glare', el);
    if (!coarse && !reduced) {
      const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' }), ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
      const ix = gsap.quickTo(img, 'x', { duration: 0.8, ease: 'power3' }), iy = gsap.quickTo(img, 'y', { duration: 0.8, ease: 'power3' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        rx(-py * 7); ry(px * 9); ix(-px * 14); iy(-py * 10);
        glare.style.setProperty('--gx', `${(px + 0.5) * 100}%`); glare.style.setProperty('--gy', `${(py + 0.5) * 100}%`);
      });
      el.addEventListener('pointerenter', () => { el.classList.add('hot'); audio.tick(); });
      el.addEventListener('pointerleave', () => { el.classList.remove('hot'); rx(0); ry(0); ix(0); iy(0); });
    }
  });
}

// ════════════════════ scroll choreography ════════════════════
function splitWords(el) {
  if (el.dataset.split) return; el.dataset.split = 1; el.classList.add('split');
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((w) => { if (!w) return; if (/^\s+$/.test(w)) { frag.append(w); return; } const o = document.createElement('span'); o.className = 'w'; const i = document.createElement('span'); i.textContent = w; o.append(i); frag.append(o); });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
    });
  };
  walk(el);
}

function choreograph() {
  $$('.chapter h2').forEach(splitWords);
  const st = { p: 0 };
  const tl = gsap.timeline({ defaults: { ease: 'none' } });
  const chap = (sel, at, out) => {
    tl.fromTo(sel, { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.06, ease: 'power2.out' }, at);
    tl.fromTo(`${sel} .w > span`, { yPercent: 110 }, { yPercent: 0, stagger: 0.004, duration: 0.06, ease: 'power3.out' }, at);
    if (out) tl.to(sel, { autoAlpha: 0, y: -60, duration: 0.05, ease: 'power2.in' }, out);
  };
  tl.to(st, { p: 1, duration: 0.92, onUpdate: () => seq && seq.setProgress(st.p) }, 0);
  tl.to('.c0', { autoAlpha: 0, y: -80, duration: 0.07, ease: 'power2.in' }, 0.03);
  tl.to('.scroll-cue, .hint', { autoAlpha: 0, duration: 0.04 }, 0.02);
  const cut = seq ? seq.clips[0].count / seq.n : 0.55; // where the pour ends and the snap begins
  chap('.c1', 0.1, cut * 0.92 - 0.05);
  chap('.c2', cut * 0.92 + 0.02, 0.8);
  chap('.c3', 0.82, 0.95);
  tl.fromTo('.hero-shade', { opacity: 0.35 }, { opacity: 0.1, duration: 0.3 }, 0);
  tl.to('.hero-shade', { opacity: 0.75, duration: 0.1 }, 0.82);
  tl.to('.dive', { opacity: 1, duration: 0.06 }, 0.94);
  $$('.hero-steps li').forEach((li, i) => tl.fromTo(li, { '--p': 0 }, { '--p': 1, duration: 0.25 }, i * 0.25));
  tl.set({}, {}, 1);
  ScrollTrigger.create({ trigger: '#hero', start: 'top top', end: () => `+=${innerHeight * (small ? 4 : 5)}`, pin: '.hero-pin', scrub: reduced ? true : 0.6, animation: tl, anticipatePin: 1,
    onUpdate: (self) => { if (motes) motes.u.uVel.value += (Math.abs(self.getVelocity()) / 4000 - motes.u.uVel.value) * 0.1; } });

  // ── the collection drifts RIGHT as you scroll: No. 01 starts on the right, later pieces slide in from the left ──
  const track = $('#grid'); const cards = $$('.card', track); const n = cards.length;
  const dist = () => Math.max(0, track.scrollWidth - innerWidth);
  const htw = gsap.fromTo(track, { x: () => -dist() }, { x: 0, ease: 'none' });
  ScrollTrigger.create({ trigger: '.hscroll', start: 'top top', end: () => `+=${Math.max(innerHeight, dist() * 0.9)}`, pin: '.hpin', scrub: reduced ? true : 0.7, animation: htw, invalidateOnRefresh: true, anticipatePin: 1,
    onUpdate: (self) => { const i = Math.min(n - 1, Math.round(self.progress * (n - 1))); $('.hcount b').textContent = String(i + 1).padStart(2, '0'); $('.hbar i').style.transform = `scaleX(${self.progress})`; } });
  if (!reduced) cards.forEach((c) => {
    gsap.fromTo($('.shot', c), { xPercent: -7 }, { xPercent: 7, ease: 'none', scrollTrigger: { trigger: c, containerAnimation: htw, start: 'right left', end: 'left right', scrub: true } });
    gsap.fromTo(c, { scale: 0.9, y: 40, opacity: 0.55 }, { scale: 1, y: 0, opacity: 1, ease: 'power1.out', scrollTrigger: { trigger: c, containerAnimation: htw, start: 'right left', end: 'right 45%', scrub: true } });
  });
  // gift box: slow push-in + copy
  const gtl = gsap.timeline({ defaults: { ease: 'none' } });
  gtl.fromTo('.gift-view img', { scale: 1.18, yPercent: 4 }, { scale: 1.02, yPercent: -2, duration: 1, ease: 'power1.out' }, 0);
  gtl.fromTo('.gift-copy > *', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, stagger: 0.05, duration: 0.25, ease: 'power2.out' }, 0);
  ScrollTrigger.create({ trigger: '#gift', start: 'top top', end: () => `+=${innerHeight * 1.2}`, pin: '.gift-pin', scrub: reduced ? true : 0.8, animation: gtl });

  gsap.fromTo('.story-bg img', { scale: 1.25, yPercent: -6 }, { scale: 1.05, yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.story', start: 'top bottom', end: 'bottom top', scrub: true } });
  $$('.section-head .display, .story .display, .order .display').forEach((el) => {
    splitWords(el);
    gsap.fromTo($$('.w > span', el), { yPercent: 110 }, { yPercent: 0, duration: 1.1, stagger: 0.05, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
  });
  gsap.fromTo('.story-inner', { y: 80, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '.story', start: 'top 70%' } });
  gsap.fromTo('.pillars li', { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.12, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.pillars', start: 'top 88%' } });
  gsap.fromTo('.footer-word', { yPercent: 30, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.4, ease: 'power3.out', scrollTrigger: { trigger: '.footer', start: 'top 90%' } });
  gsap.to('.marquee-track', { xPercent: -8, ease: 'none', scrollTrigger: { trigger: '.marquee', scrub: true } });
  // motes only live over the hero and story (where the footage is)
  ScrollTrigger.create({ trigger: '#hero', start: 'top top', end: () => `+=${innerHeight * (small ? 4.6 : 5.6)}`, onToggle: (s) => document.body.classList.toggle('motes-on', s.isActive) });
}

function introAnim() {
  const tl = gsap.timeline();
  tl.to('.loader-mark, .loader-meta', { autoAlpha: 0, y: -20, duration: 0.5, ease: 'power2.in' })
    .to('#loader', { yPercent: -112, duration: 1.1, ease: 'power4.inOut' }, '-=0.1')
    .set('#loader', { display: 'none' });
  splitWords($('.hero-title'));
  tl.fromTo('.hero-title .w > span', { yPercent: 115 }, { yPercent: 0, duration: 1.4, stagger: 0.12, ease: 'power4.out' }, '-=0.7')
    .fromTo('.c0 .eyebrow, .hero-by, .hero-tag, .hero-ctas, .hint, .scroll-cue, .nav', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08, ease: 'power3.out' }, '-=1.0');
  tl.fromTo('#seq', { scale: 1.08 }, { scale: 1, duration: 2.4, ease: 'power3.out' }, 0.3);
  return tl;
}

// ════════════════════ chrome: nav, cursor, sound, menu ════════════════════
function wireChrome() {
  let lastY = 0;
  const onScroll = (y) => { $('.nav').classList.toggle('scrolled', y > 40); $('.nav').classList.toggle('hide', y > lastY + 4 && y > innerHeight * 0.6 && !$('.mobile-menu:not([hidden])')); if (y < lastY - 4) $('.nav').classList.remove('hide'); lastY = y; };
  if (lenis) lenis.on('scroll', ({ scroll }) => onScroll(scroll)); else addEventListener('scroll', () => onScroll(scrollY), { passive: true });
  const go = (hash) => { const el = $(hash === '#top' ? 'body' : hash); if (!el) return; lenis ? lenis.scrollTo(el, { offset: 0, duration: 1.6 }) : el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); };
  const menu = $('.menu'), mm = $('#mobile-menu');
  const closeMenu = () => { menu.setAttribute('aria-expanded', 'false'); mm.hidden = true; lenis?.start(); };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return; const h = a.getAttribute('href'); if (h.length < 2) return;
    e.preventDefault(); closeMenu(); go(h);
  });
  menu.addEventListener('click', () => { const open = menu.getAttribute('aria-expanded') !== 'true'; menu.setAttribute('aria-expanded', open); mm.hidden = !open; open ? lenis?.stop() : lenis?.start(); if (open) gsap.fromTo('#mobile-menu a', { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.06, duration: 0.6, ease: 'power3.out' }); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  const snd = $('.sound');
  const setSnd = (on) => { snd.setAttribute('aria-pressed', on); snd.classList.toggle('on', on); $('.sound-label').textContent = on ? 'Music on' : 'Music off'; snd.setAttribute('aria-label', on ? 'Music on. Turn background music off' : 'Music off. Turn background music on'); };
  snd.addEventListener('click', async () => setSnd(await audio.toggle()));
  audio.resumeOnGesture(setSnd);
  wireTransitions();
  if (!coarse) {
    const c = $('.cursor'); const dx = gsap.quickTo('.cursor-dot', 'x', { duration: 0.1 }), dy = gsap.quickTo('.cursor-dot', 'y', { duration: 0.1 });
    const rx = gsap.quickTo('.cursor-ring', 'x', { duration: 0.45, ease: 'power3' }), ry = gsap.quickTo('.cursor-ring', 'y', { duration: 0.45, ease: 'power3' });
    addEventListener('pointermove', (e) => {
      document.body.classList.add('cursor-on'); dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); c.classList.toggle('is-link', !!e.target.closest('a,button'));
      if (motes) { motes.u.uMouse.value.set(e.clientX / innerWidth - 0.5, 0.5 - e.clientY / innerHeight); }
    });
  }
}

function wireTransitions() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="product.html"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); const href = a.getAttribute('href');
    const img = a.closest('.card')?.querySelector('.shot img');
    gsap.timeline({ onComplete: () => (location.href = href) })
      .set('.curtain', { display: 'grid', yPercent: 100 })
      .to(img || {}, { scale: 1.12, duration: 0.5, ease: 'power2.in' }, 0)
      .to('.curtain', { yPercent: 0, duration: 0.7, ease: 'power4.inOut' }, 0.05);
  });
  addEventListener('pageshow', (e) => { if (e.persisted) gsap.set('.curtain', { display: 'none' }); });
}

// ════════════════════ boot ════════════════════
async function boot() {
  buildDOM(); wireBox();
  progress(5, 'Melting');
  try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]); } catch {}
  if (!reduced) { lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 }); lenis.on('scroll', ScrollTrigger.update); lenis.stop(); }
  // photoreal sequence: portrait encode on phones, 16:9 on desktop; small encode on narrow screens
  try {
    const manifest = await (await fetch('seq/manifest.json')).json();
    const variant = portrait() ? 'tall' : innerWidth < 1100 ? 'wide-sm' : 'wide';
    seq = new Sequence($('#seq'), manifest, variant);
    if (variant !== 'tall' && innerWidth > 1000) { seq.zoom = 1.0; seq.ox = 0; seq.oy = 0; }
    if (variant === 'tall') { seq.zoom = 1.06; seq.oy = -0.025; }
    await seq.preload((f) => progress(8 + f * 80, f < 0.5 ? 'Tempering' : 'Pouring'));
    document.body.classList.add('seq-on');
  } catch (err) { console.warn('Sequence unavailable, showing poster', err); seq = null; }
  progress(92, 'Setting');
  // tasteful WebGL layer (skipped for reduced motion / no WebGL / ?nogl)
  if (!reduced && !params.has('nogl')) {
    try { const { createMotes } = await import('./motes.js'); motes = createMotes($('#gl'), { count: small ? 160 : 380, dpr: small ? 1.25 : 1.5 }); } catch (err) { console.warn('WebGL layer off', err); motes = null; }
  }
  gsap.ticker.add((time) => { lenis?.raf(time * 1000); if (motes && document.body.classList.contains('motes-on')) motes.render(time); });
  gsap.ticker.lagSmoothing(0);
  progress(100, 'Ready');
  await new Promise((r) => setTimeout(r, 400));
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { seq?.resize(); motes?.resize(); ScrollTrigger.refresh(); }, 150); });
  document.body.classList.remove('is-loading');
  choreograph(); wireCards(); wireChrome(); introAnim();
  lenis?.start(); ScrollTrigger.refresh();
  if (location.hash.length > 1 && $(location.hash)) setTimeout(() => { const el = $(location.hash); lenis ? lenis.scrollTo(el, { immediate: true, force: true }) : el.scrollIntoView(); }, 120);
  window.__lenis = lenis; window.__siteReady = true;
}
boot();
