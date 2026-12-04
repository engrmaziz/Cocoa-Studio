import * as THREE from 'three';
import { barGeometry } from './products3d.js';
import { blob, rng, radialTexture } from './core.js';

// GLSL noise shared by liquid shaders
export const GLSL_NOISE = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec2 mod289(vec2 x){return x-floor(x*(1./289.))*289.;}
vec3 permute(vec3 x){return mod289(((x*34.)+1.)*x);}
float snoise(vec2 v){const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);
vec2 i=floor(v+dot(v,C.yy));vec2 x0=v-i+dot(i,C.xx);vec2 i1=(x0.x>x0.y)?vec2(1.,0.):vec2(0.,1.);
vec4 x12=x0.xyxy+C.xxzz;x12.xy-=i1;i=mod289(i);vec3 p=permute(permute(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));
vec3 m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.);m=m*m;m=m*m;
vec3 x=2.*fract(p*C.www)-1.;vec3 h=abs(x)-.5;vec3 ox=floor(x+.5);vec3 a0=x-ox;
m*=1.79284291400159-.85373472095314*(a0*a0+h*h);vec3 g;g.x=a0.x*x0.x+h.x*x0.y;g.yz=a0.yz*x12.xz+h.yz*x12.yw;return 130.*dot(m,g);}
`;

const RIPPLES = 8;
/** Molten chocolate pool: physical material + vertex displacement with analytic-ish normals */
function makePool(segments) {
  const uniforms = {
    uTime: { value: 0 }, uMouse: { value: new THREE.Vector3(0, 0, 0) },
    uRip: { value: Array.from({ length: RIPPLES }, () => new THREE.Vector4(0, 0, -100, 0)) },
    uPour: { value: new THREE.Vector3(-1.5, -2.2, 0) }, // x,z,amount
    uCalm: { value: 1 },
  };
  const mat = new THREE.MeshPhysicalMaterial({ color: '#2c130a', roughness: 0.16, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.6 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      uniform float uTime; uniform vec3 uMouse; uniform vec4 uRip[${RIPPLES}]; uniform vec3 uPour; uniform float uCalm;
      ${GLSL_NOISE}
      float H(vec2 p){
        float h = 0.0;
        h += snoise(p*0.16 + vec2(uTime*0.05, -uTime*0.04))*0.16;
        h += snoise(p*0.55 + vec2(-uTime*0.12, uTime*0.09))*0.05*uCalm;
        // mouse: soft bulge + ring
        float dm = distance(p, uMouse.xy);
        h += uMouse.z * (0.12*exp(-dm*dm*1.6) - 0.04*sin(dm*5.0 - uTime*5.0)*exp(-dm*0.9));
        for(int i=0;i<${RIPPLES};i++){
          vec4 r = uRip[i]; float age = uTime - r.z; if(age < 0.0 || age > 6.0) continue;
          float d = distance(p, r.xy); float front = age*2.2;
          float env = exp(-abs(d-front)*1.6) * exp(-age*0.7) * r.w;
          h += sin((d-front)*7.0) * env * 0.11;
        }
        float dp = distance(p, uPour.xy);
        h += uPour.z*(0.05*sin(dp*7.0 - uTime*7.0)*exp(-dp*0.55) + 0.12*exp(-dp*dp*6.0));
        return h;
      }`)
      .replace('#include <beginnormal_vertex>', `
        vec2 pp = (modelMatrix*vec4(position,1.0)).xz;
        float e = 0.06; float h0 = H(pp);
        float hx = H(pp+vec2(e,0.)); float hz = H(pp+vec2(0.,e));
        vec3 objectNormal = normalize(vec3(-(hx-h0)/e, 1.0, -(hz-h0)/e));
        #ifdef USE_TANGENT
        vec3 objectTangent = vec3(1.,0.,0.);
        #endif`)
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x, h0, position.z);');
  };
  const geo = new THREE.PlaneGeometry(36, 36, segments, segments); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false;
  return { mesh: m, uniforms };
}

