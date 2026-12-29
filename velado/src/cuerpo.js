// Bodies: a skeleton with the same bones as the motion captures, and the skin over it. Skins come from the sculptor (C++).
import * as THREE from 'three';
import {imagen, paquete, pixeles} from './carga.js';
import {crearMateria, deACuatro, materiaSombra} from './materia.js';
import {CAPA} from './imagen.js';
import {conTallas} from './tallas.js';
// who wears a cape, and the layer of the material it is made of (17 is velvet)
const CAPA_SUELTA = {revelador: 17};
const PADRE = {
  columna: 'cadera',
  pecho: 'columna',
  torax: 'pecho',
  cuello: 'torax',
  cabeza: 'cuello'
},
      LADO = {
        hombro: 'torax',
        brazo: 'hombro',
        antebrazo: 'brazo',
        mano: 'antebrazo',
        muslo: 'cadera',
        pantorrilla: 'muslo',
        pie: 'pantorrilla',
        dedos: 'pie'
      };
export function padreDe(n) {
  if (n === 'cadera') {
    return null;
  }
  if (PADRE[n]) {
    return PADRE[n];
  }
  const L = n.slice(-1);
  if (/^\d\d/.test(n)) {
    return n[1] === '0' ? `mano${L}` : `${n[0]}${Number(n[1]) - 1}${L}`;
  }
  const p = LADO[n.slice(0, -1)];
  return p === 'torax' || p === 'cadera' ? p : p + L;
}

