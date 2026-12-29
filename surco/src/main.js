// Entry point: joins the parts and decides what is on screen.
import * as THREE from 'three';
import { crearNucleo } from './nucleo.js';
import { crearAudio } from './audio.js';
import { crearEscena } from './escena.js';
import { crearPartida } from './partida.js';
import { crearGiro, alturasDe, DURA_VUELVE } from './giro.js';
import { crearSonidos } from './sonidos.js';
import { crearGuardado } from './guardado.js';
import { crearEntrada, nombreTecla } from './entrada.js';
import { crearCalidad } from './calidad.js';
import { crearLetreros } from './letreros.js';
import { crearMaestro } from './maestro.js';
import { crearMenu, crearHud, h } from './menu.js';
import { PROPIAS } from './propias.js';
import { mundoPara, nombreTono } from './caracter.js';
import { huellaDe } from './huella.js';
import { abre, notasDe } from './premios.js';
import { S, CUERDA, NAVE, ONDA, CUBO, TECLA, NOTA_ORO, CLIMAX, pico, PASOS } from './datos.js';

const url = new URLSearchParams(location.search),
  GRABAR = url.has('grabar'),
  carga = window.carga ?? {},
  avance = window.avanceCarga ?? (() => {}),
  $ = (q) => document.querySelector(q);
const lienzo = $('#lienzo'),
  raiz = $('#ui'),
  guardado = crearGuardado(),
  G = guardado.d,
  A = G.ajustes,
  audio = crearAudio(),
  sonidos = crearSonidos(audio);
avance(0.05, 'Afinando los instrumentos…');
const nucleo = await crearNucleo(carga.wasm);
avance(0.2);
const esc = crearEscena(lienzo),
  giro = crearGiro(esc),
  letreros = crearLetreros(esc.juego);
avance(0.35);
const app = {
    modo: 'carga',
    telon: 0,
    muestra: false,
    tFx: 0,
    cae: 0,
    dificultad: 1,
    espera: 0,
    camaraFija: null,
    esperas: [],
    tuyas: [],
    rival: null,
    sec: -1,
    racha: 0,
    brio: 0,
    dtMax: 0,
  },
  abiertas = new Map();
const espera = (s) =>
  GRABAR
    ? Promise.resolve()
    : new Promise((ok) => {
        app.esperas.push({ s, ok });
      });
const tinte = (c) => `#${c.getHexString()}`,
  partes = (v) => `${Math.floor(v * 100)} %`;

// --- what happens in the level, turned into light, movement and sound
let nota = 0;
const donde = (x) => Math.max(-0.6, Math.min(0.6, (x - esc.cam.mira.x) / (esc.cam.ancho * 0.5)));
// Pressing right on the beat is what the game is about, so it answers: a thin ring and a bell of the song's own scale that climbs
function aTiempo(p, x, X, c) {
  const v = p.nivel.teclas;
  let d = 1e9;
  for (let i = 0; i < v.length; i += 2) {
    d = Math.min(d, Math.abs(v[i] - x.n));
  }
  d /= PASOS;
  if (d > 0.03) {
    app.racha = d > 0.07 ? 0 : app.racha;
    return;
  }
  app.racha++;
  esc.efectos.aro(X, x.y + 0.5, c, 1.25 + 0.05 * Math.min(12, app.racha), 0.3);
  app.brio = 0.9;
  sonidos.toca('clavo', { x: donde(X), cual: app.racha - 1, vol: 0.7 + 0.03 * Math.min(10, app.racha) });
  if (app.racha === 10 || app.racha % 25 === 0) {
    hud.dice(`${app.racha} a tiempo`, 1.1, 'chico');
  }
}
function suceso(x) {
  const p = partida.p,
    n = p.nivel,
    e = p.e,
    J = esc.jugador,
    t = x.n / PASOS,
    X = n.X(t),
    g = e.grav,
    dos = J.u.uDos.value,
    ac = esc.pal.acento,
    F = esc.efectos,
    o = x.obj >= 0 ? n.obj[x.obj] : null,
    so = (q, k = {}) => {
      if (app.modo !== 'menu') {
        sonidos.toca(q, { x: donde(X), ...k });
      }
    };
  if (o) {
    esc.toques.set(x.obj, t);
  }
  if (x.que & S.MUERE) {
    return;
  }
  if (x.que & S.SUELTA) {
    esc.pista.V.uVib.value.set(X, 0.55, 0, 0);
    F.salto(X, x.y, 1, ac);
    F.aro(X, x.y + 0.3, ac, 1.6, 0.35);
    J.golpe(-10);
    so('suelta', { cual: nota++ });
  } else if (x.que & S.TENSA) {
    so('tensa');
  } else if (x.que & S.TRAMPOLIN) {
    F.aro(X, x.y + 0.4, F.tono(ac, 1.6).clone(), 2.8);
    F.salto(X, x.y, g, ac);
    J.golpe(-11);
    esc.cam.golpe(0.12);
    so('trampolin');
  } else if (x.que & S.ORBE) {
    F.estalla(o ? o.x + o.w / 2 : X, o ? o.y + o.h / 2 : x.y, ac, 16, 6);
    J.golpe(-8);
    so('orbe', { cual: nota++ });
  } else if (x.que & S.SALTO) {
    if (e.modo === NAVE) {
      so('empuje');
    } else if (e.modo === ONDA) {
      so('gira');
      F.estalla(X, x.y + 0.15, dos, 5, 3);
    } else {
      F.salto(X, x.que & S.VOLTEO ? x.y + 0.5 : g > 0 ? x.y : x.y + 1, g, ac);
      J.golpe(-5);
      so(x.que & S.VOLTEO ? 'gira' : 'salto', { cual: nota++ });
    }
    if (app.modo === 'juego' && !p.auto) {
      aTiempo(p, x, X, dos);
    }
  }
  if (x.que & S.VOLTEO) {
    so('volteo', { cual: g > 0 ? 1 : 0, vol: 0.8 });
    F.aro(X, x.y + 0.5, dos, 2.2, 0.4);
  }
  if (x.que & S.CAE && e.modo !== NAVE && e.modo !== ONDA) {
    const y = e.modo === CUERDA ? x.y : g > 0 ? x.y : x.y + 1;
    F.cae(X, y, g, ac);
    J.golpe(6);
    if (e.modo === CUERDA) {
      esc.pista.V.uVib.value.set(X, -0.22, 0, 0);
    }
    const debajo = n.obj.find((q) => q.tipo === TECLA && X > q.x - 0.4 && X < q.x + q.w + 0.4 && Math.abs(q.y + q.h - y) < 0.12);
    if (debajo) {
      esc.toques.set(debajo.i, t);
      so('tecla', { cual: Math.round(debajo.y * 2 + debajo.i) });
    } else {
      const b = n.obj.find(
        (q) =>
          q.tipo <= 1 && X > q.x - 0.4 && X < q.x + q.w + 0.4 && (g > 0 ? Math.abs(q.y + q.h - y) : Math.abs(q.y - y)) < 0.12,
      );
      if (b) {
        esc.toques.set(b.i, t);
      }
      so('cae');
    }
  }
  if (x.que & S.CAMBIA) {
    F.aro(X, x.y + 0.5, dos, 5, 0.6);
    F.aro(X, x.y + 0.5, ac, 3, 0.5);
    esc.cam.golpe(0.2);
    so('portal');
  }
  if (x.que & S.RECOGE) {
    F.estalla(X + 0.2, x.y + 1.2, new THREE.Color(1.6, 0.9, 0.2), 30, 7);
    so('oro');
    if (app.modo === 'juego') {
      // the first one says what it is for
      hud.dice(
        `Nota de oro ${[0, 1, 2].filter((k) => e.oro & (1 << k)).length} de 3${G.visto.oro ? '' : ': abren caras y estelas'}`,
        G.visto.oro ? 1.3 : 3,
        'chico',
      );
      G.visto.oro = 1;
      entrada.vibra(60, 0.4 * A.sacude);
    }
  }
}
function avisa(que, x) {
  const p = partida.p;
  if (que === 'suceso') {
    suceso(x);
    return;
  }
  if (que === 'empieza') {
    app.mata = -1;
    if (giro.fin) {
      giro.terminar();
      cartel.hidden = true;
    }
    esc.toques.clear();
    esc.jugador.reiniciar();
    esc.jugador.ver(true);
    esc.estela.vaciar();
    esc.cam.saltar();
    nota = 0;
    app.racha = 0;
    letreros.limpiar();
    app.kp = 0;
    if (p.intento > 1 || app.modo !== 'juego') {
      app.brota = 0;
    }
    hud?.ensena(null);
    if (app.modo === 'juego') {
      hud.intento(p.practica ? 'Práctica' : `Intento ${p.intento}`);
      p.guia = A.guias && (app.dificultad === 0 || p.practica);
      p.dificulta = app.dificultad;
      p.nivel.trazo = app.trazo;
      maestro.prepara();
    }
  }
  if (que === 'aguarda') {
    maestro.aguarda(x);
  }
  if (que === 'sigue') {
    maestro.sigue(x);
  }
  if (que === 'pronto') {
    maestro.pronto();
    sonidos.toca('borra', { vol: 0.5, musical: false });
  }
  if (que === 'choque') {
    const e = p.e;
    esc.efectos.romper(e.x, e.y + e.medio, 9, e.vy, esc.jugador.u.uUno.value, esc.jugador.u.uDos.value);
    esc.jugador.ver(false);
    if (e.ultimo >= 0) {
      esc.toques.set(e.ultimo, p.t);
    }
    if (app.modo === 'menu') {
      return;
    }
    esc.cam.golpe(1);
    entrada.vibra(150, 0.9 * A.sacude);
    audio.frenar(0.32);
    sonidos.toca('choque', { x: donde(e.x), musical: false });
    app.espera = 0.52;
    if (app.modo === 'juego') {
      const antes = guardado.marca(app.cancion.huella, app.dificultad)?.mejor ?? 0,
        parte = p.t / p.nivel.dura,
        record = !p.practica && anota(parte) && p.t > 5,
        sobre = record ? `${antes > 0 ? 'Nuevo récord' : 'Llegaste a'}: ${partes(parte)}` : null;
      if (record) {
        app.espera = 0.85;
        setTimeout(() => {
          sonidos.toca('record');
        }, 160);
      }
      if (A.guias) {
        // the first times there has to be time to see what it was
        app.espera = p.intento <= 3 && app.dificultad <= 1 ? 1.05 : Math.max(app.espera, 0.62);
        const razon = maestro.choca();
        app.mata = razon.mata;
        hud.ensena(null);
        hud.avisa({ sobre, ...razon }, app.espera + 1.5, 'mal');
      } else if (record) {
        hud.dice(sobre, 1.5);
      }
    }
  }
  if (que === 'final') {
    terminar();
  }
  if (que === 'punto') {
    const pone = p.puntos.length > 0 && p.marcaT === p.t;
    sonidos.toca(pone ? 'punto' : 'borra');
    // the point stays a beat or two behind, out of the picture: without words nobody who plays in silence would know
    hud.dice(pone ? 'Punto guardado' : 'Punto borrado', 1.1, 'chico');
  }
}
const partida = crearPartida({ nucleo, audio, avisa });
partida.p.manual = GRABAR;
const anota = (parte) => {
  const p = partida.p;
  // what the machine plays is not a record of anyone
  if (p.auto) {
    return false;
  }
  return guardado.anotar(app.cancion.huella, app.dificultad, {
    parte,
    saltos: p.saltos,
    oro: p.e.oro,
    ruta: p.teclas,
    huella: p.nivel.huella,
  });
};

