// Three.js light layer: warm out-of-focus cocoa-dust motes with depth, drifting in the studio light.
// Rendered additively over the photoreal footage; pointer and scroll velocity stir them gently.
import * as THREE from 'three';
export function createMotes(canvas, { count = 420, dpr = 1.5 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, dpr)); renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50); camera.position.z = 6;
  const g = new THREE.BufferGeometry(); const P = new Float32Array(count * 3), S = new Float32Array(count), R = new Float32Array(count);
  for (let i = 0; i < count; i++) { P[i * 3] = (Math.random() - 0.5) * 12; P[i * 3 + 1] = (Math.random() - 0.5) * 8; P[i * 3 + 2] = -Math.random() * 10 + 3; S[i] = Math.random(); R[i] = Math.random(); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(S, 1)); g.setAttribute('aRand', new THREE.BufferAttribute(R, 1));
  const u = { uT: { value: 0 }, uPx: { value: renderer.getPixelRatio() }, uMouse: { value: new THREE.Vector2() }, uVel: { value: 0 }, uFade: { value: 1 }, uFocus: { value: 1.5 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aSize; attribute float aRand; uniform float uT, uPx, uVel, uFocus; uniform vec2 uMouse; varying float vA, vBlur;
      void main(){ vec3 p = position; float t = uT * (0.04 + aRand * 0.05);
        p.y = mod(p.y + t * 1.6 + uVel * aRand * 0.6 + 4.0, 8.0) - 4.0; p.x += sin(t * 6.0 + aRand * 40.0) * 0.25 + uMouse.x * (p.z + 7.0) * 0.06; p.y += uMouse.y * (p.z + 7.0) * 0.04;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; float d = -mv.z;
        vBlur = clamp(abs(d - (6.0 - uFocus)) / 4.0, 0.0, 1.0);
        gl_PointSize = (1.2 + aSize * 2.4 + vBlur * 26.0) * uPx * (6.0 / d);
        vA = (0.18 + aSize * 0.5) * (1.0 - vBlur * 0.8) * smoothstep(12.0, 3.0, d) * smoothstep(0.4, 1.4, d); }`,
    fragmentShader: `varying float vA, vBlur; uniform float uFade;
      void main(){ vec2 c = gl_PointCoord - 0.5; float r = length(c); float edge = mix(0.5, 0.42, vBlur);
        float disc = smoothstep(edge, edge - mix(0.25, 0.04, vBlur), r) * mix(1.0, 0.75 + 0.25 * smoothstep(0.2, 0.42, r), vBlur);
        vec3 col = mix(vec3(1.0, 0.78, 0.5), vec3(1.0, 0.6, 0.3), vBlur);
        gl_FragColor = vec4(col * disc * vA * uFade, 1.0); }` });
  scene.add(new THREE.Points(g, m));
  const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  resize();
  return { u, resize, render(t) { u.uT.value = t; renderer.render(scene, camera); }, dispose() { renderer.dispose(); } };
}
