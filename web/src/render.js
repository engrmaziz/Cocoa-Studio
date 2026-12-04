// Offline renderer: product stills (+ transparent cut-outs) for fallbacks, brand kit and social.
import * as THREE from 'three';
import { PRODUCTS } from './data.js';
import { createRenderer, makeEnv, makeMaterials } from './core.js';
import { createProductStage } from './stage.js';

window.__ready = (async () => {
  await document.fonts.ready;
  const canvas = document.querySelector('canvas');
  const W = +new URLSearchParams(location.search).get('w') || 800, H = Math.round(W * 1.075);
  const renderer = createRenderer(canvas, { alpha: true, preserve: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  const env = makeEnv(renderer); const M = makeMaterials();
  const stages = PRODUCTS.map((p) => createProductStage(p, M, env));
  window.__renderProduct = (i, bg = '#1d120c', spin = 0.6) => {
    const st = stages[i];
    st.state.spin = spin; st.update(0, 0.016, { still: true });
    st.setAspect(W / H);
    renderer.setClearColor(bg === 'transparent' ? '#000000' : bg, bg === 'transparent' ? 0 : 1);
    renderer.render(st.scene, st.camera);
    return canvas.toDataURL('image/png');
  };
  window.__count = PRODUCTS.length;
  return true;
})();

// hero / gift posters
import { createHero } from './hero.js';
import { createGift } from './gift.js';
window.__renderScene = async (which, w, h, opts = {}) => {
  await window.__ready;
  const canvas = document.querySelector('canvas');
  const renderer = window.__r2 ??= createRenderer(canvas, { preserve: true });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  const env = window.__env2 ??= makeEnv(renderer); const M = window.__M2 ??= makeMaterials();
  const s = which === 'hero' ? (window.__hero ??= createHero(M, env)) : (window.__gift ??= createGift(M, env));
  Object.entries(opts).forEach(([k, v]) => { if (typeof v === 'object') s.state[k].set(...v); else s.state[k] = v; });
  s.setAspect(w / h);
  if (which === 'hero') { s.setPx(1); s.ripple(0.5, 1.5, 0.5, 1.2); }
  s.update(opts.t ?? 2.0);
  renderer.render(s.scene, s.camera);
  return canvas.toDataURL('image/jpeg', 0.9);
};
