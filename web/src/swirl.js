import * as THREE from 'three';
import { GLSL_NOISE } from './hero.js';
/** Full-screen marbled chocolate shader: domain-warped noise, mouse-stirrable. */
export function createSwirl() {
  const scene = new THREE.Scene(); const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = { uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uMouse: { value: new THREE.Vector3(0.5, 0.5, 0) }, uMix: { value: 0.5 }, uBright: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }',
    fragmentShader: /* glsl */`precision highp float; varying vec2 vUv; uniform float uTime; uniform vec2 uRes; uniform vec3 uMouse; uniform float uMix; uniform float uBright;
      ${GLSL_NOISE}
      float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*snoise(p); p*=2.02; a*=.5; } return s; }
      void main(){
        vec2 asp = vec2(uRes.x/uRes.y, 1.0);
        vec2 p = (vUv-0.5)*asp*0.85;
        vec2 m = (uMouse.xy-0.5)*asp*0.85;
        float dm = length(p-m);
        float t = uTime*0.06;
        // stir around the pointer
        float ang = uMouse.z * 1.8 * exp(-dm*dm*1.4);
        p = mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*(p-m)+m;
        vec2 q = vec2(fbm(p+vec2(0.,t)), fbm(p+vec2(5.2,1.3)-t));
        vec2 r = vec2(fbm(p+3.0*q+vec2(1.7,9.2)+t*1.3), fbm(p+3.0*q+vec2(8.3,2.8)-t));
        float f = fbm(p+2.6*r);
        vec3 noir = vec3(0.07,0.035,0.02), dark = vec3(0.19,0.09,0.05), milk = vec3(0.43,0.24,0.13), cream = vec3(0.93,0.86,0.75), gold = vec3(0.86,0.66,0.34);
        vec3 col = mix(noir, dark, smoothstep(-0.6, 0.1, f));
        col = mix(col, milk, smoothstep(0.05, 0.45, f + length(q)*0.25 - 0.15));
        float vein = smoothstep(0.02, 0.0, abs(f - 0.32 + r.x*0.1));
        col = mix(col, cream, smoothstep(0.42, 0.75, f + r.y*0.2) * uMix);
        col += gold * vein * 0.55;
        // fake specular sheen from the warped field
        float sh = pow(max(0.0, dot(normalize(vec3(r*2.0, 1.0)), normalize(vec3(0.4,0.6,0.7)))), 18.0);
        col += vec3(1.0,0.85,0.65) * sh * 0.25;
        float vig = smoothstep(1.6, 0.3, length((vUv-0.5)*asp*1.6));
        col *= mix(0.55, 1.0, vig) * uBright;
        gl_FragColor = vec4(pow(col, vec3(1.0/1.0)), 1.0);
      }` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; scene.add(quad);
  return { scene, camera, uniforms, update(t) { uniforms.uTime.value = t; }, setAspect(w, h) { uniforms.uRes.value.set(w, h); } };
}
