// Rain outside: a box of drops that always surrounds the camera, each one lit by whatever reaches it.
import * as THREE from 'three';
import {CAPA} from './imagen.js';
import {U} from './materia.js';
const N = 2600;
export function crearLluvia(scene) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.instanceCount = N;
  const s = new Float32Array(N * 4);
  for (let i = 0; i < s.length; i++) {
    s[i] = Math.random();
  }
  g.setAttribute('gota', new THREE.InstancedBufferAttribute(s, 4));
  const m = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms:
        {uT: U.uT, uLunaCol: U.uLunaCol, uFlashPos: U.uFlashPos, uFlashDir: U.uFlashDir, uFlashCol: U.uFlashCol, uRayo: U.uRayo},
    vertexShader:
        `in vec4 gota; uniform float uT, uRayo; uniform vec3 uLunaCol, uFlashPos, uFlashDir, uFlashCol; out vec3 col; out float v;
      const vec3 CAJA = vec3(15.0, 9.0, 15.0), CAE = vec3(-1.5, -10.0, 0.9);
      void main() { vec3 p = gota.xyz * CAJA + CAE * uT * (0.85 + gota.w * 0.3); vec3 c = cameraPosition - CAJA * 0.5; p = c + mod(p - c, CAJA); vec3 q = p - cameraPosition; float l = length(q); vec3 a = normalize(CAE), lado = normalize(cross(a, q)); p += lado * position.x * (0.0016 + 0.0009 * l) - a * position.y * (0.26 + 0.2 * gota.w);
        vec3 r = p - uFlashPos; float d2 = dot(r, r); col = uLunaCol * 0.045 + uFlashCol * smoothstep(0.62, 0.95, dot(normalize(r), uFlashDir)) * 1.5 / (d2 + 1.0); col += vec3(0.5, 0.6, 0.8) * uRayo * 0.35; col *= smoothstep(0.5, 1.6, l) * (1.0 - smoothstep(5.5, 7.4, l)); v = position.y; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader:
        'precision highp float; in vec3 col; in float v; out vec4 sale; void main() { sale = vec4(col * sin(v * 3.14159) * 0.5, 1.0); }'
  });
  const malla = new THREE.Mesh(g, m);
  malla.frustumCulled = false;
  malla.layers.set(CAPA.SOLO_OJO);
  malla.renderOrder = 9;
  scene.add(malla);
  return {ver(si) { malla.visible = si; }};
}
