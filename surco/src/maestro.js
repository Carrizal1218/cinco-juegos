// The teacher: says what to press the first time of each way of moving, why each crash happened, and helps where someone gets stuck.
// It speaks through one single plate, so there are never two notices at once.
import {
  CUBO,
  NAVE,
  BOLA,
  ONDA,
  INVERTIDO,
  CUERDA,
  BLOQUE,
  REPISA,
  PUA,
  PUITA,
  SIERRA,
  BARRA,
  TECLA,
  ORBE,
  PASOS,
  lee,
} from './datos.js';

export const AIRE = 'orbe';
const VUELAN = [NAVE, ONDA];
// what the button does in each way of moving; the key goes in the middle. `entra` is said when the arch of light changes the player
export const FORMAS = {
  [CUBO]: { nombre: 'Cubo', hace: ['Pulsa', 'para saltar'] },
  [NAVE]: {
    nombre: 'Nave',
    entra: 'Te vuelves nave',
    hace: ['Mantén', 'para subir, suelta para bajar'],
    otra: ['Suelta', 'para bajar'],
    nota: 'Puedes rozar el piso y el techo',
  },
  [BOLA]: { nombre: 'Bola', entra: 'Te vuelves bola', hace: ['Pulsa', 'para cambiar entre piso y techo'] },
  [ONDA]: {
    nombre: 'Onda',
    entra: 'Te vuelves flecha',
    hace: ['Mantén', 'para subir, suelta para bajar'],
    otra: ['Suelta', 'para bajar'],
    nota: 'Las rampas de borde blanco te rompen',
  },
  [INVERTIDO]: { nombre: 'De cabeza', entra: 'Vas de cabeza', hace: ['Pulsa', 'para saltar desde el techo'] },
  [CUERDA]: {
    nombre: 'Cuerda',
    entra: 'Vas sobre una cuerda',
    hace: ['Mantén', 'para tensarla'],
    otra: ['Suelta', 'y sales volando'],
  },
  [AIRE]: { nombre: 'Aro en el aire', hace: ['Pulsa', 'al tocar el aro, sin pisar el suelo'] },
};
const CULPABLE = {
  [BLOQUE]: 'el frente de un bloque',
  [REPISA]: 'la orilla de un escalón',
  [TECLA]: 'el frente de una tecla',
  [PUA]: 'las puntas',
  [PUITA]: 'las puntas',
  [SIERRA]: 'el disco con dientes',
  [BARRA]: 'la barra rayada',
};
// what the player was touching when the run ended: the nearest thing that breaks
function culpable(p) {
  const e = p.e,
    y = e.y + e.medio;
  let mejor = null,
    d0 = 0.75;
  for (const o of p.nivel.obj) {
    if (!CULPABLE[o.tipo] || o.x > e.x + 2 || o.x + o.w < e.x - 2) {
      continue;
    }
    const d = Math.hypot(
      Math.max(o.x - e.x - 0.5, e.x - 0.5 - o.x - o.w, 0),
      Math.max(o.y - y - e.medio, y - e.medio - o.y - o.h, 0),
    );
    // touching a spike and the block under it at once is the fault of the spike
    if (d - ([PUA, PUITA, SIERRA].includes(o.tipo) ? 0.12 : 0) < d0) {
      d0 = d - ([PUA, PUITA, SIERRA].includes(o.tipo) ? 0.12 : 0);
      mejor = o;
    }
  }
  return mejor;
}
const PELIGRO = 'Lo que tiene borde blanco te rompe';
const VECES = 3, // guided presses of the first way of moving, and crashes in one place before helping
  CERCA = 0.9; // seconds: two crashes closer than this happened in the same place

