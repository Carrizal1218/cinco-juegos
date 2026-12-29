// Everything that takes time to compute (effects, music, voices) is made here, far from the thread that draws.
import { efecto, EFECTOS, VARIAS, SR, eco } from './efectos.js'; import { PIEZAS, SRM } from './musica.js'; import { crearVoz, TIMBRE } from './voz.js';
let voz = null; const lista = [];
const bytes = fetch(new URL('../voz.wasm', import.meta.url)).then((r) => { if (!r.ok) { throw new Error(`voz.wasm ${r.status}`); } return r.arrayBuffer(); }).then((b) => WebAssembly.instantiate(b, {})).then(({ instance }) => { voz = crearVoz(instance.exports); });
const manda = (id, ritmo, canales) => { postMessage({ id, ritmo, canales }, canales.map((c) => c.buffer)); };
// a roar: the voice, the same voice an octave below, and air pushed by it. The last nights it is clean enough to be a word
function rugido(texto, quien, limpio) {
  const t = TIMBRE[quien].t.slice(); if (!limpio) { t[2] = Math.max(t[2], 0.75); t[3] = Math.max(t[3], 0.7); t[5] = 1; } const a = voz.decir(texto, quien, 11, { t, prisa: TIMBRE[quien].prisa * 1.15 }), r = voz.ritmo, n = a.length + Math.floor(r * 0.5), d = new Float32Array(n); let env = 0, z = 1234567, lo = 0, ba = 0, f = 0, m = 0; const sucio = limpio ? 0.35 : 1, tono = quien === 'bombo' ? 420 : quien === 'migas' ? 1500 : 950;
  for (let i = 0; i < n; i++) { const x = i < a.length ? a[i] : 0, k = Math.floor(i / 2), g = k < a.length ? a[k] : 0; env += (Math.abs(x) - env) * (Math.abs(x) > env ? 0.02 : 0.0006); z ^= z << 13; z ^= z >>> 17; z ^= z << 5; const w = 2 * Math.sin(Math.PI * tono * (1 + env) / r), ru = (z >>> 0) / 2147483648 - 1; lo += w * ba; ba += w * (ru - lo - ba * 0.6); f += (46 + 30 * env) / r; d[i] = Math.tanh((x * 1.5 + g * 0.8 * sucio * Math.min(1, env * 4) + ba * env * 1.4 * sucio + Math.sin(f * 6.2832) * env * 0.9) * (limpio ? 1.1 : 1.7)); m = Math.max(m, Math.abs(d[i])); }
  for (let i = 0; i < n; i++) { d[i] *= 0.92 / (m || 1); } return d;
}
async function atiende(q) {
  if (q.tipo === 'efecto') { manda(q.id, SR, [efecto(q.nombre, q.k)]); } else if (q.tipo === 'eco') { manda(q.id, q.ritmo ?? SR, eco(q.ritmo)); /* the echo has to come at the rate of the player: a convolver refuses any other */ } else if (q.tipo === 'pieza') { manda(q.id, SRM, PIEZAS[q.nombre](q.k)); } else if (q.tipo === 'voz') { await bytes; manda(q.id, voz.ritmo, [voz.decir(q.texto, q.quien, 7, q.otro ?? null)]); } else if (q.tipo === 'rugido') { await bytes; manda(q.id, voz.ritmo, [rugido(q.texto, q.quien, q.limpio)]); }
}
let yendo = false; async function sigue() { if (yendo) { return; } yendo = true; while (lista.length) { lista.sort((a, b) => a.turno - b.turno); const q = lista.shift(); try { await atiende(q); } catch (e) { postMessage({ id: q.id, error: String(e) }); } await new Promise((r) => { setTimeout(r, 0); }); } yendo = false; }
onmessage = ({ data }) => { lista.push(data); sigue(); };
postMessage({ hola: EFECTOS.map((n) => [n, VARIAS[n] ?? 1]) });