// --- songs
const mono = (b) => {
  const n = b.length,
    m = new Float32Array(n),
    c = b.numberOfChannels;
  for (let k = 0; k < c; k++) {
    const d = b.getChannelData(k);
    for (let i = 0; i < n; i++) {
      m[i] += d[i] / c;
    }
  }
  return m;
};
// The module holds one song at a time and several screens ask for it: whoever needs it waits for its turn, or a level would be
// made with the hits of another song
let fila = Promise.resolve();
const porTurno = (f) => {
  const r = fila.then(f);
  // the one who asked gets the error; the next one in line only needs to know that it is free
  fila = r.then(
    () => {},
    () => {},
  );
  return r;
};
const PEOR = (t) => Object.assign(new Error(t), { propio: true });
async function abrir(s) {
  if (abiertas.has(s.id)) {
    return abiertas.get(s.id);
  }
  const bytes =
      s.bytes ??
      (s.id === 'primer-surco' && carga.cancion
        ? carga.cancion.slice(0)
        : await (await fetch(`recursos/${s.id}.m4a`)).arrayBuffer()),
    huella = s.huella ?? huellaDe(bytes),
    t0 = performance.now();
  let buffer;
  try {
    buffer = await audio.decodificar(bytes.slice(0));
  } catch (e) {
    console.warn('No se pudo decodificar:', e.message);
    throw PEOR('Este navegador no sabe leer ese archivo. Prueba con uno MP3, M4A, WAV, OGG o FLAC.');
  }
  if (buffer.duration < 15) {
    throw PEOR('Es muy corta: necesito al menos 15 segundos de música.');
  }
  if (buffer.duration > 600) {
    throw PEOR('Es muy larga: el máximo son 10 minutos.');
  }
  const pcm = mono(buffer);
  audio.nivelar(buffer, pcm);
  const t1 = performance.now(),
    alturas = alturasDe(pcm);
  let m = 0;
  for (let i = 0; i < pcm.length; i += 7) {
    m = Math.max(m, Math.abs(pcm[i]));
  }
  if (m < 0.002) {
    throw PEOR('Ese archivo está en silencio.');
  }
  if (giro.activo) {
    giro.alturas(alturas);
    if (app.modo === 'giro') {
      sonidos.toca('parte');
    }
  }
  const a = await porTurno(async () => {
    app.puesta = null;
    const v = await nucleo.analizar(pcm, (p) => {
      giro.avance(p * 0.96);
    });
    app.puesta = buffer;
    return v;
  });
  if (a.pulsos.length < 8 || a.golpes.length < 8) {
    throw PEOR('No encontré un ritmo que seguir en ese archivo.');
  }
  const N = 72,
    onda = [],
    sec = [];
  for (let i = 0; i < N; i++) {
    const t = ((i + 0.5) / N) * a.dura;
    onda.push(Math.round(100 * pico(a, (i / N) * a.dura, ((i + 1) / N) * a.dura) ** 0.9));
    sec.push(a.secciones[seccionEn(a, t)]?.tipo ?? 4);
  }
  const c = {
    ...s,
    bytes: undefined,
    huella,
    buffer,
    analisis: a,
    alturas,
    onda,
    secciones: sec.join(''),
    dura: a.dura,
    bpm: Math.round(a.bpm),
    variable: a.variable,
    tono: s.tono ?? a.tono,
    mayor: s.mayor ?? a.mayor,
    mundo: s.mundo ?? mundoPara(a),
    tiempos: { decodifica: t1 - t0, analisis: a.ms },
  };
  for (const k of abiertas.keys()) {
    if (abiertas.size > 1) {
      abiertas.delete(k);
    }
  }
  abiertas.set(s.id, c);
  return c;
}
// (two songs at most stay decoded: each one weighs about 35 MB)
const seccionEn = (a, t) => {
  let k = 0;
  while (k + 1 < a.secciones.length && t >= a.secciones[k + 1].t0) {
    k++;
  }
  return k;
};
async function montar(c, dificultad, mundo, vale = () => true) {
  const nivel = await porTurno(async () => {
    // coming back to an earlier song means reading it again
    if (app.puesta !== c.buffer) {
      app.puesta = null;
      await nucleo.analizar(mono(c.buffer), () => {});
      app.puesta = c.buffer;
    }
    return nucleo.generar(dificultad, c.huella);
  });
  if (!vale()) {
    return null;
  }
  esc.ponerMundo(mundo && mundo !== 'auto' ? mundo : c.mundo);
  esc.objetos.preparar(nivel, c.analisis);
  partida.cargar({ cancion: c, nivel, analisis: c.analisis });
  app.cancion = c;
  app.nivel = nivel;
  app.dificultad = dificultad;
  app.trazo = nucleo.trazo(nivel);
  app.pistas = nivel.acciones
    .filter((q) => q.tipo !== 1)
    .map((q) => ({ t: q.tipo === 2 ? q.suelta : q.t, x: nivel.X(q.t), y: app.trazo.en(q.t) }))
    .sort((a, b) => a.t - b.t);
  sonidos.tonoDe(c.tono);
  hud.datos({
    onda: c.onda,
    secciones: c.secciones,
    mundo: esc.mundo.id,
    mejor: guardado.marca(c.huella, dificultad)?.mejor ?? 0,
  });
  return nivel;
}

