import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { PRODUCTS } from './data.js';
import { makeMaterials } from './core.js';
import { buildProduct } from './products3d.js';
import { createGift } from './gift.js';
const toB64 = (buf) => { let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };
window.__export = async (i) => {
  await document.fonts.ready;
  const M = makeMaterials();
  let obj;
  if (i === 'gift') { const g = createGift(M, null); obj = new THREE.Group(); g.scene.children.filter((c) => c.isGroup).forEach((c) => obj.add(c)); obj.userData.kind = 'gift'; }
  else obj = buildProduct(PRODUCTS[i].model, M);
  // instanced meshes → plain meshes (exporter keeps them but Blender import is simpler this way)
  const flat = new THREE.Group(); obj.updateMatrixWorld(true);
  obj.traverse((o) => {
    if (o.isInstancedMesh) { const m4 = new THREE.Matrix4(); for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, m4); const mm = new THREE.Mesh(o.geometry, o.material); mm.applyMatrix4(new THREE.Matrix4().multiplyMatrices(o.matrixWorld, m4)); flat.add(mm); } }
    else if (o.isMesh) { const mm = new THREE.Mesh(o.geometry, o.material); mm.applyMatrix4(o.matrixWorld); mm.name = o.name; flat.add(mm); }
  });
  const ex = new GLTFExporter();
  const buf = await ex.parseAsync(flat, { binary: true });
  return toB64(buf);
};
window.__n = PRODUCTS.length;
