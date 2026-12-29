// The trick of the game: the wave of your song bends, comes closer until one beat fills the screen, and its upper half
// lies down to become the floor you run on. Everything is the same drawing seen from nearer and nearer.
import * as THREE from 'three';
import { PASO_T } from './datos.js';
import { Malla, mueve, notaOro } from './formas.js';

const CAB = 420,
  liso = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  },
  quinto = (x) => {
    const t = Math.min(1, Math.max(0, x));
    return t * t * t * (t * (6 * t - 15) + 10);
  };
// biggest value of each slice of the song, for the first drawing
export function alturasDe(pcm, n = 4096) {
  const v = new Float32Array(n),
    k = pcm.length / n;
  let top = 1e-4;
  for (let i = 0; i < n; i++) {
    let m = 0;
    const f = Math.floor((i + 1) * k);
    for (let j = Math.floor(i * k); j < f; j += 2) {
      const q = pcm[j] < 0 ? -pcm[j] : pcm[j];
      if (q > m) {
        m = q;
      }
    }
    v[i] = m;
    if (m > top) {
      top = m;
    }
  }
  for (let i = 0; i < n; i++) {
    v[i] = Math.pow(v[i] / top, 0.85);
  }
  return v;
}
export const DURA_DOBLA = 3.8,
  DURA_VUELVE = 2.3,
  DURA_CAE = 0.42;
// when it hops off the wave that is lying down, and how far the level shows itself before starting
const SALTA = 0.8,
  ASOMA = 38;
