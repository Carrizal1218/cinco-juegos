// One race: runs the simulation at its fixed pace and blends its steps into the pictures.
import * as THREE from 'three';
import { K, PASO } from './simula.js';
export function crearCarrera(simula) {
  const N = K.N * 8, antes = new Float32Array(N), ahora = new Float32Array(N), pzA = new Float32Array(320 * 8), pzB = new Float32Array(320 * 8), csA = new Float32Array(48 * 12), csB = new Float32Array(48 * 12), mvA = new Float32Array(24 * 8), mvB = new Float32Array(24 * 8); let resto = 0; const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  const copia = (l) => { const v = simula.v; (l ? ahora : antes).set(v.karts.a); (l ? pzB : pzA).set(v.piezas.a); (l ? csB : csA).set(v.cosas.a); (l ? mvB : mvA).set(v.moviles.a); };
  const c = {
    antes, ahora, pzA, pzB, csA, csB, mvA, mvB, mezcla: 1, sincronizar() { resto = 0; copia(false); copia(true); },
    // `alPaso` is called before every step: it is where the buttons are written, recorded or read back from a replay
    avanzar(dt, alPaso = null) { resto += dt; let n = Math.floor(resto / PASO + 1e-6); if (n > 24) { n = 24; resto = 0; } else { resto -= n * PASO; } for (let i = 0; i < n; i++) { if (i === n - 1) { if (n > 1) { copia(false); } else { antes.set(ahora); pzA.set(pzB); csA.set(csB); mvA.set(mvB); } } alPaso?.(); simula.avanzar(1); } if (n > 0) { copia(true); } c.mezcla = Math.min(1, Math.max(0, resto / PASO)); return n; },
    relojMundo: () => simula.v.mundo.a[1] - PASO * (1 - c.mezcla), // the clock of the race at the instant being drawn
    k: (i) => ahora.subarray(i * K.N, i * K.N + K.N),
    lugar(i, p, q) { const a = i * K.N, m = c.mezcla, salto = Math.abs(ahora[a] - antes[a]) + Math.abs(ahora[a + 2] - antes[a + 2]) > 4; for (const [j, e] of [[0, 'x'], [1, 'y'], [2, 'z']]) { p[e] = salto ? ahora[a + j] : antes[a + j] + (ahora[a + j] - antes[a + j]) * m; } qa.fromArray(antes, a + 3); qb.fromArray(ahora, a + 3); q.copy(qa).slerp(qb, m); return p; },
  }; return c;
}
