// How much the game asks of the machine: three levels, and an automatic one that watches the clock.
// First the picture gets a little smaller and gives up half its samples, which hardly shows in the dark; only then, shadows and air.
const NIVELES = {
  baja: {
    densidad: 0.8,
    pixeles: 0.95e6,
    minima: 0.55,
    sombras: 1024,
    reflejo: 64,
    imagen: {muestras: 0, pasos: 10, resplandor: true}
  },
  media: {
    densidad: 1,
    pixeles: 2.1e6,
    minima: 0.65,
    sombras: 2048,
    reflejo: 128,
    imagen: {muestras: 4, pasos: 28, resplandor: true}
  },
  alta: {
    densidad: 1.5,
    pixeles: 3.4e6,
    minima: 0.85,
    sombras: 3072,
    reflejo: 128,
    imagen: {muestras: 4, pasos: 48, resplandor: true}
  },
};
const ORDEN = ['baja', 'media', 'alta'], REVISA = 1.5, LENTO = 45, JUSTO = 54, MUY_LENTO = 30, HOLGADO = 57;
// computers that say they have little memory get textures of half the size: decided once, before downloading them
export const conPoco = (modo) => modo === 'baja' || (modo === 'auto' && (navigator.deviceMemory ?? 8) <= 4);
export function crearCalidad({aplicar}) {
  const e = {
    modo: 'auto',
    nivel: 'media',
    densidad: 1,
    cuadros: 0,
    tiempo: 0,
    buenos: 0,
    paciencia: 2,
    fps: 0,
    desde: null,
    tope: false
  };
  // a screen with one point per pixel cannot show more than one: without this limit the high level spent its first steps on nothing
  const tope = (n) => Math.min(n.densidad, window.devicePixelRatio || 1);
  function poner(nivel, densidad) {
    const n = NIVELES[nivel], mas = tope(n);
    e.nivel = nivel;
    e.densidad = Math.min(mas, Math.max(n.minima, densidad));
    e.cuadros = e.tiempo = 0;
    aplicar({...n, nivel, parte: e.densidad / mas});
  }
  return {
    estado: e,
    repetir() { poner(e.nivel, e.densidad); },
    modo(m) {
      e.modo = m;
      e.buenos = 0;
      e.desde = null;
      e.tope = false;
      e.paciencia = 2;
      const n = m === 'auto' ? (conPoco(m) ? 'baja' : 'media') : m;
      poner(n, NIVELES[n].densidad);
    },
    medir(dt) {  // seconds since the last picture, only while playing
      if (dt > 0.5) {
        return;
      }
      e.cuadros++;
      e.tiempo += dt;
      if (e.tiempo < REVISA) {
        return;
      }
      const fps = e.fps = e.cuadros / e.tiempo, n = NIVELES[e.nivel], i = ORDEN.indexOf(e.nivel);
      e.cuadros = e.tiempo = 0;
      if (e.modo !== 'auto') {
        return;
      }
      // a browser that saves battery draws 30 pictures however little is asked: if giving everything up gained nothing, it is given back
      if (fps > LENTO) {
        e.desde = null;
        e.tope = false;
      }
      if (e.tope && fps > 0.8 * e.desde.fps) {
        return;
      }
      e.tope = false;
      if (e.desde && fps >= 24 && fps <= LENTO && i === 0 && e.densidad <= n.minima + 0.01) {
        if (fps < 1.15 * e.desde.fps) {
          e.tope = true;
          e.buenos = 0;
          poner(e.desde.nivel, e.desde.densidad);
        }
        return;
      }
      if (fps < LENTO && e.buenos >= 0) {
        e.desde ??= {fps, nivel: e.nivel, densidad: e.densidad};
      }
      if (fps < (e.buenos < 0 ? JUSTO : LENTO)) {
        if (e.buenos < 0) {
          e.paciencia *= 3;
        }
        e.buenos = 0;
        if (fps < MUY_LENTO && i > 0) {
          poner(ORDEN[i - 1], NIVELES[ORDEN[i - 1]].densidad);
        } else if (e.densidad > n.minima + 0.01) {
          poner(e.nivel, e.densidad - 0.12);
        } else if (i > 0) {
          poner(ORDEN[i - 1], NIVELES[ORDEN[i - 1]].densidad);
        }
      } else if (fps > HOLGADO) {
        e.buenos = Math.max(0, e.buenos) + 1;
        if (e.buenos < e.paciencia) {
          return;
        }
        if (e.densidad < tope(n) - 0.01) {
          poner(e.nivel, e.densidad + 0.12);
          e.buenos = -1;
        } else if (i < ORDEN.length - 1) {
          poner(ORDEN[i + 1], e.densidad);  // going up never makes the picture smaller
          e.buenos = -1;
        }
      } else {
        e.buenos = 0;
      }
    }
  };
}
