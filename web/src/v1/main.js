import './style.css';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { PRODUCTS, CATEGORIES, formatPrice, WHATSAPP_NUMBER, CONTACT_EMAIL, INSTAGRAM_URL } from './data.js';
import { createRenderer, makeEnv, makeMaterials } from './core.js';
import { createProductStage } from './stage.js';
import { createHero } from './hero.js';
import { createSwirl } from './swirl.js';
import { createGift } from './gift.js';
import { Ambient } from './audio.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const params = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || params.has('reduced');
const coarse = matchMedia('(pointer: coarse)').matches;
const small = Math.min(innerWidth, innerHeight) < 700;
const lowEnd = params.has('lite') || (coarse && (navigator.hardwareConcurrency || 4) <= 4);
const BG = new THREE.Color('#120a06');
const STAGE_BG = new THREE.Color('#1a0f0a');
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
const audio = new Ambient();

// ════════════════════ DOM: collection, marquee, box ════════════════════
const CAT_LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]));
function buildDOM() {
  const grid = $('#grid');
  grid.innerHTML = PRODUCTS.map((p, i) => `
    <article class="card" data-cat="${p.cat}" data-i="${i}">
      <div class="stage${p.photo ? '' : ' live'}" data-i="${i}" role="img" aria-label="${p.name}${p.photo ? '' : ', interactive 3D render. Drag to turn.'}">
        <span class="idx">No. ${String(i + 1).padStart(2, '0')}</span><span class="cat">${CAT_LABEL[p.cat]}</span>
        <img src="${p.photo || `products/${p.slug}.webp`}" alt="" loading="lazy" width="800" height="860" />
      </div>
      <div class="card-body">
        <h3>${p.name.replace(/ \(.+\)$/, '')}${p.sub ? `<small>${p.sub}</small>` : ''}</h3>
        <p class="desc">${p.desc}</p>
        <ul class="notes">${p.notes.map((n) => `<li>${n}</li>`).join('')}</ul>
        <div class="card-foot">
          <p class="price">${formatPrice(p.price)}<small><span class="ph">Placeholder</span> · ${p.unit}</small></p>
          <button class="add" type="button" data-slug="${p.slug}" aria-label="Add ${p.name} to gift box">Add to box +</button>
        </div>
      </div>
    </article>`).join('');
  $('.filters').innerHTML = CATEGORIES.map((c, i) => `<button type="button" role="tab" data-cat="${c.id}" aria-selected="${i === 0}">${c.label}</button>`).join('');
  $('.filters').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $$('.filters button').forEach((x) => x.setAttribute('aria-selected', x === b));
    $$('.card').forEach((c) => c.classList.toggle('is-hidden', b.dataset.cat !== 'all' && c.dataset.cat !== b.dataset.cat));
    audio.tick(); ScrollTrigger.refresh();
  });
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

// ════════════════════ WebGL bootstrap ════════════════════
function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

const loaderNum = $('.loader-num'), loaderFill = $('.loader-fill'), loaderWord = $('.loader-word');
let shown = 0;
function progress(p, word) {
  if (word) loaderWord.textContent = word;
  gsap.to({ v: shown }, { v: p, duration: 0.5, onUpdate() { shown = this.targets()[0].v; loaderNum.textContent = Math.round(shown); } });
  loaderFill.style.height = `${p * 0.92}%`;
}

let renderer, hero, swirl, gift, stages = [], views = [], lenis;
const live = { t: 0, lite: false, dprCap: 2 };

