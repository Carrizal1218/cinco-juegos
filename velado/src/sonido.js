// What is heard. Every noise of the house travels by its corridors: the core says how far it came and from which door.
import * as THREE from 'three';
import {archivo, json} from './carga.js';
import {ESTADO} from './nucleo.js';
const {clamp, lerp} = THREE.MathUtils, RETRASO = 1105 / 44100;
// loudness of each one; what is not here sounds at 0.6
const VOL = {
  clic: 0.35,
  roza: 0.16,
  papel: 0.55,
  papel_grande: 0.9,
  papel_cae: 1.0,
  copia: 1.0,
  toma: 0.9,
  traba: 0.5,
  rueda: 0.4,
  tic: 0.4,
  flash: 1.35,
  vacio: 0.7,
  rollo: 0.6,
  rollo_listo: 0.6,
  paso_madera: 0.34,
  paso_marmol: 0.62,
  paso_baldosa: 0.5,
  paso_concreto: 0.52,
  crujido: 0.7,
  puerta_abre: 0.6,
  puerta_golpe: 1.0,
  puerta_cierra: 0.6,
  puerta_vuelve: 0.35,
  forcejeo: 0.8,
  hierro_abre: 0.8,
  hierro_cierra: 0.9,
  golpe_puerta: 1.1,
  silla: 0.6,
  velado_ve: 0.9,
  velado_oye: 0.8,
  velado_pierde: 0.8,
  velado_flash: 0.8,
  agnes_ve: 0.6,
  agnes_oye: 0.45,
  nana: 0.5,
  rev_paso: 0.95,
  rev_ve: 1.15,
  rev_oye: 0.7,
  rev_pierde: 0.7,
  rev_flash: 0.95,
  golpe: 1,
  agarra: 1.2,
  muerte: 1.1,
  respira_cerca: 0.5,
  presencia: 0.5,
  trueno: 0.55,
  trueno_cerca: 0.95,
  motor: 0.55,
  motor_para: 0.7,
  zumbido: 0.3,
  latido: 0.65,
  golpe_musica: 0.9,
  luz: 0.5,
  valvula: 0.8,
  vapor: 0.8,
  boveda: 1.1,
  postigos: 1,
  palanca: 0.8,
  energia: 0.9,
  pajaros: 0.5,
  prensa: 0.6,
  bebe: 0.4,
  cuero: 0.35,
  manotazo: 1.0,
  reloj_abre: 0.45,
  campana_0: 0.5,
  campana_1: 0.45,
  campana_2: 0.6,
  campana_3: 0.6,
  vidrio_toca: 0.45,
  pestillo: 0.5,
  agua: 0.45,
  horno: 0.5
};
const DICE = {
  velado_ve: 'Un proyector se acelera',
  agnes_ve: 'Una mujer deja de cantar',
  agnes_oye: 'Un tarareo se detiene',
  rev_ve: 'Un fuelle se llena de golpe',
  rev_pierde: 'El fuelle se calma',
  rev_oye: 'El fuelle se detiene a escuchar',
  forcejeo: 'Alguien fuerza una puerta',
  golpe_puerta: 'Golpes en el hierro',
  silla: 'Una silla se arrastra'
};
const SALA = {
  vestibulo: [0.42, 2.6, 0.7],
  pasillo: [0.24, 1.3, 0.8],
  pasillo_alto: [0.24, 1.2, 1.0],
  comedor: [0.22, 1.2, 0.5],
  cocina: [0.24, 0.9, 0.55],
  biblioteca: [0.16, 0.8, 0.45],
  porteria: [0.14, 0.6, 0.6],
  nina: [0.14, 0.6, 0.95],
  adela: [0.14, 0.6, 0.9],
  estudio: [0.26, 1.5, 1.0],
  oscuro: [0.2, 0.7, 0.45],
  bodega: [0.32, 1.8, 0.12],
  laboratorio: [0.34, 2.0, 0.08],
  camara: [0.4, 2.6, 0.0]
};
const PIEZA = {
  porteria: 'seguro',
  adela: 'seguro',
  laboratorio: 'laboratorio',
  bodega: 'laboratorio',
  camara: 'camara'
},
      CADA = {
        0: 'velado_pasa',
        1: 'agnes_canta',
        2: 'rev_pasa'
      };

