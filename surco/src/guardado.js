// What stays between visits: settings and records in localStorage, the person's own songs in IndexedDB. Nothing leaves the machine.
const LLAVE = 'surco1';
const BASE = {
  ajustes: {
    musica: 0.85,
    efectos: 0.8,
    calidad: 'auto',
    sacude: 1,
    respira: 1,
    destellos: true,
    desfase: 0,
    teclas: ['Space', 'ArrowUp', 'KeyW'],
    punto: 'KeyZ',
    borra: 'KeyX',
    avisado: false,
    guias: true,
  },
  traje: { cara: 'ojos', uno: '#ff5fb0', dos: '#35d9a0', estela: 'cinta' },
  marcas: {},
  visto: {},
  ultima: null,
  dificultad: 0,
  juegos: 0,
};
// someone who already asked the computer for less movement should not have to ask again here
if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  Object.assign(BASE.ajustes, { sacude: 0.3, respira: 0, destellos: false });
}
const copia = (v) => JSON.parse(JSON.stringify(v));
export function crearGuardado() {
  let d = copia(BASE),
    aviso = null;
  try {
    const t = localStorage.getItem(LLAVE);
    if (t) {
      const v = JSON.parse(t);
      d = { ...copia(BASE), ...v, ajustes: { ...BASE.ajustes, ...v.ajustes }, traje: { ...BASE.traje, ...v.traje } };
    }
  } catch (e) {
    console.warn('No se pudo leer el progreso guardado:', e.message);
  }
  let pend = null;
  const escribe = () => {
    pend = null;
    try {
      localStorage.setItem(LLAVE, JSON.stringify(d));
    } catch (e) {
      if (!aviso) {
        aviso = true;
        console.warn('No se pudo guardar el progreso:', e.message);
      }
    }
  };
  const base = () =>
      new Promise((ok, mal) => {
        const q = indexedDB.open('surco', 1);
        q.onupgradeneeded = () => {
          q.result.createObjectStore('canciones', { keyPath: 'id' });
        };
        q.onsuccess = () => ok(q.result);
        q.onerror = () => mal(q.error);
      }),
    con = async (modo, f) => {
      const b = await base();
      try {
        return await new Promise((ok, mal) => {
          const t = b.transaction('canciones', modo),
            q = f(t.objectStore('canciones'));
          t.oncomplete = () => ok(q?.result);
          t.onerror = () => mal(t.error);
          t.onabort = () => mal(t.error);
        });
      } finally {
        b.close();
      }
    };
  addEventListener('pagehide', () => {
    if (pend) {
      clearTimeout(pend);
      escribe();
    }
  });
  return {
    d,
    guardar() {
      if (!pend) {
        pend = setTimeout(escribe, 250);
      }
    },
    marca: (id, dif) => d.marcas[`${id}-${dif}`] ?? null,
    // keeps the best of each song and difficulty; tells if there is a new record
    anotar(id, dif, m) {
      const k = `${id}-${dif}`,
        a = d.marcas[k] ?? { mejor: 0, intentos: 0, saltos: 0, oro: 0, ruta: null },
        nuevo = m.parte > a.mejor + 0.004;
      a.intentos += m.intentos ?? 1;
      a.saltos += m.saltos ?? 0;
      a.oro |= m.parte >= 1 ? m.oro : 0;
      if (m.parte < 1) {
        a.choques = [...(a.choques ?? []), Math.round(m.parte * 1000)].slice(-60);
      }
      if (nuevo) {
        a.mejor = m.parte;
        if (m.parte >= 1 || m.parte > 0.15) {
          a.ruta = m.ruta?.slice(0, 6000) ?? null;
        }
      }
      a.huella = m.huella;
      d.marcas[k] = a;
      this.guardar();
      return nuevo;
    },
    async canciones() {
      try {
        return ((await con('readonly', (s) => s.getAll())) ?? []).sort((a, b) => b.cuando - a.cuando);
      } catch (e) {
        console.warn('No se pudieron leer tus canciones:', e.message);
        return [];
      }
    },
    async guardarCancion(c) {
      try {
        await con('readwrite', (s) => s.put(c));
        const t = await this.canciones();
        for (const v of t.slice(6)) {
          await con('readwrite', (s) => s.delete(v.id));
        }
      } catch (e) {
        console.warn('No se pudo recordar la canción:', e.message);
      }
    },
    async quitarCancion(id) {
      try {
        await con('readwrite', (s) => s.delete(id));
      } catch (e) {
        console.warn('No se pudo quitar la canción:', e.message);
      }
    },
    borrarTodo() {
      const a = d.ajustes;
      for (const k of Object.keys(d)) {
        delete d[k];
      }
      Object.assign(d, copia(BASE), { ajustes: a });
      this.guardar();
    },
  };
}