export function crearGiro(escena) {
  const V = escena.pista.V,
    P = escena.pista.partes,
    cam = escena.cam;
  let activo = false,
    crece = 0,
    u = 0,
    mide = 0,
    fase = 'nada',
    tf = 0;
  const pos = new THREE.Vector3(),
    mira = new THREE.Vector3(),
    q0 = new THREE.Quaternion(),
    m4 = new THREE.Matrix4(),
    up = new THREE.Vector3(0, 1, 0),
    CX = 5;
  let cx = CX,
    fin = false,
    chico = 0;
  // what is pinned on the wave at the end: a cross where each attempt broke and the golden notes that were caught
  const cruz = new Malla();
  for (const a of [-1, 1]) {
    cruz.suma(new THREE.BoxGeometry(0.34, 0.085, 0.085), { m: mueve(0, 0, 0, 0, 0, (a * Math.PI) / 4) });
  }
  const T = new THREE.Object3D(),
    hace = (g, c, n) => {
      const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: c }), n);
      m.frustumCulled = false;
      m.visible = false;
      escena.juego.add(m);
      return m;
    },
    cruces = hace(cruz.geo(), new THREE.Color(1.5, 1.5, 1.6), 60),
    oros = hace(notaOro(), new THREE.Color(1.9, 1.05, 0.24), 3);
  // the player rides the wave: it is thrown when the wave rises and hops off to land on the first beat
  const cubo = { x: 0, y: 0, z: 0, vy: 0, suelo: true, tope: 0, salto: 0 };
  function surfea(dt, pl) {
    const c = cubo,
      esc = V.uEsc.value,
      des = V.uDes.value,
      antes = c.tope,
      h = Math.max(0.03, escena.pista.altura((-0.4 - des) / esc, (0.4 - des) / esc)),
      meta = h * V.uAlto.value * Math.cos((pl * Math.PI) / 2) * (1 - V.uRecoge.value);
    c.tope += (meta - c.tope) * (1 - Math.exp(-dt * 18));
    c.z = 1.2 * (1 - pl);
    c.que = null;
    if (u >= SALTA) {
      c.que = c.salto ? null : 'salto';
      const T = (1 - SALTA) * DURA_DOBLA + DURA_CAE,
        s = Math.min(1, (c.salto += dt) / T);
      c.y = c.tope * (1 - s) + 4 * 3.1 * s * (1 - s);
      c.vy = (4 * 3.1 * (1 - 2 * s)) / T;
      c.suelo = false;
      return s >= 1;
    }
    const sube = dt > 0 ? (c.tope - antes) / dt : 0;
    // `vy` keeps what the wave gave it, minus gravity: when the wave slows down faster than that, it takes off
    c.vy = c.suelo ? Math.max(Math.min(10, sube), c.vy - 23 * dt) : c.vy - 23 * dt;
    if (c.suelo) {
      c.y = c.tope;
      if (c.vy > 3 && c.vy - sube > 1.8) {
        c.suelo = false;
        c.que = 'trampolin';
      }
    } else {
      c.y += c.vy * dt;
      if (c.y <= c.tope) {
        c.que = c.vy < -4 ? 'cae' : null;
        c.y = c.tope;
        c.vy = 0;
        c.suelo = true;
      }
    }
    return false;
  }
  let clavos = [];
  function clavar(dt) {
    for (const m of [cruces, oros]) {
      m.count = 0;
    }
    for (const c of clavos) {
      c.t += dt;
      if (c.t < 0) {
        continue;
      }
      const m = c.oro ? oros : cruces,
        s = Math.min(1, c.t / 0.22),
        y0 = c.y * V.uAlto.value + 0.34 + (c.fila ?? 0) * 0.3,
        bota = c.t < 0.22 ? (1 - s * s) * 2.6 : 0.16 * Math.abs(Math.sin((c.t - 0.22) * 14)) * Math.exp(-(c.t - 0.22) * 9);
      T.position.set(c.x * V.uEsc.value + V.uDes.value, y0 + bota, 0.25);
      T.rotation.set(0, c.oro ? c.t * 2 : 0, c.oro ? 0 : c.gira * (1 - s));
      T.scale.setScalar(c.oro ? 0.95 : 1 - 0.18 * chico);
      T.updateMatrix();
      m.setMatrixAt(m.count++, T.matrix);
    }
    for (const m of [cruces, oros]) {
      m.visible = m.count > 0;
      m.instanceMatrix.needsUpdate = true;
    }
  }
  function onda(k) {
    // k: 0 whole song on screen, 1 real size
    const L = escena.pista.largo,
      w = cam.ancho * ((fin ? 0.8 : 0.86) - 0.46 * chico),
      e0 = w / L,
      esc = Math.exp(Math.log(e0) * (1 - k)),
      q = 1 - quinto(Math.min(1, k * 1.15)),
      des = fin ? cx + (w / 2 - 0.5 - 0.075 * cam.ancho * chico) * q - esc * L : (cx - w / 2) * q;
    V.uEsc.value = esc;
    V.uDes.value = des;
    const vis = Math.min(L, (cam.ancho * 1.9) / esc),
      c = Math.log2(vis / (CAB * PASO_T)),
      niv = Math.max(0, Math.floor(c)),
      fr = c <= 0 ? 0 : c - niv;
    V.uNiv.value = niv;
    V.uMez.value = 1 - liso(0.15, 0.85, fr);
    V.uPaso.value = PASO_T * 2 ** niv;
    V.uBase.value = Math.max(0, Math.floor((cx - cam.ancho * 0.95 - des) / esc / V.uPaso.value));
    for (const m of [P.abajo, P.arriba]) {
      m.geometry.instanceCount = 720;
    }
  }
  return {
    get activo() {
      return activo;
    },
    get fase() {
      return fase;
    },
    get u() {
      return u;
    },
    // the same trick backwards: the track gets up, goes away and is the wave of your song again, with your story on it
    volver() {
      activo = true;
      fin = true;
      fase = 'vuelve';
      u = 1;
      crece = 1;
      chico = 0;
      cx = escena.pista.largo;
      clavos = [];
      V.uTine.value = 1;
      mide = 2;
      P.arriba.visible = true;
    },
    clavar(lista) {
      clavos = lista;
    },
    achicar(v) {
      chico = v;
    },
    lugar(x) {
      return x * V.uEsc.value + V.uDes.value;
    },
    get fin() {
      return fin;
    },
    empezar() {
      activo = true;
      fin = false;
      chico = 0;
      cx = CX;
      clavos = [];
      clavar(0);
      fase = 'oye';
      crece = u = mide = tf = 0;
      Object.assign(cubo, { y: 0, vy: 0, z: 1.2, suelo: true, tope: 0, salto: 0 });
      V.uSuelo.value = 0;
      V.uLejos.value = 1;
      V.uRecoge.value = 0;
      V.uPliega.value = 0;
      V.uTine.value = 0;
      V.uMide.value = 0;
      V.uVer.value = 0;
      V.uJ.value = -1;
      P.arriba.visible = true;
      escena.jugador.reiniciar();
      escena.jugador.ver(true);
      escena.estela.vaciar();
      escena.pista.soloOnda(new Float32Array(4096));
    },
    alturas(v, sec) {
      escena.pista.soloOnda(v, sec);
      crece = 0;
    },
    color() {
      V.uTine.value = 1;
    },
    avance(p) {
      mide = Math.max(mide, p);
    },
    doblar() {
      fase = 'dobla';
      u = 0;
    },
    terminar() {
      activo = fin = false;
      chico = 0;
      clavos = [];
      clavar(0);
      fase = 'nada';
      V.uSuelo.value = 1;
      V.uLejos.value = V.uRecoge.value = 0;
      V.uPliega.value = 1;
      V.uTine.value = 1;
      V.uMide.value = 1e9;
      V.uVer.value = 1e6;
      V.uAlto.value = escena.pista.alto;
      P.arriba.visible = false;
      P.suelo.visible = P.frente.visible = true;
      P.techos.visible = true;
    },
    // returns what the scene needs to know about this moment
    mover(dt) {
      crece = Math.min(1, crece + dt * 1.5);
      const L = escena.pista.largo;
      V.uMide.value += (mide * L * 1.02 - V.uMide.value) * (1 - Math.exp(-dt * 9));
      tf += dt;
      if (fase === 'dobla') {
        u = Math.min(1, u + dt / DURA_DOBLA);
      } else if (fase === 'vuelve') {
        u = Math.max(0, u - dt / DURA_VUELVE);
      }
      const k = quinto(liso(0.02, 0.86, u) * 0.5 + 0.5 * Math.min(1, u / 0.86)),
        pl = quinto((u - 0.42) / 0.4),
        late = 1 + 0.02 * Math.sin(tf * 5) * (1 - k);
      onda(k);
      V.uAlto.value = (3.5 + (escena.pista.alto - 3.5) * k) * quinto(crece) * late;
      V.uDobla.value = 0.135 * Math.sin(Math.PI * Math.min(1, u / 0.8)) ** 2 * (1 - 0.2 * k);
      V.uCentro.value = fin ? cx + 4.5 : 0.5;
      V.uPliega.value = pl;
      V.uVer.value = u < 0.58 ? 0 : fin ? (Math.max(0, u - 0.62) / 0.38) ** 2 * 60 : ((u - 0.58) / 0.42) ** 1.5 * 90;
      V.uVerX.value = fin ? cx : 0;
      V.uSuelo.value = !fin && u >= 1 ? 1 : 0;
      V.uLejos.value = 1 - liso(0.55, 0.98, u);
      V.uRecoge.value = quinto((u - 0.78) / 0.2);
      if (fin) {
        clavar(dt);
      }
      P.arriba.visible = u < 0.985;
      P.suelo.visible = P.frente.visible = u > 0.6;
      P.techos.visible = u > (fin ? 0.94 : 0.6);
      if (P.arriba.visible) {
        P.arriba.material.opacity = 1;
      }
      if (fin) {
        return { sinObjetos: u < 0.9, u, k, pl };
      }
      const brota = u < 0.64 ? 0 : 1 + liso(0.64, 0.84, u) * ASOMA;
      return { hasta: brota || -1e9, brota, sinObjetos: u < 0.64, u, k, pl, cubo, llego: surfea(dt, pl) };
    },
    // from looking at a wave on paper to looking at a place
    camara(c) {
      const k = quinto((u - 0.1) / 0.84);
      if (k >= 1 && (fin || u >= 0.985)) {
        return;
      }
      pos.copy(c.c.position);
      mira.copy(c.mira);
      const h = c.ancho / c.c.aspect,
        d = h / 2 / Math.tan(THREE.MathUtils.degToRad(c.c.fov / 2)),
        alza = Math.sin(Math.PI * k);
      const p0 = new THREE.Vector3(cx, 0.6, d),
        m0 = new THREE.Vector3(cx, 0.6, 0);
      p0.lerp(pos, k);
      p0.y += alza * 2.6;
      p0.x -= alza * 3.2;
      m0.lerp(mira, k);
      // while the wave lies down, a look ahead: the level comes out of it
      const ve = fin ? 0 : liso(0.44, 0.72, u) * (1 - liso(0.82, 0.985, u));
      // a window taller than wide sees less to the sides: it steps back more and moves less
      const parado = c.c.aspect < 1,
        an = (c.ancho / 20) * (parado ? 1.05 : 1);
      p0.x += 11.4 * an * ve;
      p0.y += 3.4 * an * ve;
      p0.z += d * (parado ? 1.5 : 0.85) * ve;
      m0.x += 10.8 * an * ve;
      m0.y += 0.8 * ve;
      c.c.position.copy(p0);
      m4.lookAt(p0, m0, up);
      q0.setFromRotationMatrix(m4);
      c.c.quaternion.copy(q0);
      c.c.rotateZ(alza * 0.1);
      c.c.updateMatrixWorld();
      c.mira.copy(m0);
    },
  };
}
