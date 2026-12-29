// Puts the picture together: far world, light, track, objects, player. It knows nothing about rules, only draws a moment.
import * as THREE from 'three';
import { U, CIELO, ATRAS } from './materia.js';
import { crearTexturas } from './texturas.js';
import { crearFondo } from './fondos.js';
import { crearImagen, pantalla } from './imagen.js';
import { crearLuz } from './luz.js';
import { crearPista } from './pista.js';
import { crearObjetos } from './objetos.js';
import { crearJugador, crearEstela } from './jugador.js';
import { crearEfectos } from './efectos.js';
import { crearCamara } from './camara.js';
import { MUNDOS, mundoDe } from './mundos.js';
import { VOL_HZ, BOLA } from './datos.js';

const cielo = () =>
  pantalla(`varying vec2 vUv; ${CIELO} void main() { gl_FragColor = vec4(cielo(vUv), 1.0); }`, {
    uCieA: U.uCieA,
    uCieB: U.uCieB,
    uCieC: U.uCieC,
    uCieA0: U.uCieA0,
    uCieB0: U.uCieB0,
    uCieC0: U.uCieC0,
    uOla: U.uOla,
    uOlaP: U.uOlaP,
    uCieG: U.uCieG,
    uCieX: U.uCieX,
    uPantF: U.uPantF,
  });
