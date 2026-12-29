// The wall by the west door: an empty frame with her name on it. Every defeat hangs one more picture of her, a little clearer each time.
import * as THREE from 'three';
import {crearMateria} from './materia.js';

export const MARCOS = 5;
// along the wall, height, size. The first one is there from the beginning
const LUGAR = [[6.0, 1.80, 1], [6.62, 1.98, 0.62], [5.38, 1.98, 0.62], [6.62, 1.58, 0.62], [5.38, 1.58, 0.62]], MURO = -5.985;

export function crearPared({util}) {
  const vacia = document.createElement('canvas');
  vacia.width = vacia.height = 4;
  const k = vacia.getContext('2d');
  k.fillStyle = '#1d1712';
  k.fillRect(0, 0, 4, 4);
  const hojas = LUGAR.map(() => {
    const t = new THREE.CanvasTexture(vacia);
    t.colorSpace = THREE.NoColorSpace;  // the material undoes the curve itself, as it does with everything else
    t.wrapS = t.wrapT = THREE.RepeatWrapping;  // the workshop centres its coordinates: the sheet may start at minus one
    t.flipY = false;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    return {t, src: null};
  });
  function pon(h, src) {
    if (h.src === src) {
      return;
    }
    h.src = src;
    h.t.dispose();
    h.t.image = vacia;
    h.t.needsUpdate = true;
    if (!src) {
      return;
    }
    const im = new Image();
    im.onload = () => {
      if (h.src === src) {
        h.t.dispose();
        h.t.image = im;
        h.t.needsUpdate = true;
      }
    };
    im.onerror = () => console.warn('Un retrato de la pared no se pudo abrir');
    im.src = src;
  }
  // `caidas`: pictures of each defeat, oldest first
  function colgar(caidas = []) {
    LUGAR.forEach(([z, y, s], i) => {
      util.quitar(`marco_${i}`);
      util.quitar(`copia_${i}`);
      pon(hojas[i], caidas[i]?.src ?? null);
      if (i > 0 && !caidas[i]) {
        return;
      }
      const a = {p: new THREE.Vector3(MURO, y, z), ry: Math.PI / 2}, giro = [0, 0, [0, 1.4, -1.1, -0.8, 1.7][i]];
      util.poner(`marco_${i}`, 'marco_nora', 'vestibulo', a, {rot: giro, escala: s});
      const q = util.poner(`copia_${i}`, 'copia_nora', 'vestibulo', a, {rot: giro, escala: s}), {malla, uSH, u} = q.g.userData,
            m = crearMateria('MOVIL', {uSH, tFoto: {value: hojas[i].t}}, {FOTO: 1});
      m.uniforms.uCajaO = u.uCajaO;
      m.uniforms.uCajaT = u.uCajaT;
      malla.material.dispose();
      malla.material = m;
      q.g.userData.u = m.uniforms;
    });
  }
  // one of them, to be held in front of the eyes
  function copia(i) {
    const c = document.createElement('canvas');
    c.width = 360;
    c.height = 270;
    c.getContext('2d').drawImage(hojas[i].t.image, 0, 0, 360, 270);
    return c;
  }
  return {colgar, copia};
}
