import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { blob, rng, radialTexture } from './core.js';

/** The Signature Gift Box: lid lifts away to reveal a 3×3 assortment. */
export function createGift(M, env) {
  const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = 0.9;
  const BG = new THREE.Color('#130a06'); scene.background = BG;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  scene.add(new THREE.AmbientLight('#fff', 0.06));
  const key = new THREE.DirectionalLight('#ffe2c2', 2.4); key.position.set(3, 6, 4); scene.add(key);
  const rim = new THREE.DirectionalLight('#ff9c4c', 3.5); rim.position.set(-4, 3, -5); scene.add(rim);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(210,150,80,0.5)', 'rgba(0,0,0,0)'), transparent: true, depthWrite: false }));
  glow.position.set(0, 1.5, -7); scene.add(glow);
  scene.fog = new THREE.Fog(BG, 8, 16);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshPhysicalMaterial({ color: '#1a0e08', roughness: 0.35, clearcoat: 0.6 }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(0,0,0,0.9)', 'rgba(0,0,0,0)'), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.005; scene.add(shadow);

  const box = new THREE.Group(); scene.add(box);
  const S = 2.2, Hh = 0.42, t = 0.06;
  const paper = new THREE.MeshPhysicalMaterial({ color: '#1b110c', roughness: 0.65, sheen: 0.4, sheenColor: new THREE.Color('#5a3a28') });
  const inner = new THREE.MeshPhysicalMaterial({ color: '#efe3cf', roughness: 0.8 });
  const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); box.add(o); return o; };
  add(new RoundedBoxGeometry(S, t, S, 2, 0.02), paper, 0, t / 2, 0);
  for (const s of [-1, 1]) { add(new RoundedBoxGeometry(S, Hh, t, 2, 0.02), paper, 0, Hh / 2, s * (S / 2 - t / 2)); add(new RoundedBoxGeometry(t, Hh, S, 2, 0.02), paper, s * (S / 2 - t / 2), Hh / 2, 0); }
  add(new THREE.BoxGeometry(S - 2 * t, 0.02, S - 2 * t), inner, 0, t + 0.01, 0);
  // gold dividers
  const cell = (S - 2 * t) / 3;
  const goldPaper = new THREE.MeshPhysicalMaterial({ color: '#c9a45c', metalness: 0.35, roughness: 0.4, sheen: 0.5, sheenColor: new THREE.Color('#ffe3a6') });
  for (const k of [-0.5, 0.5]) { add(new THREE.BoxGeometry(S - 2 * t, 0.16, 0.012), goldPaper, 0, 0.14, k * cell); add(new THREE.BoxGeometry(0.012, 0.16, S - 2 * t), goldPaper, k * cell, 0.14, 0); }
  // gold edge trim
  for (const sg of [-1, 1]) { add(new THREE.BoxGeometry(S + 0.006, 0.018, 0.02), goldPaper, 0, Hh - 0.03, sg * (S / 2 - 0.007)); add(new THREE.BoxGeometry(0.02, 0.018, S + 0.006), goldPaper, sg * (S / 2 - 0.007), Hh - 0.03, 0); }

  // assortment
  const r = rng(5);
  const paintMat = (a, b, seed) => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); const rr = rng(seed);
    x.fillStyle = a; x.fillRect(0, 0, 256, 128);
    for (let k = 0; k < 5; k++) { const g = x.createRadialGradient(rr() * 256, rr() * 70, 0, rr() * 256, rr() * 70, 20 + rr() * 50); g.addColorStop(0, b); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 128); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshPhysicalMaterial({ map: tx, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
  };
  const dome = new THREE.SphereGeometry(0.22, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2);
  const kinds = [
    () => { const m = new THREE.Mesh(blob(0.22, { detail: 4, amp: 0.035, freq: 3, seed: r() * 9 }), M.cocoaDust); m.position.y = 0.22; return m; },
    () => { const m = new THREE.Mesh(dome, paintMat('#a8344a', '#f2c1c8', 1)); m.position.y = 0.08; return m; },
    () => { const m = new THREE.Mesh(blob(0.22, { detail: 4, amp: 0.02, freq: 3, seed: 3 }), M.darkGloss); m.position.y = 0.22; return m; },
    () => { const m = new THREE.Mesh(dome, paintMat('#86a24f', '#e8efcf', 2)); m.position.y = 0.08; return m; },
    () => { const g = new THREE.Group(); const m = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.26, 0.34, 3, 0.05), M.fudge); m.position.y = 0.17; g.add(m); return g; },
    () => { const m = new THREE.Mesh(dome, paintMat('#c9a45c', '#fff1cf', 3)); m.position.y = 0.08; return m; },
    () => { const m = new THREE.Mesh(blob(0.22, { detail: 4, amp: 0.035, freq: 3, seed: 7 }), M.milk); m.position.y = 0.22; return m; },
    () => { const m = new THREE.Mesh(dome, paintMat('#2b150c', '#c9a45c', 4)); m.position.y = 0.08; return m; },
    () => { const m = new THREE.Mesh(dome, paintMat('#d9822b', '#ffd59a', 5)); m.position.y = 0.08; return m; },
  ];
  kinds.forEach((k, i) => { const o = k(); const g = new THREE.Group(); g.add(o); g.scale.setScalar(1.1); g.position.set(((i % 3) - 1) * cell, t, (Math.floor(i / 3) - 1) * cell); g.rotation.y = r() * 6; box.add(g); });

  // lid with ribbon
  const lid = new THREE.Group(); scene.add(lid);
  const lidBox = new THREE.Mesh(new RoundedBoxGeometry(S + 0.08, 0.22, S + 0.08, 3, 0.03), paper); lid.add(lidBox);
  const rib = new THREE.MeshPhysicalMaterial({ color: '#c9a45c', roughness: 0.35, metalness: 0.6, sheen: 1, sheenColor: new THREE.Color('#ffe3a6') });
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(S + 0.1, 0.235, 0.22), rib); lid.add(r1);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.235, S + 0.1), rib); lid.add(r2);
  for (const s of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 12, 40), rib); loop.scale.set(1, 0.55, 1);
    loop.position.set(s * 0.25, 0.2, 0); loop.rotation.set(0, 0, s * 0.35); lid.add(loop);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 12), rib); knot.scale.set(1, 0.7, 1); knot.position.y = 0.16; lid.add(knot);
  // lid label
  const lc = document.createElement('canvas'); lc.width = 512; lc.height = 512; const lx = lc.getContext('2d');
  lx.clearRect(0, 0, 512, 512);
  lx.fillStyle = '#c9a45c'; lx.textAlign = 'center'; lx.font = 'italic 300 64px Fraunces, serif'; lx.fillText('Cocoa', 256, 240); lx.fillText('Studio', 256, 310);
  lx.font = '600 20px Manrope, sans-serif'; lx.letterSpacing = '8px'; lx.fillText('BY ESHA', 256, 370);
  const labelTex = new THREE.CanvasTexture(lc); labelTex.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), new THREE.MeshPhysicalMaterial({ map: labelTex, transparent: true, roughness: 0.6 }));
  label.rotation.x = -Math.PI / 2; label.position.set(0.63, 0.113, 0.63); lid.add(label);

  const state = { open: 0, orbit: 0, camDist: 6.4, camY: 4.4, mouse: new THREE.Vector2(), zoom: 1 };
  function update(time) {
    const o = state.open, e = o * o * (3 - 2 * o);
    lid.position.set(0, Hh + 0.11 + e * 1.15, -e * 1.75);
    lid.rotation.set(-e * 1.2, 0, 0);
    box.rotation.y = 0.35 + state.orbit * 0.6 + Math.sin(time * 0.3) * 0.04;
    lid.rotation.y += box.rotation.y; lid.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), box.rotation.y);
    const a = state.mouse.x * 0.2;
    const d = state.camDist * state.zoom * (1 - e * 0.1);
    camera.position.set(Math.sin(a) * d, (state.camY + e * 1.4) * state.zoom + state.mouse.y * 0.3, Math.cos(a) * d);
    camera.lookAt(0, 0.3 + e * 0.1, -e * 0.45);
  }
  return { scene, camera, state, update, setAspect(a) { camera.aspect = a; camera.fov = 30; state.zoom = a < 0.9 ? 1 + (0.9 - a) * 1.8 : 1; camera.updateProjectionMatrix(); } };
}
