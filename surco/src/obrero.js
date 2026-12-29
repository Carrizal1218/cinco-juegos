// Works apart from the screen: listens to the whole song, builds the level and has the automatic player finish it.
import crear from '../lib/surco.mjs';

let abre;
const listo = new Promise((ok) => {
  abre = ok;
}).then((wasm) => crear({ avisa: (p) => postMessage({ que: 'avance', p }), ...(wasm ? { wasmBinary: wasm } : {}) }));
onmessage = async ({ data }) => {
  if (data.que === 'arranca') {
    abre(data.wasm);
    return;
  }
  const M = await listo;
  try {
    if (data.que === 'analiza') {
      const t = performance.now(),
        p = M._pide(data.pcm.length);
      if (!p) {
        throw new Error('No alcanzó la memoria para esta canción');
      }
      M.HEAPF32.set(data.pcm, p >> 2);
      const r = M._analiza(p, data.pcm.length);
      M._suelta(p);
      const v = M.HEAPF32.slice(r >> 2, (r >> 2) + M._tamano());
      postMessage({ que: 'analisis', id: data.id, v, ms: performance.now() - t }, [v.buffer]);
    } else if (data.que === 'genera') {
      const t = performance.now(),
        r = M._genera(data.dificultad, data.semilla, data.pieza ?? -1),
        v = M.HEAPF32.slice(r >> 2, (r >> 2) + M._tamano()),
        msG = performance.now() - t,
        estados = data.sinPrueba ? 0 : M._comprueba(),
        ms = performance.now() - t;
      let rutas = null;
      if (data.rutas) {
        const q = M._tanteos(data.rutas, 0.16, 6);
        rutas = M.HEAPF32.slice(q >> 2, (q >> 2) + M._tamano());
      }
      postMessage({ que: 'nivel', id: data.id, v, estados, ms, msG, rutas }, [v.buffer]);
    }
  } catch (e) {
    postMessage({ que: 'error', id: data.id, texto: e.message });
  }
};
