// Works out the indirect light on its own thread. It keeps its own copy of the blocks and only sends finished volumes.
import { cargarModulo, NX, NY, NZ } from './nucleo.js';

let e, esc = 1, pendientes = [], amb = null, fuegos = new Float32Array(0), ptrFuegos = 0, vuelta = false, sucio = false, sucioFuego = false;
const N = NX * NY * NZ, mem = (T, p, n) => new T(e.memory.buffer, p, n);
const cede = () => new Promise((ok) => { setTimeout(ok, 0); });
function envia() {
  const n = N / esc ** 3 * 4, a = mem(Uint8Array, e.puntero(30), n).slice(), d = mem(Uint8Array, e.puntero(31), n).slice(); postMessage({ tipo: 'luz', a, d }, [a.buffer, d.buffer]);
}
function vacia() {
  while (pendientes.length) { const c = pendientes.shift(); for (let i = 0; i < c.length; i += 1024) { const t = c.subarray(i, i + 1024); mem(Uint32Array, e.puntero(14), t.length).set(t); e.luzCambia(t.length); } }
}
async function trabaja() {
  if (vuelta) { return; } vuelta = true;
  try {
    while (sucio || sucioFuego) {
      const todo = sucio; sucio = false; sucioFuego = false; vacia(); if (amb) { mem(Float32Array, e.puntero(32), 15).set(amb); }
      if (todo) { e.luzPaso(-1); for (let d = 0; d < e.luzPasos(); d++) { e.luzPaso(d); if (d % 6 === 5) { await cede(); } } e.luzPaso(e.luzPasos()); }
      if (fuegos.length) { if (!ptrFuegos) { ptrFuegos = e.pide(4096 * 4); } mem(Float32Array, ptrFuegos, fuegos.length).set(fuegos); } e.luzFuegos(ptrFuegos, fuegos.length / 4); envia(); await cede();
    }
    postMessage({ tipo: 'calma' });
  } finally { vuelta = false; }
}
onmessage = async ({ data: m }) => {
  try {
    if (m.tipo === 'inicia') { e = await cargarModulo(m.modulo); esc = m.esc; e.luzInicia(esc); mem(Uint8Array, e.puntero(0), N).set(m.bloques); e.luzCarga(); postMessage({ tipo: 'listo' }); return; }
    if (m.tipo === 'mundo') { pendientes = []; mem(Uint8Array, e.puntero(0), N).set(m.bloques); e.luzCarga(); sucio = true; }
    if (m.tipo === 'cambios') { pendientes.push(m.lista); sucio = true; }
    if (m.tipo === 'ambiente') { amb = m.amb; sucio = true; }
    if (m.tipo === 'fuegos') { fuegos = m.lista; sucioFuego = true; }
    await trabaja();
  } catch (error) { postMessage({ tipo: 'error', texto: String(error?.stack ?? error) }); }
};
