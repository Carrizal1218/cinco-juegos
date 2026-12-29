// How much the game asks of the machine: three levels and an automatic one that watches the clock.
// First the picture gets smaller, which hardly shows; only then it gives up samples, reflections and glow.
const NIVELES = {
  baja: {
    densidad: 0.85,
    pixeles: 1.0e6,
    minima: 0.55,
    sombras: 1024,
    cadaSombra: 2,
    imagen: { muestras: 0, fondo: 0.35, reflejo: 0, brillo: 4 },
  },
  media: {
    densidad: 1.25,
    pixeles: 2.1e6,
    minima: 0.7,
    sombras: 2048,
    cadaSombra: 1,
    imagen: { muestras: 4, fondo: 0.5, reflejo: 0.4, brillo: 5 },
  },
  alta: {
    densidad: 2,
    pixeles: 3.7e6,
    minima: 1,
    sombras: 4096,
    cadaSombra: 1,
    imagen: { muestras: 4, fondo: 0.6, reflejo: 0.5, brillo: 6 },
  },
};
const ORDEN = ['baja', 'media', 'alta'],
  REVISA = 1.2,
  LENTO = 50,
  MUY_LENTO = 34,
  HOLGADO = 57.5;
export function crearCalidad({ aplicar }) {
  const e = {
    modo: 'auto',
    nivel: 'media',
    parte: 1,
    cuadros: 0,
    tiempo: 0,
    buenos: 0,
    paciencia: 3,
    fps: 0,
    techo: null,
    desde: null,
    tope: 0,
  };
  function poner(nivel, parte) {
    const n = NIVELES[nivel];
    e.nivel = nivel;
    e.parte = Math.min(1, Math.max(n.minima / n.densidad, parte));
    e.cuadros = e.tiempo = 0;
    const w = innerWidth,
      h = innerHeight,
      // on a big dense screen the limit is how many pixels in all, not how many per point
      d = Math.min(n.densidad, devicePixelRatio || 1, Math.sqrt(n.pixeles / (w * h))) * e.parte;
    aplicar({ ...n, densidad: d, w, h });
  }
  return {
    estado: e,
    niveles: NIVELES,
    medida() {
      poner(e.nivel, e.parte);
    },
    modo(m) {
      e.modo = m;
      e.buenos = 0;
      e.paciencia = 3;
      e.techo = null;
      e.desde = null;
      e.tope = 0;
      poner(m === 'auto' ? ((navigator.deviceMemory ?? 8) <= 4 ? 'baja' : 'media') : m, 1);
    },
    medir(dt) {
      if (dt > 0.4 || document.hidden) {
        return;
      }
      e.cuadros++;
      e.tiempo += dt;
      if (e.tiempo < REVISA) {
        return;
      }
      const fps = (e.fps = e.cuadros / e.tiempo),
        i = ORDEN.indexOf(e.nivel),
        n = NIVELES[e.nivel];
      e.cuadros = e.tiempo = 0;
      if (e.modo !== 'auto') {
        return;
      }
      // a browser that saves battery, or a busy machine, draws slowly however little is asked of it: if giving up gained nothing, it is given back
      if (e.tope && fps > 0.75 * e.tope) {
        return;
      }
      e.tope = 0;
      if (e.desde && e.desde.pasos >= 2) {
        if (fps < 1.18 * e.desde.fps) {
          e.tope = fps;
          const d = e.desde;
          e.desde = null;
          e.techo = null;
          poner(d.nivel, d.parte);
          return;
        }
        e.desde = null;
      }
      if (fps < LENTO) {
        e.desde ??= { fps, nivel: e.nivel, parte: e.parte, pasos: 0 };
        e.desde.pasos++;
      } else {
        e.desde = null;
      }
      if (fps < LENTO) {
        if (e.buenos < 0) {
          e.paciencia *= 3;
        }
        e.buenos = 0;
        if (e.parte > n.minima / n.densidad + 0.02 && fps > MUY_LENTO) {
          poner(e.nivel, e.parte - 0.15);
        } else if (i > 0) {
          e.techo = e.nivel;
          poner(ORDEN[i - 1], 1);
        } else {
          poner(e.nivel, e.parte - 0.2);
        }
      } else if (fps > HOLGADO) {
        e.buenos = Math.max(0, e.buenos) + 1;
        if (e.buenos < e.paciencia) {
          return;
        }
        if (e.parte < 0.99) {
          poner(e.nivel, e.parte + 0.15);
          e.buenos = -1;
        } else if (i < 2 && ORDEN[i + 1] !== e.techo) {
          poner(ORDEN[i + 1], NIVELES[ORDEN[i + 1]].minima / NIVELES[ORDEN[i + 1]].densidad);
          e.buenos = -1;
        }
      } else {
        e.buenos = 0;
      }
    },
  };
}