export function crearMaestro({ G, A, guardado, partida, hud, letreros, tecla, celebra }) {
  const p = partida.p;
  let previos = [], // announcements still to be made: { t, modo }
    puesto = null,
    choques = [],
    atorado = null, // where this person keeps crashing: { t, veces }
    logro = -1,
    nivel = null;
  const guarda = () => {
      guardado.guardar();
    },
    // presses of the level inside a stretch, with the window that survives
    golpes = (t0, t1) => {
      const v = [];
      for (let i = 0; i < p.nivel.teclas.length; i += 2) {
        const n = p.nivel.teclas[i];
        if (n >= t0 * PASOS && n < t1 * PASOS) {
          v.push({ n, suelta: p.nivel.teclas[i + 1] ?? n + 20 });
        }
      }
      return v;
    },
    despues = (n) => p.nivel.acciones.find((a) => a.tipo !== 1 && Math.abs(a.t * PASOS - n) < 14)?.despues ?? 0.07,
    alto = (n) => p.nivel.trazo?.en(n / PASOS) ?? 0.5,
    letrero = (n) => {
      // the key itself, right above the ring that closes
      letreros.pon([{ t: tecla(), tecla: true }], p.nivel.X(n / PASOS), alto(n) + 1.75, { alto: 0.62, z: 0.3, fuerza: 1 });
    };
  const api = {
    // which presses make the song wait in this run
    prepara() {
      previos = [];
      puesto = null;
      logro = -1;
      p.frenos = [];
      p.aprende = new Set();
      p.redes = [];
      if (nivel !== p.nivel) {
        nivel = p.nivel;
        choques = [];
        atorado = null;
      }
      if (!A.guias || p.auto) {
        return;
      }
      const ya = new Set(),
        frenos = [],
        aros = p.nivel.obj.filter((o) => o.tipo === ORBE).map((o) => o.t * PASOS),
        // a press on a ring is needed even though the player is in the air
        aire = (n) => aros.some((v) => Math.abs(v - n) < 12);
      p.nivel.tramos.forEach((q, i) => {
        if (G.visto[q.modo] || ya.has(q.modo) || q.t1 <= p.t + 0.5) {
          return;
        }
        ya.add(q.modo);
        p.aprende.add(q.modo);
        const v = golpes(Math.max(q.t0, p.t), q.t1);
        if (i === 0 && v[0]) {
          // from the first second there is something to read, and it stays until it is done
          previos.push({ t: Math.max(p.t + 0.1, v[0].n / PASOS - 1.2), t0: 0, modo: q.modo, primera: true });
        }
        if (i > 0 && q.t0 > p.t) {
          // after the last press of the part before: nobody reads and jumps at the same time
          const antes = golpes(q.t0 - 0.9, q.t0).pop();
          previos.push({ t: Math.max(q.t0 - 0.9, antes ? antes.n / PASOS + 0.05 : 0), t0: q.t0, modo: q.modo });
        }
        if (VUELAN.includes(q.modo)) {
          if (v[0]) {
            frenos.push({ n: v[0].n, modo: q.modo, pide: 'pulsa', paso: 0 });
          }
          return;
        }
        const guiados = q.modo === CUBO ? VECES : q.modo === CUERDA ? 2 : 1;
        v.forEach((g, k) => {
          // the first ones stop at the exact moment; the others only when it is about to be too late
          const tarde = k < guiados || q.modo !== CUERDA ? 0 : despues(g.suelta) * 0.65;
          frenos.push({ n: g.n, modo: q.modo, pide: 'pulsa', paso: k, tolera: k >= guiados && !aire(g.n), aire: aire(g.n) });
          // the very first one has the plate and the ring: a third key on screen would be too many
          if (k < guiados && (k > 0 || q.modo !== CUBO)) {
            letrero(g.n);
          }
          if (q.modo === CUERDA) {
            frenos.push({ n: g.suelta + Math.round(tarde * PASOS), modo: q.modo, pide: 'suelta', paso: k });
          } else if (k === guiados - 1) {
            frenos[frenos.length - 1].ultimo = true;
          }
        });
      });
      // the first ring too: pressing again without touching the floor is something nobody guesses
      const o = G.visto[AIRE] ? null : p.nivel.obj.find((q) => q.tipo === ORBE && q.t > p.t),
        n = o ? p.nivel.teclas.find((v, i) => i % 2 === 0 && Math.abs(v - o.t * PASOS) < 12) : null;
      if (n) {
        for (let i = frenos.length - 1; i >= 0; i--) {
          if (Math.abs(frenos[i].n - n) <= 12) {
            frenos.splice(i, 1);
          }
        }
        // the jump that leads to the ring was pressed a moment ago: that one does not count
        frenos.push({ n, modo: AIRE, pide: 'pulsa', paso: 0, libre: 0.12, aire: true });
        letrero(n);
      }
      if (atorado && p.dificulta <= 1) {
        // stuck in one place: the song waits there too
        const { t } = atorado,
          modo = p.nivel.tramoEn(t).modo;
        p.redes.push({ a: t - 1.1, b: t + 0.25 });
        if (!VUELAN.includes(modo)) {
          for (const g of golpes(t - 1.2, t + 0.12)) {
            if (frenos.some((f) => Math.abs(f.n - g.n) < 40) || g.n <= p.t * PASOS) {
              continue;
            }
            frenos.push({ n: g.n, modo, pide: 'pulsa', paso: 9, ayuda: true, aire: aire(g.n) });
            if (modo === CUERDA) {
              frenos.push({ n: g.suelta, modo, pide: 'suelta', paso: 9, ayuda: true });
            }
            letrero(g.n);
          }
        }
      }
      p.frenos = frenos.sort((a, b) => a.n - b.n);
    },
    aguarda(f) {
      const forma = FORMAS[f.aire ? AIRE : f.modo],
        suelta = f.pide === 'suelta',
        // pressed since before: it has to come up first
        trabada = !suelta && p.fisico;
      puesto = f.modo;
      let frase = suelta ? forma.otra : forma.hace,
        extra = null;
      if (trabada) {
        frase = ['Suelta', 'y vuelve a pulsar'];
        extra = 'Cada salto es una pulsación nueva';
      } else if (f.pasa) {
        // the ring closed a moment ago and there is still time
        frase = ['Pulsa', 'ya'];
        extra = 'El aro ya se cerró, pero alcanzas';
      } else if (f.vuelo && !suelta) {
        frase = ['Mantén', 'para subir'];
      } else if (f.modo === CUBO && f.paso === 0) {
        extra = PELIGRO;
      } else if (f.modo === CUBO && f.paso > 0 && !f.aire) {
        frase = ['Pulsa', 'cuando el aro se cierre'];
        extra = f.paso === 1 ? 'Sin borde blanco sí se puede pisar' : null;
      } else if (f.paso === 0 && !suelta && forma.nota) {
        extra = forma.nota;
      } else if (f.modo === CUERDA && suelta && f.paso === 0) {
        extra = 'Entre más tensa, más lejos';
      }
      hud.ensena({ frase, tecla: trabada ? tecla(true) : tecla(), extra, ahora: true });
    },
    // the key came up while the song waits: the instruction changes with it
    revisa() {
      if (p.fase === 'aguarda' && p.frenos[0]) {
        api.aguarda(p.frenos[0]);
      }
    },
    sigue(f) {
      puesto = null;
      hud.ensena(null);
      if (f.modo === AIRE) {
        G.visto[AIRE] = true;
        guarda();
      }
      if (f.ultimo && f.modo === CUBO) {
        logro = p.t + 0.42;
      }
    },
    pronto() {
      hud.avisa({ titulo: 'Todavía no', consejo: 'Pulsa cuando el aro se cierre' }, 0.9);
    },
    cada() {
      if (p.fase !== 'corre' || p.auto) {
        return;
      }
      const q = p.nivel.tramoEn(p.t),
        f = previos[0];
      // with a jump of the part before still to be done, the announcement waits: the plate of that jump would erase it
      if (f && p.t >= f.t && !(p.frenos[0]?.n < f.t0 * PASOS)) {
        previos.shift();
        puesto = f.modo;
        const { nombre, entra, hace, nota } = FORMAS[f.modo];
        hud.ensena({
          titulo: f.primera ? null : (entra ?? nombre),
          frase: hace,
          tecla: tecla(),
          extra: f.primera ? PELIGRO : nota,
        });
      }
      if (puesto !== null && puesto === q.modo && partida.presionado) {
        // done before the song had to stop
        puesto = null;
        hud.ensena(null);
      }
      if (logro > 0 && p.t >= logro) {
        logro = -1;
        celebra();
        hud.avisa({ titulo: '¡Así se salta!', consejo: 'Ahora llega al final de la canción' }, 2.4, 'bien');
      }
      for (const m of p.aprende) {
        // a way of moving is learned when its part ends with the player alive
        if (p.nivel.tramos.some((v) => v.modo === m && p.t > v.t1 - 0.1)) {
          G.visto[m] = true;
          p.aprende.delete(m);
          guarda();
        }
      }
      if (atorado && p.t > atorado.t + 0.5) {
        atorado = null;
        choques = [];
        hud.ofrece(false);
        hud.dice('¡Ya lo pasaste!', 1.5, 'chico');
      }
    },
    // one sentence says against what, and the other what to do differently
    choca() {
      const t = p.t;
      choques = choques.filter((v) => Math.abs(v - t) < CERCA);
      choques.push(t);
      const razon = api.porque();
      if (choques.length >= VECES && !p.practica) {
        atorado = { t, veces: choques.length };
        hud.ofrece(true);
        if (p.dificulta <= 1 && A.guias) {
          razon.consejo = 'Ahora la canción te va a esperar aquí';
        }
      }
      return { ...razon, mata: culpable(p)?.i ?? -1 };
    },
    get atorado() {
      return atorado?.t ?? null;
    },
    olvida() {
      atorado = null;
      choques = [];
      hud.ofrece(false);
    },
    porque() {
      const e = p.e,
        o = culpable(p),
        modo = e.modo,
        k = tecla(),
        aros = p.guia ? 'cuando el aro se cierre' : 'con el golpe de la música',
        titulo = `Chocaste con ${o ? (CULPABLE[o.tipo] ?? 'un obstáculo') : VUELAN.includes(modo) ? 'la orilla de la onda' : 'el borde'}`;
      if (VUELAN.includes(modo)) {
        const y = e.y + e.medio,
          arriba = o ? o.y + o.h / 2 > y : Math.abs(lee(p.nivel.cielo, e.x) - y) < Math.abs(y - lee(p.nivel.piso, e.x));
        return { titulo, consejo: arriba ? `Subiste de más: suelta ${k} antes` : `Bajaste de más: mantén ${k} otro poco` };
      }
      const fin = Math.round(p.t * PASOS),
        cuerda = modo === CUERDA,
        ideales = p.nivel.teclas.filter((v, i) => i % 2 === (cuerda ? 1 : 0) && v <= fin + 0.1 * PASOS && v > fin - 1.3 * PASOS),
        v = ideales[ideales.length - 1];
      if (v === undefined) {
        return { titulo, consejo: `Aquí no había que ${cuerda ? 'soltar' : 'pulsar'}: espera el siguiente salto` };
      }
      const mias = p.teclas.filter((q, i) => i % 2 === (cuerda ? 1 : 0) && Math.abs(q - v) < 0.6 * PASOS),
        d = mias.length ? mias.reduce((a, q) => (Math.abs(q - v) < Math.abs(a - v) ? q : a)) - v : null;
      if (d === null) {
        return {
          titulo,
          consejo: cuerda
            ? `Mantén ${k} y suelta ${aros}`
            : p.fisico
              ? `Suelta ${k} y vuelve a pulsar ${aros}`
              : `Faltó saltar: pulsa ${k} ${aros}`,
        };
      }
      const que = cuerda ? 'Soltaste' : 'Pulsaste';
      if (d < -0.05 * PASOS) {
        return { titulo, consejo: `${que} antes de tiempo: espera a que ${p.guia ? 'se cierre el aro' : 'suene el golpe'}` };
      }
      if (d > 0.05 * PASOS) {
        return { titulo, consejo: `${que} tarde: hazlo justo ${aros}` };
      }
      return { titulo, consejo: 'Diste un salto de más: pulsa una sola vez' };
    },
    // the pause says what it is about and what the button does right now
    ahora() {
      const forma = FORMAS[p.nivel.tramoEn(p.t).modo];
      return { nombre: forma.nombre, hace: forma.hace, tecla: tecla() };
    },
  };
  return api;
}