// --- the trick: from the file to the track
const cartel = h(
  'div.giro.fuera',
  { hidden: true },
  h('h2'),
  h('p', { role: 'status' }),
  h('small', {}, 'Tu canción nunca sale de este equipo'),
  h('i.salta', {}, 'Pulsa para ir más rápido'),
);
raiz.append(cartel);
let tuya = false;
const dice = (t, p) => {
  cartel.hidden = false;
  cartel.classList.remove('fuera', 'fin');
  if (t !== null) {
    cartel.children[0].textContent = t;
  }
  // a promise about somebody's file, out of place with a song of the game
  cartel.children[2].hidden = !tuya;
  cartel.children[1].textContent = p;
};
let turnoJuego = 0;
async function jugar(s, { dificultad = G.dificultad, mundo = null, practica = false, rival = null, auto = false } = {}) {
  const mio = ++turnoJuego;
  app.auto = auto;
  menu.cerrar();
  partida.dejar();
  hud.ver(false);
  letreros.limpiar();
  app.modo = 'giro';
  app.brota = 0;
  app.prisa = false;
  // the first time there is no hurry: this is what the game is about
  cartel.classList.toggle('prisa', !G.visto.giro);
  app.rival = rival;
  app.practica = practica;
  giro.empezar();
  esc.ponerMundo(mundo && mundo !== 'auto' ? mundo : (s.mundo ?? 'vinilo'));
  audio.apagar(false);
  const primera = !G.visto.giro;
  tuya = !PROPIAS.some((q) => q.id === s.id);
  dice(s.nombre, 'Leyendo la canción…');
  const nueva = !abiertas.has(s.id);
  try {
    await espera(0.12);
    const c = await abrir(s);
    if (mio !== turnoJuego) {
      return null;
    }
    const a = c.analisis;
    giro.alturas(c.alturas, (q) => a.secciones[seccionEn(a, q * a.dura)]?.tipo ?? 4);
    giro.color();
    esc.ponerMundo(mundo && mundo !== 'auto' ? mundo : c.mundo);
    dice(
      primera ? 'Esta onda es la canción' : null,
      primera
        ? `«${s.nombre}», de principio a fin`
        : `${a.golpes.length} golpes · ${a.variable ? 'tempo que respira, ' : ''}${Math.round(a.bpm)} pulsos por minuto · ${nombreTono(c.tono, c.mayor)}`,
    );
    giro.avance(1);
    for (let i = 0; i < 4; i++) {
      sonidos.toca('parte', { cual: i, espera: 0.09 * i });
    }
    const nivel = await montar(c, dificultad, mundo, () => mio === turnoJuego);
    if (!nivel) {
      return null;
    }
    if (!c.propia && nueva) {
      guardarTuya(c, s.bytes);
    }
    G.ultima = { id: s.id, dificultad };
    G.dificultad = dificultad;
    guardado.guardar();
    await espera(primera ? 1.7 : nueva ? 1.15 : 0.7);
    // who you are and what you are after, before the first jump
    dice(
      primera ? 'Ahora es tu camino' : null,
      primera
        ? 'Eres el cubo. Llega al final sin chocar'
        : `Nivel listo en ${((c.tiempos.analisis + nivel.ms) / 1000).toFixed(1)} s · probado ${nivel.probadas.toLocaleString('es-MX')} veces`,
    );
    await espera(primera ? 1.1 : nueva ? 0.75 : 0.35);
    if (mio !== turnoJuego) {
      return null;
    }
    app.pista = true;
    esc.pista.cargar(nivel, a);
    giro.doblar();
    // at its own speed: it has to end when the player hops off the wave
    sonidos.toca('dobla', { musical: false });
    return { ...c.tiempos, nivel: nivel.ms };
  } catch (e) {
    if (mio !== turnoJuego) {
      return null;
    }
    if (!e.propio) {
      console.error(e);
    }
    giro.terminar();
    cartel.hidden = true;
    app.modo = 'menu';
    menu.solo('error', {
      texto: e.propio ? e.message : 'Algo falló al preparar el nivel. Inténtalo otra vez o prueba con otro archivo.',
    });
    return null;
  }
}
async function guardarTuya(c, bytes) {
  if (!bytes) {
    return;
  }
  const f = {
    id: c.id,
    huella: c.huella,
    nombre: c.nombre,
    bytes,
    dura: c.dura,
    onda: c.onda,
    secciones: c.secciones,
    bpm: c.bpm,
    variable: c.variable,
    tono: c.tono,
    mayor: c.mayor,
    mundo: c.mundo,
    cuando: Date.now(),
  };
  await guardado.guardarCancion(f);
  app.tuyas = await guardado.canciones();
  menu.extra.tuyas = app.tuyas;
}
async function recibir(archivo) {
  if (!archivo) {
    return;
  }
  if (archivo.size > 250e6) {
    menu.solo('error', { texto: 'Ese archivo pesa demasiado. Usa uno de menos de 250 MB.' });
    return;
  }
  acepta();
  await despertar();
  const bytes = await archivo.arrayBuffer(),
    huella = huellaDe(bytes),
    pr = PROPIAS.find((q) => q.huella === huella),
    nombre =
      archivo.name
        .replace(/\.[^.]+$/, '')
        .replace(/_/g, ' ')
        .slice(0, 48) || 'Tu canción';
  jugar(pr ? { ...pr, propia: true } : { id: huella, huella, nombre, bytes });
}

