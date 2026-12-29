// Starts everything: downloads with a real bar, builds the house, and runs the clock of the game.
import * as THREE from 'three';
import {crearImagen, CAPA} from './imagen.js';
import {cargarCapas, crearMundo} from './mundo.js';
import {cargarNucleo} from './nucleo.js';
import {cargarMovimiento} from './andar.js';
import {contar, dejarDeContar} from './carga.js';
import {crearCuerpos} from './cuerpos.js';
import {crearJugador} from './jugador.js';
import {crearFotografia, FOTO_W, FOTO_H} from './fotografia.js';
import {crearEntrada} from './entrada.js';
import {U} from './materia.js';
import {cargarObjetos, crearPuertas} from './objetos.js';
import {crearUtileria} from './utileria.js';
import {crearEntes, crearAdela} from './entes.js';
import {crearInterfaz} from './interfaz.js';
import {crearSonido} from './sonido.js';
import {crearCine} from './cine.js';
import {crearCalidad, conPoco} from './calidad.js';
import {crearRetratos} from './retratos.js';
import {crearJuego} from './juego.js';
import {crearLluvia} from './lluvia.js';
import {borrarPartida, guardarAjustes, guardarFinal, leerAjustes, leerFinales} from './guardado.js';

const $ = (s) => document.querySelector(s), carga = $('#carga'), barra = $('#carga i'), dice = $('#carga p'),
      lienzo = $('#lienzo'), ajustes = leerAjustes();
if (new URLSearchParams(location.search).has('calidad')) {
  ajustes.calidad = new URLSearchParams(location.search).get('calidad');
}
const parte = (k, t) => {
  barra.style.transform = `scaleX(${k})`;
  if (t) {
    dice.textContent = t;
  }
};
function rompe(e) {
  console.error(e);
  carga.classList.add('mal');
  dice.innerHTML = `No se pudo abrir la casa.<br><small>${e.message}</small>`;
  const b = document.createElement('button');
  b.textContent = 'Volver a intentar';
  b.onclick = () => location.reload();
  carga.append(b);
}

