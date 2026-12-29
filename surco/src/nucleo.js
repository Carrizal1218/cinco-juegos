// The same C++ on this side of the page: the physics of the game, and the worker that prepares levels.
import crear from '../lib/surco.mjs';
import { leerAnalisis, leerNivel } from './datos.js';

export async function crearNucleo(wasm = null) {
  const M = await crear(wasm ? { wasmBinary: wasm.slice(0) } : {}),
    obrero = new Worker(new URL('./obrero.js', import.meta.url), { type: 'module' }),
    espera = new Map();
  let cuenta = 0,
    oye = null;
  obrero.postMessage({ que: 'arranca', wasm });
  const cambios = M._pide(4096),
    nombres = [];
  for (let i = 0; i < M._piezas(); i++) {
    nombres.push(M.UTF8ToString(M._pieza(i)));
  }
  obrero.onmessage = ({ data }) => {
    if (data.que === 'avance') {
      oye?.(data.p);
      return;
    }
    const e = espera.get(data.id);
    espera.delete(data.id);
    if (!e) {
      return;
    }
    if (data.que === 'error') {
      e.mal(new Error(data.texto));
    } else {
      e.ok(data);
    }
  };
  obrero.onerror = (e) => {
    for (const x of espera.values()) {
      x.mal(new Error(e.message || 'Falló el análisis'));
    }
    espera.clear();
  };
  const pide = (m, pasa = []) =>
    new Promise((ok, mal) => {
      const id = ++cuenta;
      espera.set(id, { ok, mal });
      obrero.postMessage({ ...m, id }, pasa);
    });
  const estado = (p) => {
    const v = M.HEAPF32.subarray(p >> 2, (p >> 2) + 16);
    return {
      n: v[0],
      x: v[1],
      y: v[2],
      vy: v[3],
      modo: v[4],
      grav: v[5],
      suelo: v[6] > 0,
      tension: v[7],
      viva: v[8] > 0,
      fin: v[9] > 0,
      tramo: v[10],
      oro: v[11],
      sucesos: v[12],
      boton: v[13] > 0,
      medio: v[14],
      ultimo: v[15],
    };
  };
  return {
    nombres,
    async analizar(pcm, avisa) {
      oye = avisa;
      try {
        const r = await pide({ que: 'analiza', pcm }, [pcm.buffer]);
        return { ...leerAnalisis(r.v), ms: r.ms };
      } finally {
        oye = null;
      }
    },
    async generar(dificultad, semilla, extra = {}) {
      const r = await pide({ que: 'genera', dificultad, semilla, ...extra });
      return Object.assign(leerNivel(r.v), { estados: r.estados, ms: r.ms, rutas: r.rutas });
    },
    cargar(nivel) {
      const p = M._pide(nivel.crudo.length);
      M.HEAPF32.set(nivel.crudo, p >> 2);
      M._carga(p);
      M._suelta(p);
    },
    iniciar: (cual, t) => estado(M._inicia(cual, t)),
    // `lista`: pairs of step and state of the button
    avanzar(cual, hasta, lista) {
      const n = Math.min(2048, lista.length / 2);
      for (let i = 0; i < n * 2; i++) {
        M.HEAPF32[(cambios >> 2) + i] = lista[i];
      }
      const e = estado(M._avanza(cual, hasta, cambios, n));
      e.lista = [];
      if (e.sucesos) {
        const q = M._leeSucesos() >> 2;
        for (let i = 0; i < e.sucesos; i++) {
          e.lista.push({
            n: M.HEAPF32[q + 4 * i],
            que: M.HEAPF32[q + 4 * i + 1],
            y: M.HEAPF32[q + 4 * i + 2],
            obj: M.HEAPF32[q + 4 * i + 3],
          });
        }
      }
      return e;
    },
    // height of the automatic player along the level, 30 times per second
    trazo(nivel) {
      const n = Math.floor(nivel.dura * 30),
        y = new Float32Array(n + 1),
        v = nivel.teclas;
      let k = 0,
        e = estado(M._inicia(7, 0));
      y[0] = e.y + e.medio;
      for (let i = 1; i <= n; i++) {
        let c = 0;
        while (k < v.length && v[k] <= i * 8) {
          M.HEAPF32[(cambios >> 2) + 2 * c] = v[k];
          M.HEAPF32[(cambios >> 2) + 2 * c + 1] = k % 2 ? 0 : 1;
          k++;
          c++;
        }
        e = estado(M._avanza(7, i * 8, cambios, c));
        y[i] = e.y + e.medio;
      }
      return { y, oro: e.oro, fin: e.fin, en: (t) => y[Math.min(n, Math.max(0, Math.round(t * 30)))] };
    },
    copiar: (de, a) => M._copia(de, a),
    mirar: (cual) => estado(M._mira(cual)),
  };
}