/** Falling ribbon of chocolate */
function makePour() {
  const uniforms = { uTime: { value: 0 }, uLen: { value: 0 } };
  const geo = new THREE.CylinderGeometry(0.17, 0.17, 1, 28, 160, true); geo.translate(0, -0.5, 0); // top at 0, down to -1
  const mat = new THREE.MeshPhysicalMaterial({ color: '#6a3519', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.7 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      uniform float uTime; uniform float uLen; ${GLSL_NOISE}`)
      .replace('#include <begin_vertex>', `
        float yy = position.y * uLen; // 0 .. -uLen
        float k = -yy;
        float wob = snoise(vec2(k*0.35 - uTime*1.6, 3.0));
        float wob2 = snoise(vec2(k*0.35 - uTime*1.6, 9.0));
        float rad = (0.55 + 0.45*smoothstep(0.0, 2.5, uLen - k + 0.4)) * (1.0 + 0.25*snoise(vec2(k*1.4 - uTime*4.0, 1.0)));
        rad *= mix(1.6, 1.0, smoothstep(0.0, 1.2, k)); // wider at the lip
        vec3 transformed = vec3(position.x*rad + wob*0.12*k*0.2, yy, position.z*rad + wob2*0.12*k*0.2);`);
  };
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false;
  return { mesh: m, uniforms };
}

function makeDust(count) {
  const g = new THREE.BufferGeometry(); const r = rng(7);
  const p = new Float32Array(count * 3), s = new Float32Array(count);
  for (let i = 0; i < count; i++) { p[i * 3] = (r() - 0.5) * 14; p[i * 3 + 1] = r() * 6; p[i * 3 + 2] = (r() - 0.5) * 10 - 1; s[i] = r(); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 1));
  const uniforms = { uTime: { value: 0 }, uPx: { value: 1 }, uOpacity: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float seed; uniform float uTime; uniform float uPx; varying float vA;
      void main(){ vec3 p = position; p.y = mod(p.y + uTime*(0.05+seed*0.08), 6.0);
        p.x += sin(uTime*0.3 + seed*30.0)*0.3; p.z += cos(uTime*0.25 + seed*20.0)*0.3;
        vec4 mv = modelViewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*mv;
        gl_PointSize = (2.0 + seed*5.0) * uPx * (6.0 / -mv.z);
        vA = (0.35 + 0.65*seed) * smoothstep(0.0, 0.8, p.y) * (0.6+0.4*sin(uTime*2.0+seed*40.0)); }`,
    fragmentShader: `uniform float uOpacity; varying float vA; void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.0,d); gl_FragColor = vec4(1.0,0.78,0.42, a*vA*uOpacity); }` });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false;
  return { mesh: pts, uniforms };
}

/**
 * Hero world. All animation is a pure function of (time, state) so the same
 * scene can be driven by scroll on the site and by a timeline in the video.
 */