// --- moving between screens
function terminar() {
  const p = partida.p;
  if (app.modo === 'menu') {
    demo();
    return;
  }
  const e = p.e,
    F = esc.efectos;
  for (let i = 0; i < 6; i++) {
    F.estalla(e.x + 2 + i * 1.6, 2.5 + ((i * 37) % 5), i % 2 ? esc.pal.acento : esc.pal.segundo, 26, 9);
  }
  F.aro(e.x, e.y + 0.5, esc.pal.acento, 9, 1.1);
  if (app.modo === 'repite') {
    audio.parar(0.4);
    menu.solo('final', app.resumen);
    app.modo = 'final';
    hud.ver(false);
    return;
  }
  sonidos.toca('final');
  const m0 = guardado.marca(app.cancion.huella, app.dificultad),
    primera = !(m0?.mejor >= 1),
    oro = p.e.oro,
    pr = p.practica;
  const notas0 = notasDe(G.marcas);
  if (!pr) {
    app.ruta = p.teclas.slice();
    anota(1);
  }
  const notas1 = notasDe(G.marcas);
  const m = guardado.marca(app.cancion.huella, app.dificultad),
    n = p.nivel;
  let er = 0,
    k = 0;
  // how far from the beat: only the presses and releases that the level put on a hit; the ship is flown by eye
  for (const a of n.acciones) {
    if (a.tipo === 1 || n.tramos.findLast((q) => q.t0 <= a.t + 0.001)?.modo === NAVE) {
      continue;
    }
    let c = 9;
    for (let i = a.tipo === 2 ? 1 : 0; i < p.teclas.length; i += 2) {
      c = Math.min(c, Math.abs(p.teclas[i] / PASOS - a.t));
    }
    if (c < 0.18) {
      er += c;
      k++;
    }
  }
  app.resumen = {
    nombre: app.cancion.nombre,
    id: app.cancion.huella,
    dificultad: app.dificultad,
    parte: 1,
    premios: abre(notas0, notas1),
    notas: notas1,
    intentos: pr ? p.intento : (m?.intentos ?? 1),
    saltos: p.saltos,
    oro,
    huella: p.nivel.huella & 65535,
    practica: pr,
    primera,
    precision: k ? Math.round((1000 * er) / k) : 0,
    rival: app.rival,
    onda: { onda: app.cancion.onda, secciones: app.cancion.secciones, mundo: esc.mundo.id },
  };
  app.modo = 'final';
  hud.ver(false);
  const L = esc.pista.largo,
    al = app.cancion.alturas,
    alto = (x) => {
      let v = 0;
      const k = Math.floor((x / L) * al.length);
      for (let i = Math.max(0, k - 24); i < Math.min(al.length, k + 24); i++) {
        v = Math.max(v, al[i]);
      }
      return v;
    },
    ch = pr ? [] : (m?.choques ?? []),
    filas = new Map(),
    pasoC = Math.min(0.09, 1.2 / Math.max(1, ch.length)),
    clavos = ch.map((v, i) => {
      const x = p.nivel.X((v / 1000) * p.nivel.dura),
        f = Math.round((x / L) * 46),
        fila = filas.get(f) ?? 0;
      filas.set(f, fila + 1);
      return { x, y: alto(x), fila, t: -DURA_VUELVE - 0.1 - i * pasoC, gira: i % 2 ? 2 : -2 };
    });
  const de = DURA_VUELVE + 0.25 + ch.length * pasoC;
  p.nivel.obj
    .filter((o) => o.tipo === NOTA_ORO && oro & (1 << o.sub))
    .forEach((o, i) => {
      const f = Math.round((o.x / L) * 46);
      clavos.push({ x: o.x, y: alto(o.x), fila: (filas.get(f) ?? 0) + 0.6, t: -de - i * 0.2, oro: true });
      sonidos.toca('oro', { espera: de + 0.2 + i * 0.2, vol: 0.7 });
    });
  ch.forEach((v, i) => {
    if (i % Math.ceil(ch.length / 24) === 0) {
      sonidos.toca('pulso', { espera: DURA_VUELVE + 0.3 + i * pasoC, vol: 0.35, musical: false });
    }
  });
  giro.volver();
  giro.clavar(clavos);
  esc.estela.vaciar();
  app.sale = { x: e.x, y: e.y };
  app.tarda = de + 1.3;
  tuya = false;
  dice(
    app.cancion.nombre,
    pr
      ? 'Completa en práctica'
      : app.resumen.intentos === 1
        ? 'Completa a la primera'
        : `Completa en ${app.resumen.intentos} intentos`,
  );
  cartel.classList.add('fin');
  sonidos.toca('dobla', { espera: 0.35, vol: 0.6 });
}
async function demo() {
  app.modo = 'menu';
  const mio = turnoJuego,
    sigue = () => mio === turnoJuego && app.modo === 'menu',
    c = app.cancion ?? (await abrir({ ...PROPIAS[0], propia: true }));
  // another song may have been chosen while this one was being prepared
  if (!sigue()) {
    return;
  }
  if (!app.nivel || app.nivelDemo !== app.nivel) {
    if (!(await montar(c, 1, null, sigue))) {
      return;
    }
    app.nivelDemo = app.nivel;
    esc.pista.cargar(app.nivel, c.analisis);
  }
  const s = c.analisis.secciones.find((q) => q.tipo === CLIMAX) ?? c.analisis.secciones[0];
  partida.empezar({ auto: true, t: Math.max(0, s.t0 - 9), sonar: audio.despierto && !GRABAR });
  audio.apagar(!app.muestra, 0.4);
}
// The card of a song shows that song: its best part, at the chosen difficulty and in the chosen world, played by the machine
let turnoMuestra = 0;
async function muestra(s, { dificultad, mundo }) {
  const mio = ++turnoMuestra,
    juego = turnoJuego,
    sigue = () => mio === turnoMuestra && juego === turnoJuego && app.modo === 'menu' && menu.abierta === 'cancion';
  try {
    // someone going through the difficulties with the arrows does not need them all
    await espera(0.22);
    if (!sigue()) {
      return;
    }
    const c = await abrir(s),
      misma = app.cancion === c && partida.p.fase === 'corre';
    if (!sigue()) {
      return;
    }
    app.telon = 0.9;
    await espera(0.16);
    // another difficulty or another world of the same song goes on from the same place
    const iba = misma && app.muestra ? partida.p.t : null;
    if (!(await montar(c, dificultad, mundo, sigue))) {
      return;
    }
    app.nivelDemo = app.nivel;
    esc.pista.cargar(app.nivel, c.analisis);
    const cl = c.analisis.secciones.find((q) => q.tipo === CLIMAX) ?? c.analisis.secciones[0];
    app.muestra = true;
    partida.empezar({ auto: true, t: iba ?? Math.max(0, cl.t0 - 2.2), sonar: audio.despierto && !GRABAR });
    audio.apagar(false, 0.5);
  } catch (e) {
    // the card still works: the reason is told when the person presses play
    console.warn('No se pudo mostrar la canción:', e.message);
  } finally {
    if (mio === turnoMuestra) {
      app.telon = 0;
    }
  }
}
// Whoever starts to play has already read the note about the lights
function acepta() {
  if (!A.avisado) {
    A.avisado = true;
    guardado.guardar();
    hace.ajustes();
  }
}
async function despertar() {
  if (!audio.despierto) {
    await audio.despertar();
    audio.volumen(A.musica, A.efectos);
  }
}
function pausa() {
  if (app.modo === 'cuenta') {
    clearTimeout(app.tCuenta);
    cuenta.hidden = true;
  } else if (app.modo !== 'juego') {
    return;
  }
  if (partida.p.fase === 'choque') {
    partida.reintentar();
  }
  partida.pausar();
  app.modo = 'pausa';
  hud.ver(false);
  const c = app.cancion;
  sonidos.toca('vuelve');
  menu.solo('pausa', {
    nombre: c.nombre,
    dificultad: app.dificultad,
    parte: partida.parte,
    practica: partida.p.practica,
    onda: { onda: c.onda, secciones: c.secciones, mundo: esc.mundo.id },
    ahora: maestro.ahora(),
  });
}
const cuenta = h('div.cuenta-atras', { hidden: true });
raiz.append(cuenta);
let turnoSigue = 0;
async function seguir() {
  menu.cerrar();
  const mio = ++turnoSigue;
  await despertar();
  if (mio !== turnoSigue || app.modo !== 'pausa' || menu.abierta) {
    return;
  }
  app.modo = 'cuenta';
  hud.ver(true, partida.p.practica);
  let n = 3;
  cuenta.hidden = false;
  const va = () => {
    if (n === 0) {
      cuenta.hidden = true;
      app.modo = 'juego';
      partida.seguir();
      return;
    }
    cuenta.textContent = String(n);
    sonidos.toca('pulso', { cual: n === 1 ? 1 : 0, musical: false, vol: 0.6 });
    n--;
    app.tCuenta = setTimeout(va, 380);
  };
  va();
}
function correr(practica = app.practica) {
  menu.cerrar();
  app.practica = practica;
  app.modo = 'juego';
  audio.apagar(false, 0.05);
  hud.ver(true, practica);
  partida.empezar({ practica });
}
const hace = {
  archivo: () => {
    despertar();
    selector.value = '';
    selector.click();
  },
  elegir: (s, propia) => {
    menu.ir('cancion', { s: { ...s, propia }, propia });
  },
  muestra,
  jugar: async (s, o) => {
    acepta();
    await despertar();
    jugar(s, o);
  },
  quitar: async (s) => {
    await guardado.quitarCancion(s.id);
    if (G.ultima?.id === s.id) {
      G.ultima = null;
      guardado.guardar();
    }
    menu.extra.tuyas = app.tuyas = await guardado.canciones();
    menu.solo('inicio');
  },
  buscarCancion: (id) => {
    const q = PROPIAS.find((v) => v.id === id || v.huella === id);
    return q ? { ...q, propia: true } : (app.tuyas.find((v) => v.id === id) ?? null);
  },
  vestir: () => {
    esc.jugador.vestir(G.traje);
    esc.estela.estilo(G.traje.estela);
  },
  ajustes: () => {
    audio.volumen(A.musica, A.efectos);
    esc.cam.sacude = A.sacude;
    app.respira = A.respira;
    // soft until the person has answered the warning: what plays behind it must not flash
    const todos = A.destellos && (A.avisado || GRABAR);
    esc.reduce = !todos;
    esc.imagen.final.uFuerza.value = todos ? 0.55 : 0.4;
    partida.p.desfase = A.desfase;
    if (calidad.estado.modo !== A.calidad) {
      calidad.modo(A.calidad);
    }
  },
  seguir,
  pausa,
  reiniciar: () => {
    maestro.olvida();
    partida.p.intento = 1;
    correr(partida.p.practica);
  },
  practicar: (si) => {
    maestro.olvida();
    partida.p.intento = 1;
    partida.p.puntos = [];
    correr(si);
  },
  // stuck: from here on there are places to come back to, and the first one is right before what is so hard
  practicaAqui: () => {
    const t = maestro.atorado;
    if (t === null || app.modo !== 'juego' || partida.p.practica) {
      return;
    }
    maestro.olvida();
    if (partida.practicarDesde(t)) {
      app.practica = true;
      hud.ver(true, true);
      hud.avisa({ titulo: 'Práctica', consejo: 'Si chocas, regresas aquí y no al principio' }, 2.6);
    }
  },
  salir: () => {
    maestro.olvida();
    turnoJuego++;
    partida.dejar();
    hud.ver(false);
    menu.solo('inicio');
    demo();
  },
  subir: () => {
    app.dificultad++;
    jugar(app.cancion, { dificultad: app.dificultad, mundo: esc.mundo.id });
  },
  repetir: () => {
    menu.cerrar();
    app.modo = 'repite';
    audio.apagar(false, 0.05);
    hud.ver(true);
    partida.empezar({ ruta: app.ruta });
    hud.dice('Repetición · pulsa para salir', 2.4, 'chico');
  },
  capturar: (f) => {
    entrada.captura = f;
  },
  punto: () => {
    if (partida.p.practica && app.modo === 'juego') {
      partida.guardar();
    }
  },
  borra: () => {
    if (partida.p.practica && app.modo === 'juego') {
      partida.borrarPunto();
    }
  },
  calibrar: async () => {
    await despertar();
    // the sound can take a moment to wake up, and by then the person may have asked twice or gone somewhere else
    if (menu.abierta !== 'opciones') {
      return;
    }
    menu.ir('calibra');
    partida.p.fase === 'corre' && partida.dejar();
    app.cal = { t0: audio.ctx.currentTime + 0.6, n: 0, v: [], quiere: A.desfase };
  },
  golpeCalibra: (ms) => {
    const c = app.cal;
    if (!c) {
      return;
    }
    const t = (audio.oido(ms) - c.t0) / 0.6,
      er = (t - Math.round(t)) * 0.6;
    if (Math.abs(er) > 0.24) {
      return;
    }
    c.v.push(er);
    const o = [...c.v].slice(-10).sort((a, b) => a - b),
      me = o[o.length >> 1];
    c.quiere = c.v.length >= 4 ? Math.max(-0.2, Math.min(0.3, me)) : c.quiere;
    menu.extra.cal.n.textContent = `${c.quiere > 0 ? '+' : ''}${Math.round(c.quiere * 1000)} ms`;
    menu.extra.cal.q.textContent = c.v.length < 8 ? `Van ${c.v.length} de 8` : 'Listo: guarda este valor o sigue tocando';
  },
  guardaCalibra: () => {
    A.desfase = app.cal.quiere;
    guardado.guardar();
    hace.ajustes();
    menu.atras();
  },
  ceroCalibra: () => {
    A.desfase = 0;
    guardado.guardar();
    hace.ajustes();
    menu.atras();
  },
  pantalla: (n, antes) => {
    if (antes === 'calibra' || (n !== 'calibra' && app.cal)) {
      app.cal = null;
      if (app.modo === 'menu') {
        demo();
      }
    }
    if (n !== 'cancion' && app.muestra) {
      app.muestra = false;
      if (app.modo === 'menu') {
        audio.apagar(true, 0.4);
      }
    }
    app.pantalla = n;
    if (n !== 'traje' && app.probador) {
      app.probador = null;
      if (app.modo === 'menu') {
        partida.alcanza();
      }
    }
    if (n === 'traje' && (app.modo === 'final' || app.modo === 'menu')) {
      if (app.modo === 'final') {
        if (giro.activo) {
          giro.terminar();
        }
        app.modo = 'menu';
        app.nivelDemo = app.nivel;
        app.tarda = 0;
      }
      const q = app.nivel.tramos.filter((v) => v.modo === CUBO).sort((v, u) => u.t1 - u.t0 - (v.t1 - v.t0))[0];
      if (q) {
        app.probador = q;
        partida.empezar({ auto: true, t: q.t0 + 0.5, sonar: audio.despierto && !GRABAR });
      }
    }
  },
};
const selector = h('input', {
  type: 'file',
  accept: 'audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac',
  hidden: true,
  onchange: () => {
    recibir(selector.files[0]);
  },
});
raiz.append(selector);
const hud = crearHud(raiz, hace, G.ajustes, () => entrada),
  menu = crearMenu({ raiz, guardado, sonidos, hace });
