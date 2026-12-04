import * as THREE from 'three';
import { buildProduct, makePlinth } from './products3d.js';
import { radialTexture } from './core.js';

let glowTex;
/** A self-contained product "photo stage": plinth, lights, warm glow, turntable */
export function createProductStage(product, M, env) {
  const scene = new THREE.Scene();
  scene.environment = env;
  scene.environmentIntensity = 0.85;
  const camera = new THREE.PerspectiveCamera(28, 4 / 5, 0.1, 50);
  camera.position.set(0, 3.5, 6.6);
  const target = new THREE.Vector3(0, 0.55, 0);
  camera.lookAt(target);

  glowTex ??= radialTexture('rgba(255,190,120,0.55)', 'rgba(255,190,120,0)');
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.45 }));
  glow.position.set(0, 1.4, -3.5); scene.add(glow);

  const key = new THREE.DirectionalLight('#ffe2c0', 2.2); key.position.set(3, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight('#ffb064', 3.2); rim.position.set(-3.5, 2.5, -4); scene.add(rim);
  const fill = new THREE.DirectionalLight('#d8c8ff', 0.35); fill.position.set(-4, 1, 3); scene.add(fill);
  scene.add(new THREE.AmbientLight('#ffffff', 0.08));

  scene.add(makePlinth(M));
  const turntable = new THREE.Group(); scene.add(turntable);
  const item = buildProduct(product.model, M);
  turntable.add(item);

  const s = { spin: 0, vel: 0, hover: 0, tiltX: 0, tiltY: 0, lift: 0, drag: 0 };
  function update(t, dt, { hover = 0, px = 0, py = 0, still = false } = {}) {
    s.hover += (hover - s.hover) * Math.min(1, dt * 6);
    s.tiltX += (py * 0.18 * s.hover - s.tiltX) * Math.min(1, dt * 5);
    s.tiltY += (px * 0.5 * s.hover - s.tiltY) * Math.min(1, dt * 5);
    s.vel *= Math.pow(0.04, dt);
    if (!still) s.spin += dt * (0.22 + s.hover * 0.5) + s.vel * dt;
    turntable.rotation.y = s.spin + s.tiltY;
    turntable.rotation.x = s.tiltX;
    item.position.y = s.hover * 0.12 + (still ? 0 : Math.sin(t * 1.3) * 0.02);
    glow.material.opacity = 0.4 + s.hover * 0.35;
  }
  return { scene, camera, update, state: s, turntable, target, setAspect(a) { camera.aspect = a; camera.updateProjectionMatrix(); } };
}
