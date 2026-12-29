// Opens the pack of sculpted toys. Each toy is a small tree of rigid parts, moved from outside like a real toy with joints.
import * as THREE from 'three';
import { desempacar } from './simula.js';
import { MUEVE } from './mundo.js';
const ENTERO = { v: 0 }, PIEZA = { v: -1 }; // the material is shared, so every mesh says its own
export async function abrirJuguetes(materia, bytes) {
  const d = await desempacar(bytes), geo = new Map(); materia.tabla(d.tabla);
  for (const [m, huesos] of Object.entries(d.modelos)) { const l = new Map(); for (const h of huesos) {
    const p = d[`p${h.id}`], n = p.length / 3, f = new Float32Array(n * 3), k = h.esc / 65535; for (let i = 0; i < n * 3; i++) { f[i] = p[i] * k + h.lo[i % 3]; } const g = new THREE.BufferGeometry(), nb = new THREE.InterleavedBuffer(d[`n${h.id}`], 4);
    g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(nb, 3, 0, true)); g.setAttribute('ocl', new THREE.InterleavedBufferAttribute(nb, 1, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('tinte', new THREE.BufferAttribute(d[`c${h.id}`], 4, true)); g.setIndex(new THREE.BufferAttribute(d[`i${h.id}`], 1)); g.computeBoundingSphere(); l.set(h.hueso, { g, piv: new THREE.Vector3(...h.piv) });
  } geo.set(m, l); }
  const mat = materia.material({ tresCaras: true, oclusion: true }), vidrio = materia.material({ tresCaras: true, oclusion: true, transparente: true, alfa: 0.22 });
  const j = {
    geo, mat, vidrio,
    // a toy ready to be placed: { grupo, h: { bone: Object3D } }. `propio` gives it a material of its own, to make it shine or shrink
    armar(nombre, { propio = false, velo = null } = {}) { const l = geo.get(nombre); if (!l) { throw new Error(`no hay juguete: ${nombre}`); } const grupo = new THREE.Group(), h = {}, m = propio ? materia.material({ tresCaras: true, oclusion: true }) : mat; for (const [k, { g, piv }] of l) { const o = new THREE.Mesh(g, k === 'domo' ? vidrio : m); o.position.copy(piv); if (k !== 'domo') { o.layers.enable(MUEVE); j.velar(o, velo ?? ENTERO); } h[k] = o; grupo.add(o); } return { grupo, h, mat: m }; },
    // rivals share one material: each one tells it how faded it is just before being drawn
    velar(o, velo) { o.onBeforeRender = () => { const u = o.material.uniforms?.uVelo; if (u && u.value !== velo.v) { u.value = velo.v; o.material.uniformsNeedUpdate = true; } }; },
    // many equal ones drawn at once
    muchos(nombre, hueso, n, m = mat) { const { g, piv } = geo.get(nombre).get(hueso), c = g.clone(); c.setAttribute('iTinte', new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3)); const o = new THREE.InstancedMesh(c, m, n); o.frustumCulled = false; o.layers.enable(MUEVE); o.userData.piv = piv; j.velar(o, PIEZA); return o; },
  }; return j;
}
