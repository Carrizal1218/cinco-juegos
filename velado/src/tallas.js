// Which model of each body goes in the picture that is about to be drawn: the whole one or the light one.
// A face has more triangles than pixels as soon as it is a few steps away, and each one pays for the whole skin: from there on, and
// in every shadow, the light model draws the same picture.
import * as THREE from 'three';
const CERCA = {rostro: 1.4, ropa: 4.5};  // metres with the game's own lens; a longer lens brings things closer
const LENTE = Math.tan(Math.PI / 6), PUNTOS = {rostro: ['cabeza', 'manoI', 'manoD'], ropa: ['cabeza', 'torax', 'cadera']};
const cuerpos = [], ojo = new THREE.Vector3(), p = new THREE.Vector3();
export function conTallas({grupo, mallas, huesos}) {
  const de = (que) => ({mallas: mallas.filter((m) => m.userData.rostro === (que === 'rostro')), puntos: PUNTOS[que].map((n) => huesos[n]).filter(Boolean), limite: CERCA[que]});
  cuerpos.push({grupo, partes: [de('rostro'), de('ropa')]});
}
export function tallas(camara = null) {  // without a camera: a shadow
  const zoom = camara ? Math.tan(camara.fov * Math.PI / 360) / LENTE : 1;
  if (camara) {
    ojo.setFromMatrixPosition(camara.matrixWorld);
  }
  for (const {grupo, partes} of cuerpos) {
    if (!grupo.visible) {
      continue;
    }
    for (const {mallas, puntos, limite} of partes) {
      const cerca = camara && puntos.some((h) => p.setFromMatrixPosition(h.matrixWorld).distanceTo(ojo) * zoom < limite);
      for (const m of mallas) {
        const t = m.userData.tallas[cerca ? 0 : 1];
        if (m.geometry !== t.g) {
          m.geometry = t.g;
          m.material.uniforms.uCajaO.value.set(...t.caja[0]);
          m.material.uniforms.uCajaT.value.set(...t.caja[1]);
        }
      }
    }
  }
}