async function initGL() {
  const canvas = $('#gl');
  renderer = createRenderer(canvas);
  live.dprCap = lowEnd ? 1.25 : small ? 1.75 : 2;
  renderer.setPixelRatio(Math.min(devicePixelRatio, live.dprCap));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.autoClear = true;
  progress(18, 'Tempering');
  await nextFrame();
  const env = makeEnv(renderer); const M = makeMaterials();
  hero = createHero(M, env, { quality: lowEnd ? 'low' : 'high' });
  hero.setPx(renderer.getPixelRatio());
  progress(34, 'Pouring');
  await nextFrame();
  swirl = createSwirl(); gift = createGift(M, env);
  progress(44, 'Setting');
  for (let i = 0; i < PRODUCTS.length; i++) {
    if (PRODUCTS[i].photo) { stages.push(null); continue; }
    stages.push(createProductStage(PRODUCTS[i], M, env));
    if (i % 3 === 2) { progress(44 + (i / PRODUCTS.length) * 40, 'Finishing'); await nextFrame(); }
  }
  // compile everything up front so scrolling never hitches
  progress(88, 'Polishing');
  await nextFrame();
  for (const s of [hero, gift]) renderer.compile(s.scene, s.camera);
  stages.forEach((s) => s && renderer.compile(s.scene, s.camera));

  // views: each DOM element gets a scissored slice of the single fixed canvas
  views.push({ el: $('[data-view=hero]'), draw: (w, h, t) => { hero.setAspect(w / h); hero.update(t); renderer.render(hero.scene, hero.camera); } });
  views.push({ el: $('[data-view=swirl]'), draw: (w, h, t) => { swirl.setAspect(w, h); swirl.update(t); renderer.render(swirl.scene, swirl.camera); } });
  views.push({ el: $('[data-view=gift]'), draw: (w, h, t) => { gift.setAspect(w / h); gift.update(t); renderer.render(gift.scene, gift.camera); } });
  $$('.stage.live').forEach((el) => {
    const st = stages[+el.dataset.i]; const ui = { hover: 0, px: 0, py: 0 };
    wireStage(el, st, ui);
    views.push({ el, stage: true, draw: (w, h, t, dt) => { st.setAspect(w / h); st.update(t, dt, { ...ui, still: reduced && !ui.hover }); renderer.setClearColor(STAGE_BG, 1); renderer.render(st.scene, st.camera); } });
  });
  document.body.classList.add('gl-on');
}

function wireStage(el, st, ui) {
  let down = null;
  el.addEventListener('pointerenter', () => { ui.hover = 1; audio.tick(); });
  el.addEventListener('pointerleave', () => { ui.hover = 0; ui.px = ui.py = 0; down = null; });
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect(); ui.px = ((e.clientX - r.left) / r.width) * 2 - 1; ui.py = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (down) { const dx = e.clientX - down.x; st.state.spin += dx * 0.012; st.state.vel = dx * 0.6; down.x = e.clientX; }
  });
  el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, t: performance.now(), x0: e.clientX }; ui.hover = 1; });
  el.addEventListener('pointerup', (e) => {
    if (down && Math.abs(e.clientX - down.x0) < 6 && performance.now() - down.t < 300) { st.state.vel += 14; audio.tick(); }
    down = null; if (e.pointerType !== 'mouse') setTimeout(() => (ui.hover = 0), 1200);
  });
}

// ════════════════════ render loop ════════════════════
let fpsSamples = [], monitor = true;
function frame(dt) {
  if (!renderer) return;
  live.t += dt * (reduced ? 0.15 : 1);
  const t = live.t, W = innerWidth, H = innerHeight;
  renderer.setScissorTest(false); renderer.setClearColor(BG, 1); renderer.clear();
  renderer.setScissorTest(true);
  for (const v of views) {
    if (v.stage && live.lite) continue;
    const r = v.el.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= H || r.right <= 0 || r.left >= W || r.width < 2 || r.height < 2) continue;
    const x = r.left, y = H - r.bottom;
    renderer.setViewport(x, y, r.width, r.height); renderer.setScissor(x, y, r.width, r.height);
    v.draw(r.width, r.height, t, dt);
  }
  // adaptive quality: watch the first few seconds after load, step down if slow
  if (monitor && live.ready) {
    fpsSamples.push(dt);
    if (fpsSamples.length === 90) {
      const avg = fpsSamples.reduce((a, b) => a + b) / fpsSamples.length; fpsSamples = [];
      const pr = renderer.getPixelRatio();
      if (avg > 0.034 && pr > 1) { renderer.setPixelRatio(Math.max(1, pr - 0.5)); onResize(); }
      else if (avg > 0.045 && pr <= 1 && !live.lite) { live.lite = true; document.body.classList.add('lite'); $$('.stage.live').forEach((s) => s.classList.remove('live')); monitor = false; }
      else monitor = avg > 0.03;
    }
  }
}
function onResize() {
  if (!renderer) return;
  renderer.setSize(innerWidth, innerHeight, false);
  hero?.setPx(renderer.getPixelRatio());
}

