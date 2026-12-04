// Deterministic promo renderer: window.__seek(t) renders exactly one frame at time t.
import * as THREE from 'three';
import gsap from 'gsap';
import { PRODUCTS } from './data.js';
import { createRenderer, makeEnv, makeMaterials } from './core.js';
import { createProductStage } from './stage.js';
import { createHero } from './hero.js';
import { createSwirl } from './swirl.js';
import { createGift } from './gift.js';

const q = new URLSearchParams(location.search);
const W = +q.get('w') || 1920, H = +q.get('h') || 1080;
const vertical = H > W;
const frame = document.getElementById('frame'); frame.style.width = W + 'px'; frame.style.height = H + 'px';
export const DURATION = 35;

window.__ready = (async () => {
  await document.fonts.ready;
  await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
  const renderer = createRenderer(document.getElementById('c'), { preserve: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  const env = makeEnv(renderer); const M = makeMaterials();
  const hero = createHero(M, env); hero.setPx(H / 900);
  const swirl = createSwirl(); const gift = createGift(M, env);
  const stages = PRODUCTS.map((p) => createProductStage(p, M, env));
  // fixed ripple schedule so every render is identical
  [[0.5, 1.2, 6.0], [-2, -1, 7.1], [2.5, 0, 8.3], [-0.8, 2, 9.6], [1.2, -2.5, 11], [-2.4, 0.8, 12.4], [0.6, 1.4, 13.6], [-1, -1.8, 14.8]]
    .forEach(([x, z, t]) => hero.ripple(x, z, t, 1.1));

  // slot layout for the product conveyor
  const n = PRODUCTS.length;
  const slot = vertical ? { w: W, h: H / 2.6 } : { w: W / 3, h: H };
  const strip = document.querySelector('.strip');
  strip.innerHTML = PRODUCTS.map((p, i) => `<div class="it" style="width:${slot.w}px;height:${slot.h}px;${vertical ? `top:${i * slot.h}px` : `left:${i * slot.w}px`}"><span class="n">No. ${String(i + 1).padStart(2, '0')}</span><span class="t">${p.name.replace(/ \(.+\)$/, '')}</span><span class="s">${p.sub || p.notes.slice(0, 2).join(' · ')}</span></div>`).join('');

  const S = { scene: 'swirl', conveyor: 0, swirlBright: 1, wipe: -1.62, endDim: 0 };
  const hs = hero.state; hs.camPos.set(0, 4.8, 10.5); hs.camTarget.set(0.6, 1.4, 0); hs.dust = 1;
  hero.setAspect(W / H);
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  const wipe = (at) => { tl.fromTo(S, { wipe: -1.62 }, { wipe: 1.0, duration: 0.9, ease: 'power2.inOut' }, at); };
  // A · logo reveal over marbled chocolate
  tl.fromTo('.intro', { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.2);
  tl.fromTo('.intro .mono', { opacity: 0, scale: 0.8, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: 1.4, ease: 'power3.out' }, 0.4);
  tl.fromTo('.intro .wm-wrap', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.6, ease: 'power3.inOut' }, 1.2);
  tl.fromTo('.intro .tag', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1, ease: 'power2.out' }, 2.6);
  tl.to('.intro', { opacity: 0, duration: 0.5 }, 4.6);
  wipe(4.75); tl.set(S, { scene: 'hero' }, 5.2);
  // B · hero: descend to the floating bar, chocolate pours
  tl.to(hs.camPos, { x: 0, y: 1.9, z: 6.4, duration: 4, ease: 'power2.out' }, 5.2);
  tl.to(hs.camTarget, { x: vertical ? 0 : 0.4, y: 1.3, z: 0, duration: 4, ease: 'power2.out' }, 5.2);
  tl.fromTo(hs, { pour: 0 }, { pour: 1, duration: 1.4, ease: 'power1.in' }, 7.4);
  tl.fromTo('.cap1', { opacity: 0 }, { opacity: 1, duration: 0.8 }, 6.6);
  tl.fromTo('.cap1 h2', { y: 40 }, { y: 0, duration: 1.2, ease: 'power3.out' }, 6.6);
  tl.to('.cap1', { opacity: 0, duration: 0.6 }, 10.6);
  // C · the snap
  tl.to(hs.camPos, { x: 0.6, y: 2.0, z: 4.6, duration: 3.6, ease: 'power1.inOut' }, 11.2);
  tl.to(hs.camTarget, { x: vertical ? 0 : 0.9, y: 1.5, z: 0, duration: 3.6, ease: 'power1.inOut' }, 11.2);
  tl.fromTo(hs, { split: 0 }, { split: 1, duration: 1.6, ease: 'power2.out' }, 12.2);
  tl.to(hs, { pour: 0.4, duration: 2 }, 12);
  tl.fromTo('.cap2', { opacity: 0 }, { opacity: 1, duration: 0.6 }, 12.6);
  tl.fromTo('.cap2 h2', { y: 40 }, { y: 0, duration: 1.2, ease: 'power3.out' }, 12.6);
  tl.to('.cap2', { opacity: 0, duration: 0.4 }, 15.2);
  wipe(15.35); tl.set(S, { scene: 'products' }, 15.8);
  // D · the collection conveyor
  tl.set('.strip', { opacity: 1 }, 15.8); tl.set('.cap3', { opacity: 1 }, 15.8);
  tl.fromTo(S, { conveyor: -0.15 }, { conveyor: n - 3 + 0.15, duration: 10.8, ease: 'power1.inOut' }, 15.8);
  tl.set('.strip', { opacity: 0 }, 26.6); tl.set('.cap3', { opacity: 0 }, 26.6);
  wipe(26.15); tl.set(S, { scene: 'gift' }, 26.6);
  // E · gift box opens
  tl.fromTo(gift.state, { open: 0, orbit: 0 }, { open: 1, orbit: 1, duration: 3.2, ease: 'power2.inOut' }, 27.0);
  tl.fromTo('.cap4', { opacity: 0 }, { opacity: 1, duration: 0.6 }, 27.2);
  tl.to('.cap4', { opacity: 0, duration: 0.4 }, 30.0);
  wipe(30.15); tl.set(S, { scene: 'end', swirlBright: 0.42 }, 30.6);
  // F · end card
  tl.fromTo('.end', { opacity: 0 }, { opacity: 1, duration: 0.8 }, 30.9);
  tl.fromTo('.end .lock', { scale: 0.94 }, { scale: 1, duration: 3.6, ease: 'power2.out' }, 30.9);
  tl.fromTo('.end .soon, .end .cta', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1, stagger: 0.4, ease: 'power2.out' }, 31.6);
  tl.set({}, {}, DURATION);

  const wipeEl = document.querySelector('.wipe');
  const clear = new THREE.Color('#1a0f0a');
  window.__seek = (t) => {
    tl.seek(t, false);
    wipeEl.style.transform = `translateY(${S.wipe * H}px)`;
    renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
    if (S.scene === 'swirl' || S.scene === 'end') {
      swirl.setAspect(W, H); swirl.uniforms.uBright.value = S.swirlBright;
      swirl.uniforms.uMouse.value.set(0.5 + Math.sin(t * 0.7) * 0.25, 0.5 + Math.cos(t * 0.5) * 0.2, 0.9);
      swirl.update(t + 20); renderer.render(swirl.scene, swirl.camera);
    } else if (S.scene === 'hero') {
      hs.mouse.set(Math.sin(t * 0.4) * 0.3, Math.sin(t * 0.3) * 0.15);
      hero.update(t); renderer.render(hero.scene, hero.camera);
    } else if (S.scene === 'gift') {
      gift.setAspect(W / H); gift.update(t); renderer.render(gift.scene, gift.camera);
    } else if (S.scene === 'products') {
      renderer.setClearColor(clear, 1); renderer.clear(); renderer.setScissorTest(true);
      const off = S.conveyor * (vertical ? slot.h : slot.w);
      strip.style.transform = vertical ? `translateY(${-off + (H - slot.h * 2.6) / 2 + slot.h * 0.3}px)` : `translateX(${-off}px)`;
      for (let i = 0; i < n; i++) {
        let x, y; // bottom-left in GL coords
        if (vertical) { const top = i * slot.h - off + (H - slot.h * 2.6) / 2 + slot.h * 0.3; x = 0; y = H - (top + slot.h); }
        else { x = i * slot.w - off; y = 0; }
        if (x + slot.w < 0 || x > W || y + slot.h < 0 || y > H) continue;
        const st = stages[i];
        st.state.spin = 0.5 + t * 0.45 + i;
        st.update(t, 0.016, { still: true });
        const vh = vertical ? slot.h : slot.h * 0.86; const vy = vertical ? y : y + slot.h * 0.14;
        renderer.setViewport(x, vy, slot.w, vh); renderer.setScissor(x, vy, slot.w, vh);
        st.setAspect(slot.w / vh);
        renderer.render(st.scene, st.camera);
      }
    }
    return true;
  };
  window.__duration = DURATION;
  return true;
})();
