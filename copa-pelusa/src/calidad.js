// How much the game asks of the machine: three levels, and an automatic one that watches the clock.
// First the picture gets smaller, which hardly shows; only when that is not enough it gives up contact shade, sun rays and blur.
// `densidad`: pixels drawn for each pixel of the page, and `pixeles`: how many at most, so a 4K screen does not ask four times more
const NIVELES = {
  baja: { densidad: 0.8, pixeles: 1.0e6, minima: 0.55, mundo: { cerca: false, tomas: 4 }, imagen: { muestras: 0, sombra: 0, rayos: 0, bokeh: 0 } },
  media: { densidad: 1, pixeles: 2.1e6, minima: 0.65, mundo: { cerca: true, tomas: 8 }, imagen: { muestras: 0, sombra: 8, rayos: 10, bokeh: 18 } },
  alta: { densidad: 1.6, pixeles: 5.2e6, minima: 0.8, mundo: { cerca: true, tomas: 12 }, imagen: { muestras: 0, sombra: 12, rayos: 20, bokeh: 34 } },
};
const ORDEN = ['baja', 'media', 'alta'], REVISA = 1.5, LENTO = 45, JUSTO = 54, MUY_LENTO = 30, HOLGADO = 57;

// computers that say they have little memory get pictures of half the size: that is decided once, before downloading them
export const conPoco = (modo) => modo === 'baja' || (modo === 'auto' && (navigator.deviceMemory ?? 8) <= 4);

export function crearCalidad({ aplicar, avisar }) {
  const e = { modo: 'auto', nivel: 'media', densidad: 1, cuadros: 0, tiempo: 0, buenos: 0, paciencia: 2, malos: 0, dicho: false, fps: 0, desde: null, tope: false };
  function poner(nivel, densidad) {
    const n = NIVELES[nivel]; e.nivel = nivel; e.densidad = Math.min(n.densidad, Math.max(n.minima, densidad)); e.cuadros = e.tiempo = 0;
    aplicar({ ...n, parte: e.densidad / n.densidad });
  }
  return {
    niveles: NIVELES,
    estado: e,
    modo(m) { e.modo = m; e.buenos = e.malos = 0; e.desde = null; e.tope = false; e.paciencia = 2; const n = m === 'auto' ? (conPoco(m) ? 'baja' : 'media') : m; poner(n, NIVELES[n].densidad); },
    // dt: seconds since the last picture, only while playing
    medir(dt) {
      if (dt > 0.5) { return; } // a pause, not a slow machine
      e.cuadros++; e.tiempo += dt; if (e.tiempo < REVISA) { return; }
      const fps = e.fps = e.cuadros / e.tiempo, n = NIVELES[e.nivel], i = ORDEN.indexOf(e.nivel); e.cuadros = e.tiempo = 0;
      e.malos = fps < 24 ? e.malos + 1 : 0;
      if (e.malos >= 4 && !e.dicho && (e.modo !== 'auto' || (i === 0 && e.densidad <= n.minima + 0.01))) { e.dicho = true; avisar(Math.round(fps), e.modo); }
      if (e.modo !== 'auto') { return; }
      // a browser that saves battery draws 30 pictures however little is asked of it: if giving everything up gained nothing, it is given back
      if (fps > LENTO) { e.desde = null; e.tope = false; }
      if (e.tope && fps > 0.8 * e.desde.fps) { return; }
      e.tope = false;
      if (e.desde && fps >= 24 && fps <= LENTO && i === 0 && e.densidad <= n.minima + 0.01) {
        if (fps < 1.15 * e.desde.fps) { e.tope = true; e.buenos = 0; poner(e.desde.nivel, e.desde.densidad); }
        return;
      }
      if (fps < LENTO && e.buenos >= 0) { e.desde ??= { fps, nivel: e.nivel, densidad: e.densidad }; }
      if (fps < (e.buenos < 0 ? JUSTO : LENTO)) { // what was just tried upwards has to run with ease, or it is undone
        // whatever was tried upwards did not fit: the next try waits three times as long
        if (e.buenos < 0) { e.paciencia *= 3; } e.buenos = 0;
        if (fps < MUY_LENTO && i > 0) { poner(ORDEN[i - 1], NIVELES[ORDEN[i - 1]].densidad); } else if (e.densidad > n.minima + 0.01) { poner(e.nivel, e.densidad - 0.12); } else if (i > 0) { poner(ORDEN[i - 1], NIVELES[ORDEN[i - 1]].densidad); }
      } else if (fps > HOLGADO) {
        e.buenos = Math.max(0, e.buenos) + 1; if (e.buenos < e.paciencia) { return; }
        if (e.densidad < n.densidad - 0.01) { poner(e.nivel, e.densidad + 0.12); e.buenos = -1; } else if (i < ORDEN.length - 1) { poner(ORDEN[i + 1], NIVELES[ORDEN[i + 1]].minima); e.buenos = -1; }
      } else { e.buenos = 0; }
    },
  };
}