const nombreAbajo = () => {
  const c = [...entrada.abajo].pop() ?? '';
  return c.startsWith('p') ? 'el clic' : c.startsWith('m') ? 'A' : c ? nombreTecla(c) : nombreTecla(A.teclas[0]);
};
const maestro = crearMaestro({
  G,
  A,
  guardado,
  partida,
  hud,
  letreros,
  tecla: (abajo = false) => (abajo ? nombreAbajo() : entrada.aparato === 'mando' ? 'A' : nombreTecla(A.teclas[0])),
  celebra: () => {
    const e = partida.p.e;
    // sparks only: a ring here would compete with the one that says when to press
    for (let i = 0; i < 3; i++) {
      esc.efectos.estalla(e.x + i * 1.4, e.y + 2 + (i % 2), i % 2 ? esc.pal.segundo : esc.pal.acento, 18, 7);
    }
    sonidos.toca('record');
  },
});
const calidad = crearCalidad({
  aplicar: ({ densidad, w, h: al, sombras, imagen }) => {
    esc.imagen.medida(w, al, densidad, imagen);
    esc.aspecto(w / al);
    if (esc.sol.shadow.mapSize.x !== sombras) {
      esc.sol.shadow.mapSize.set(sombras, sombras);
      esc.sol.shadow.map?.dispose();
      esc.sol.shadow.map = null;
    }
  },
});
calidad.modo(GRABAR ? (url.get('calidad') ?? 'media') : A.calidad);
addEventListener('resize', () => {
  calidad.medida();
});
hace.ajustes();
hace.vestir();
hud.teclas(nombreTecla(A.punto), nombreTecla(A.borra));
const entrada = crearEntrada({
  ajustes: A,
  lienzo,
  jugando: () => !menu.abierta && ['giro', 'juego', 'repite', 'cuenta', 'final'].includes(app.modo),
  presiona: (ms, si) => {
    if (app.modo === 'giro') {
      if (si && !app.prisa) {
        app.prisa = true;
        cartel.classList.add('prisa');
      }
      return;
    }
    if (app.modo === 'repite') {
      if (si) {
        partida.dejar();
        menu.solo('final', app.resumen);
        app.modo = 'final';
        hud.ver(false);
      }
      return;
    }
    if (app.modo === 'final' && si && app.tarda > 0) {
      app.tarda = Math.min(app.tarda, 0.01);
      return;
    }
    if (app.modo === 'juego') {
      const espera = partida.p.fase === 'aguarda';
      partida.presiona(ms, si);
      if (espera) {
        maestro.revisa();
      }
    }
  },
  orden: (o) => {
    if (app.modo === 'repite') {
      partida.dejar();
      menu.solo('final', app.resumen);
      app.modo = 'final';
      hud.ver(false);
      return;
    }
    if (o === 'pausa') {
      pausa();
    } else if (o === 'reinicia' && app.modo === 'juego') {
      partida.p.intento++;
      partida.empezar({ practica: partida.p.practica });
    } else if (o === 'ofrece') {
      hace.practicaAqui();
    } else if (o === 'punto') {
      if (maestro.atorado !== null && entrada.aparato === 'mando') {
        hace.practicaAqui();
      }
      hace.punto();
    } else if (o === 'borra') {
      hace.borra();
    }
  },
  navega: (d) => {
    if (app.cal && d === 'elige' && !document.activeElement?.classList.contains('b')) {
      hace.golpeCalibra(performance.now());
      return;
    }
    menu.navega(d);
  },
});
let encima = null;
for (const k of ['dragenter', 'dragover']) {
  addEventListener(k, (e) => {
    if (![...(e.dataTransfer?.types ?? [])].includes('Files')) {
      return;
    }
    e.preventDefault();
    if (!encima) {
      encima = h('div.encima', {}, 'Suéltala aquí');
      raiz.append(encima);
    }
  });
}
addEventListener('dragleave', (e) => {
  if (!e.relatedTarget) {
    encima?.remove();
    encima = null;
  }
});
addEventListener('drop', (e) => {
  e.preventDefault();
  encima?.remove();
  encima = null;
  recibir(e.dataTransfer.files[0]);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pausa();
  }
});
audio.alCortar = pausa;
esc.imagen.r.domElement.addEventListener('webglcontextlost', () => {
  pausa();
  menu.solo('apagado');
});
addEventListener('blur', () => {
  if (!GRABAR) {
    pausa();
  }
});