// ════════════════════ interaction: hero + swirl ════════════════════
function wireHero() {
  const pin = $('.hero-pin'); const target = { x: 0, y: 0, a: 0 }; let lastMove = 0, lastDrop = 0;
  const toLocal = (e) => { const r = pin.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)]; };
  pin.addEventListener('pointermove', (e) => {
    const [nx, ny] = toLocal(e); target.x = nx; target.y = ny; lastMove = performance.now(); target.a = 1;
    const p = hero.pointerToPool(nx, ny); if (p) target.world = p;
  });
  pin.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a,button')) return;
    const [nx, ny] = toLocal(e); const p = hero.pointerToPool(nx, ny);
    if (p) { hero.ripple(p.x, p.z, live.t, 1.6); audio.plop(1); }
  });
  gsap.ticker.add(() => {
    const s = hero.state; const k = 0.06;
    if (performance.now() - lastMove > 1800) target.a = 0;
    s.mouse.x += (target.x * (reduced ? 0.2 : 1) - s.mouse.x) * k; s.mouse.y += (target.y * (reduced ? 0.2 : 1) - s.mouse.y) * k;
    s.mouseActive += (target.a - s.mouseActive) * 0.04;
    if (target.world) s.mouseWorld.lerp(target.world, 0.12);
    // ambient drops so the pool always breathes
    if (!reduced && live.t - lastDrop > 2.8) { lastDrop = live.t; hero.ripple((Math.random() - 0.5) * 8, -1 - Math.random() * 4, live.t, 0.6); }
  });
  const sec = $('#story'); const sm = { x: 0.5, y: 0.5, z: 0, tx: 0.5, ty: 0.5, last: [0, 0] };
  sec.addEventListener('pointermove', (e) => {
    const r = sec.getBoundingClientRect(); sm.tx = (e.clientX - r.left) / r.width; sm.ty = 1 - (e.clientY - r.top) / r.height;
    const sp = Math.hypot(e.clientX - sm.last[0], e.clientY - sm.last[1]); sm.last = [e.clientX, e.clientY]; sm.z = Math.min(1.5, sm.z + sp * 0.004);
  });
  gsap.ticker.add(() => { sm.x += (sm.tx - sm.x) * 0.08; sm.y += (sm.ty - sm.y) * 0.08; sm.z *= 0.985; swirl.uniforms.uMouse.value.set(sm.x, sm.y, sm.z + 0.25); });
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
  const s = hero.state;
  $$('.chapter h2').forEach(splitWords);
  const tl = gsap.timeline({ defaults: { ease: 'none' } });
  const chap = (sel, at, out) => {
    tl.fromTo(sel, { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.06, ease: 'power2.out' }, at);
    tl.fromTo(`${sel} .w > span`, { yPercent: 110 }, { yPercent: 0, stagger: 0.004, duration: 0.06, ease: 'power3.out' }, at);
    if (out) tl.to(sel, { autoAlpha: 0, y: -60, duration: 0.05, ease: 'power2.in' }, out);
  };
  // chapter 0 leaves
  tl.to('.c0', { autoAlpha: 0, y: -80, duration: 0.08, ease: 'power2.in' }, 0.04);
  tl.to('.scroll-cue, .hint', { autoAlpha: 0, duration: 0.04 }, 0.02);
  // 01 · snap
  tl.to(s.camPos, { x: 0.6, y: 2.1, z: 5.4, duration: 0.25, ease: 'power1.inOut' }, 0.02);
  tl.to(s.camTarget, { x: 0.9, y: 1.5, z: 0, duration: 0.25 }, 0.02);
  tl.to(s, { barX: 1.2, duration: 0.25 }, 0.02);
  tl.to(s, { split: 1, duration: 0.24, ease: 'power2.out' }, 0.16);
  chap('.c1', 0.13, 0.4);
  // 02 · pour
  tl.to(s.camPos, { x: -0.4, y: 2.2, z: 6.6, duration: 0.25, ease: 'power1.inOut' }, 0.4);
  tl.to(s.camTarget, { x: -0.6, y: 1.5, z: -1.6, duration: 0.25, ease: 'power1.inOut' }, 0.4);
  tl.to(s, { pour: 1, duration: 0.12, ease: 'power1.in' }, 0.4);
  tl.to(s, { barY: 2.2, barX: 2.0, barSpin: 0.9, duration: 0.3, ease: 'power1.inOut' }, 0.42);
  chap('.c2', 0.48, 0.7);
  // 03 · dive into the chocolate
  chap('.c3', 0.74, 0.93);
  tl.to(s.camPos, { x: 0, y: 0.5, z: 1.2, duration: 0.22, ease: 'power2.in' }, 0.74);
  tl.to(s.camTarget, { x: 0, y: -1.0, z: -2.6, duration: 0.22, ease: 'power2.in' }, 0.74);
  tl.to(s, { fov: 58, dust: 0, duration: 0.22, ease: 'power2.in' }, 0.74);
  tl.to('.dive', { opacity: 1, duration: 0.07 }, 0.93);
  $$('.hero-steps li').forEach((li, i) => tl.fromTo(li, { '--p': 0 }, { '--p': 1, duration: 0.25 }, i * 0.25));
  tl.set({}, {}, 1);
  ScrollTrigger.create({ trigger: '#hero', start: 'top top', end: () => `+=${innerHeight * (small ? 3.2 : 4)}`, pin: '.hero-pin', scrub: reduced ? true : 0.8, animation: tl, anticipatePin: 1 });

  // gift box: lid lifts as you scroll
  const gtl = gsap.timeline({ defaults: { ease: 'none' } });
  gtl.to(gift.state, { open: 1, orbit: 1, duration: 1, ease: 'power2.inOut' }, 0);
  gtl.fromTo('.gift-copy > *', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, stagger: 0.05, duration: 0.25, ease: 'power2.out' }, 0);
  ScrollTrigger.create({ trigger: '#gift', start: 'top top', end: () => `+=${innerHeight * 1.4}`, pin: '.gift-pin', scrub: reduced ? true : 0.8, animation: gtl });

  // section reveals
  $$('.section-head .display, .story .display, .order .display').forEach((el) => {
    splitWords(el);
    gsap.fromTo($$('.w > span', el), { yPercent: 110 }, { yPercent: 0, duration: 1.1, stagger: 0.05, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
  });
  $$('.card').forEach((c, i) => gsap.fromTo(c, { y: 80, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, ease: 'power3.out', delay: (i % 3) * 0.08, scrollTrigger: { trigger: c, start: 'top 92%' } }));
  gsap.fromTo('.story-inner', { y: 80, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '.story', start: 'top 70%' } });
  gsap.fromTo('.pillars li', { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.12, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.pillars', start: 'top 88%' } });
  gsap.fromTo('.footer-word', { yPercent: 30, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.4, ease: 'power3.out', scrollTrigger: { trigger: '.footer', start: 'top 90%' } });
  gsap.to('.marquee-track', { xPercent: -8, ease: 'none', scrollTrigger: { trigger: '.marquee', scrub: true } });
}

function introAnim() {
  const tl = gsap.timeline();
  tl.to('.loader-mark, .loader-meta', { autoAlpha: 0, y: -20, duration: 0.5, ease: 'power2.in' })
    .to('#loader', { yPercent: -112, duration: 1.1, ease: 'power4.inOut' }, '-=0.1')
    .set('#loader', { display: 'none' });
  splitWords($('.hero-title'));
  tl.fromTo('.hero-title .w > span', { yPercent: 115 }, { yPercent: 0, duration: 1.4, stagger: 0.12, ease: 'power4.out' }, '-=0.7')
    .fromTo('.c0 .eyebrow, .hero-by, .hero-tag, .hero-ctas, .hint, .scroll-cue, .nav', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08, ease: 'power3.out' }, '-=1.0');
  if (hero) tl.fromTo(hero.state.camPos, { y: 4.5, z: 9 }, { y: 1.9, z: 6.4, duration: 2.6, ease: 'power3.out' }, 0.3);
  return tl;
}

// ════════════════════ chrome: nav, cursor, sound, menu ════════════════════
function wireChrome() {
  let lastY = 0;
  const onScroll = (y) => { $('.nav').classList.toggle('scrolled', y > 40); $('.nav').classList.toggle('hide', y > lastY + 4 && y > innerHeight * 0.6 && !$('.mobile-menu:not([hidden])')); if (y < lastY - 4) $('.nav').classList.remove('hide'); lastY = y; };
  if (lenis) lenis.on('scroll', ({ scroll }) => onScroll(scroll)); else addEventListener('scroll', () => onScroll(scrollY), { passive: true });

  const go = (hash) => { const el = $(hash === '#top' ? 'body' : hash); if (!el) return; lenis ? lenis.scrollTo(el, { offset: 0, duration: 1.6 }) : el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return; const h = a.getAttribute('href'); if (h.length < 2) return;
    e.preventDefault(); closeMenu(); go(h);
  });
  const menu = $('.menu'), mm = $('#mobile-menu');
  const closeMenu = () => { menu.setAttribute('aria-expanded', 'false'); mm.hidden = true; lenis?.start(); };
  menu.addEventListener('click', () => { const open = menu.getAttribute('aria-expanded') !== 'true'; menu.setAttribute('aria-expanded', open); mm.hidden = !open; open ? lenis?.stop() : lenis?.start(); if (open) gsap.fromTo('#mobile-menu a', { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.06, duration: 0.6, ease: 'power3.out' }); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

  const snd = $('.sound');
  snd.addEventListener('click', async () => { const on = await audio.toggle(); snd.setAttribute('aria-pressed', on); $('.sound-label').textContent = on ? 'Sound on' : 'Sound off'; snd.setAttribute('aria-label', on ? 'Sound on. Turn ambient sound off' : 'Sound off. Turn ambient sound on'); });

  if (!coarse) {
    const c = $('.cursor'); const dx = gsap.quickTo('.cursor-dot', 'x', { duration: 0.1 }), dy = gsap.quickTo('.cursor-dot', 'y', { duration: 0.1 });
    const rx = gsap.quickTo('.cursor-ring', 'x', { duration: 0.45, ease: 'power3' }), ry = gsap.quickTo('.cursor-ring', 'y', { duration: 0.45, ease: 'power3' });
    addEventListener('pointermove', (e) => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); c.classList.toggle('is-spin', !!e.target.closest('.stage.live')); c.classList.toggle('is-link', !!e.target.closest('a,button')); });
  }
}

