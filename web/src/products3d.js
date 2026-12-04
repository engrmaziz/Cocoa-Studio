import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { blob, displace, rng, mergeGeometries, radialTexture, fbm } from './core.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mesh = (g, m) => { const o = new THREE.Mesh(g, m); return o; };

// ── chocolate bar geometry: tapered pieces on a base slab ────
function pieceGeo(pw, ph, pd, r) {
  const g = new RoundedBoxGeometry(pw, ph, pd, 3, r);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y > 0) { p.setX(i, p.getX(i) * 0.84); p.setZ(i, p.getZ(i) * 0.84); }
  }
  g.computeVertexNormals();
  return g;
}
export function barGeometry({ cols = 3, rows = 6, from = 0, to = rows, pw = 0.44, gap = 0.04, base = 0.09, ph = 0.11 } = {}) {
  const W = cols * pw + (cols + 1) * gap, D = rows * pw + (rows + 1) * gap;
  const z0 = -D / 2;
  const zA = z0 + from * (pw + gap) + (from === 0 ? 0 : gap / 2);
  const zB = z0 + to * (pw + gap) + (to === rows ? gap : gap / 2);
  const parts = [];
  const slab = new RoundedBoxGeometry(W, base, zB - zA, 2, 0.025); slab.translate(0, base / 2, (zA + zB) / 2);
  parts.push(slab);
  const pg = pieceGeo(pw, ph, pw, 0.03);
  for (let r = from; r < to; r++) for (let c = 0; c < cols; c++) {
    const g = pg.clone();
    g.translate(-W / 2 + gap + pw / 2 + c * (pw + gap), base + ph / 2 - 0.012, z0 + gap + pw / 2 + r * (pw + gap));
    parts.push(g);
  }
  const out = mergeGeometries(parts.map((g) => { g = g.index ? g.toNonIndexed() : g; return g; }));
  out.userData = { W, D, H: base + ph, zA, zB };
  return out;
}

// ── canvas label for paper sleeves ───────────────────────────
function labelTexture({ bg, ink, gold, title, sub }) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 640; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = gold; x.lineWidth = 4; x.strokeRect(36, 36, c.width - 72, c.height - 72);
  x.lineWidth = 1.5; x.strokeRect(52, 52, c.width - 104, c.height - 104);
  x.textAlign = 'center'; x.fillStyle = gold;
  x.font = '600 28px Manrope, sans-serif'; x.letterSpacing = '10px';
  x.fillText('COCOA STUDIO', 512, 150);
  x.letterSpacing = '0px'; x.fillStyle = ink;
  x.font = 'italic 300 150px Fraunces, serif'; x.fillText(title, 512, 350);
  if (sub) { x.font = '400 46px Fraunces, serif'; x.fillStyle = ink; x.fillText(sub, 512, 430); }
  x.fillStyle = gold; x.font = '600 24px Manrope, sans-serif'; x.letterSpacing = '8px';
  x.fillText('BY ESHA', 512, 520);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function sleeve(W, H, depth, opts, M) {
  const paper = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(opts.bg), roughness: 0.75, sheen: 0.3 });
  const top = new THREE.MeshPhysicalMaterial({ map: labelTexture(opts), roughness: 0.6, clearcoat: 0.2 });
  const edge = M.gold;
  const g = new THREE.BoxGeometry(W + 0.05, H + 0.05, depth);
  const m = new THREE.Mesh(g, [paper, paper, top, paper, paper, paper]);
  m.position.y = (H + 0.05) / 2 - 0.02;
  const grp = new THREE.Group(); grp.add(m);
  for (const s of [-1, 1]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(W + 0.056, H + 0.056, 0.018), edge);
    band.position.set(0, m.position.y, s * (depth / 2 - 0.03)); grp.add(band);
  }
  return grp;
}