// base: resting place of each joint. `escala` makes a taller or shorter person with the same bones
export function crearEsqueleto(base, escala = 1, extra = {}) {
  const grupo = new THREE.Group(), huesos = {}, lista = [], sitio = {};
  const todos = {
    ...Object.fromEntries(Object.entries(base).map(([k, p]) => [k, p.map((x) => x * escala)])),
    ...Object.fromEntries(Object.entries(extra).map(([k, x]) => [k, x.p]))
  };
  const poner = (n) => {
    if (huesos[n]) {
      return huesos[n];
    }
    const b = new THREE.Bone();
    b.name = n;
    const p = extra[n]?.padre ?? padreDe(n), s = todos[n];
    sitio[n] = new THREE.Vector3(...s);
    if (p) {
      const q = poner(p);
      b.position.copy(sitio[n]).sub(sitio[p]);
      q.add(b);
    } else {
      b.position.copy(sitio[n]);
      grupo.add(b);
    }
    huesos[n] = b;
    lista.push(b);
    return b;
  };
  for (const n of Object.keys(todos)) {
    poner(n);
  }
  grupo.updateMatrixWorld(true);
  return {grupo, huesos, lista, sitio};
}
// Skin of a face and its hands: colour in one picture; slope, roughness and hollows as four grey ones, stacked
const rostros = new Map();
function cargarRostro(nombre, tope) {
  if (!rostros.has(nombre)) {
    rostros.set(nombre, (async () => {
      const color = await imagen(`pieles/${nombre}_color.webp`, {tope}), lado = color.image.width,
            {data} = await pixeles(`pieles/${nombre}_relieve.webp`, lado, lado * 4), N = lado * lado, r = new Uint8Array(N * 4);
      for (let i = 0; i < N; i++) {
        r[i * 4] = data[i * 4];
        r[i * 4 + 1] = data[(N + i) * 4];
        r[i * 4 + 2] = data[(2 * N + i) * 4];
        r[i * 4 + 3] = data[(3 * N + i) * 4];
      }
      const t = new THREE.DataTexture(r, lado, lado, THREE.RGBAFormat, THREE.UnsignedByteType);
      t.magFilter = THREE.LinearFilter;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      t.anisotropy = 8;
      t.needsUpdate = true;
      // once the graphics card has them, the copies on this side are memory for nothing
      color.onUpdate = () => {
        color.image.close();
        color.onUpdate = null;
      };
      t.onUpdate = () => {
        t.image.data = null;
        t.onUpdate = null;
      };
      return {color, relieve: t};
    })());
  }
  return rostros.get(nombre);
}
// Both models hang from one skeleton, but each package lists its bones in the order it met them: the light one is told the other's numbers
function mismosHuesos(leve, huesos) {
  const pasa = leve.ficha.huesos.map((n) => {
    const i = huesos.indexOf(n);
    if (i < 0) {
      throw new Error(`Al modelo completo le falta el hueso ${n}`);
    }
    return i;
  });
  for (const p of leve.ficha.partes) {
    const h = leve.d[`${p.id}_hue`];
    for (let i = 0; i < h.length; i++) {
      h[i] = pasa[h[i]];
    }
  }
  leve.ficha.huesos = huesos;
}
// Takes the cape out of the mesh of the clothes: whatever is made of one material (`capa`) becomes a piece of its own, tied to the chest, so telas.js can move it
export function apartar(piel, capa) {
  const {ficha, d} = piel, de = ficha.partes.find((p) => d[`${p.id}_mat`].some((x, i) => i % 4 === 0 && x === capa)), mat = d[`${de.id}_mat`], ind = d[`${de.id}_ind`], n = mat.length / 4,
        saca = (si) => {
          const lugar = new Int32Array(n).fill(-1), vale = [];
          for (let i = 0; i < n; i++) {
            if ((mat[i * 4] === capa) === si) {
              lugar[i] = vale.push(i) - 1;
            }
          }
          const r = {};
          for (const [k, paso] of [['pos', 3], ['nor', 2], ['uv', 2], ['mat', 4], ['tin', 4], ['hue', 4], ['pes', 4]]) {
            const a = d[`${de.id}_${k}`];
            if (a) {
              const b = r[k] = new a.constructor(vale.length * paso);
              vale.forEach((v, i) => { b.set(a.subarray(v * paso, v * paso + paso), i * paso); });
            }
          }
          r.ind = new Uint32Array([...ind].filter((_, i) => lugar[ind[i - i % 3]] >= 0).map((v) => lugar[v]));
          return r;
        };
  const suya = saca(true), resto = saca(false), H = (h) => ficha.huesos.indexOf(h), torax = H('torax'), cabeza = H('cabeza'), alto = (i) => suya.pos[i * 3 + 1] / 65535 * de.caja[1][1] + de.caja[0][1];
  let y1 = 9;
  for (let i = 0; i < suya.pos.length / 3; i++) {
    let c = 0;
    for (let k = 0; k < 4; k++) {
      c += suya.hue[i * 4 + k] === cabeza ? suya.pes[i * 4 + k] : 0;
    }
    suya.hue.set([torax, cabeza, 0, 0], i * 4);
    suya.pes.set([255 - c, c, 0, 0], i * 4);
    y1 = Math.min(y1, alto(i));
  }
  // The cloth was sculpted hollow, with a lid inside: near the axis of the body the lid would be pulled from every side at once and stick out in splinters
  const [o, e] = de.caja, X = (i, q) => suya.pos[i * 3 + q] / 65535 * e[q] + o[q], radio = (i) => Math.hypot(X(i, 0), X(i, 2)), hombro = ficha.base.brazoI[1],
        celda = (i) => Math.floor((Math.atan2(X(i, 0), X(i, 2)) / (2 * Math.PI) + 1) * 24) % 24 + 24 * Math.floor((hombro - X(i, 1)) / 0.06), fuera = new Map();
  for (let i = 0; i < suya.pos.length / 3; i++) {
    fuera.set(celda(i), Math.max(fuera.get(celda(i)) ?? 0, radio(i)));
  }
  const tapa = (i) => X(i, 1) < hombro - 0.06 && radio(i) < fuera.get(celda(i)) * 0.55;
  // and the inner of its two faces goes too: folded, it came out through the other one. The material is seen from both sides anyway
  const adentro = (a, b, c) => {
    const [ux, uy, uz, wx, wy, wz] = [0, 1, 2].map((q) => X(b, q) - X(a, q)).concat([0, 1, 2].map((q) => X(c, q) - X(a, q))), nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    return X(a, 1) < hombro - 0.02 && nx * X(a, 0) + nz * X(a, 2) < -0.15 * Math.hypot(nx, ny, nz) * radio(a);
  };
  const quedan = (ind, sobra) => ind.filter((_, i) => !sobra(ind[i - i % 3], ind[i - i % 3 + 1], ind[i - i % 3 + 2]));
  suya.ind = quedan(suya.ind, (a, b, c) => tapa(a) || tapa(b) || tapa(c) || adentro(a, b, c));
  // the shoulders of the shirt are never seen, and they were the first thing to come through
  const camisa = (i) => resto.mat[i * 4] === 19 && resto.pos[i * 3 + 1] / 65535 * e[1] + o[1] > hombro - 0.12;
  resto.ind = quedan(resto.ind, (a, b, c) => camisa(a) && camisa(b) && camisa(c));
  for (const [k, v] of Object.entries(resto)) {
    d[`${de.id}_${k}`] = v;
  }
  for (const [k, v] of Object.entries(suya)) {
    d[`capa_${k}`] = v;
  }
  ficha.partes.push({...de, id: 'capa'});
  ficha.capa = [ficha.base.brazoI[1] + 0.150, y1];  // from just over the joint of the shoulder to the hem
}
// `conLeve`: also brings the light model of the same body, for when it is far away and for its shadow
export async function cargarPiel(nombre, conLeve = false) {
  const [piel, leve] = await Promise.all([paquete(`cuerpos/${nombre}.bin`), conLeve ? paquete(`cuerpos/${nombre}_l.bin`) : null]), quien = [...new Set(piel.ficha.partes.map((p) => p.rostro).filter(Boolean))], poco = nombre.endsWith('_l');
  piel.rostros = Object.fromEntries(await Promise.all(quien.map(async (n) => [n, await cargarRostro(n, poco ? 1024 : 2048)])));
  if (leve) {
    mismosHuesos(leve, piel.ficha.huesos);
  }
  if (CAPA_SUELTA[nombre.replace(/_l$/, '')]) {
    for (const q of [piel, leve].filter(Boolean)) {
      apartar(q, CAPA_SUELTA[nombre.replace(/_l$/, '')]);
    }
  }
  piel.leve = leve;
  return piel;
}
// the clothes of one package under the head and hands of another
export function mezclar(ropa, cara) {
  const d = {...cara.d}, partes = ropa.ficha.partes.filter((p) => !p.rostro).map((p) => ({...p, id: `ropa_${p.id}`, huesos: ropa.ficha.huesos}));
  for (const [k, v] of Object.entries(ropa.d)) {
    d[`ropa_${k}`] = v;
  }
  return {
    ficha: {...cara.ficha, partes: [...partes, ...cara.ficha.partes]},
    d,
    rostros: cara.rostros,
    leve: ropa.leve && cara.leve ? mezclar(ropa.leve, cara.leve) : null
  };
}
// bodies that wear the same clothes share them in the graphics card
const hechas = new WeakMap();
function geometriaDe(d, parte, huesos) {
  const p = parte.id, llave = d[`${p}_pos`];
  if (!hechas.has(llave)) {
    const g = new THREE.BufferGeometry(), n = llave.length / 3,
          A = (nombre, a, t, norm) => g.setAttribute(nombre, new THREE.BufferAttribute(a, t, norm));
    A('position', deACuatro(llave), 4, true);
    A('aNor', d[`${p}_nor`], 2, true);
    A('aUv', d[`${p}_uv`] ?? new Int16Array(n * 2), 2, !!parte.rostro);
    A('aMat', d[`${p}_mat`], 4, false);
    A('aTin', d[`${p}_tin`], 4, true);
    A('skinIndex', d[`${p}_hue`], 4, false);
    A('skinWeight', d[`${p}_pes`], 4, true);
    const cuelga = huesos.map((b) => /^f\d[ab]$/.test(b));
    if (cuelga.some(Boolean)) {  // how much of each point belongs to the sheet of telas.js
      const w = new Uint8Array(n), hue = d[`${p}_hue`], pes = d[`${p}_pes`];
      for (let i = 0; i < n * 4; i++) {
        w[i >> 2] = Math.min(255, w[i >> 2] + (cuelga[hue[i]] ? pes[i] : 0));
      }
      if (w.some((x) => x > 4)) {
        A('aTela', w, 1, true);
      }
    }
    if (parte.id === 'capa') {  // all of it hangs, from the shoulders down
      A('aTela', new Uint8Array(n).fill(255), 1, true);
    }
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(d[`${p}_ind`]) : d[`${p}_ind`], 1));
    hechas.set(llave, g);
  }
  return hechas.get(llave);
}