export function crearSonido({ajustes, nucleo, cam, subtitular}) {
  let ctx = null, indice = {};
  const buf = {}, bus = {}, e = {
    lluvia: 0,
    metaLluvia: 1,
    techo: 0.6,
    pausa: false,
    base: null,
    pide: 'titulo',
    vol: {},
    dicho: {},
    latido: 0,
    fin: false,
    listo: false
  },
        bucles = {}, piezas = {}, pasoRev = {d: 0, x: 0, z: 0}, v = new THREE.Vector3(), der = new THREE.Vector3(), ult = {};
  const crudo = {};  // bytes waiting for the first key or click: a browser does not let a page sound before that
  async function cargar(ids) {
    await Promise.all(ids.map(async (a) => {
      crudo[a] = (await archivo(`sonidos/${a}.mp3`)).buffer;
    }));
    if (ctx) {
      await decodifica();
    }
  }
  async function decodifica() {
    await Promise.all(Object.keys(crudo).map(async (a) => {
      const b = crudo[a];
      delete crudo[a];
      try {
        buf[a] = await ctx.decodeAudioData(b);
      } catch (err) {
        console.warn(`No se pudo leer el sonido ${a}: ${err.message}`);
      }
    }));
  }
  async function prepara() {
    indice = await json('sonidos/indice.json');
    await cargar(Object.entries(indice)
                     .filter(([k]) => !k.startsWith('m_'))
                     .flatMap(([k, q]) => Array.from({length: q.n}, (_, i) => `${k}_${i}`))
                     .concat('m_titulo'));
  }
  const resto = () => cargar(Object.keys(indice).filter((k) => k.startsWith('m_') && k !== 'm_titulo'));
  // the room: an echo drawn once per size, with the shape of a real tail
  function sala(T) {
    const n = Math.floor(ctx.sampleRate * T), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / n;
        lp += ((Math.random() * 2 - 1) - lp) * lerp(0.55, 0.10, t);
        d[i] = lp * Math.pow(1 - t, 2.6) * Math.exp(-3.2 * t) * (i < 300 ? i / 300 : 1);
      }
    }
    return b;
  }
  const nodo = (g = 1, a = null) => {
    const n = ctx.createGain();
    n.gain.value = g;
    if (a) {
      n.connect(a);
    }
    return n;
  }, hacia = (p, x, t = 0.2) => {
    p.setTargetAtTime(x, ctx.currentTime, t);
  };
  async function despertar() {
    if (ctx) {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      return;
    }
    ctx = new (window.AudioContext ?? window.webkitAudioContext)({latencyHint: 'interactive'});
    const comp = ctx.createDynamicsCompressor();
    Object.entries({threshold: -14, knee: 12, ratio: 4, attack: 0.004, release: 0.22}).forEach(([k, x]) => {
      comp[k].value = x;
    });
    comp.connect(ctx.destination);
    bus.comp = comp;
    bus.todo = nodo(1, comp);
    bus.efectos = nodo(1, bus.todo);
    bus.musica = nodo(1, bus.todo);
    bus.cama = nodo(1, bus.efectos);
    bus.eco = nodo(1);
    bus.conv = ctx.createConvolver();
    bus.conv.normalize = true;
    bus.ecoSale = nodo(0.25, bus.efectos);
    bus.eco.connect(bus.conv);
    bus.conv.connect(bus.ecoSale);
    bus.ir = {};
    bus.conv.buffer = bus.ir[1.3] = sala(1.3);
    volumenes();
    await decodifica();
    e.listo = true;
    for (const k of ['lluvia_techo', 'lluvia_fuera', 'viento']) {
      bucles[k] = bucle(k, bus.cama, 0);
    }
    if (e.pide) {
      const p = e.pide;
      e.base = null;
      musica(p);
    }
  }
  function volumenes() {
    if (!ctx) {
      return;
    }
    hacia(bus.todo.gain, ajustes.general, 0.05);
    hacia(bus.musica.gain, ajustes.musica * 0.75 * (e.pausa ? 0.45 : 1));
    hacia(bus.efectos.gain, ajustes.efectos * (e.pausa ? 0.0001 : 1), 0.08);
  }
  function fuente(a, {rate = 1, loop = false, T = 0} = {}) {
    const s = ctx.createBufferSource();
    s.buffer = buf[a];
    s.playbackRate.value = rate;
    if (loop) {
      s.loop = true;
      const sobra = s.buffer.duration - T, o = sobra > 0.02 ? RETRASO : 0;
      s.loopStart = o;
      s.loopEnd = Math.min(s.buffer.duration, o + T);
      s.start(0, o);
    } else {
      s.start(0, 0);
    }
    return s;
  }
  function bucle(k, a, g) {
    const i = `${k}_0`;
    if (!buf[i]) {
      return null;
    }
    const n = nodo(g, a), s = fuente(i, {loop: true, T: indice[k].T});
    s.connect(n);
    return {s, g: n};
  }
  // where it comes from: gain, side and how dull it arrives
  function lugar(p) {
    const recto = v.set(p.x - cam.position.x, 0, p.z - cam.position.z).length();
    let d = Math.hypot(recto, p.y - cam.position.y), x = p.x, z = p.z, gris = 0;
    if (Math.abs(cam.position.x) < 25) {
      const o = nucleo.oir({x: p.x, y: Math.max(p.y - 0.9, -3.2), z: p.z});
      if (o.d < 200) {
        gris = clamp((o.d - d - 1.2) / 9, 0, 1);
        d = Math.max(d, o.d);
        x = o.x;
        z = o.z;
      } else {
        gris = 1;
        d = Math.max(d, 16);
      }
    }
    der.set(1, 0, 0).applyQuaternion(cam.quaternion);
    v.set(x - cam.position.x, 0, z - cam.position.z);
    const l = Math.max(0.6, v.length()), pan = clamp(v.dot(der) / l, -1, 1) * clamp(l / 1.5, 0, 1);
    return {
      g: 1 / (1 + Math.pow(d / 4.2, 1.7)),
      pan: pan * 0.85,
      corte: lerp(15000, 620, Math.sqrt(gris)) * (1 / (1 + d * 0.03)),
      d
    };
  }
  function suena(k, o = {}) {
    if (!ctx || !e.listo) {
      return null;
    }
    if (k === 'trueno' && o.cerca) {
      k = 'trueno_cerca';
    }
    if (o.hierro) {
      k = {
        puerta_abre: 'hierro_abre',
        puerta_golpe: 'hierro_abre',
        puerta_cierra: 'hierro_cierra',
        puerta_vuelve: 'puerta_vuelve'
      }[k] ??
          k;
    }
    const q = indice[k];
    if (!q) {
      console.warn(`No existe el sonido ${k}`);
      return null;
    }
    let i = Math.floor(Math.random() * q.n);
    if (q.n > 1 && i === ult[k]) {
      i = (i + 1) % q.n;
    }
    ult[k] = i;
    if (!buf[`${k}_${i}`]) {
      return null;
    }
    const p = o.pos,
          s = fuente(
              `${k}_${i}`,
              {rate: (o.rate ?? 1) * (k.startsWith('campana') || k.startsWith('nana') ? 1 : 0.95 + Math.random() * 0.1)}),
          g = nodo((VOL[k] ?? 0.6) * (o.vol ?? 1)), ec = nodo(p ? 0.8 : 0.45, bus.eco);
    s.connect(g);
    if (p) {
      const L = lugar(p), f = ctx.createBiquadFilter(), pa = ctx.createStereoPanner();
      f.type = 'lowpass';
      f.frequency.value = L.corte;
      pa.pan.value = L.pan;
      g.gain.value *= Math.min(1, L.g * 1.5);
      g.connect(f);
      f.connect(pa);
      pa.connect(bus.efectos);
      f.connect(ec);
      if (DICE[k] && ajustes.subtitulos && L.g > 0.06 && (e.dicho[k] ?? 0) < performance.now()) {
        e.dicho[k] = performance.now() + 9000;
        subtitular(
            `[${DICE[k]}${Math.abs(L.pan) > 0.35 ? L.pan > 0 ? ', a la derecha' : ', a la izquierda' : ''}]`, 2.4, 'ruido');
      }
    } else {
      g.connect(bus.efectos);
      if (!['clic', 'roza', 'tic', 'rueda'].includes(k)) {
        g.connect(ec);
      }
    }
    return s;
  }
  // ---------- music: one piece at a time, plus the hunt on top of it
  function pieza(k) {
    if (piezas[k]) {
      return piezas[k];
    }
    const a = `m_${k}`;
    if (!buf[a]) {
      return null;
    }
    const g = nodo(0, bus.musica), q = indice[a], s = fuente(a, {loop: Boolean(q.bucle), T: q.T});
    s.connect(g);
    return (piezas[k] = {s, g});
  }
  function parar(k, t = 1.4) {
    const p = piezas[k];
    if (!p) {
      return;
    }
    delete piezas[k];
    hacia(p.g.gain, 0, t / 3);
    p.s.stop(ctx.currentTime + t * 1.6);
  }
  function musica(k) {
    e.pide = k;
    if (!ctx || !e.listo || e.base === k) {
      return;
    }
    if (e.base) {
      parar(e.base, k === 'nada' ? 1 : 2.6);
    }
    e.base = k;
    if (k !== 'nada') {
      const p = pieza(k);
      if (p) {
        hacia(p.g.gain, 0.9, k === 'titulo' ? 0.8 : 1.1);
      } else {
        e.base = null;
      }
    }
  }
  const FIJAS = new Set(['prologo', 'carta', 'luz', 'fijador', 'final', 'titulo']);
  return {
    estado: e,
    contexto: () => ctx,
    salida: () => bus.comp,  // where the test recorder plugs in
    prepara,
    resto,
    despertar,
    suena,
    musica,
    volumenes,
    lluvia(k) { e.metaLluvia = k; },
    pausa(p) {
      e.pausa = p;
      volumenes();
    },
    sala(id) {
      const q = SALA[id];
      if (!q) {
        return;
      }
      e.techo = q[2];
      if (!FIJAS.has(e.pide) || e.pide === 'titulo') {
        musica(PIEZA[id] ?? 'casa');
      }
      if (ctx) {
        const T = q[1];
        bus.ir[T] ??= sala(T);
        hacia(bus.ecoSale.gain, 0, 0.05);
        setTimeout(() => {
          bus.conv.buffer = bus.ir[T];
          hacia(bus.ecoSale.gain, q[0] * 1.5, 0.12);
        }, 160);
      }
    },
    casa(id) {
      e.pide = null;
      e.base = e.base ?? null;
      musica(PIEZA[id] ?? 'casa');
    },
    avanzar(dt, {G, entes, P}) {
      if (!ctx || !e.listo) {
        return;
      }
      if (!e.base && e.pide && e.pide !== 'nada') {
        musica(e.pide);
      }
      e.lluvia = lerp(e.lluvia, e.metaLluvia, 1 - Math.exp(-0.8 * dt));
      const fuera = Math.abs(cam.position.x) > 50 || cam.position.z > 7.6;
      if (bucles.lluvia_techo) {
        hacia(bucles.lluvia_techo.g.gain, e.lluvia * (fuera ? 0.02 : e.techo * 0.13), 0.4);
        hacia(bucles.lluvia_fuera.g.gain, e.lluvia * (fuera ? 0.16 : 0.012 * e.techo), 0.4);
        hacia(bucles.viento.g.gain, e.lluvia * (fuera ? 0.11 : e.techo * 0.06), 0.5);
      }
      // the hunt
      const caza = G.modo === 'juego' && !e.pausa ? G.persigue : 0, rev = entes.find((q) => q.tipo === 2),
            cr = rev ? clamp(1 - lugar(rev.pos).d / 22, 0, 1) : 0;
      for (const [k, x] of [
               ['caza', caza > 0.42 && !(rev && caza > 0.8) ? (caza - 0.3) * 1.3 : 0],
               ['revelador', rev && G.modo === 'juego' ? Math.max(cr * 0.5, caza > 0.8 ? 0.95 : 0) : 0]]) {
        if (e.base === k) {
          continue;
        }
        if (x > 0.02) {
          const p = pieza(k);
          if (p) {
            hacia(p.g.gain, x, x > 0.5 ? 0.25 : 0.9);
          }
          e.vol[k] = 4;
        } else if (piezas[k]) {
          e.vol[k] -= dt;
          hacia(piezas[k].g.gain, 0, 1.2);
          if (e.vol[k] <= 0) {
            parar(k, 0.4);
          }
        }
      }
      if (e.base && piezas[e.base]) {
        hacia(piezas[e.base].g.gain, 0.9 * (1 - clamp(caza * 1.2 - 0.3, 0, 0.85)), 0.6);
      }
      // each one of them drags its own sound
      const vivos = new Set();
      if (G.modo === 'juego') {
        for (const q of entes) {
          const k = `e${q.i}`;
          vivos.add(k);
          if (!bucles[k]) {
            const f = ctx.createBiquadFilter(), pa = ctx.createStereoPanner();
            f.type = 'lowpass';
            f.connect(pa);
            pa.connect(bus.efectos);
            f.connect(nodo(0.5, bus.eco));
            const b = bucle(CADA[q.tipo], f, 0);
            if (!b) {
              continue;
            }
            bucles[k] = {...b, f, pa};
          }
          const b = bucles[k], L = lugar(q.pos), hielo = q.estado === ESTADO.CONGELADO,
                pe = q.estado === ESTADO.PERSIGUE || q.estado === ESTADO.ATACA;
          hacia(
              b.g.gain, hielo ? 0 : L.g * [0.6, 0.3, 0.85][q.tipo] * (q.quietoSiempre ? 0.4 : 1) * (q.tipo === 1 && pe ? 0.2 : 1),
              0.08);
          hacia(b.f.frequency, L.corte, 0.1);
          hacia(b.pa.pan, L.pan, 0.08);
          hacia(b.s.playbackRate, q.tipo === 1 ? 1 : pe ? 1.7 : 1 + q.alerta * 0.35, 0.2);
        }
        if (rev) {
          pasoRev.d += Math.hypot(rev.pos.x - pasoRev.x, rev.pos.z - pasoRev.z);
          pasoRev.x = rev.pos.x;
          pasoRev.z = rev.pos.z;
          if (pasoRev.d > 0.92) {
            pasoRev.d = 0;
            suena('rev_paso', {pos: rev.pos});
          }
        }
      }
      for (const k of Object.keys(bucles)) {
        if (k[0] === 'e' && !vivos.has(k)) {
          hacia(bucles[k].g.gain, 0, 0.1);
          bucles[k].s.stop(ctx.currentTime + 0.6);
          delete bucles[k];
        }
      }
      // her heart, only when it matters
      if (P && G.modo === 'juego') {
        const m = Math.max(caza, 1 - P.salud - 0.35);
        e.latido -= dt;
        if (m > 0.3 && e.latido <= 0) {
          e.latido = lerp(1.05, 0.5, clamp(m, 0, 1));
          suena('latido', {vol: clamp(m, 0.3, 1)});
        }
      }
    }
  };
}
