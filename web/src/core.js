import * as THREE from 'three';
import { mergeVertices, mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export { mergeVertices, mergeGeometries };

// ── deterministic random + value noise ───────────────────────
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909), (s ^= s >>> 16) >>> 0) / 4294967296);
}
function hash3(x, y, z) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const fade = (t) => t * t * (3 - 2 * t);
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = fade(x - xi), yf = fade(y - yi), zf = fade(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash3(xi + i, yi + j, zi + k);
  return l(
    l(l(c(0, 0, 0), c(1, 0, 0), xf), l(c(0, 1, 0), c(1, 1, 0), xf), yf),
    l(l(c(0, 0, 1), c(1, 0, 1), xf), l(c(0, 1, 1), c(1, 1, 1), xf), yf), zf) * 2 - 1;
}
export function fbm(x, y, z, oct = 3) {
  let a = 0.5, f = 1, s = 0;
  for (let i = 0; i < oct; i++) { s += a * noise3(x * f, y * f, z * f); f *= 2.03; a *= 0.5; }
  return s;
}

// ── geometry helpers ─────────────────────────────────────────
export function clean(geo) {
  geo = geo.index ? geo.toNonIndexed() : geo;
  geo.deleteAttribute('uv'); geo.deleteAttribute('normal');
  return mergeVertices(geo, 1e-4);
}
/** organic blob: icosphere displaced by fbm noise */
export function blob(r = 0.5, { detail = 5, amp = 0.06, freq = 2.2, seed = 0, scale = [1, 1, 1] } = {}) {
  let g = clean(new THREE.IcosahedronGeometry(r, detail));
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    const d = fbm(n.x * freq + seed, n.y * freq + seed * 1.7, n.z * freq - seed, 3) * amp * r * 2;
    v.addScaledVector(n, d); v.multiply(new THREE.Vector3(...scale));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
/** displace an arbitrary geometry along its normals */
export function displace(geo, amp, freq, seed = 0, oct = 3) {
  let g = clean(geo); g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), nn = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); nn.fromBufferAttribute(n, i);
    v.addScaledVector(nn, fbm(v.x * freq + seed, v.y * freq, v.z * freq - seed, oct) * amp);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

// ── environment map: a dark studio with warm softboxes ───────
export function makeEnv(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(30, 30, 30), new THREE.MeshBasicMaterial({ color: 0x0b0604, side: THREE.BackSide })));
  const panel = (w, h, hex, k, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(10, 4, '#fff6ee', 3.0, [0, 11, 3]);    // overhead softbox
  panel(1.5, 14, '#ffe6cc', 2.4, [-11, 2, 4]); // left strip
  panel(1.5, 14, '#ffe8cb', 1.8, [11, 3, -1]); // right strip
  panel(14, 2.5, '#d9a35a', 1.4, [0, 1, -12]); // gold rim
  panel(4, 4, '#ffffff', 2.0, [5, 6, 9]);       // key kicker
  panel(12, 12, '#2a160d', 1.0, [0, -12, 0]);   // warm floor bounce
  const tex = pm.fromScene(s, 0.035).texture;
  pm.dispose();
  return tex;
}

// ── materials ────────────────────────────────────────────────
const C = (h) => new THREE.Color(h);
export function makeMaterials() {
  const phys = (o) => new THREE.MeshPhysicalMaterial(o);
  const M = {
    dark: phys({ color: C('#2b150c'), roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.18 }),
    darkGloss: phys({ color: C('#2a130a'), roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06 }),
    milk: phys({ color: C('#6e3d22'), roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    white: phys({ color: C('#f0e2c8'), roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.2 }),
    cocoaDust: phys({ color: C('#3d2216'), roughness: 1, sheen: 1, sheenColor: C('#9a6a4c'), sheenRoughness: 0.6 }),
    gold: new THREE.MeshStandardMaterial({ color: C('#e2b866'), metalness: 1, roughness: 0.22, side: THREE.DoubleSide }),
    pistachio: phys({ color: C('#86a24f'), roughness: 0.65, sheen: 0.4, sheenColor: C('#c7d79a') }),
    pistachioCream: phys({ color: C('#9cb764'), roughness: 0.45 }),
    kunafa: phys({ color: C('#d79a43'), roughness: 0.5 }),
    hazelnut: phys({ color: C('#8b542c'), roughness: 0.5, clearcoat: 0.3 }),
    almond: phys({ color: C('#b57b47'), roughness: 0.6 }),
    bean: phys({ color: C('#5d2e1d'), roughness: 0.55 }),
    strawberry: phys({ color: C('#c01f2c'), roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
    seed: phys({ color: C('#e6c35a'), roughness: 0.4 }),
    leaf: phys({ color: C('#3d7a2c'), roughness: 0.55, side: THREE.DoubleSide }),
    date: phys({ color: C('#4a200f'), roughness: 0.35 }),
    salt: phys({ color: C('#ffffff'), roughness: 0.15, transmission: 0.2, thickness: 0.1 }),
    cranberry: phys({ color: C('#8f1c2c'), roughness: 0.35, clearcoat: 0.6 }),
    rose: phys({ color: C('#d98a9a'), roughness: 0.6, side: THREE.DoubleSide }),
    caramel: phys({ color: C('#b66f2e'), roughness: 0.2, clearcoat: 1 }),
    fudge: phys({ color: C('#7a4528'), roughness: 0.42, clearcoat: 0.25 }),
    plinth: phys({ color: C('#21130c'), roughness: 0.6 }),
    cream: phys({ color: C('#efe3cf'), roughness: 0.6 }),
    noirPaper: phys({ color: C('#1b110c'), roughness: 0.7 }),
  };
  for (const [k, m] of Object.entries(M)) m.name = k;
  // brownie / cookie get a noisy bump map for a baked crumb look
  const bump = noiseTexture(256, 7);
  M.brownie = phys({ color: C('#3a1d10'), roughness: 0.85, bumpMap: bump, bumpScale: 2.5 });
  M.brownieTop = phys({ color: C('#2c140a'), roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  M.cookie = phys({ color: C('#b27a44'), roughness: 0.85, bumpMap: bump, bumpScale: 3 });
  M.brownie.name = 'brownie'; M.brownieTop.name = 'brownieTop'; M.cookie.name = 'cookie';
  return M;
}

export function noiseTexture(size = 256, seed = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'); const img = x.createImageData(size, size); const r = rng(seed);
  for (let i = 0; i < size * size; i++) {
    const px = i % size, py = (i / size) | 0;
    const v = 128 + 70 * fbm(px / 18, py / 18, seed, 4) + 40 * (r() - 0.5);
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/** soft radial texture (for contact shadows / glows) */
export function radialTexture(inner = 'rgba(0,0,0,0.75)', outer = 'rgba(0,0,0,0)', size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'); const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createRenderer(canvas, { alpha = false, preserve = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance', preserveDrawingBuffer: preserve });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  return renderer;
}