// --- every picture
const vacio = { x: 0, y: 0, vy: 0, modo: 0, grav: 1, suelo: true, tension: 0, tramo: 0, oro: 0, medio: 0.5, boton: false };
const lado = (c, dt) => {
  // behind a menu the player goes to the right half
  const vert = c.c.aspect < 1,
    k = app.modo === 'menu' || app.modo === 'pausa' || (app.modo === 'final' && !(app.tarda > 0)) ? 1 : 0;
  app.corre = (app.corre ?? k) + (k - (app.corre ?? k)) * (1 - Math.exp(-dt * 5));
  const q = app.corre,
    traje = app.pantalla === 'traje' ? 1 : 0;
  app.cerca = (app.cerca ?? 0) + (traje - (app.cerca ?? 0)) * (1 - Math.exp(-dt * 4));
  if (q < 0.002 && app.cerca < 0.002) {
    return;
  }
  const d = c.c.position.clone().sub(c.mira),
    w = c.ancho;
  const mx = c.mira.x - (vert ? 0 : 0.31 * w * q),
    // in a window taller than wide the menu takes the bottom: the level goes to the middle of what is left free above
    corto = Math.max(0, 1 - 470 / innerHeight),
    sube = !vert ? 0 : app.pantalla === 'final' ? 0.66 : app.pantalla === 'cancion' ? 0.52 - 0.5 * corto : 0;
  app.sube = (app.sube ?? sube) + (sube - (app.sube ?? sube)) * (1 - Math.exp(-dt * 6));
  const my = c.mira.y - app.sube * (w / c.c.aspect) * q;
  c.mira.set(mx, my, 0);
  c.c.position.copy(c.mira).add(d);
  // dressing room: up close, at the height of whoever is being dressed, wherever the level takes them
  const z = app.cerca,
    e = app.vista?.e;
  if (z > 0.002 && e) {
    const yc = e.y + (e.medio ?? 0.5);
    app.yCerca = z < 0.05 || !Number.isFinite(app.yCerca) ? yc : app.yCerca + (yc - app.yCerca) * (1 - Math.exp(-dt * 7));
    const H = vert ? 9.5 : 5.4,
      l = H / 2 / Math.tan(THREE.MathUtils.degToRad(c.c.fov / 2)),
      px = e.x - (vert ? 0 : ((0.44 * H) / 2) * c.c.aspect),
      py = app.yCerca - (vert ? (0.5 * H) / 2 : 0),
      m = new THREE.Vector3(px, py, 0),
      o = new THREE.Vector3(
        px + Math.sin(0.34) * Math.cos(0.15) * l,
        py + Math.sin(0.15) * l,
        Math.cos(0.34) * Math.cos(0.15) * l,
      );
    c.mira.lerp(m, z);
    c.c.position.lerp(o, z);
  }
  c.c.lookAt(c.mira);
  c.c.updateMatrixWorld();
};
const cine = (c, t, sec) => {
  const q = [
      [0.62, -0.3, 0.1],
      [1.0, 0.3, 0.16],
      [0.7, 0.42, 0.05],
      [0.85, -0.12, 0.3],
    ][(sec + Math.floor(t / 7)) % 4],
    d = c.c.position.distanceTo(c.mira) * q[0],
    yaw = q[1] + 0.05 * Math.sin(t * 0.7),
    e = partida.p.vista ?? partida.p.e,
    y = Math.max(2.4, e.y + 0.8);
  c.mira.set(e.x + 2.6, y, 0);
  c.c.position.set(c.mira.x - Math.sin(yaw) * d, y + Math.sin(q[2]) * d, Math.cos(yaw) * d);
  c.c.lookAt(c.mira);
  c.c.updateMatrixWorld();
};
// The dressing room: the same song and the same track with nothing on it, and one jump every four beats to see the trail
function probar(dt) {
  const p = partida.p,
    q = app.probador;
  p.t = p.manual || p.mudo ? p.t + dt : Math.max(p.t, partida.reloj());
  if (p.t > q.t1 - 0.6) {
    partida.empezar({ auto: true, t: q.t0 + 0.5, sonar: audio.despierto && !GRABAR });
  }
  const T = p.nivel.T ?? 0.45,
    dura = 0.52,
    s = ((p.t - q.t0) % (4 * T)) / dura,
    aire = s < 1;
  return {
    ...vacio,
    x: p.nivel.X(p.t),
    y: aire ? 8.6 * s * (1 - s) : 0,
    vy: aire ? (8.6 * (1 - 2 * s)) / dura : 0,
    suelo: !aire,
    tramo: p.nivel.tramos.indexOf(q),
  };
}
function paso(dt) {
  app.tFx += dt;
  const p = partida.p;
  let e = vacio,
    extra = {};
  esc.pista.V.uVib.value.z += dt;
  for (const q of [...app.esperas]) {
    q.s -= app.prisa && app.modo === 'giro' ? dt * 12 : dt;
    if (q.s <= 0) {
      app.esperas.splice(app.esperas.indexOf(q), 1);
      q.ok();
    }
  }
  if (giro.fin) {
    // the player leaves the track with one last jump and lands at the tip of the wave, like the head that plays it
    giro.achicar(esc.cam.c.aspect < 1 ? 0 : (app.corre ?? 0));
    const g = giro.mover(dt),
      s = 1 - g.u,
      x = giro.lugar(esc.pista.largo) + 0.95,
      r = s * s * (3 - 2 * s),
      bota = s < 1 ? 5.2 * Math.sin(Math.PI * s) : 0.5 * Math.abs(Math.sin((app.tFx - app.posa) * 5.2));
    if (s < 1) {
      app.posa = app.tFx;
    }
    e = { ...vacio, x: app.sale.x + (x - app.sale.x) * r, y: app.sale.y + (0.1 - app.sale.y) * r + bota, suelo: s >= 1 };
    extra = {
      ...g,
      camara: (c) => {
        giro.camara(c);
        lado(c, dt);
      },
    };
  } else if (giro.activo) {
    let g = giro.mover(dt);
    // whoever has seen the trick can press to get to the track sooner: more steps, not longer ones
    for (let i = 0; app.prisa && i < 2 && !g.llego; i++) {
      const que = g.cubo?.que;
      g = giro.mover(dt);
      if (que && g.cubo && !g.cubo.que) {
        g.cubo.que = que;
      }
    }
    extra = {
      ...g,
      camara: (c) => {
        giro.camara(c);
      },
    };
    if (g.u > 0.5) {
      cartel.classList.add('fuera');
    }
    if (g.brota > app.brota) {
      // one tick for each thing that comes out of the wave, higher the farther it is
      const sale = p.nivel.obj.filter((o) => o.x > app.brota && o.x <= g.brota).length;
      for (let i = 0; i < Math.min(2, sale); i++) {
        sonidos.toca('parte', { cual: Math.min(3, Math.floor(g.brota / 10)), espera: 0.03 * i });
      }
      app.brota = g.brota;
    }
    e = { ...vacio, ...g.cubo };
    if (g.cubo?.que) {
      sonidos.toca(g.cubo.que, { x: -0.3, vol: g.cubo.que === 'cae' ? 0.5 : 0.8 });
      if (g.cubo.que === 'cae') {
        esc.jugador.golpe(5);
      }
    }
    if (g.llego) {
      giro.terminar();
      cartel.hidden = true;
      G.visto.giro = 1;
      app.modo = 'juego';
      partida.empezar({ auto: !!app.auto, practica: app.practica });
      hud.ver(true, app.practica);
      e = p.e;
      esc.efectos.cae(0, 0, 1, esc.pal.acento, 3);
      esc.efectos.aro(0, 0.3, esc.pal.acento, 5, 0.6);
      esc.jugador.golpe(12);
      esc.cam.golpe(0.6);
      sonidos.toca('aterriza', { musical: false });
    }
  } else if (p.nivel && app.probador && p.fase === 'corre') {
    e = probar(dt);
  } else if (p.nivel) {
    partida.avanzar(dt);
    e = p.vista ?? p.e;
    if (p.fase === 'choque') {
      p.choca += dt;
      e = p.e;
      if (p.choca > (app.modo === 'menu' ? 0.6 : app.espera)) {
        if (app.modo === 'menu') {
          demo();
        } else {
          partida.reintentar();
        }
        e = p.e;
      }
    }
  }
  if (app.modo === 'final' && app.tarda > 0) {
    app.tarda -= dt;
    if (app.tarda <= 0) {
      audio.parar(0.8);
      cartel.hidden = true;
      menu.solo('final', app.resumen);
    }
  }
  if (app.cal) {
    const c = app.cal,
      t = audio.ctx.currentTime;
    while (c.t0 + c.n * 0.6 < t + 0.25) {
      const s = audio.ctx.createBufferSource();
      s.buffer = sonidos.banco.pulso.b[c.n % 4 ? 0 : 1];
      s.connect(audio.efectos);
      s.start(Math.max(t, c.t0 + c.n * 0.6));
      c.n++;
    }
    const f = ((audio.oido() - c.t0) / 0.6) % 1;
    menu.extra.cal.aro.style.setProperty('--g', String(Math.exp(-(f < 0 ? 1 : f) * 7)));
  }
  const a = p.analisis;
  let pulso = 0,
    sec = 4;
  if (a) {
    const t = giro.activo ? 0 : p.t;
    let i = app.kp ?? 0;
    if (i >= a.pulsos.length || a.pulsos[i] > t) {
      i = 0;
    }
    while (i + 1 < a.pulsos.length && a.pulsos[i + 1] <= t) {
      i++;
    }
    app.kp = i;
    pulso = t >= a.pulsos[i] ? Math.exp(-(t - a.pulsos[i]) * 6) : 0;
    sec = a.secciones[seccionEn(a, t)]?.tipo ?? 4;
  }
  if (sec !== app.sec || esc.mundo.id !== app.mundoCss) {
    if (sec === CLIMAX && app.sec !== -1 && !giro.activo && p.fase === 'corre') {
      esc.cam.golpe(0.7);
    }
    app.sec = sec;
    app.mundoCss = esc.mundo.id;
    const c = esc.mundo.secciones[sec];
    document.documentElement.style.setProperty('--ac', tinte(c.acento));
    document.documentElement.style.setProperty('--ac2', tinte(c.segundo));
  }
  if (esc.jugador.grupo.visible) {
    const v = p.nivel?.tramos[e.tramo]?.v ?? 10;
    esc.jugador.mover(e, dt, v, p.nivel?.T ?? 0.43);
    app.brio *= Math.exp(-dt * 8);
    esc.jugador.brillo(pulso * 0.5 + app.brio);
    if (!giro.activo && p.fase === 'corre') {
      const cy = e.y + (e.modo === CUERDA ? 0.44 : e.medio);
      esc.estela.pon(e.x, cy, e.modo === ONDA ? 0.13 : e.modo === NAVE ? 0.2 : 0.3);
      esc.estela.pintar(e.x);
      app.roce = (app.roce ?? 0) + dt;
      if (app.roce > 0.03) {
        app.roce = 0;
        if (e.suelo && e.modo !== CUERDA) {
          esc.efectos.roce(e.x, e.grav > 0 ? e.y : e.y + 2 * e.medio, e.grav, esc.pal.acento);
        }
        if (e.modo === NAVE) {
          esc.efectos.motor(e.x, e.y + 0.3, esc.jugador.u.uDos.value, e.boton);
        }
      }
    } else if (!giro.activo) {
      esc.estela.pintar(e.x);
    }
  }
  if (app.modo === 'juego') {
    maestro.cada();
  }
  // a menu on top of them would be two texts in the same place
  letreros.mover(esc.cam.c, app.modo === 'juego' || app.modo === 'cuenta' || app.modo === 'repite');
  esc.pista.V.uTenso.value.set(e.x, e.modo === CUERDA && e.suelo ? 1.1 * e.tension : 0, 0);
  const guia = app.modo === 'juego' && p.guia ? app.pistas : null;
  if (hud && (app.modo === 'juego' || app.modo === 'repite')) {
    hud.mover(partida.parte);
  }
  const rep = app.modo === 'repite' || (app.modo === 'final' && app.vista?.rep && app.tarda > 0);
  app.vista = {
    t: p.nivel && !giro.activo ? p.t : 0,
    dt,
    e,
    nivel: p.nivel,
    analisis: a,
    pulso,
    seccion: sec,
    // the chorus sweeps the whole world with its color; the other parts do it more quietly
    barre: giro.activo || !p.nivel ? 0 : sec === CLIMAX ? 1 : 0.4,
    tFx: app.tFx,
    rep,
    // once it is over, the only ring is the one on what broke the player
    pistas: p.fase === 'choque' ? null : guia,
    mata: p.fase === 'choque' && app.modo === 'juego' ? app.mata : -1,
    choca: p.choca,
    // what the trick already showed stays standing for the first attempt
    brota: app.brota,
    sinObjetos: !!app.probador && !giro.activo,
    puntos: p.practica && !giro.activo ? p.puntos : null,
    respira: app.respira,
    camara: rep
      ? (c) => {
          cine(c, p.t, sec);
        }
      : (c) => {
          lado(c, dt);
        },
    ...extra,
  };
}
const pintar = () => {
  const ap = esc.imagen.final.uApaga;
  ap.value += (app.telon - ap.value) * 0.22;
  if (app.vista) {
    esc.pintar(app.camaraFija ? { ...app.vista, camara: app.camaraFija } : app.vista);
  }
};