export function createHero(M, env, { quality = 'high' } = {}) {
  const scene = new THREE.Scene();
  scene.environment = env; scene.environmentIntensity = 1.0;
  const BG = new THREE.Color('#0f0805');
  scene.background = BG; scene.fog = new THREE.Fog(BG, 9, 24);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 60);

  scene.add(new THREE.AmbientLight('#ffffff', 0.05));
  const key = new THREE.DirectionalLight('#ffe0bd', 2.4); key.position.set(4, 7, 5); scene.add(key);
  const rim = new THREE.DirectionalLight('#ff9e4a', 4.0); rim.position.set(-5, 3, -6); scene.add(rim);
  const top = new THREE.PointLight('#ffd7a0', 10, 12, 2); top.position.set(0, 5, 1); scene.add(top);

  // warm halo behind everything
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(30, 18), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(201,140,70,0.55)', 'rgba(0,0,0,0)'), transparent: true, depthWrite: false, fog: false }));
  halo.position.set(0, 3, -14); scene.add(halo);

  const pool = makePool(quality === 'high' ? 260 : 150); scene.add(pool.mesh);
  const pour = makePour(); pour.mesh.position.set(-1.5, 7, -2.2); scene.add(pour.mesh);
  const dust = makeDust(quality === 'high' ? 500 : 220); scene.add(dust.mesh);

  // ── signature bar: two halves that break apart ──
  const bar = new THREE.Group(); scene.add(bar);
  const opts = { cols: 4, rows: 8, pw: 0.42, base: 0.1, ph: 0.12 };
  const halfA = new THREE.Mesh(barGeometry({ ...opts, from: 0, to: 4 }), M.darkGloss);
  const halfB = new THREE.Mesh(barGeometry({ ...opts, from: 4, to: 8 }), M.darkGloss);
  const pivA = new THREE.Group(), pivB = new THREE.Group();
  pivA.add(halfA); pivB.add(halfB); bar.add(pivA, pivB);
  // inner ganache layer visible at the break
  const { W } = halfA.geometry.userData;
  // crumbs
  const crumbs = []; const cr = rng(3);
  for (let i = 0; i < 26; i++) {
    const c = new THREE.Mesh(blob(0.035 + cr() * 0.05, { detail: 1, amp: 0.25, seed: i }), M.darkGloss);
    c.userData = { x: (cr() - 0.5) * W, v: new THREE.Vector3((cr() - 0.5) * 1.6, 0.6 + cr() * 1.5, (cr() - 0.5) * 1.6), spin: new THREE.Vector3(cr() * 8, cr() * 8, cr() * 8) };
    c.visible = false; bar.add(c); crumbs.push(c);
  }
  // floating garnish orbiting the bar
  const garnish = new THREE.Group(); scene.add(garnish);
  const gr = rng(11);
  const kinds = [
    () => new THREE.Mesh(blob(0.11, { detail: 3, amp: 0.05, seed: 1, scale: [1, 1.12, 1] }), M.hazelnut),
    () => new THREE.Mesh(blob(0.12, { detail: 3, amp: 0.05, seed: 2, scale: [0.75, 0.55, 1.35] }), M.bean),
    () => new THREE.Mesh(blob(0.08, { detail: 3, amp: 0.06, seed: 3, scale: [0.8, 0.7, 1.5] }), M.pistachio),
    () => new THREE.Mesh(blob(0.17, { detail: 4, amp: 0.04, seed: 4 }), M.cocoaDust),
    () => new THREE.Mesh(blob(0.09, { detail: 3, amp: 0.04, seed: 5, scale: [0.85, 0.45, 1.6] }), M.almond),
  ];
  for (let i = 0; i < 14; i++) {
    const m = kinds[i % kinds.length](); m.userData = { a: gr() * 6.28, r: 2.0 + gr() * 2.4, y: 0.6 + gr() * 2.4, s: 0.15 + gr() * 0.25, ph: gr() * 6.28 };
    garnish.add(m);
  }
  // gold leaf flakes
  const flake = new THREE.Shape(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, rr = 0.06 + gr() * 0.05; i ? flake.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : flake.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  const flakes = new THREE.InstancedMesh(new THREE.ShapeGeometry(flake), M.gold, 24); scene.add(flakes);
  const fl = Array.from({ length: 24 }, () => ({ x: (gr() - 0.5) * 7, y: 0.5 + gr() * 3.5, z: (gr() - 0.5) * 5 - 0.5, s: gr() }));

  // ── state, driven by scroll or by the video timeline ──
  const state = {
    camPos: new THREE.Vector3(0, 1.9, 6.4), camTarget: new THREE.Vector3(0, 1.1, 0),
    split: 0, pour: 0, barY: 1.55, barX: 1.25, barSpin: 0, zoom: 1, barLayoutX: 1, yShift: 0, dust: 1, garnish: 1, fov: 36,
    mouse: new THREE.Vector2(0, 0), mouseWorld: new THREE.Vector3(0, 0, 0), mouseActive: 0,
  };
  let ripIdx = 0;
  function ripple(x, z, t, amp = 1) { pool.uniforms.uRip.value[ripIdx].set(x, z, t, amp); ripIdx = (ripIdx + 1) % RIPPLES; }

  const look = new THREE.Vector3();
  const tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
  function update(t) {
    pool.uniforms.uTime.value = t; pour.uniforms.uTime.value = t; dust.uniforms.uTime.value = t;
    pool.uniforms.uMouse.value.set(state.mouseWorld.x, state.mouseWorld.z, state.mouseActive);
    pool.uniforms.uPour.value.z = state.pour;
    pour.uniforms.uLen.value = state.pour * 7.2;
    pour.mesh.visible = state.pour > 0.001;
    dust.uniforms.uOpacity.value = state.dust;

    // bar float + break
    const s = state.split;
    bar.position.set(state.barX * state.barLayoutX, state.barY + Math.sin(t * 0.9) * 0.06, 0);
    bar.rotation.set(1.0 - state.mouse.y * 0.15 - s * 0.2, -0.45 + state.barSpin + Math.sin(t * 0.35) * 0.18 + state.mouse.x * 0.3, 0.1 + Math.sin(t * 0.5) * 0.03);
    const ease = s * s * (3 - 2 * s);
    pivA.position.set(-ease * 0.1, ease * 0.15, -ease * 0.38); pivA.rotation.set(-ease * 0.5, ease * 0.25, ease * 0.12);
    pivB.position.set(0, -ease * 0.05, ease * 0.3); pivB.rotation.set(ease * 0.45, -ease * 0.2, -ease * 0.1);
    for (const c of crumbs) {
      const k = Math.max(0, s - 0.02) * 1.6; c.visible = k > 0 && k < 1.5;
      if (!c.visible) continue;
      const { x, v, spin } = c.userData;
      c.position.set(x + v.x * k, v.y * k - 2.2 * k * k, v.z * k * 0.6);
      c.rotation.set(spin.x * k, spin.y * k, spin.z * k);
    }
    garnish.children.forEach((m) => {
      const u = m.userData; const a = u.a + t * u.s;
      m.position.set(Math.cos(a) * u.r, u.y + Math.sin(t * 0.8 + u.ph) * 0.25, Math.sin(a) * u.r - 0.5);
      m.rotation.set(t * 0.4 + u.ph, t * 0.3, 0); m.scale.setScalar(state.garnish);
    });
    fl.forEach((f, i) => {
      pos.set(f.x + Math.sin(t * 0.2 + i) * 0.4, f.y + Math.sin(t * 0.5 + i * 2) * 0.3, f.z);
      e.set(t * (0.3 + f.s) + i, t * 0.5 + i, t * 0.2); q.setFromEuler(e); sc.setScalar((0.6 + f.s) * state.garnish);
      flakes.setMatrixAt(i, tmp.compose(pos, q, sc));
    });
    flakes.instanceMatrix.needsUpdate = true;

    camera.position.copy(state.camPos).sub(state.camTarget).multiplyScalar(state.zoom).add(state.camTarget);
    camera.position.x += state.mouse.x * 0.25; camera.position.y += state.mouse.y * 0.12 - state.yShift;
    look.copy(state.camTarget); look.y -= state.yShift; camera.lookAt(look);
    if (camera.fov !== state.fov) { camera.fov = state.fov; camera.updateProjectionMatrix(); }
  }

  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  function pointerToPool(nx, ny) { ray.setFromCamera({ x: nx, y: ny }, camera); return ray.ray.intersectPlane(plane, hit) ? hit.clone() : null; }

  return { scene, camera, state, update, ripple, pointerToPool, setAspect(a) { camera.aspect = a; camera.updateProjectionMatrix(); state.zoom = a < 0.75 ? 1.7 : a < 1.1 ? 1.3 : 1; state.barLayoutX = a < 0.75 ? 0 : a < 1.1 ? 0.5 : 1; state.yShift = a < 0.75 ? 1.1 : a < 1.1 ? 0.6 : 0; }, setPx(px) { dust.uniforms.uPx.value = px; } };
}