// ── garnish helpers ──────────────────────────────────────────
function scatter(group, geoFactory, mat, count, placer, seed = 1) {
  const r = rng(seed);
  const geo = geoFactory(r);
  const im = new THREE.InstancedMesh(geo, mat, count);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = V();
  for (let i = 0; i < count; i++) {
    const [p, sc] = placer(r, i);
    e.set(r() * 6.3, r() * 6.3, r() * 6.3); q.setFromEuler(e);
    s.setScalar(sc ?? 1);
    m4.compose(p, q, s); im.setMatrixAt(i, m4);
  }
  group.add(im); return im;
}
const hazelnutGeo = (seed) => blob(0.1, { detail: 3, amp: 0.05, seed, scale: [1, 1.12, 1] });
const beanGeo = (seed) => blob(0.1, { detail: 3, amp: 0.05, seed, scale: [0.75, 0.55, 1.35] });
const pistachioGeo = (seed) => blob(0.07, { detail: 3, amp: 0.06, seed, scale: [0.8, 0.7, 1.5] });
const almondGeo = (seed) => blob(0.09, { detail: 3, amp: 0.04, seed, scale: [0.85, 0.45, 1.6] });
function flakeGeo(r, size = 0.06) {
  const sh = new THREE.Shape(); const n = 6 + ((r() * 4) | 0);
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, rr = size * (0.5 + r() * 0.7); i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  return new THREE.ShapeGeometry(sh);
}

// ═════════════════════ PRODUCT BUILDERS ═════════════════════
function plainBar(M, mat, label, opts = {}) {
  const g = new THREE.Group();
  const geo = barGeometry(opts);
  const bar = mesh(geo, mat); g.add(bar);
  const { W, H } = geo.userData;
  if (label) { const s = sleeve(W, H, 0.9, label, M); s.position.z = 0.2; g.add(s); }
  return { g, geo };
}

