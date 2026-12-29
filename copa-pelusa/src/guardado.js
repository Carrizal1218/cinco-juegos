// What the browser remembers: options, records, cups and the ghost of each track.
const CLAVE = 'copa-pelusa-1', DE_FABRICA = { opciones: { musica: 0.7, efectos: 0.85, ambiente: 0.7, sensibilidad: 1, calidad: 'auto', vibra: 1, guia: 'tranquila', consejos: true, espejo: false }, copas: {}, records: {}, hallazgos: {}, piloto: 0, kart: 0, tono: 'facil', sabe: {}, usados: {}, carreras: 0 };
function lee(k) { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch (e) { console.warn('No se pudo leer lo guardado:', e.message); return null; } }
const d = lee(CLAVE) ?? {}, nuevo = structuredClone(DE_FABRICA), estado = { ...nuevo, ...d, opciones: { ...nuevo.opciones, ...d.opciones } }; // a copy: what is won must never be written over the factory values, or erasing would bring it back
// saves from before the lessons were kept one by one
if (d.aprendio) { Object.assign(estado.sabe, { acel: true, gira: true, caja: true, derrapa: true, objeto: true }); } if (d.opciones?.ayuda === true) { estado.opciones.guia = 'completa'; } delete estado.aprendio; delete estado.opciones.ayuda;
export const datos = estado;
export function guarda() { try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch (e) { console.warn('No se pudo guardar:', e.message); } }
export function borraTodo() { for (const k of Object.keys(estado)) { delete estado[k]; } Object.assign(estado, structuredClone(DE_FABRICA)); try { for (const k of Object.keys(localStorage)) { if (k.startsWith('copa-pelusa')) { localStorage.removeItem(k); } } } catch (e) { console.warn('No se pudo borrar:', e.message); } }
// ghost: 7 numbers, 15 times a second, squeezed into 16 bits
const ESC = [64, 64, 64, 16000, 16000, 16000, 16000];
export function guardaFantasma(pista, f) { const a = new Int16Array(f.puntos.length); f.puntos.forEach((v, i) => { a[i] = Math.round(v * ESC[i % 7]); }); const b = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < b.length; i += 8192) { s += String.fromCharCode(...b.subarray(i, i + 8192)); } try { localStorage.setItem(`copa-pelusa-fantasma-${pista}`, JSON.stringify({ tiempo: f.tiempo, piloto: f.piloto, kart: f.kart, d: btoa(s) })); } catch (e) { console.warn('No cupo el fantasma:', e.message); } }
export function leeFantasma(pista) { const f = lee(`copa-pelusa-fantasma-${pista}`); if (!f) { return null; } const s = atob(f.d), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) { b[i] = s.charCodeAt(i); } return { ...f, puntos: Float32Array.from(new Int16Array(b.buffer), (v, i) => v / ESC[i % 7]) }; }
