// The dog: the simulation says where each paw is; the rest of the body follows from there.
import * as THREE from 'three';

const HUESO = 12.3, V = (...a) => new THREE.Vector3(...a);
const CAPAS = 9; // coats of fur over the skin: every coat keeps only the hairs that are that long
function pelaje(materia, i) {
  return materia.material({ tresCaras: true, oclusion: true, uniforms: { uCapa: { value: i / CAPAS } }, deforma: { declara: 'uniform float uCapa;', haz: 'p += n * uCapa * 0.62 + vec3(0.0, -0.34, -0.20) * uCapa * uCapa; vOcl *= 0.74 + 0.26 * uCapa;' },
    extra: { declara: 'uniform float uCapa; float azarP(vec2 c) { return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453); }', mancha: `
      { if (vMat != 25) { discard; } vec3 w = abs(normalize(vNob)); vec2 q = (w.x > max(w.y, w.z) ? vObj.zy : w.y > w.z ? vObj.xz : vObj.xy) * vec2(7.5, 7.5); q += 0.35 * sin(q.yx * 0.6); vec2 c = floor(q), f = fract(q) - 0.5; float h = azarP(c), largo = 0.35 + 0.65 * h; vec2 o = (vec2(azarP(c + 7.3), azarP(c + 3.1)) - 0.5) * 0.5; if (uCapa > largo || length(f - o) > 0.62 * (1.0 - uCapa / largo) + 0.06) { discard; } col *= (0.84 + 0.32 * h) * (0.78 + 0.34 * uCapa); }` } });
}
export function crearPerro(jug, MUEVE, materia, capas = CAPAS) {
  const pelos = Array.from({ length: capas }, (_, i) => pelaje(materia, i + 1));
  const l = jug.geo.get('perro'), grupo = new THREE.Group(), cuerpo = new THREE.Group(), pon = (n, padre) => { const { g, piv } = l.get(n), o = new THREE.Mesh(g, jug.mat); o.position.copy(piv); o.layers.enable(MUEVE); padre.add(o); for (const m of pelos) { o.add(new THREE.Mesh(g, m)); } return o; };
  pon('cuerpo', cuerpo); const cabeza = new THREE.Group(), pc = l.get('cabeza').piv; cabeza.position.copy(pc); const c = pon('cabeza', cabeza); c.position.set(0, 0, 0); const orejas = [1, -1].map((s) => { const q = new THREE.Group(), o = pon('oreja', q), p = l.get('oreja').piv; o.position.set(0, 0, 0); q.position.set(p.x * s, p.y - pc.y, p.z - pc.z); q.scale.x = s; cabeza.add(q); return q; }), cola = pon('cola', cuerpo); cuerpo.add(cabeza); grupo.add(cuerpo);
  const patas = Array.from({ length: 4 }, (_, i) => ({ muslo: pon('muslo', grupo), cana: pon('cana', grupo), pata: pon('pata', grupo), delante: i < 2 ? 1 : -1, lado: i & 1 ? 1 : -1 })), a = V(), b = V(), d = V(), f = V(), r = V(), m = V(), hueso = (o, p0, p1) => { d.subVectors(p0, p1).normalize(); r.crossVectors(d, f).normalize(); m.crossVectors(r, d); o.position.copy(p0); o.quaternion.setFromRotationMatrix(M.makeBasis(r.negate(), d, m.negate())); }, M = new THREE.Matrix4();
  return {
    grupo, centro: V(), soltar() { pelos.forEach((m) => { materia.soltar(m); }); },
    // paws: four places of the ground, `centro` where the middle of the body goes
    pintar(t, pasos, centro, rumbo, dt) {
      grupo.visible = true; this.centro.copy(centro); f.set(Math.sin(rumbo), 0, Math.cos(rumbo)); let alto = 0; for (const p of pasos) { alto += Math.min(p.y, 9) / 4; } this.alto = this.alto === undefined ? alto : this.alto + (alto - this.alto) * (1 - Math.exp(-dt * 5)); const bota = Math.sin(t * 8.2) * 0.35;
      cuerpo.position.set(centro.x, this.alto * 0.75 - 1.2 + bota, centro.z); cuerpo.rotation.set(Math.sin(t * 4.1) * 0.012, rumbo, Math.sin(t * 4.1 + 1) * 0.03); cabeza.rotation.set(0.10 + Math.sin(t * 4.1 + 0.6) * 0.05, Math.sin(t * 0.9) * 0.28, 0); orejas.forEach((o, i) => { o.rotation.z = (Math.sin(t * 8.2 + 0.9) * 0.10 + 0.06) * (i ? -1 : 1); o.rotation.x = Math.sin(t * 8.2) * 0.08; }); cola.rotation.set(0.08 * Math.sin(t * 5), Math.sin(t * 13) * 0.42, 0);
      patas.forEach((w, i) => {
        const p = pasos[i]; // the hip hangs on the same side the simulation plants the paw (pataPerro in moviles.h); the other sign crosses all four legs
        a.set(w.lado * 4.6, 27.2, w.delante * 13).applyEuler(cuerpo.rotation).add(cuerpo.position); b.set(p.x, p.y + 4.4, p.z); d.subVectors(b, a); let l2 = d.length(); if (l2 > HUESO * 1.98) { a.addScaledVector(d, 1 - HUESO * 1.98 / l2); d.subVectors(b, a); l2 = d.length(); }
        const h = Math.sqrt(Math.max(0, HUESO * HUESO - l2 * l2 / 4)); d.divideScalar(l2); const k = V().copy(f).multiplyScalar(w.delante > 0 ? -1 : 1).addScaledVector(d, -d.dot(f) * (w.delante > 0 ? -1 : 1)).normalize(), codo = V().addVectors(a, b).multiplyScalar(0.5).addScaledVector(k, h);
        hueso(w.muslo, a, codo); hueso(w.cana, codo, b); w.pata.position.set(p.x, p.y, p.z); w.pata.rotation.set(p.alza * 0.5, rumbo, 0, 'YXZ');
      });
    },
  };
}