const B = {
  milkBar(M) {
    const root = new THREE.Group();
    const { g } = plainBar(M, M.milk, { bg: '#efe3cf', ink: '#3a2318', gold: '#a9823e', title: 'Milk', sub: 'Classic' });
    g.rotation.set(-0.08, 0.55, 0); g.position.set(-0.1, 0, -0.15); root.add(g);
    // a few broken pieces in front
    const bits = barGeometry({ cols: 2, rows: 6, from: 0, to: 1 });
    const p1 = mesh(bits, M.milk); p1.position.set(0.9, 0.0, 0.75); p1.rotation.set(0, 0.2, 0); root.add(p1);
    const p2 = mesh(barGeometry({ cols: 1, rows: 6, from: 0, to: 1 }), M.milk); p2.position.set(-0.75, 0, 0.95); p2.rotation.set(0.0, -0.5, 0); root.add(p2);
    return root;
  },
  darkBar(M) {
    const root = new THREE.Group();
    const { g } = plainBar(M, M.dark, { bg: '#1b110c', ink: '#f4ebdd', gold: '#c9a45c', title: 'Dark', sub: 'Bittersweet' });
    g.rotation.set(-0.06, -0.5, 0); root.add(g);
    const g2 = plainBar(M, M.dark, null, { cols: 3, rows: 6, from: 0, to: 2 }).g; g2.position.set(0.95, 0, 0.55); g2.rotation.y = 0.9; root.add(g2);
    scatter(root, (r) => beanGeo(3), M.bean, 7, (r) => [V(-1.1 + r() * 1.2, 0.06, 0.6 + r() * 0.6), 1.2], 4);
    return root;
  },
  dubaiBar(M) {
    const root = new THREE.Group();
    const mk = (from, to, breakSide) => {
      const g = new THREE.Group();
      const geo = barGeometry({ cols: 3, rows: 5, from, to, base: 0.26, ph: 0.1 });
      g.add(mesh(geo, M.milk));
      const { W, zA, zB } = geo.userData;
      const len = zB - zA;
      const fill = mesh(new THREE.BoxGeometry(W - 0.08, 0.15, len), M.pistachioCream);
      fill.position.set(0, 0.13, (zA + zB) / 2 + breakSide * 0.006); g.add(fill);
      // kunafa threads poking out of the break face
      const zEdge = breakSide > 0 ? zB : zA;
      scatter(g, () => new THREE.CylinderGeometry(0.008, 0.008, 0.22, 5), M.kunafa, 70,
        (r) => [V((r() - 0.5) * (W - 0.12), 0.07 + r() * 0.12, zEdge + breakSide * (0.02 + r() * 0.05)), 0.6 + r() * 0.6], from + 9);
      scatter(g, (r) => pistachioGeo(2), M.pistachio, 10, (r) => [V((r() - 0.5) * (W - 0.15), 0.08 + r() * 0.1, zEdge + breakSide * 0.03), 0.6], from + 3);
      return g;
    };
    const a = mk(0, 2, 1); const b = mk(2, 5, -1);
    a.position.set(0.1, 0.0, -0.45); a.rotation.set(0, 0.5, 0);
    b.position.set(-0.1, 0.32, 0.5); b.rotation.set(-0.5, 0.15, 0.0);
    root.add(a, b);
    scatter(root, (r) => pistachioGeo(5), M.pistachio, 9, (r) => [V(-0.6 + r() * 1.0, 0.05, 1.0 + r() * 0.3), 1.2], 8);
    return root;
  },
  hazelnutBar(M) {
    const root = new THREE.Group();
    const g = new THREE.Group();
    const geo = barGeometry({ cols: 3, rows: 6 });
    g.add(mesh(geo, M.milk));
    const { W, D, H } = geo.userData;
    // hazelnuts studded on the exposed pieces
    scatter(g, (r) => hazelnutGeo(1), M.hazelnut, 14, (r, i) => {
      const row = i < 7 ? r() * 1.6 : 3.6 + r() * 1.6;
      return [V((r() - 0.5) * (W - 0.15), H - 0.01, -D / 2 + 0.2 + row * 0.48 * 0.92), 0.9 + r() * 0.3];
    }, 12);
    const s = sleeve(W, H + 0.06, 0.9, { bg: '#b8794a', ink: '#1b110c', gold: '#f4ebdd', title: 'Hazelnut', sub: 'Crunch' }, M);
    s.position.z = 0.1; g.add(s);
    g.rotation.set(-0.06, 0.6, 0); root.add(g);
    scatter(root, (r) => hazelnutGeo(4), M.hazelnut, 6, (r) => [V(0.6 + r() * 0.6, 0.1, 0.3 + r() * 0.6), 1.4], 15);
    return root;
  },
  truffles(M) {
    const root = new THREE.Group();
    const geo = (s) => blob(0.36, { detail: 5, amp: 0.035, freq: 3, seed: s });
    const pos = [[-0.42, 0.36, 0.2], [0.42, 0.36, 0.2], [0, 0.36, -0.45], [0.0, 0.92, -0.08]];
    const mats = [M.cocoaDust, M.darkGloss, M.milk, M.darkGloss];
    pos.forEach((p, i) => { const m = mesh(geo(i + 1), mats[i]); m.position.set(...p); root.add(m); });
    // chopped nuts on the milk truffle
    scatter(root, () => new THREE.BoxGeometry(0.045, 0.03, 0.04), M.almond, 90, (r) => {
      const d = V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); return [d.multiplyScalar(0.37).add(V(0, 0.36, -0.45)), 0.8 + r() * 0.6];
    }, 21);
    // gold leaf on the top truffle & right truffle
    scatter(root, (r) => flakeGeo(r, 0.07), M.gold, 7, (r) => {
      const d = V((r() - 0.5) * 0.8, 1, (r() - 0.2) * 0.8).normalize(); return [d.multiplyScalar(0.375).add(V(0, 0.92, -0.08)), 1];
    }, 31);
    scatter(root, (r) => flakeGeo(r, 0.05), M.gold, 4, (r) => {
      const d = V((r() - 0.3), 0.9, (r() + 0.2)).normalize(); return [d.multiplyScalar(0.37).add(V(0.42, 0.36, 0.2)), 1];
    }, 33);
    return root;
  },
  clusters(M) {
    const root = new THREE.Group();
    const cluster = (cx, cz, seed, mat) => {
      const r = rng(seed); const g = new THREE.Group();
      for (let i = 0; i < 9; i++) {
        const b = mesh(blob(0.17 + r() * 0.08, { detail: 3, amp: 0.08, seed: seed + i }), mat);
        b.position.set((r() - 0.5) * 0.55, 0.15 + r() * 0.22, (r() - 0.5) * 0.55); g.add(b);
      }
      scatter(g, () => almondGeo(seed), M.almond, 6, (rr) => [V((rr() - 0.5) * 0.6, 0.2 + rr() * 0.28, (rr() - 0.5) * 0.6), 1], seed + 40);
      scatter(g, () => hazelnutGeo(seed), M.hazelnut, 5, (rr) => [V((rr() - 0.5) * 0.6, 0.25 + rr() * 0.25, (rr() - 0.5) * 0.6), 0.9], seed + 50);
      scatter(g, () => new THREE.BoxGeometry(0.025, 0.018, 0.025), M.salt, 30, (rr) => [V((rr() - 0.5) * 0.5, 0.48 + rr() * 0.04, (rr() - 0.5) * 0.5), 1], seed + 60);
      g.position.set(cx, 0, cz); return g;
    };
    root.add(cluster(-0.45, 0.1, 3, M.dark), cluster(0.5, -0.15, 7, M.milk), cluster(0.15, 0.7, 11, M.dark));
    return root;
  },
  strawberries(M) {
    const root = new THREE.Group();
    const prof = [[0, 0], [0.07, 0.03], [0.17, 0.12], [0.27, 0.28], [0.34, 0.46], [0.37, 0.62], [0.35, 0.76], [0.28, 0.87], [0.16, 0.93], [0.0, 0.95]];
    const curve = new THREE.SplineCurve(prof.map(([a, b]) => new THREE.Vector2(a, b)));
    const pts = curve.getPoints(40);
    const rAt = (y) => { let best = pts[0]; for (const p of pts) if (Math.abs(p.y - y) < Math.abs(best.y - y)) best = p; return best.x; };
    const berry = new THREE.LatheGeometry(pts, 48);
    const coatPts = pts.filter((p) => p.y <= 0.6).map((p) => new THREE.Vector2(p.x * 1.05 + 0.006, p.y));
    coatPts.push(new THREE.Vector2(coatPts.at(-1).x - 0.012, coatPts.at(-1).y + 0.01));
    let coat = new THREE.LatheGeometry(coatPts, 48);
    { const p = coat.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0.45) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, y + Math.sin(a * 3 + 1) * 0.05 * (y - 0.45) / 0.16); } } coat.computeVertexNormals(); }
    const one = (seed, coatMat) => {
      const g = new THREE.Group();
      g.add(mesh(berry, M.strawberry), mesh(coat, coatMat));
      scatter(g, () => new THREE.SphereGeometry(0.008, 5, 4), M.seed, 70, (r) => {
        const y = 0.66 + r() * 0.24, a = r() * 6.28, rr = rAt(y) + 0.002; return [V(Math.cos(a) * rr, y, Math.sin(a) * rr), 1];
      }, seed);
      for (let i = 0; i < 6; i++) {
        const lf = mesh(blob(0.09, { detail: 2, amp: 0.05, seed: i, scale: [0.45, 0.12, 1.6] }), M.leaf);
        const a = (i / 6) * Math.PI * 2; lf.position.set(Math.cos(a) * 0.13, 0.94, Math.sin(a) * 0.13);
        lf.rotation.set(0, -a + Math.PI / 2, 0); lf.rotateX(-0.35); g.add(lf);
      }
      const stem = mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.14, 8), M.leaf); stem.position.y = 1.0; stem.rotation.z = 0.2; g.add(stem);
      // white chocolate stripes
      const zig = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * Math.PI * 2 * 1.0, y = 0.15 + t * 0.35 + Math.sin(t * 40) * 0.03; const rr = rAt(y) * 1.06 + 0.02; zig.push(V(Math.cos(a) * rr, y, Math.sin(a) * rr)); }
      g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(zig), 200, 0.012, 6), M.white));
      return g;
    };
    const s1 = one(1, M.darkGloss); s1.rotation.set(0, 0, 1.45); s1.position.set(0.45, 0.36, 0.2);
    const s2 = one(2, M.darkGloss); s2.rotation.set(0.2, 2.2, 1.5); s2.position.set(-0.5, 0.36, 0.35);
    const s3 = one(3, M.milk); s3.position.set(0.0, 0.08, -0.4); s3.rotation.set(Math.PI, 0.5, 0.15); s3.position.y = 1.05; s3.scale.setScalar(1.05);
    root.add(s1, s2, s3);
    return root;
  },
  dates(M) {
    const root = new THREE.Group();
    const geo = (s) => blob(0.26, { detail: 4, amp: 0.05, freq: 2, seed: s, scale: [1, 0.85, 1.95] });
    [[-0.55, 0.22, 0.1, 0.25], [0.05, 0.22, -0.05, -0.1], [0.62, 0.22, 0.12, 0.2]].forEach(([x, y, z, ry], i) => {
      const d = mesh(geo(i + 4), M.darkGloss); d.position.set(x, y, z); d.rotation.y = ry; root.add(d);
      const g = new THREE.Group(); g.position.copy(d.position); g.rotation.y = ry; root.add(g);
      if (i === 1) { const al = mesh(almondGeo(1), M.almond); al.scale.setScalar(1.6); al.position.set(0, 0.22, 0); al.rotation.set(-0.2, 0, 0); g.add(al); }
      else scatter(g, () => new THREE.BoxGeometry(0.04, 0.025, 0.035), M.pistachio, 26, (r) => [V((r() - 0.5) * 0.12, 0.21 + r() * 0.015, (r() - 0.5) * 0.7), 1], 70 + i);
      if (i === 2) scatter(g, (r) => flakeGeo(r, 0.06), M.gold, 3, (r) => [V((r() - 0.5) * 0.08, 0.235, (r() - 0.5) * 0.4), 1], 80);
    });
    // drizzle
    const z = []; for (let i = 0; i <= 60; i++) { const t = i / 60; z.push(V(-1.0 + t * 2.0, 0.42 + Math.sin(t * 50) * 0.01, Math.sin(t * 26) * 0.38)); }
    root.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(z), 300, 0.01, 6), M.milk));
    return root;
  },
  brownies(M) {
    const root = new THREE.Group();
    const one = (seed) => {
      const g = new THREE.Group();
      const body = mesh(new RoundedBoxGeometry(0.85, 0.4, 0.85, 4, 0.05), M.brownie); body.position.y = 0.2; g.add(body);
      const tg = new THREE.PlaneGeometry(0.8, 0.8, 60, 60); tg.rotateX(-Math.PI / 2);
      const p = tg.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const n = Math.abs(fbm(x * 6 + seed, z * 6, seed, 4)); p.setY(i, 0.03 * (1 - Math.min(1, n * 4)) + 0.012 * fbm(x * 20, z * 20, seed)); }
      tg.computeVertexNormals();
      const top = mesh(tg, M.brownieTop); top.position.y = 0.4; g.add(top);
      scatter(g, () => new RoundedBoxGeometry(0.1, 0.07, 0.08, 2, 0.015), M.darkGloss, 5, (r) => [V((r() - 0.5) * 0.6, 0.43, (r() - 0.5) * 0.6), 0.8 + r() * 0.5], seed + 3);
      return g;
    };
    const a = one(1); a.position.set(-0.35, 0, -0.2); a.rotation.y = 0.2;
    const b = one(2); b.position.set(-0.3, 0.42, -0.2); b.rotation.y = -0.25;
    const c = one(3); c.position.set(0.55, 0, 0.45); c.rotation.y = 0.7;
    root.add(a, b, c);
    return root;
  },
  cookies(M) {
    const root = new THREE.Group();
    const jag = (r, pts) => pts.map(([x, y]) => [x * (1 + (r() - 0.5) * 0.05), y * (1 + (r() - 0.5) * 0.05)]);
    const cookieShape = (seed, half = false) => {
      const r = rng(seed); const sh = new THREE.Shape(); const R = 0.6; const pts = [];
      const n = 48, a0 = half ? 0 : 0, a1 = half ? Math.PI : Math.PI * 2;
      for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); pts.push([Math.cos(a) * R, Math.sin(a) * R]); }
      if (half) { for (let i = 1; i < 10; i++) pts.push([-R + (2 * R * i) / 10, (r() - 0.3) * 0.06]); }
      const j = jag(r, pts); sh.moveTo(...j[0]); j.slice(1).forEach((p) => sh.lineTo(...p));
      let g = new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4, curveSegments: 12 });
      g.rotateX(-Math.PI / 2);
      g = displace(g, 0.035, 5, seed);
      return g;
    };
    const chunks = (g, seed, y, half) => scatter(g, () => new RoundedBoxGeometry(0.1, 0.06, 0.09, 2, 0.015), M.darkGloss, 9, (r) => {
      const a = r() * (half ? Math.PI : 6.28), rr = 0.1 + r() * 0.42; return [V(Math.cos(a) * rr, y, -Math.sin(a) * rr), 0.8 + r() * 0.6];
    }, seed);
    const c1 = new THREE.Group(); c1.add(mesh(cookieShape(1), M.cookie)); chunks(c1, 5, 0.2, false); c1.position.set(0, 0.05, 0); root.add(c1);
    const c2 = new THREE.Group(); c2.add(mesh(cookieShape(2), M.cookie)); chunks(c2, 6, 0.2, false); c2.position.set(0.05, 0.3, -0.03); c2.rotation.y = 0.8; root.add(c2);
    // broken top cookie with a molten centre
    const h1 = new THREE.Group(); h1.add(mesh(cookieShape(3, true), M.cookie)); chunks(h1, 7, 0.2, true);
    const h2 = new THREE.Group(); h2.add(mesh(cookieShape(4, true), M.cookie)); chunks(h2, 8, 0.2, true);
    h1.position.set(0, 0.6, -0.12); h1.rotation.set(0.25, 0.3, 0);
    h2.position.set(0.1, 0.6, 0.16); h2.rotation.set(-0.3, Math.PI + 0.3, 0);
    const goo = mesh(blob(0.2, { detail: 4, amp: 0.12, seed: 9, scale: [2.2, 0.55, 0.6] }), M.darkGloss); goo.position.set(0.05, 0.72, 0.02); goo.rotation.y = 0.3;
    root.add(h1, h2, goo);
    return root;
  },
  fudge(M) {
    const root = new THREE.Group();
    const cube = () => new RoundedBoxGeometry(0.46, 0.38, 0.46, 4, 0.06);
    const spots = [[-0.5, 0.19, 0.1, 0.2], [0.02, 0.19, -0.1, -0.15], [0.52, 0.19, 0.15, 0.3], [-0.24, 0.57, 0.0, 0.5], [0.28, 0.57, -0.02, -0.2], [0.0, 0.19, 0.6, 0.6]];
    spots.forEach(([x, y, z, ry], i) => {
      const g = new THREE.Group(); g.add(mesh(cube(), i % 3 === 1 ? M.milk : M.fudge)); g.position.set(x, y, z); g.rotation.y = ry; root.add(g);
      scatter(g, () => new THREE.BoxGeometry(0.03, 0.012, 0.025), M.salt, 14, (r) => [V((r() - 0.5) * 0.36, 0.195, (r() - 0.5) * 0.36), 1], 90 + i);
    });
    return root;
  },
  bonbons(M) {
    const root = new THREE.Group();
    const paints = [['#a8344a', '#f2c1c8'], ['#86a24f', '#e8efcf'], ['#c9a45c', '#fff1cf'], ['#d9822b', '#ffd59a'], ['#efe3cf', '#a8344a'], ['#2b150c', '#c9a45c']];
    const dome = new THREE.SphereGeometry(0.28, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
    const foot = new THREE.CylinderGeometry(0.28, 0.27, 0.1, 48);
    paints.forEach(([a, b], i) => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); const r = rng(i + 3);
      x.fillStyle = a; x.fillRect(0, 0, 512, 256);
      for (let k = 0; k < 7; k++) { const g = x.createRadialGradient(r() * 512, r() * 140, 0, r() * 512, r() * 140, 30 + r() * 90); g.addColorStop(0, b); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.globalAlpha = 0.75; x.fillRect(0, 0, 512, 256); }
      x.globalAlpha = 1;
      for (let k = 0; k < 60; k++) { x.fillStyle = r() > 0.5 ? '#e2b866' : b; x.beginPath(); x.arc(r() * 512, r() * 160, 1 + r() * 3, 0, 7); x.fill(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 });
      const g = new THREE.Group(); const d = mesh(dome, mat); d.position.y = 0.1; const f = mesh(foot, mat); f.position.y = 0.05; g.add(d, f);
      const row = i < 3 ? -0.35 : 0.35, col = (i % 3) - 1;
      g.position.set(col * 0.62 + (i < 3 ? 0 : 0.1), 0, row); g.rotation.y = i; root.add(g);
    });
    return root;
  },
  pralines(M) {
    const root = new THREE.Group();
    const prof = []; for (let i = 0; i <= 24; i++) { const t = i / 24; prof.push(new THREE.Vector2(0.3 * Math.sqrt(Math.max(0, 1 - Math.pow(t, 1.6))) + 0.001, t * 0.36)); }
    const make = (mat, twist) => {
      const g = new THREE.LatheGeometry(prof, 120); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i); const a = Math.atan2(z, x); const k = 1 + 0.09 * Math.sin(a * 9 + y * twist); p.setX(i, x * k); p.setZ(i, z * k); }
      g.computeVertexNormals(); return mesh(g, mat);
    };
    const set = [[M.milk, -0.55, 0.15], [M.dark, 0.0, -0.25], [M.white, 0.55, 0.1], [M.dark, -0.25, 0.65], [M.milk, 0.35, 0.65]];
    set.forEach(([mat, x, z], i) => {
      const g = new THREE.Group(); g.add(make(mat, 14 + i * 3));
      const top = i % 2 ? mesh(hazelnutGeo(i), M.hazelnut) : mesh(flakeGeo(rng(i), 0.07), M.gold);
      top.position.y = 0.38; if (!(i % 2)) top.rotation.x = -Math.PI / 2; g.add(top);
      g.position.set(x, 0, z); g.rotation.y = i * 0.7; root.add(g);
    });
    return root;
  },
  pretzels(M) {
    const root = new THREE.Group();
    const P = [[-0.38, -0.6, 0.06], [-0.15, -0.25, 0.08], [0.05, 0.05, 0.1], [0.3, 0.35, 0.04], [0.55, 0.46, 0], [0.78, 0.25, 0], [0.82, -0.1, 0], [0.62, -0.45, 0], [0.3, -0.62, 0], [0.0, -0.64, 0],
      [-0.3, -0.62, 0], [-0.62, -0.45, 0], [-0.82, -0.1, 0], [-0.78, 0.25, 0], [-0.55, 0.46, 0], [-0.3, 0.35, 0.0], [-0.05, 0.05, -0.06], [0.15, -0.25, 0.08], [0.38, -0.6, 0.06]];
    const curve = new THREE.CatmullRomCurve3(P.map(([x, y, z]) => V(x, y, z)));
    const geo = new THREE.TubeGeometry(curve, 260, 0.085, 18);
    const one = (mat, seed) => {
      const g = new THREE.Group(); g.add(mesh(geo, mat));
      const lines = [];
      for (let i = 0; i <= 300; i++) { const t = 0.04 + (i / 300) * 0.92; const p = curve.getPoint(t), T = curve.getTangent(t); const N = V(-T.y, T.x, 0).normalize(); lines.push(p.addScaledVector(N, Math.sin(t * 140) * 0.085).add(V(0, 0, 0.07 + Math.abs(Math.cos(t * 140)) * 0.02))); }
      g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lines), 900, 0.011, 6), M.white));
      scatter(g, () => new THREE.BoxGeometry(0.035, 0.03, 0.03), M.salt, 26, (r) => { const p = curve.getPoint(r()); p.z += 0.09; return [p, 1]; }, seed);
      return g;
    };
    const a = one(M.dark, 3); a.rotation.set(-Math.PI / 2, 0, 0.2); a.position.y = 0.1; a.position.z = 0.2;
    const b = one(M.milk, 5); b.rotation.set(-0.35, -0.3, -0.15); b.position.set(0.05, 0.75, -0.35);
    root.add(a, b);
    return root;
  },
  bark(M) {
    const root = new THREE.Group();
    const shard = (seed, mat) => {
      const r = rng(seed); const sh = new THREE.Shape(); const n = 8;
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + r() * 0.4, rr = 0.45 + r() * 0.35; const x = Math.cos(a) * rr * 1.25, y = Math.sin(a) * rr * 0.8; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
      const g0 = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
      g0.rotateX(-Math.PI / 2);
      const g = new THREE.Group(); g.add(mesh(g0, mat));
      const inside = (rr) => { for (;;) { const p = V((rr() - 0.5) * 1.6, 0.085, (rr() - 0.5) * 1.1); if (Math.abs(p.x) / 0.7 + Math.abs(p.z) / 0.45 < 1) return p; } };
      scatter(g, () => pistachioGeo(seed), M.pistachio, 10, (rr) => [inside(rr), 0.9], seed + 1);
      scatter(g, () => new RoundedBoxGeometry(0.08, 0.05, 0.07, 2, 0.02), M.cranberry, 8, (rr) => [inside(rr), 1], seed + 2);
      scatter(g, () => almondGeo(seed), M.almond, 5, (rr) => [inside(rr), 0.8], seed + 3);
      scatter(g, (rr) => flakeGeo(rr, 0.07), M.rose, 8, (rr) => [inside(rr).add(V(0, 0.01, 0)), 1], seed + 4);
      scatter(g, (rr) => flakeGeo(rr, 0.04), M.gold, 6, (rr) => [inside(rr).add(V(0, 0.02, 0)), 1], seed + 5);
      return g;
    };
    const a = shard(1, M.dark); a.position.set(0, 0.04, 0.3); a.rotation.y = 0.2;
    const b = shard(2, M.milk); b.position.set(-0.3, 0.55, -0.35); b.rotation.set(1.1, 0.2, 0.15);
    const c = shard(3, M.dark); c.position.set(0.45, 0.5, -0.4); c.rotation.set(1.0, -0.5, -0.2);
    root.add(a, b, c);
    return root;
  },
};

