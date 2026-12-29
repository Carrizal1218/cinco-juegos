// Brings everything the game needs and tells the truth about how much is left: the bar follows the bytes, then the pictures sent to the card.
import * as THREE from 'three';
import { capasDeTextura, U } from './luz.js';
import { UM } from './materia_mundo.js';
import { NOMBRES } from './munecos.js';
const nn = (l, n, s) => Array.from({ length: n }, (_, i) => `recursos/tex/${l}${String(i).padStart(2, '0')}${s}.webp`);
export const FICHAS = { nucleo: 'src/nucleo.wasm', mundo: 'recursos/mundo.bin', luz: 'recursos/luz.json', laminas: 'recursos/laminas.webp', ...Object.fromEntries(NOMBRES.map((n) => [n, `recursos/${n}.bin`])), ...Object.fromEntries(['A', 'B', 'C', 'D'].map((k) => [`luz${k}`, `recursos/luz${k}.webp`])) };
const TEX = { dc: nn('d', 8, 'c'), dn: nn('d', 8, 'n'), mc: nn('m', 18, 'c'), mn: nn('m', 18, 'n') };

export async function descargar(avisa, base = new URL('../', import.meta.url)) {
  const rutas = [...Object.values(FICHAS), ...Object.values(TEX).flat()], pesos = await (await fetch(new URL('recursos/pesos.json', base))).json(), total = rutas.reduce((s, r) => s + (pesos[r] ?? 1e5), 0), hay = new Map(), cola = [...rutas]; let baja = 0;
  // one file at a time per lane; a cut connection gets two more chances before saying so
  const uno = async (r) => { for (let intento = 0; ; intento++) { let mio = 0; try { const x = await fetch(new URL(r, base)); if (!x.ok) { throw new Error(`${x.status}`); } const l = x.body.getReader(), t = []; for (;;) { const { done, value } = await l.read(); if (done) { break; } t.push(value); mio += value.length; baja += value.length; avisa(Math.min(1, baja / total)); } const b = new Uint8Array(mio); let o = 0; for (const q of t) { b.set(q, o); o += q.length; } hay.set(r, b); return; } catch (e) { baja -= mio; if (intento === 2) { throw new Error(`No se pudo bajar ${r} (${e.message})`); } await new Promise((f) => { setTimeout(f, 600 * (intento + 1)); }); } } };
  await Promise.all(Array.from({ length: 6 }, async () => { while (cola.length) { await uno(cola.shift()); } })); return { dame: (n) => hay.get(FICHAS[n] ?? n), suelta: (n) => { hay.delete(FICHAS[n] ?? n); }, bytes: baja };
}
const foto = async (b, srgb, mip, lado = 0) => { const o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; if (lado) { Object.assign(o, { resizeWidth: lado, resizeHeight: lado, resizeQuality: 'high' }); } const t = new THREE.Texture(await createImageBitmap(new Blob([b], { type: 'image/webp' }), o)); t.flipY = false; t.premultiplyAlpha = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = mip ? 8 : 1; t.needsUpdate = true; return t; };
export async function texturas(render, a, poco, avisa) {
  const bajar = async (r) => { const b = a.dame(r); a.suelta(r); return b; }, L = poco ? 512 : 1024, D = poco ? 256 : 512, pausa = () => new Promise((f) => { setTimeout(f, 0); });
  U.tDet.value = await capasDeTextura(render, bajar, TEX.dc, D); U.tDetN.value = await capasDeTextura(render, bajar, TEX.dn, D, { srgb: false }); avisa(0.25); await pausa(); UM.tMun.value = await capasDeTextura(render, bajar, TEX.mc, L); avisa(0.55); await pausa(); UM.tMunN.value = await capasDeTextura(render, bajar, TEX.mn, L, { srgb: false }); avisa(0.8); await pausa();
  UM.tLam.value = await foto(a.dame('laminas'), true, true, poco ? 1536 : 0); for (const k of ['A', 'B', 'C', 'D']) { UM[`tL${k}`].value = await foto(a.dame(`luz${k}`), false, false); render.initTexture(UM[`tL${k}`].value); } render.initTexture(UM.tLam.value); avisa(1);
}