// --- start
await sonidos.hacer((p) => {
  avance(0.35 + 0.25 * p);
});
avance(0.62, 'Escuchando la primera canción…');
app.tuyas = menu.extra.tuyas = await guardado.canciones();
await demo();
avance(0.9, 'Trazando el nivel…');
paso(1 / 60);
pintar();
await letreros.listo;
esc.calentar();
pintar();
menu.solo('inicio');
for (const k of ['pointerdown', 'keydown']) {
  addEventListener(
    k,
    () => {
      despertar().then(() => {
        if (app.modo === 'menu') {
          audio.apagar(true, 0.01);
          partida.sonar();
        }
      });
    },
    { once: true },
  );
}
if (!GRABAR) {
  let antes = performance.now();
  const cuadro = (ahora) => {
    requestAnimationFrame(cuadro);
    const real = (ahora - antes) / 1000,
      dt = Math.min(0.1, Math.max(0.0005, real));
    antes = ahora;
    entrada.leer(ahora);
    paso(dt);
    pintar();
    calidad.medir(real);
    app.fps = app.fps ? app.fps * 0.95 + 0.05 / Math.max(0.001, real) : 60;
  };
  requestAnimationFrame(cuadro);
}
// Handles for recording and testing: advance time, draw, place the camera, jump to a place, choose the seed.
window.juego = {
  THREE,
  app,
  esc,
  giro,
  partida,
  nucleo,
  audio,
  sonidos,
  menu,
  hud,
  guardado,
  calidad,
  hace,
  letreros,
  maestro,
  entrada,
  avanzar(dt = 1 / 60, n = 1) {
    for (let i = 0; i < n; i++) {
      paso(dt);
    }
  },
  pintar,
  camara(f) {
    app.camaraFija = f;
  },
  listo: true,
  async cancion(id, dificultad = 1, o = {}) {
    const s = PROPIAS.find((q) => q.id === id);
    return jugar(
      { ...s, propia: true, ...(o.semilla ? { huella: o.semilla, id: `${id}-${o.semilla}` } : {}) },
      { dificultad, ...o },
    );
  },
  recibir,
  // straight into a level at a given second, played by the machine
  async escena(id, { dificultad = 1, t = 0, mundo = null, semilla = null, auto = true } = {}) {
    menu.cerrar();
    if (giro.activo) {
      giro.terminar();
    }
    cartel.hidden = true;
    const s = PROPIAS.find((q) => q.id === id),
      c = await abrir({ ...s, propia: true });
    await montar(semilla ? { ...c, huella: semilla } : c, dificultad, mundo);
    esc.pista.cargar(app.nivel, c.analisis);
    app.modo = 'juego';
    app.auto = auto;
    hud.ver(true);
    partida.empezar({ auto, t, sonar: !GRABAR && audio.despierto });
    paso(1 / 60);
    return app.nivel.tramos.map((q) => [q.modo, +q.t0.toFixed(1), +q.t1.toFixed(1)]);
  },
};
avance(1, 'Listo');