// ── fit any product into a ~2-unit box, sitting on y = 0 ────
export function fitProduct(obj, size = 2.0) {
  const wrap = new THREE.Group(); wrap.add(obj);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj); const s = box.getSize(V()); const c = box.getCenter(V());
  const k = size / Math.max(s.x, s.y * 1.1, s.z);
  obj.scale.multiplyScalar(k);
  obj.position.sub(V(c.x, box.min.y, c.z).multiplyScalar(k));
  return wrap;
}
const FIT = { milkBar: 2.45, darkBar: 2.45, dubaiBar: 2.4, hazelnutBar: 2.45 };
export function buildProduct(model, M) { return fitProduct(B[model](M), FIT[model] || 1.95); }
export const builders = B;

// ── plinth + contact shadow shared by product stages ─────────
let shadowTex;
export function makePlinth(M) {
  const g = new THREE.Group();
  const top = mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.16, 96), M.plinth); top.position.y = -0.08; g.add(top);
  const rim = mesh(new THREE.TorusGeometry(1.302, 0.008, 8, 128), M.gold); rim.rotation.x = Math.PI / 2; rim.position.y = 0.0; g.add(rim);
  shadowTex ??= radialTexture('rgba(0,0,0,0.85)', 'rgba(0,0,0,0)');
  const sh = mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.003; g.add(sh);
  return g;
}
