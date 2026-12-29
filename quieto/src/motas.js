// Dust that hangs in the light and moths that go round the lamps. One draw call; everything moves in the vertex shader, so it costs the processor nothing.
import * as THREE from 'three';
import { U } from './luz.js';

// kind: 0 box of dust, 1 cone of dust with its tip up, 2 moths round a lamp
// [kind, x, y, z, half x, half y, half z, colour, strength, layer (0 night, 1 mains), how many]
const TUBO = '#e8ffe6', ZONAS = [
  [0, 0, 2.6, -2.4, 1.5, 2.4, 1.1, '#9fc0ff', 0.55, 0, 150], [0, 0, 1.9, -5.4, 4.2, 1.4, 1.0, '#ff6a3a', 0.34, 0, 110], [0, 0, 1.6, 2.6, 6.6, 1.4, 3.0, '#ff9a5a', 0.16, 0, 90],
  [1, -12.1, 1.0, -4.1, 1.25, 0.85, 1.25, '#ffcf8a', 0.8, 0, 90], [0, -12.4, 1.4, 2.6, 3.0, 1.2, 2.6, '#a070ff', 0.26, 0, 50], [1, 12.2, 1.7, -5.6, 2.6, 1.3, 2.2, TUBO, 0.42, 1, 50], [0, 12.0, 1.5, 2.6, 3.2, 1.1, 2.6, '#ff8ab4', 0.28, 0, 60],
  [1, -8.4, 1.5, 7.4, 3.4, 1.3, 0.8, TUBO, 0.36, 1, 40], [1, 8.4, 1.5, 7.4, 3.8, 1.3, 0.8, TUBO, 0.36, 1, 40], [1, 0, 1.6, 8.6, 1.6, 1.4, 1.4, '#ffd9b0', 0.34, 1, 30],
  [1, -9.2, -2.2, -18.4, 1.7, 1.0, 1.7, '#ffb060', 0.7, 0, 60], [1, -12.4, -2.2, -22.0, 1.7, 1.0, 1.7, '#ffb060', 0.7, 0, 60], [1, -5.6, -2.2, -22.4, 1.7, 1.0, 1.7, '#ffb060', 0.7, 0, 60],
  [2, -12.1, 1.72, -4.1, 0.34, 0.16, 0.34, '#ffe2b0', 0.75, 0, 4], [2, 13.8, 2.95, -4.5, 0.5, 0.12, 0.3, TUBO, 0.55, 1, 3], [2, -9.8, 2.76, 7.4, 0.5, 0.12, 0.28, TUBO, 0.5, 1, 3], [2, 6.0, 2.76, 7.4, 0.5, 0.12, 0.28, TUBO, 0.5, 1, 3],
  [2, -9.2, -1.35, -18.4, 0.3, 0.16, 0.3, '#ffd49a', 0.7, 0, 3], [2, -12.4, -1.35, -22.0, 0.3, 0.16, 0.3, '#ffd49a', 0.7, 0, 3], [2, -5.6, -1.35, -22.4, 0.3, 0.16, 0.3, '#ffd49a', 0.7, 0, 3],
];

export function crearMotas(escena) {
  const A = [], B = [], C = []; let s = 0; const c = new THREE.Color();
  for (const [t, x, y, z, a, b, d, tinte, k, capa, n] of ZONAS) { c.set(tinte); for (let i = 0; i < n; i++) { s += 1; A.push(x, y, z, t); B.push(a, b, d, capa); C.push(c.r * k, c.g * k, c.b * k, s); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const [n, v] of [['aSitio', A], ['aCaja', B], ['aLuz', C]]) { g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(v), 4)); } g.instanceCount = s;
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uTiempo: U.uTiempo, uPx: U.uPx, uCapas: U.uCapas }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: /* glsl */`
      in vec4 aSitio, aCaja, aLuz; uniform float uTiempo, uPx; uniform vec4 uCapas; out vec2 vQ; out vec3 vC; flat out float vMariposa;
      void main() {
        vec3 h = fract(sin(vec3(aLuz.w * 12.9898, aLuz.w * 78.233, aLuz.w * 39.425)) * 43758.5453), p; float t = uTiempo, tam, fuerza = aCaja.w < 0.5 ? uCapas.x : uCapas.y, aleteo = 1.0; vMariposa = step(1.5, aSitio.w);
        if (vMariposa < 0.5) {
          vec3 q = fract(h + t * (h.yzx - vec3(0.5, 0.62, 0.5)) * 0.05 / aCaja.xyz) * 2.0 - 1.0; vec3 orilla = smoothstep(vec3(1.0), vec3(0.75), abs(q)); fuerza *= orilla.x * orilla.y * orilla.z;
          if (aSitio.w > 0.5) { float r = length(q.xz); fuerza *= smoothstep(1.0, 0.7, r); q.xz *= mix(1.0, 0.16, q.y * 0.5 + 0.5); }
          p = aSitio.xyz + q * aCaja.xyz + 0.03 * sin(t * vec3(0.7, 0.5, 0.6) + h * 40.0); tam = 0.0022 + 0.0034 * h.x * h.x * h.x; fuerza *= 0.55 + 0.45 * sin(t * (0.6 + h.y) + h.z * 30.0); // each grain turns its flat side now and then
        } else {
          float a = t * (2.3 + h.x * 2.4) * (h.y > 0.5 ? 1.0 : -1.0) + h.z * 6.28, r = 0.62 + 0.38 * sin(t * 1.37 + h.y * 9.0); p = aSitio.xyz + vec3(cos(a) * r, 0.7 * sin(t * 3.1 + h.x * 20.0) + 0.3 * sin(t * 7.7 + h.y * 9.0), sin(a * 1.07) * r) * aCaja.xyz; tam = 0.015; aleteo = 0.25 + 0.75 * abs(sin(t * 31.0 + h.x * 6.0));
        }
        vec4 v = viewMatrix * vec4(p, 1.0); float d = -v.z, minimo = max(d, 0.0) * uPx * 1.15, real = max(tam, minimo); fuerza *= (tam * tam) / (real * real) * smoothstep(0.2, 0.7, d) * smoothstep(12.0, 7.0, d);
        v.xy += position.xy * real * vec2(aleteo, 1.0); vQ = position.xy; vC = aLuz.rgb * fuerza * (vMariposa < 0.5 ? 5.0 : 2.2); gl_Position = fuerza < 0.002 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * v;
      }`,
    fragmentShader: /* glsl */`
      precision highp float; in vec2 vQ; in vec3 vC; flat in float vMariposa; layout(location = 0) out vec4 sale;
      void main() { float r = length(vQ), k = vMariposa < 0.5 ? smoothstep(1.0, 0.25, r) : smoothstep(0.62, 0.42, length((vec2(abs(vQ.x), vQ.y) - vec2(0.46, 0.12)) * vec2(1.0, 0.85 + 0.5 * step(vQ.y, 0.0)))); sale = vec4(vC * k, 0.0); }` });
  const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.matrixAutoUpdate = false; q.renderOrder = 4; escena.add(q); return q;
}
