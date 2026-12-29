// Pieces that move or are carried, and the doors of the house.
import * as THREE from 'three';
import {paquete} from './carga.js';
import {CAPA} from './imagen.js';
import {crearMateria, geometria, materiaSombra} from './materia.js';
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), {clamp} = THREE.MathUtils;

export async function cargarObjetos() {
  const {ficha, d} = await paquete('cuartos/objetos.bin'), geos = {};
  const geo = (k) => (geos[k] ??= (() => {
                        const g = geometria(d, k, 'MOVIL');
                        return g;
                      })());
  // a copy of the piece, with its own light
  function crear(id, {capa = CAPA.MOVIL, uSH = {value: Array.from({length: 12}, () => v3())}, sombra = true, propios = {}, mas = {}} = {}) {
    const f = ficha.objetos[id];
    if (!f) {
      throw new Error(`No existe la pieza ${id}`);
    }
    const g = new THREE.Group(), m = crearMateria('MOVIL', {uSH, ...propios}, mas);
    g.name = id;
    m.uniforms.uCajaO.value.set(...f.caja[0]);
    m.uniforms.uCajaT.value.set(...f.caja[1]);
    const o = new THREE.Mesh(geo(`${id}|`), m);
    o.layers.set(capa);
    if (sombra) {
      o.userData.sombra = materiaSombra(m);
    }
    o.geometry.boundingSphere ??= new THREE.Box3(v3(...f.caja[0]), v3(...f.caja[0]).add(v3(...f.caja[1]))).getBoundingSphere(new THREE.Sphere());
    g.add(o);
    g.userData = {malla: o, uSH, u: m.uniforms, caja: new THREE.Box3(v3(...f.caja[0]), v3(...f.caja[0]).add(v3(...f.caja[1])))};
    if (f.oculto) {
      const mo = crearMateria('MOVIL', {uSH}, {OCULTO: 1});
      mo.uniforms.uCajaO = m.uniforms.uCajaO;
      mo.uniforms.uCajaT = m.uniforms.uCajaT;
      const q = new THREE.Mesh(geo(`${id}|o_`), mo);
      q.layers.set(CAPA.OCULTO);
      q.frustumCulled = false;
      g.add(q);
      g.userData.plata = q;
    }
    return g;
  }
  return {crear, hay: (id) => Boolean(ficha.objetos[id])};
}

