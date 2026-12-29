// Everything the game downloads goes through here, so the loading bar counts real bytes instead of guessing.
import * as THREE from 'three';
import {leer, LOG0, LOG1} from './binario.js';
const RAIZ = new URL('../recursos/', import.meta.url), INTENTOS = 3, cuenta = {
  total: 0,
  hecho: 0,
  oye: null
},
      espera = (ms) => new Promise((ok) => {
        setTimeout(ok, ms);
      });
let pesos = {};
export async function contar(quiere, oye) {  // `quiere` says which files this machine is going to ask for
  const r = await fetch(new URL('pesos.json', RAIZ));
  if (!r.ok) {
    throw new Error(`No se pudo leer la lista de archivos (${r.status})`);
  }
  pesos = await r.json();
  cuenta.oye = oye;
  cuenta.hecho = 0;
  cuenta.total = Object.entries(pesos).reduce((s, [n, b]) => s + (quiere(n) ? b : 0), 0);
  return pesos;
}
export function dejarDeContar() { cuenta.oye = null; }
async function bajar(ruta) {
  const r = await fetch(new URL(ruta, RAIZ));
  if (!r.ok) {
    throw new Error(`No se pudo descargar ${ruta} (${r.status})`);
  }
  if (!r.body || !cuenta.oye) {
    return new Uint8Array(await r.arrayBuffer());
  }
  const lee = r.body.getReader(), partes = [];
  let largo = 0;
  try {
    for (;;) {
      const {done, value} = await lee.read();
      if (done) {
        break;
      }
      partes.push(value);
      largo += value.length;
      cuenta.hecho += value.length;
      cuenta.oye?.(cuenta.hecho, cuenta.total);
    }
  } catch (e) {
    cuenta.hecho -= largo;
    throw e;
  }  // the next try counts these bytes again
  const todo = new Uint8Array(largo);
  let o = 0;
  for (const p of partes) {
    todo.set(p, o);
    o += p.length;
  }
  return todo;
}
// a weak connection drops a file now and then: it is asked for again before giving up
export async function archivo(ruta) {
  for (let i = 1;; i++) {
    try {
      return await bajar(ruta);
    } catch (e) {
      if (i === INTENTOS) {
        throw e;
      }
      console.warn(`${e.message}; intento ${i + 1}`);
      await espera(600 * i);
    }
  }
}
export const json = async (ruta) => JSON.parse(new TextDecoder().decode(await archivo(ruta)));
export async function paquete(ruta) {
  const z = await archivo(ruta), s = new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'));
  return leer(new Uint8Array(await new Response(s).arrayBuffer()));
}
// raw bytes of a picture, as they were written: no colour management and no premultiplied alpha
let lienzo = null;
export async function pixeles(ruta, w = 0, h = 0) {
  const b = await createImageBitmap(new Blob([await archivo(ruta)], {type: 'image/webp'}), {
    colorSpaceConversion: 'none',
    premultiplyAlpha: 'none',
    ...(w ? {resizeWidth: w, resizeHeight: h, resizeQuality: 'high'} : {})
  });
  lienzo ??= new OffscreenCanvas(4, 4);
  if (lienzo.width !== b.width || lienzo.height !== b.height) {
    lienzo.width = b.width;
    lienzo.height = b.height;
  }
  const g = lienzo.getContext('2d', {willReadFrequently: true});
  g.globalCompositeOperation = 'copy';
  g.drawImage(b, 0, 0);
  b.close();
  return g.getImageData(0, 0, lienzo.width, lienzo.height);
}
export async function imagen(ruta, {color = true, repite = false, nitidez = 8, lado = 0, tope = 0} = {}) {
  let b = await createImageBitmap(
      new Blob([await archivo(ruta)], {type: 'image/webp'}),
      {colorSpaceConversion: 'none', premultiplyAlpha: 'none', ...(lado ? {resizeWidth: lado, resizeHeight: lado, resizeQuality: 'high'} : {})});
  if (tope && b.width > tope) {  // `lado` stretches to that size, `tope` only shrinks: a small picture made big is memory for nothing
    const grande = b;
    b = await createImageBitmap(grande, {resizeWidth: tope, resizeHeight: tope, resizeQuality: 'high'});
    grande.close();
  }
  const t = new THREE.Texture(b);
  t.flipY = false;
  t.anisotropy = nitidez;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  if (color) {
    t.colorSpace = THREE.SRGBColorSpace;
  }
  if (repite) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
  }
  t.needsUpdate = true;
  return t;
}
// light picture: back from its logarithmic bytes to real light, in a format with shared exponent (4 bytes, no steps in the dark)
const LUT = Float32Array.from({length: 256}, (_, i) => Math.max(0, 2 ** (LOG0 + i / 255 * (LOG1 - LOG0)) - 2 ** LOG0));
export async function luz(ruta) {
  const {data, width, height} = await pixeles(ruta), n = width * height, s = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const r = LUT[data[i * 4]], g = LUT[data[i * 4 + 1]], b = LUT[data[i * 4 + 2]], m = Math.max(r, g, b, 1e-6);
    let x = Math.max(-16, Math.floor(Math.log2(m))) + 16;
    let d = 2 ** (x - 24);
    if (Math.round(m / d) >= 512) {
      x++;
      d *= 2;
    }
    s[i] = (Math.round(r / d) | (Math.round(g / d) << 9) | (Math.round(b / d) << 18) | (x << 27)) >>> 0;
  }
  const t = new THREE.DataTexture(s, width, height, THREE.RGBFormat, THREE.UnsignedInt5999Type);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