// ════════════════════ boot ════════════════════
async function boot() {
  buildDOM(); wireBox();
  progress(6, 'Melting');
  try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]); } catch {}
  if (!reduced) {
    lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 });
    lenis.on('scroll', ScrollTrigger.update);
    lenis.stop();
  }
  gsap.ticker.add((time, delta) => { lenis?.raf(time * 1000); frame(Math.min(delta / 1000, 0.1)); });
  gsap.ticker.lagSmoothing(0);

  const glAvailable = !params.has('nogl') && webglOK();
  if (glAvailable) {
    try { await initGL(); } catch (err) { console.warn('WebGL init failed, using fallback', err); renderer = null; }
  }
  if (!renderer) { document.body.classList.add('no-webgl'); $$('.stage.live').forEach((s) => s.classList.remove('live')); }
  progress(100, 'Ready');
  await new Promise((r) => setTimeout(r, 450));
  addEventListener('resize', () => { onResize(); });
  document.body.classList.remove('is-loading');
  if (hero) { wireHero(); choreograph(); }
  else gsap.set('.chapter:not(.c0)', { autoAlpha: 0 });
  wireChrome();
  introAnim();
  lenis?.start();
  ScrollTrigger.refresh();
  live.ready = true;
  window.__lenis = lenis; window.__siteReady = true;
}
boot();