// Doors open away from whoever pushes them and close by themselves: few rooms in sight at a time, and a sound to fear.
export function crearPuertas({mundo, objetos, nucleo}) {
  const lista = {}, G = 1.72;
  for (const [id, p] of Object.entries(mundo.casa.PUERTAS)) {
    const q = {
      id,
      p,
      abierta: 0,
      meta: 0,
      signo: 1,
      v: 0,
      cerrada: false,
      espera: 0,
      hojas: [],
      uSH: {value: Array.from({length: 12}, () => v3())},
      centro: v3(p.x, p.y, p.z),
      traba: false
    };
    for (let k = 0; k < (p.doble ? 2 : 1); k++) {
      const h = objetos.crear(p.hoja, {uSH: q.uSH});
      const lado = k ? 1 : -1;
      h.position.set(p.n === 'z' ? p.x + lado * p.w / 2 : p.x, p.y + 0.004, p.n === 'z' ? p.z : p.z + lado * p.w / 2);
      h.userData.base = (p.n === 'z' ? 0 : -Math.PI / 2) + (k ? Math.PI : 0);
      h.userData.lado = k ? -1 : 1;
      h.rotation.y = h.userData.base;
      mundo.scene.add(h);
      q.hojas.push(h);
    }
    lista[id] = q;
    nucleo.puerta(id, 0, false);
  }
  const poner = (q) => {
    for (const h of q.hojas) {
      h.rotation.y = h.userData.base + q.abierta * G * q.signo * h.userData.lado;
    }
  };
  function abrir(id, desde, {rapido = 1, queda = 0} = {}) {
    const q = lista[id];
    if (q.cerrada || q.p.b === null) {
      return false;
    }
    const antes = q.meta;
    q.traba = false;
    if (q.abierta < 0.03) {
      const s = q.p.n === 'z' ? Math.sign(desde.z - q.p.z) : -Math.sign(desde.x - q.p.x);
      q.signo = s || 1;
    }
    q.meta = 1;
    q.arranca = antes < 1 && q.abierta < 0.03 ? 0.22 : 1;
    q.rapido = rapido;
    q.espera = queda || 2.6;
    return antes < 1;
  }
  // left ajar by someone: enough for the light to come out, not for a body to go in
  function entornar(id, k) {
    const q = lista[id];
    q.abierta = q.meta = k;
    q.signo = 1;
    q.traba = true;
    poner(q);
    nucleo.puerta(id, k, q.cerrada);
  }
  // the knob that somebody standing there would take: its leaf and its place in it, with +z coming out towards the hand
  function pomo(id, desde) {
    const q = lista[id];
    if (/hierro|camara/.test(q.p.estilo ?? '')) {
      return null;
    }
    const w = (q.p.doble ? q.p.w / 2 : q.p.w) - 0.006, p = v3(), sitios = q.hojas.map((h) => {
      h.updateWorldMatrix(true, false);
      const s = Math.sign(h.worldToLocal(p.copy(desde)).z) || 1, m = new THREE.Matrix4().makeRotationY(s > 0 ? 0 : Math.PI).setPosition(w - 0.055, 1.02, s * 0.025);
      return {id, h, m, d: v3(w - 0.055, 1.02, 0).applyMatrix4(h.matrixWorld).distanceTo(desde)};
    });
    return sitios.sort((a, b) => a.d - b.d)[0];
  }
  function cerrar(id) { lista[id].meta = 0; }
  function llave(id, cerrada) {
    lista[id].cerrada = cerrada;
    nucleo.puerta(id, lista[id].abierta, cerrada);
  }
  // `cerca`: someone standing in the way keeps it open
  function avanzar(dt, cuerpos, oye) {
    for (const q of Object.values(lista)) {
      if (q.meta > 0 && !q.traba) {
        const e = cuerpos.some((c) => Math.abs(c.y - q.p.y) < 1.5 && Math.hypot(c.x - q.p.x, c.z - q.p.z) < 1.15 + q.p.w * 0.25);
        q.espera = e ? Math.max(q.espera, 0.9) : q.espera - dt;
        if (q.espera <= 0) {
          q.meta = 0;
          oye?.('cierra', q);
        }
      }
      if (q.abierta === q.meta) {
        continue;
      }
      // a leaf has weight: it takes a tenth of a second to get going
      q.arranca = Math.min(1, (q.arranca ?? 1) + dt * 5);
      const antes = q.abierta, tasa = q.meta ? 2.6 * (q.rapido ?? 1) * q.arranca : 1.5;
      q.abierta = q.meta > q.abierta ? Math.min(q.meta, q.abierta + dt * tasa * (1.15 - q.abierta * 0.85)) :
                           Math.max(0, q.abierta - dt * tasa * (0.35 + q.abierta * 0.75));
      if (q.abierta > 0.995) {
        q.abierta = 1;
      }
      if (q.abierta < 0.005) {
        q.abierta = 0;
        if (antes > 0) {
          oye?.('golpe', q);
        }
      }
      poner(q);
      nucleo.puerta(q.id, q.abierta, q.cerrada);
    }
  }
  function visibles(aqui) {
    const s = new Set([aqui]);
    for (const q of Object.values(lista)) {
      if (q.abierta > 0 && q.p.b) {
        if (q.p.a === aqui) {
          s.add(q.p.b);
        } else if (q.p.b === aqui) {
          s.add(q.p.a);
        }
      }
    }
    return s;
  }
  function pintar(aqui, vis) {
    for (const q of Object.values(lista)) {
      const v = vis.has(q.p.a) || vis.has(q.p.b);
      for (const h of q.hojas) {
        h.visible = v;
      }
      if (v) {
        const c = vis.has(aqui) && (q.p.a === aqui || q.p.b === aqui) ? aqui :
            vis.has(q.p.a)                                            ? q.p.a :
                                                                        q.p.b,
              R = mundo.casa.CUARTOS[c].r;
        mundo.sonda(
            c, {x: clamp(q.p.x, R[0] + 0.3, R[2] - 0.3), y: q.p.y + 1.2, z: clamp(q.p.z, R[1] + 0.3, R[3] - 0.3)}, q.uSH.value);
        for (const h of q.hojas) {
          h.userData.u.uCapas.value.copy(mundo.cuartos[c].uCapas.value);
          h.userData.u.tCubo.value = mundo.cuartos[c].tCubo.value;
        }
      }
    }
  }
  const refrescar = () => {
    for (const q of Object.values(lista)) {
      poner(q);
    }
  };
  return {lista, refrescar, entornar, abrir, pomo, cerrar, llave, avanzar, visibles, pintar};
}
