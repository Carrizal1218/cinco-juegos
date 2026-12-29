// How much the picture asks of the machine. It first draws fewer points, which hardly shows, and only then gives up mirror, fur and shadow.
import { CALIDAD } from './imagen.js';
const ORDEN = ['baja', 'media', 'alta'], MINIMA = 0.62; export const conPoco = () => (navigator.deviceMemory ?? 8) <= 4;
export function crearCalidad(imagen) {
  const e = { modo: 'auto', nivel: 'media', escala: 1, n: 0, t: 0, buenos: 0, paciencia: 3, fps: 60, sube: true, desde: null, tope: false }; const pon = (n, k) => { e.nivel = n; e.escala = k; e.n = e.t = 0; imagen.poner(n, { escala: CALIDAD[n].escala * k, px: conPoco() ? Math.min(1.5, devicePixelRatio) : Math.min(CALIDAD[n].px, devicePixelRatio) }); };
  return { e, modo(m) { e.modo = m; e.buenos = 0; e.paciencia = 3; e.sube = true; e.desde = null; e.tope = false; pon(m === 'auto' ? (conPoco() ? 'baja' : 'media') : m, 1); },
    medir(dt) {
      if (dt > 0.4) { e.n = e.t = 0; return; } e.n++; e.t += dt; if (e.t < 2) { return; } const f = e.fps = e.n / e.t, i = ORDEN.indexOf(e.nivel); e.n = e.t = 0; if (e.modo !== 'auto') { return; }
      // a browser that saves battery paints 30 pictures however little is asked of it: when giving everything up gained nothing, it is given back
      if (f > 50) { e.desde = null; e.tope = false; } if (e.tope && f > 0.8 * e.desde.fps) { return; } e.tope = false;
      if (f < 50) { if (e.buenos < 0) { e.sube = false; } e.buenos = 0; e.desde ??= { nivel: e.nivel, escala: e.escala, fps: f }; if (e.escala > MINIMA + 0.05 && f > 28) { pon(e.nivel, Math.max(MINIMA, e.escala - 0.13)); } else if (i > 0) { pon(ORDEN[i - 1], 0.85); } else if (f < 1.15 * e.desde.fps) { e.tope = true; pon(e.desde.nivel, e.desde.escala); } }
      else if (f > 57.5 && e.sube && ++e.buenos >= e.paciencia) { if (e.escala < 0.98) { pon(e.nivel, Math.min(1, e.escala + 0.13)); e.buenos = -1; } else if (i < 2 && !conPoco()) { pon(ORDEN[i + 1], 0.85); e.buenos = -2; } }
    } };
}
