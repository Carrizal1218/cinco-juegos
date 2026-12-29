// What every material shares: the light born from the objects, the haze with depth and the pulse of the song.
import * as THREE from 'three';

const medio = new THREE.DataTexture(new Float32Array([0.5, 0, 0, 0]), 1, 1, THREE.RGBAFormat, THREE.FloatType);
medio.needsUpdate = true;
export const U = {
  uLuzT: { value: null },
  uLuzC: { value: new THREE.Vector4(0, 0, 1, 1) },
  uT: { value: 0 },
  uPul: { value: 0 },
  uGra: { value: 0 },
  uAgu: { value: 0 },
  uVol: { value: 0 },
  uNieA: { value: new THREE.Color(0x101018) },
  uNieB: { value: new THREE.Color(0x202030) },
  uAcento: { value: new THREE.Color(0xffa040) },
  uSegundo: { value: new THREE.Color(0x40a0ff) },
  uFilo: { value: new THREE.Color(1, 1, 1) },
  uAhora: { value: 0 },
  // the wave of color: what the four colors were before it, where it is in the picture (0..1), how far it got, and the size of the picture
  uNieA0: { value: new THREE.Color() },
  uNieB0: { value: new THREE.Color() },
  uAcento0: { value: new THREE.Color() },
  uSegundo0: { value: new THREE.Color() },
  uOla: { value: new THREE.Vector3(0.5, 0.5, 99) },
  uOlaP: { value: new THREE.Vector3(1, 1, 1) },
  uSup1: { value: null },
  uSup2: { value: null },
  uSupEsc: { value: 0.5 },
  uFondoT: { value: null },
  uPantalla: { value: new THREE.Vector2(1, 1) },
  uDestello: { value: 1 },
  uPantF: { value: new THREE.Vector2(1, 1) },
  uCx: { value: 0 },
  // what part of the song each place belongs to: energy, whether things hang, a number of its own; and how to look it up by x
  uSecT: { value: medio },
  uSecX: { value: new THREE.Vector2(0, 0.001) },
  uCieA: null,
  uCieB: null,
  uCieC: null,
  uCieG: null,
  uCieX: null,
  uMarcoC: { value: new THREE.Color(0.1, 0.1, 0.1) },
  uMarcoM: { value: new THREE.Vector4(0.3, 0.8, 0.11, 1) },
  uPisoC: { value: new THREE.Color(0.02, 0.02, 0.03) },
  uPisoM: { value: new THREE.Vector4(0.2, 0.3, 0.3, 1) },
  uPisoL: { value: 1 },
  uFranja: { value: new THREE.Vector3(0, 0.5, 1) },
};
U.uCieA = U.uNieA;
U.uCieB = U.uNieB;
U.uCieC = U.uAcento;
U.uCieA0 = U.uNieA0;
U.uCieB0 = U.uNieB0;
U.uCieC0 = U.uAcento0;
U.uCieG = U.uGra;
U.uCieX = U.uCx;
// A new part of the song paints the world from the player outwards: inside the front the new colors, outside the old ones.
// The names are the same as the uniforms on purpose: a macro is not expanded inside itself, so no shader has to know about it.
const OLA = /* glsl */ `

#ifndef CON_OLA
#define CON_OLA
  uniform vec3 uOla, uOlaP;
  float ola() {
    vec2 q = (gl_FragCoord.xy * uOlaP.xy - uOla.xy) * vec2(uOlaP.z, 1.0);
    return smoothstep(uOla.z, uOla.z - 0.07, length(q));
  }
#endif
`;
export const CON_OLA = /* glsl */ `
${OLA}
uniform vec3 uNieB0, uAcento0, uSegundo0;
#define uNieB mix(uNieB0, uNieB, ola())
#define uAcento mix(uAcento0, uAcento, ola())
#define uSegundo mix(uSegundo0, uSegundo, ola())
`;
// Behind the strip where one plays the scenery steps back: less color and its lights held down, so nothing there can be taken for
// something of the track. uFranja: bottom and top of the strip in the picture, and strength
export const ATRAS = /* glsl */ `
  uniform vec3 uFranja;
  vec3 atras(vec3 c, float y) {
    float b = uFranja.z * smoothstep(uFranja.x - 0.10, uFranja.x + 0.02, y) * smoothstep(uFranja.y + 0.16, uFranja.y - 0.06, y);
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    return mix(c, mix(vec3(l), c, 0.68) * 0.72 / (1.0 + 2.2 * l), b);
  }
`;
export const COMUN = /* glsl */ `
  uniform sampler2D uLuzT;
  uniform vec4 uLuzC;
  uniform float uT, uPul, uGra, uAgu, uVol, uAhora, uDestello;
  uniform vec3 uNieA, uNieB, uAcento, uSegundo, uFilo;
  ${ATRAS} ${CON_OLA} vec3 luzDe(vec3 p) {
    vec2 q = (p.xy - uLuzC.xy) * uLuzC.zw;
    vec2 b = smoothstep(vec2(0.0), vec2(0.04), q) * smoothstep(vec2(0.0), vec2(0.04), 1.0 - q);
    return texture2D(uLuzT, q).rgb * b.x * b.y;
  }
`;
// the air of the place, in screen coordinates: the sky paints it and far things dissolve into it
export const CIELO = /* glsl */ `
  ${OLA} uniform vec3 uCieA, uCieB, uCieC, uCieA0, uCieB0, uCieC0;
  uniform float uCieG, uCieX;
  uniform vec2 uPantF;
#define uCieA mix(uCieA0, uCieA, ola())
#define uCieB mix(uCieB0, uCieB, ola())
#define uCieC mix(uCieC0, uCieC, ola())
  float rayoC(vec2 q, float x0, float an, float w) {
    float d = q.x - x0 - (1.0 - q.y) * an;
    return exp(-d * d / (w * w)) * smoothstep(0.0, 0.9, q.y);
  }
  vec3 cielo(vec2 q) {
    float y = q.y;
    vec3 c = mix(uCieB * 0.55, uCieA, smoothstep(0.18, 1.0, y));
    vec2 p = vec2((q.x - 0.64) * 1.45, (y - 0.42) * 1.15);
    float g = exp(-dot(p, p) * 4.2);
    c += uCieB * g * (0.95 + 0.35 * uCieG);
    c += mix(uCieB, uCieC, 0.35) * g * g * 0.45;
    float s = 0.0;
    for (int i = 0; i < 4; i++) {
      float k = float(i);
      s += rayoC(q, fract(0.31 * k + 0.12 - uCieX * (0.0010 + 0.0004 * k)) * 1.7 - 0.25, 0.30 + 0.05 * sin(k * 2.1), 0.035 +
        0.022 * k);
    }
    c += mix(uCieB, uCieC, 0.25) * s * 0.17;
    c *= 0.55 + 0.45 * smoothstep(-0.1, 0.35, y);
    return c * 0.72;
  }
`;
// `tope` bends the light of the objects before it burns: a pale skin next to a strong lamp keeps its drawing.
// `vertice` runs with `transformed` ready to be moved; `color` with `diffuseColor`; `brilla` adds to `totalEmissiveRadiance`
export function parchar(
  mat,
  {
    cabezaV = '',
    normalV = '',
    vertice = '',
    cabezaF = '',
    color = '',
    relieve = '',
    rugoso = '',
    brilla = '',
    salida = '',
    luz = 1,
    tope = 0,
    uniformes = {},
    clave = '',
  } = {},
) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, uniformes);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vMundo; uniform float uT, uPul, uGra;\n${cabezaV}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${normalV}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vertice}`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    if (!s.fragmentShader) {
      return;
    }
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vMundo;\n${COMUN}\n${cabezaF}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${color}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${relieve}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${rugoso}`)
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\n
          vec3 luzObj = luzDe(vMundo) * ${luz.toFixed(3)};\n
          ${tope ? `luzObj /= 1.0 + ${tope.toFixed(2)} * max(luzObj.r, max(luzObj.g, luzObj.b));` : ''}
          totalEmissiveRadiance += luzObj * (diffuseColor.rgb * 0.9 + 0.012);\n
          ${brilla}
        `,
      )
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\n${salida}`);
  };
  mat.customProgramCacheKey = () => clave || `${cabezaV}${vertice}${color}${relieve}${rugoso}${brilla}${salida}${luz}`;
  return mat;
}
