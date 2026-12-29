// What the player has to find, said with light: a warm lamp on the thing itself, a ring on the floor under it and an enamel sign on every closed shutter.
// Only the eyes of the player have this layer: the guard's cameras never show it.
import * as THREE from 'three';
import { U } from './luz.js';
export const CAPA = 4;
const VE = /* glsl */`uniform vec2 uTam; out vec2 vQ; void main() { vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy * uTam, 0.0, 1.0); }`;
const suma = (frag, uniforms) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, vertexShader: VE, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, fragmentShader: `precision highp float; in vec2 vQ; uniform float uTiempo, uK; layout(location = 0) out vec4 sale; void main() { float k = 0.0; ${frag} sale = vec4(vec3(1.0, 0.72, 0.24) * k * uK, 0.0); }` });

// the plate: a padlock, one word and what opens it
function placa(que) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#a81d17'; x.beginPath(); x.roundRect(4, 4, 504, 248, 26); x.fill(); x.strokeStyle = '#ffe9c4'; x.lineWidth = 8; x.beginPath(); x.roundRect(18, 18, 476, 220, 18); x.stroke();
  x.lineWidth = 15; x.beginPath(); x.arc(92, 104, 27, Math.PI, 0); x.lineTo(119, 128); x.moveTo(65, 104); x.lineTo(65, 128); x.stroke(); x.fillStyle = '#ffe9c4'; x.beginPath(); x.roundRect(47, 118, 90, 72, 10); x.fill(); x.fillStyle = '#a81d17'; x.beginPath(); x.arc(92, 148, 10, 0, 7); x.fill(); x.fillRect(87, 148, 10, 24);
  x.fillStyle = '#ffe9c4'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = '78px Tecla, monospace'; x.fillText('CERRADO', 318, 128); const l = que.toUpperCase().split('|'); x.font = '37px Tecla, monospace'; l.forEach((t, i) => { x.fillText(t, 318, 172 + i * 38, 336); });
  for (const [a, b] of [[34, 34], [478, 34], [34, 222], [478, 222]]) { x.fillStyle = '#3a1210'; x.beginPath(); x.arc(a, b, 6, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function crearSenales(escena, mundo) {
  const g = new THREE.Group(), cara = new THREE.PlaneGeometry(2, 2), uK = { value: 0 }, uTiempo = U.uTiempo; escena.add(g);
  const aro = new THREE.Mesh(cara, suma('float r = length(vQ), on = fract(uTiempo * 0.55); k = smoothstep(0.05, 0.0, abs(r - 0.62)) * 0.55 + smoothstep(0.09, 0.0, abs(r - 0.62 - on * 0.34)) * (1.0 - on) * 0.6 + smoothstep(0.6, 0.0, r) * 0.05;', { uTiempo, uK, uTam: { value: new THREE.Vector2(0.62, 0.62) } })), halo = new THREE.Mesh(cara, suma('float r = length(vQ); k = pow(max(0.0, 1.0 - r), 2.2) * (0.20 + 0.07 * sin(uTiempo * 3.2)) + smoothstep(0.035, 0.0, abs(r - 0.52 - 0.03 * sin(uTiempo * 3.2))) * 0.34;', { uTiempo, uK, uTam: { value: new THREE.Vector2(0.62, 0.62) } }));
  aro.rotation.x = -Math.PI / 2; for (const m of [aro, halo]) { m.layers.set(CAPA); m.renderOrder = 6; g.add(m); }
  // signs: they hang from their shutter and go up with it
  const placas = {}, puestas = mundo.rejas.map((q, i) => { if (!q) { return null; } const caras = [1, -1].map((l) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.46), new THREE.MeshBasicMaterial({ transparent: true })); m.position.set(q.userData.eje === 'x' ? 0 : 0.075 * l, 1.5, q.userData.eje === 'x' ? 0.075 * l : 0); m.rotation.y = q.userData.eje === 'x' ? (l > 0 ? 0 : Math.PI) : l * Math.PI / 2; q.add(m); return m; }); return { i, caras }; });
  let meta = null, k = 0;
  return {
    // what opens the shutters of tonight, in few words
    noche(que) { const t = placas[que] ??= placa(que); for (const p of puestas) { if (p) { for (const m of p.caras) { m.material.map = t; m.material.needsUpdate = true; } } } },
    // m: { x, y, z, piso, giro } or null
    actualizar(m, dt) {
      if (m && (!meta || Math.hypot(m.x - meta.x, m.z - meta.z) > 0.05)) { if (k < 0.02 || !meta) { meta = { ...m }; k = 0; } } const va = m && meta && Math.hypot(m.x - meta.x, m.z - meta.z) < 0.05 ? 1 : 0; k += (va - k) * (1 - Math.exp(-dt * 5)); if (!m && k < 0.01) { meta = null; } uK.value = k; halo.material.depthTest = !m?.aqui; /* in its own room it shows through the back of the figure, never through a wall */ g.visible = k > 0.01 && meta !== null;
      const P = U.uLP.value[1], C = U.uLC.value[1]; if (!g.visible) { P.y = -99; return; } aro.position.set(meta.px ?? meta.x, meta.piso + 0.02, meta.pz ?? meta.z); halo.position.set(meta.x, meta.y, meta.z); halo.rotation.y = meta.giro ?? 0; halo.translateZ(0.12); const s = Math.sin(meta.giro ?? 0), c = Math.cos(meta.giro ?? 0), la = 0.85 + 0.15 * Math.sin(U.uTiempo.value * 3.2); P.set(meta.x + s * 0.55, meta.y + 0.35, meta.z + c * 0.55, 1 / 3.4); C.set(1.5, 0.92, 0.32).multiplyScalar(k * la);
    },
    // the plates are not lamps: they darken with their room, but never so much that they cannot be read
    placas(claridad) { for (const p of puestas) { if (!p) { continue; } const q = mundo.rejas[p.i]; if (!q.visible) { continue; } const v = Math.max(0.22, Math.min(0.8, claridad(q.position.x, 1.4, q.position.z) * 1.6)); for (const m of p.caras) { m.material.color.setScalar(v); } } },
  };
}