// `piel`: packed mesh whose bones are listed by name in its card
export function vestir(esq, piel, {capa = CAPA.MOVIL, propios = {}, mas = {}} = {}) {
  const {ficha, d} = piel, uSH = {value: Array.from({length: 12}, () => new THREE.Vector3())}, mallas = [], armados = new Map(),
                esqueleto = (lista) => {
                  if (!armados.has(lista)) {
                    armados.set(lista, new THREE.Skeleton(lista.map((n) => {
                      if (!esq.huesos[n]) {
                        throw new Error(`Al esqueleto le falta ${n}`);
                      }
                      return esq.huesos[n];
                    })));
                  }
                  return armados.get(lista);
                };
  for (const parte of ficha.partes) {
    const g = geometriaDe(d, parte, parte.huesos ?? ficha.huesos), cuelga = Boolean(g.getAttribute('aTela')), cara = piel.rostros?.[parte.rostro],
          m = crearMateria(
              'MOVIL', {
                uSH,
                uTri: {value: parte.tri ?? 0.35},
                ...(cuelga ? {tTela: {value: null}, uTela: {value: new THREE.Vector4()}} : {}),
                ...(cara ? {tPielC: {value: cara.color}, tPielR: {value: cara.relieve}, uOjo: {value: new THREE.Vector4(0.625, 0.875, 0.125, 0)}} : {}),
                ...propios
              },
              {...(cuelga ? {FALDA: 1} : {}), ...(parte.id === 'capa' ? {CAPA_SUELTA: 1} : {}), ...(cara ? {ROSTRO: 1} : {}), ...(cara && parte.doble ? {PELO: 1, CON_MUESTRAS: 1} : {}), ...mas});
    if (cara && parte.doble) {
      m.alphaToCoverage = true;  // strands thinner than a pixel, resolved by the same samples that smooth the edges
    }
    m.uniforms.uCajaO.value.set(...parte.caja[0]);
    m.uniforms.uCajaT.value.set(...parte.caja[1]);
    if (parte.doble) {
      m.side = THREE.DoubleSide;
    }
    const o = new THREE.SkinnedMesh(g, m);
    o.name = parte.id;
    // wide enough for any pose: standing, thrown on the floor or with the arms up
    o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 2.4);
    o.layers.set(capa);
    o.userData.sombra = materiaSombra(m);
    esq.grupo.add(o);
    o.bind(esqueleto(parte.huesos ?? ficha.huesos), new THREE.Matrix4());
    if (piel.leve) {
      const otra = piel.leve.ficha.partes.find((q) => q.id === parte.id);
      o.userData.rostro = Boolean(cara);
      o.userData.tallas = [{g, caja: parte.caja}, {g: geometriaDe(piel.leve.d, otra, otra.huesos ?? piel.leve.ficha.huesos), caja: otra.caja}];
    }
    mallas.push(o);
  }
  if (piel.leve) {
    conTallas({grupo: esq.grupo, mallas, huesos: esq.huesos});
  }
  return {...esq, mallas, uSH, uniformes: mallas[0].material.uniforms, ficha};
}
// stand-in body made of tubes, to try the game before the real one exists
export function pielGris(base, escala, capaMat, tinte) {
  const pos = [], nor = [], hue = [], ind = [], nombres = Object.keys(base),
        v = (n) => new THREE.Vector3(...base[n]).multiplyScalar(escala);
  const tubo = (a, b, r0, r1, h) => {
    const A = v(a), B = b.isVector3 ? b.clone().multiplyScalar(escala) : v(b), t = B.clone().sub(A).normalize(),
          u = Math.abs(t.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0), x = u.cross(t).normalize(),
          y = t.clone().cross(x), k0 = pos.length / 3, S = 10, F = 6;
    for (let f = 0; f <= F; f++) {
      const c = f / F, s = Math.sin(Math.PI * Math.min(1, Math.max(0, c * 0.94 + 0.03))) ** 0.35;
      for (let i = 0; i < S; i++) {
        const w = i / S * 6.2832, n = x.clone().multiplyScalar(Math.cos(w)).addScaledVector(y, Math.sin(w)),
              r = (r0 + (r1 - r0) * c) * s * escala;
        pos.push(...A.clone().lerp(B, c).addScaledVector(n, r).toArray());
        nor.push(...n.toArray());
        hue.push(nombres.indexOf(h));
      }
    }
    for (let f = 0; f < F; f++) {
      for (let i = 0; i < S; i++) {
        const a = k0 + f * S + i, b2 = k0 + f * S + (i + 1) % S;
        ind.push(a, b2, a + S, b2, b2 + S, a + S);
      }
    }
  };
  tubo('cadera', 'torax', 0.16, 0.19, 'columna');
  tubo('torax', 'cuello', 0.19, 0.06, 'torax');
  tubo('cabeza', new THREE.Vector3(0, 1.82, 0.02), 0.1, 0.1, 'cabeza');
  for (const L of ['I', 'D']) {
    tubo(`brazo${L}`, `antebrazo${L}`, 0.055, 0.045, `brazo${L}`);
    tubo(`antebrazo${L}`, `mano${L}`, 0.045, 0.03, `antebrazo${L}`);
    tubo(`mano${L}`, `10${L}`, 0.04, 0.035, `mano${L}`);
    tubo(`muslo${L}`, `pantorrilla${L}`, 0.09, 0.06, `muslo${L}`);
    tubo(`pantorrilla${L}`, `pie${L}`, 0.06, 0.04, `pantorrilla${L}`);
    tubo(`pie${L}`, `dedos${L}`, 0.045, 0.035, `pie${L}`);
  }
  const n = pos.length / 3, lo = [-1.2, -0.2, -1.2], ta = [2.4, 2.6, 2.4], d = {
    a_pos: Uint16Array.from(pos, (x, i) => (x - lo[i % 3]) / ta[i % 3] * 65535),
    a_nor: new Int16Array(n * 2),
    a_mat: new Uint8Array(n * 4),
    a_tin: new Uint8Array(n * 4).fill(255),
    a_hue: new Uint8Array(n * 4),
    a_pes: new Uint8Array(n * 4),
    a_ind: new Uint32Array(ind)
  };
  for (let i = 0; i < n; i++) {
    let [x, y, z] = nor.slice(i * 3, i * 3 + 3);
    const l = Math.abs(x) + Math.abs(y) + Math.abs(z);
    x /= l;
    y /= l;
    z /= l;
    if (y < 0) {
      [x, z] = [(1 - Math.abs(z)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (z >= 0 ? 1 : -1)];
    }
    d.a_nor[i * 2] = x * 32767;
    d.a_nor[i * 2 + 1] = z * 32767;
    d.a_hue[i * 4] = hue[i];
    d.a_pes[i * 4] = 255;
    d.a_mat.set([capaMat, 100, 0, 100], i * 4);
    d.a_tin.set(tinte, i * 4);
  }
  return {ficha: {huesos: nombres, partes: [{id: 'a', caja: [lo, ta], tri: 0.35}]}, d};
}