async function abrir() {
  const renderer = new THREE.WebGLRenderer(
      {canvas: lienzo, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false});
  if (!renderer.capabilities.isWebGL2) {
    throw new Error('Este navegador no tiene WebGL2.');
  }
  renderer.autoClear = false;
  // The material of each triangle is a `flat` value, taken from its last point in WebGL and from its first in Metal: on a Mac the browser
  // rewrote the indices of every mesh, in every drawing, to make up for it. In the house all three
  // points say the same; in a few folds of the bodies they differ by a shade of gloss, which nobody can tell
  const primero = renderer.getContext().getExtension('WEBGL_provoking_vertex');
  primero?.provokingVertexWEBGL(primero.FIRST_VERTEX_CONVENTION_WEBGL);
  renderer.info.autoReset = false;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  let G = null, perdido = false;
  lienzo.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
    perdido = true;
    carga.classList.remove('fuera');
    dice.innerHTML = 'El navegador soltó la tarjeta gráfica.<br><small>Tu partida está guardada.</small>';
    const b = document.createElement('button');
    b.textContent = 'Volver a la casa';
    b.onclick = () => location.reload();
    carga.append(b);
  });
  const entrada = crearEntrada(lienzo, ajustes);
  let sonido = null;
  const suena = (k, o) => sonido?.suena(k, o), ui = crearInterfaz($('#ui'), {entrada, ajustes, suena});
  ui.visible(false);
  const poco = conPoco(ajustes.calidad);
  await contar(
      (n) => !n.startsWith('cuerpos/') || n.endsWith('_l.bin') || !poco,
      (h, t) => parte(
          0.86 * h / t,
          h / t < 0.35    ? 'Trayendo la casa' :
              h / t < 0.7 ? 'Encendiendo las velas' :
                            'Cargando la película'));
  parte(0.01, 'Trayendo la casa');
  const imagen = crearImagen(renderer);
  imagen.sombras(1024);
  const [capas, mundo] = await Promise.all([cargarCapas(renderer, poco ? 512 : 1024), crearMundo(renderer, imagen)]);
  const cuartos = Object.keys(mundo.casa.CUARTOS);
  const [, , nucleo, mov, objetos, cuerpos] = await Promise.all([
    mundo.luces(), mundo.exterior(), cargarNucleo(mundo.casa, ['porteria', 'adela']), cargarMovimiento(), cargarObjetos(),
    crearCuerpos(capas, poco ? '_l' : ''), ...cuartos.map((id) => mundo.cuarto(id))
  ]);
  const cam = new THREE.PerspectiveCamera(60, 1, 0.07, 80);
  for (const c of [CAPA.MOVIL, CAPA.NORA, CAPA.FUERA, CAPA.SOLO_OJO]) {
    cam.layers.enable(c);
  }
  sonido = crearSonido({
    ajustes,
    nucleo,
    cam,
    subtitular: (t, s, q) => {
      if (!ui.e.tSub || ui.e.tSub <= 0) {
        ui.subtitulo(t, s, q);
      }
    }
  });
  await sonido.prepara();
  dejarDeContar();
  parte(0.9, 'Revelando');
  const cuerpo = (n, o = {}) => cuerpos.crear(n, mov.base, {...o, mas: {QUEMA: 1, ...o.mas}}), seVa = {propios: {uVelo: {value: 0}}, mas: {SE_VA: 1}},
        nora = cuerpo('nora', {capa: CAPA.NORA, ...seVa});
  mundo.scene.add(nora.grupo);
  const aparato = new THREE.Group();
  mundo.scene.add(aparato);
  const harrow = objetos.crear('camara', {capa: CAPA.NORA, uSH: nora.uSH, ...seVa});
  aparato.add(harrow);
  const jugador = crearJugador({cuerpo: nora, mov, nucleo, aparato, ajustes}),
        foto = crearFotografia({imagen, scene: mundo.scene, nucleo, jugador, ojo: cam}), puertas = crearPuertas({mundo, objetos, nucleo}),
        util = crearUtileria({scene: mundo.scene, mundo, objetos}),
        entes = crearEntes({scene: mundo.scene, mundo, nucleo, mov, cuerpo, puertas, suena}),
        adela = crearAdela({scene: mundo.scene, mundo, mov, cuerpo, capa: CAPA, nucleo}), cine = crearCine({cam, ui, actua: (...a) => jugador.actuar(...a)});
  // Eleanor never moves: built standing, she lies in her glass bed with the head on the pillow
  const dormida = cuerpo('eleanor');
  dormida.grupo.matrixAutoUpdate = false;
  dormida.grupo.matrix.makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0))
      .setPosition(1.70, -2.42, -1.5);
  dormida.grupo.updateMatrixWorld(true);
  mundo.scene.add(dormida.grupo);
  dormida.pintar = (vis) => {
    const v = dormida.grupo.visible = vis.has('camara');
    if (!v) {
      return;
    }
    const c = mundo.cuartos.camara;
    mundo.sonda('camara', {x: 0.4, y: -2.1, z: -1.5}, dormida.uSH.value);
    for (const m of dormida.mallas) {
      const u = m.material.uniforms;
      u.uCapas.value.copy(c.uCapas.value);
      u.tCubo.value = c.tCubo.value;
    }
  };
  // ---------- size of the picture
  let ultima = null;
  const medir = () => {
    if (!ultima) {
      return;
    }
    const w = Math.max(2, lienzo.clientWidth), h = Math.max(2, lienzo.clientHeight), dpr = window.devicePixelRatio || 1;
    let d = Math.min(ultima.densidad, dpr) * ultima.parte;
    const total = w * h * d * d;
    if (total > ultima.pixeles) {
      d *= Math.sqrt(ultima.pixeles / total);
    }
    renderer.setPixelRatio(1);
    renderer.setSize(Math.round(w * d), Math.round(h * d), false);
    // the first step down also halves the samples: a third of the frame in the big rooms, and it shows less than a smaller picture
    const n = ultima.imagen, muestras = ultima.parte < 0.99 ? Math.min(2, n.muestras) : n.muestras;
    imagen.medida(Math.round(w * d), Math.round(h * d), {...n, muestras});
    // letters grow with the monitor, but slower than it does: a big screen is also looked at from further away
    $('#ui').style.zoom = 1 + 0.75 * Math.min(1.4, Math.max(0, Math.min(w / 1440, h / 810) - 1));
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  };
  let sombra = 0;
  const calidad = crearCalidad({
    aplicar(n) {
      ultima = n;
      if (sombra !== n.sombras) {
        sombra = n.sombras;
        imagen.sombras(n.sombras);
        imagen.lunaSucia();
      }
      medir();
    }
  });
  calidad.modo(ajustes.calidad);
  window.addEventListener('resize', medir);
  parte(0.93);
  await new Promise((ok) => {
    requestAnimationFrame(ok);
  });
  mundo.reflejos(cuartos, 128);
  parte(0.97);
  const pelicula = () => {
    imagen.ajuste.uGris.value = ajustes.pelicula === 'plata' ? 1 : 0;
    imagen.ajuste.uInv.value = ajustes.pelicula === 'negativo' ? 1 : 0;
    ui.negativo(ajustes.pelicula === 'negativo');
  };
  pelicula();
  const x = {
    dormida,
    mundo,
    nucleo,
    jugador,
    foto,
    entrada,
    puertas,
    objetos,
    nora,
    ui,
    suena,
    ajustes,
    cam,
    imagen,
    entes,
    adela,
    util,
    cine,
    sonido,
    scene: mundo.scene,
    borrar: borrarPartida,
    guardarFinal,
    leerFinales,
    cambia(k) {
      guardarAjustes(ajustes);
      sonido.volumenes();
      if (k === 'calidad') {
        calidad.modo(ajustes.calidad);
      }
      if (k === 'brillo') {
        imagen.ajuste.uBrillo.value = ajustes.brillo;
      }
      if (k === 'pelicula') {
        pelicula();
      }
    },
    luzAparato(q) {
      harrow.userData.u.uCapas.value.copy(q.uCapas.value);
      harrow.userData.u.tCubo.value = q.tCubo.value;
    }
  };
  Object.assign(x, crearRetratos({THREE, renderer, x, U, CAPA, W: FOTO_W, H: FOTO_H}));
  imagen.ajuste.uExp.value = 1.7;
  imagen.ajuste.uGrano.value = 0.022;
  imagen.ajuste.uBrillo.value = ajustes.brillo;
  const J = crearJuego(x);
  G = J.G;
  entrada.estado.soltado = () => J.soltado();
  const jugando = () => ['juego'].includes(G.modo);
  // the first click wakes the sound; a click on the picture gives the mouse back to the game, and is not a shot
  window.addEventListener('pointerdown', () => {
    sonido.despertar()
        .then(() => {
          sonido.resto();
        })
        .catch((e) => console.warn('Sin sonido:', e.message));
  }, {capture: true});
  window.addEventListener('keydown', () => {
    sonido.despertar().catch((e) => console.warn('Sin sonido:', e.message));
  });
  lienzo.addEventListener('mousedown', (ev) => {
    if (jugando() && document.pointerLockElement !== lienzo) {
      if (!entrada.estado.libre) {
        ev.stopImmediatePropagation();
      }
      entrada.capturar();
    }
  }, {capture: true});
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && jugando() && !entrada.estado.libre) {
      J.pausa();
    }
  });

  const lluvia = crearLluvia(mundo.scene);
  function pintar() {
    const fuera = mundo.especial?.some((s) => s === 'camino' || s === 'jardin') ?? false;
    lluvia.ver(fuera && !G.alba);
    imagen.humo.x = fuera ? 0.42 : 1;
    if (jugador.estado.oculta) {
      cam.layers.disable(CAPA.NORA);
    } else {
      cam.layers.enable(CAPA.NORA);
    }  // seen from up close, a lock does not want her elbows in the way
    seVa.propios.uVelo.value = G.modo === 'cine' ? 0 : jugador.estado.velo;  // only the game's own lens gets on her neck
    renderer.info.reset();
    imagen.sombraLuna(mundo.scene, mundo.estado.luna);
    // the shadows of the flash are drawn while it burns; the wire cooling down afterwards lives off the last ones
    if (foto.activa() && (foto.estado.t < 0.4 || foto.estado.faro)) {
      imagen.sombraFlash(mundo.scene);
    }
    imagen.cuadro(mundo.scene, cam);
    J.despuesDePintar();
  }
  let antes = performance.now(), auto = true;
  const medidas = {cuadros: [], n: 0};
  function bucle(n) {
    requestAnimationFrame(bucle);
    if (perdido) {
      return;
    }
    const dt = (n - antes) / 1000;
    antes = n;
    if (!auto) {
      return;
    }
    try {
      J.avanzar(Math.min(0.1, Math.max(0.0005, dt)));
      pintar();
    } catch (e) {
      auto = false;
      carga.classList.remove('fuera');
      rompe(e);
      return;
    }
    if (jugando()) {
      calidad.medir(dt);
    }
    medidas.cuadros[medidas.n++ % 240] = dt;
  }
  J.titulo();
  J.avanzar(1 / 60);
  pintar();
  parte(1, 'Lista');
  setTimeout(() => carga.classList.add('fuera'), 250);
  requestAnimationFrame((n) => {
    antes = n;
    bucle(n);
  });
  window.juego = {
    J,
    G,
    H: J.H,
    x,
    U,
    THREE,
    renderer,
    calidad,
    medidas,
    ...x,
    pintar,
    avanzar(s, p = 1 / 60) {
      for (let k = 0; k < Math.round(s / p); k++) {
        J.avanzar(p);
        if (G.retratar || foto.estado.quemar) {
          pintar();
        }
      }
    },
    auto(v) { auto = v; },
    get estado() {
      return {
        modo: G.modo,
        sala: G.aqui,
        pos: jugador.estado.pos.toArray().map((v) => Math.round(v * 100) / 100),
        salud: J.P?.salud,
        cuadros: J.P?.cuadros,
        hechos: [...J.H],
        objetivo: J.objetivo()?.hasta
      };
    }
  };
  window.listo = true;
}
abrir().catch(rompe);