// trim of the blocks and floor of each world: color; roughness, metal, width of the trim, depth of its groove; the floor has roughness, metal, how much of the skin shows and mirror
const VESTIR = {
  vinilo: {
    marco: [0.1, 0.1, 0.115],
    marcoM: [0.22, 0.9, 0.09, 1],
    piso: [0.018, 0.018, 0.024],
    pisoM: [0.17, 0.2, 0.35, 1.0],
    escala: 0.5,
  },
  piano: {
    marco: [0.012, 0.011, 0.012],
    marcoM: [0.1, 0.1, 0.12, 1],
    piso: [0.016, 0.012, 0.012],
    pisoM: [0.1, 0.05, 0.1, 1.25],
    escala: 0.5,
  },
  cinta: {
    marco: [0.055, 0.032, 0.022],
    marcoM: [0.28, 0.1, 0.11, 1],
    piso: [0.075, 0.07, 0.066],
    pisoM: [0.3, 0.8, 0.45, 0.9],
    claro: 0.35,
    escala: 0.5,
  },
  arena: {
    marco: [0.1, 0.055, 0.03],
    marcoM: [0.4, 0.6, 0.08, 1],
    piso: [0.12, 0.078, 0.036],
    pisoM: [0.34, 0.3, 0.75, 0.8],
    claro: 0.35,
    escala: 0.4,
  },
  cristal: {
    marco: [0.42, 0.56, 0.64],
    marcoM: [0.06, 0.1, 0.07, 0.6],
    piso: [0.035, 0.065, 0.09],
    pisoM: [0.07, 0.15, 0.35, 1.4],
    claro: 0.42,
    escala: 0.35,
  },
  organo: {
    marco: [0.6, 0.37, 0.13],
    marcoM: [0.26, 1, 0.05, 1],
    piso: [0.03, 0.02, 0.014],
    pisoM: [0.2, 0.05, 0.4, 1.0],
    escala: 0.5,
  },
  valvulas: {
    marco: [0.42, 0.17, 0.08],
    marcoM: [0.28, 1, 0.07, 1],
    piso: [0.045, 0.046, 0.044],
    pisoM: [0.3, 0.6, 0.5, 0.9],
    escala: 0.5,
  },
  modular: {
    marco: [0.52, 0.52, 0.55],
    marcoM: [0.24, 1, 0.06, 1],
    piso: [0.028, 0.03, 0.036],
    pisoM: [0.24, 0.5, 0.5, 1.0],
    claro: 0.45,
    escala: 0.5,
  },
};
// a small studio of soft boxes: what metals and glass have to reflect
function estudio(r) {
  const e = new THREE.Scene(),
    pm = new THREE.PMREMGenerator(r),
    pone = (x, y, z, w, h, k, c = 0xffffff) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }),
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      e.add(m);
    };
  e.background = new THREE.Color(0.035, 0.04, 0.055);
  pone(-6, 9, 5, 9, 4, 7, 0xfff1de);
  pone(8, 6, 6, 2, 9, 4, 0xcfe0ff);
  pone(0, 5, -10, 16, 3, 2.4, 0xaecbff);
  pone(-10, 1, -2, 2, 7, 2.2, 0xffd9b8);
  pone(0, -8, 0, 20, 20, 0.12, 0x8890b0);
  const t = pm.fromScene(e, 0.03).texture;
  pm.dispose();
  return t;
}
export function crearEscena(lienzo) {
  const imagen = crearImagen(lienzo),
    luz = crearLuz(),
    fondo = new THREE.Scene(),
    juego = new THREE.Scene(),
    cam = crearCamara(),
    sky = cielo();
  sky.renderOrder = -100;
  fondo.add(sky);
  const telon = pantalla(
    `varying vec2 vUv; uniform sampler2D t; ${ATRAS} void main() { gl_FragColor = vec4(atras(texture2D(t, vUv).rgb, vUv.y), 1.0); }`,
    { t: U.uFondoT, uFranja: U.uFranja },
  );
  telon.renderOrder = -100;
  juego.add(telon);
  juego.environment = fondo.environment = estudio(imagen.r);
  juego.environmentIntensity = 0.85;
  fondo.environmentIntensity = 0.5;
  const sol = new THREE.DirectionalLight(0xffffff, 2.6);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -15, right: 19, top: 13, bottom: -9, near: 1, far: 50 });
  sol.shadow.bias = -0.0006;
  sol.shadow.normalBias = 0.02;
  sol.shadow.radius = 4;
  sol.shadow.intensity = 0.85;
  const contra = new THREE.DirectionalLight(0xffffff, 1.2),
    rell = new THREE.HemisphereLight(0xffffff, 0x222233, 0.55);
  juego.add(sol, sol.target, contra, contra.target, rell);
  const contraF = new THREE.DirectionalLight(0xffffff, 2.4);
  contraF.position.set(7, 6, -9);
  fondo.add(contraF);
  const solF = new THREE.DirectionalLight(0xffffff, 1.9),
    rellF = new THREE.HemisphereLight(0xffffff, 0x222233, 0.7);
  solF.position.set(-6, 9, 8);
  fondo.add(solF, rellF);
  const pista = crearPista(juego, imagen),
    jugador = crearJugador(juego),
    objetos = crearObjetos(juego, jugador.u.uDos),
    estela = crearEstela(juego, jugador.u),
    efectos = crearEfectos(juego, jugador.u);
  const lugar = new THREE.Vector3(),
    pieles = crearTexturas(imagen.r);
  let mundo = MUNDOS[0],
    fondoMundo = null,
    puesto = null;
  const pal = {
      cielo: new THREE.Color(),
      fondo: new THREE.Color(),
      acento: new THREE.Color(),
      segundo: new THREE.Color(),
      llave: new THREE.Color(),
    },
    toques = new Map();
  // how the wave of color goes: seconds since it left (negative when there is none), strength, and the part of the song it brought
  const ola = { t: -1, f: 0, sec: -1 };
  let nuevo = true;
  const api = {
    imagen,
    luz,
    fondo,
    juego,
    cam,
    pista,
    // shape of the picture, width over height
    aspecto(v) {
      cam.aspecto(v);
      pista.aspecto(v);
    },
    objetos,
    jugador,
    estela,
    efectos,
    toques,
    sol,
    contra,
    pal,
    get mundo() {
      return mundo;
    },
    reduce: false,
    ponerMundo(id) {
      mundo = mundoDe(id);
      pista.colores(mundo);
      nuevo = true;
      if (puesto !== mundo.id) {
        puesto = mundo.id;
        pieles.vestir(mundo.id);
        fondoMundo?.quitar();
        fondoMundo = crearFondo(mundo.id, fondo);
        const v = VESTIR[mundo.id];
        U.uMarcoC.value.setRGB(...v.marco);
        U.uMarcoM.value.set(...v.marcoM);
        U.uPisoC.value.setRGB(...v.piso);
        U.uPisoM.value.set(...v.pisoM);
        U.uPisoL.value = v.claro ?? 1;
        U.uSupEsc.value = v.escala;
      }
      return mundo;
    },
    paleta(sec, dt, barre = 0) {
      const p = mundo.secciones[sec] ?? mundo.secciones[4];
      if (nuevo || (sec !== ola.sec && !barre)) {
        ola.t = -1;
      } else if (sec !== ola.sec) {
        U.uNieA0.value.copy(pal.cielo);
        U.uNieB0.value.copy(pal.fondo);
        U.uAcento0.value.copy(pal.acento);
        U.uSegundo0.value.copy(pal.segundo);
        ola.t = 0;
        ola.f = barre;
      }
      ola.sec = sec;
      const va = ola.t >= 0,
        k = nuevo || va ? 1 : 1 - Math.exp(-dt * 5);
      nuevo = false;
      for (const q of Object.keys(pal)) {
        // the lamps are of the whole scene, they can only fade; the rest of the colors is cut by the front
        pal[q].lerp(p[q], q === 'llave' && va ? 1 - Math.exp(-dt * 9) : k);
      }
      U.uNieA.value.copy(pal.cielo);
      U.uNieB.value.copy(pal.fondo);
      U.uAcento.value.copy(pal.acento);
      U.uSegundo.value.copy(pal.segundo);
      sol.color.copy(pal.llave);
      solF.color.copy(pal.llave);
      contraF.color.copy(pal.acento).lerp(pal.fondo, 0.35);
      contra.color.copy(pal.fondo).lerp(pal.acento, 0.5);
      rell.color.copy(pal.fondo).lerp(new THREE.Color(1, 1, 1), 0.4);
      rell.groundColor.copy(pal.cielo);
      rellF.color.copy(rell.color);
      rellF.groundColor.copy(pal.cielo);
    },
    // Draws one picture with everything there is, also what has not come out yet: the card prepares each material the first time
    // it draws it, and in the middle of a jump that is a stumble. It happens behind the loading screen
    calentar() {
      const antes = [];
      for (const s of [juego, fondo]) {
        s.traverse((o) => {
          const g = o.geometry;
          antes.push([o, o.visible, o.frustumCulled, g?.isInstancedBufferGeometry ? g.instanceCount : null]);
          o.visible = true;
          o.frustumCulled = false;
          if (g?.isInstancedBufferGeometry && !g.instanceCount) {
            g.instanceCount = 1;
          }
        });
      }
      imagen.pintar({ fondo, juego, luz, camara: cam.c });
      for (const [o, ve, corta, n] of antes) {
        o.visible = ve;
        o.frustumCulled = corta;
        if (n !== null) {
          o.geometry.instanceCount = n;
        }
      }
    },
    // m: { t, dt, e (state), nivel, analisis, tocaX (x where the camera looks), ver: hide pieces }
    pintar(m) {
      const { t, dt, e, nivel: n, analisis: a } = m;
      let grave = 0,
        vol = 0,
        pul = 0;
      if (a) {
        const k = Math.min(a.graves.length - 1, Math.max(0, Math.floor(t * VOL_HZ)));
        grave = a.graves[k] ?? 0;
        vol = a.volumen[k] ?? 0;
        pul = m.pulso ?? 0;
      }
      const suaviza = api.reduce ? 0.45 : 1;
      U.uT.value = (t + 1000) % 3600;
      U.uPul.value = pul * suaviza;
      U.uGra.value = grave * suaviza;
      U.uVol.value = vol;
      U.uAhora.value = e.x;
      const sec = m.seccion ?? 4;
      api.paleta(sec, dt, m.barre ?? 0);
      cam.mover({
        x: e.x,
        y: e.y,
        modo: e.modo,
        seccion: sec,
        grave: grave * suaviza * (m.respira ?? 1),
        dt,
      });
      m.camara?.(cam);
      if (ola.t >= 0) {
        lugar.set(e.x, e.y + 0.5, 0).project(cam.c);
        const z = 2.2 * ola.t + 0.5 * (1 - Math.exp(-ola.t * 9));
        U.uOla.value.set(lugar.x * 0.5 + 0.5, lugar.y * 0.5 + 0.5, z);
        imagen.final.uAro.value = ola.f * suaviza * Math.min(1, z * 8) * Math.max(0, 1 - z / 0.62) ** 1.5; // the rim goes out early: far away it would look like one more thing to dodge
        ola.t = z > 2.1 ? -1 : ola.t + dt;
      } else {
        U.uOla.value.z = 99;
        imagen.final.uAro.value = 0;
      }
      const cx = cam.mira.x,
        an = cam.ancho * 0.75 + 4;
      sol.position.set(cx - 8, 17, 12);
      sol.target.position.set(cx + 1, 1.5, -1);
      contra.position.set(cx + 2, 15, -9);
      contra.target.position.set(cx, 0, 0);
      luz.empezar(cx - an, cx + an, -4, 13);
      pista.mover({ x: e.x, cx, ancho: an });
      pista.cerca(cx - an, cx + an);
      if (n && !m.sinObjetos) {
        objetos.pintar({
          nivel: n,
          t,
          x: e.x,
          x0: cx - an,
          x1: cx + an,
          luz,
          toques,
          oro: e.oro ?? 0,
          pistas: m.pistas,
          puntos: m.puntos,
          mata: m.mata ?? -1,
          choca: m.choca ?? 0,
          quieto: m.quieto,
          hasta: m.hasta,
          brota: m.brota,
          yo: jugador.grupo.visible ? e.y : null,
          redonda: e.modo === BOLA,
        });
      } else {
        for (const l of Object.values(objetos.lotes)) {
          l.vacia();
        }
        if (jugador.grupo.visible) {
          objetos.pisada(e.x, e.y);
        }
        for (const l of Object.values(objetos.lotes)) {
          l.lista();
        }
      }
      if (jugador.grupo.visible) {
        const c = jugador.u.uUno.value;
        luz.pon(e.x, e.y + 0.5, 2.6, 2.6, c.r * 0.35, c.g * 0.35, c.b * 0.35);
      }
      U.uCx.value = cx;
      // the strip goes from the track to a little above the player
      const fr = U.uFranja.value;
      fr.x = lugar.set(cx, -0.2, 0).project(cam.c).y * 0.5 + 0.5;
      fr.y = lugar.set(cx, Math.max(4.6, e.y + 2.4), 0).project(cam.c).y * 0.5 + 0.5;
      efectos.pintar(m.tFx ?? t);
      imagen.pintar({ fondo, juego, luz, camara: cam.c, foco: jugador.grupo.visible ? lugar.set(e.x, e.y + 0.5, 0) : null });
    },
  };
  return api;
}
