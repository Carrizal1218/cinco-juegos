// Draws the things of the level. Only what is on screen is written, every picture, in a few instanced batches.
import * as THREE from 'three';
import { U, parchar } from './materia.js';
import { CAPA_ESPEJO } from './imagen.js';
import { cajaBisel, pua, sierra, DIENTES, altavoz, orbe, aro, notaOro, portal } from './formas.js';
import { NAVE, ONDA, BLOQUE, REPISA, PUA, PUITA, SIERRA, TRAMPOLIN, ORBE, BARRA, NOTA_ORO, TECLA } from './datos.js';

// a batch: position and turn, size, and four free numbers (light, seed, kind, how much it has appeared)
const CAB = `
    attribute vec4 aPos;
    attribute vec4 aTam;
    attribute vec4 aDat;
    attribute float filo;
    varying float vFilo;
    varying vec4 vDat;
    varying vec3 vLocal;
    varying vec3 vNor;
    varying vec3 vTam;
    mat2 gira2(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
  `;
const NOR = {
  suelto: 'objectNormal.xy = gira2(aPos.w) * (objectNormal.xy * vec2(1.0, aTam.y < 0.0 ? -1.0 : 1.0)); vNor = objectNormal;',
  caja: 'vNor = objectNormal; objectNormal.xy = gira2(aPos.w) * objectNormal.xy;',
};
const VER = {
  suelto:
    'vFilo = filo; vDat = aDat; vLocal = position; vTam = aTam.xyz; transformed *= aTam.xyz; transformed.xy = gira2(aPos.w) * transformed.xy; transformed += aPos.xyz;',
  caja: 'attribute_lado',
};
VER.caja = `
    vFilo = filo;
    vDat = aDat;
    vTam = aTam.xyz;
    {
      float b = min(aTam.w, 0.49 * min(aTam.x, aTam.y));
      transformed = lado * (0.5 * aTam.xyz - b) + position * b;
      vLocal = transformed;
      transformed.xy = gira2(aPos.w) * transformed.xy;
      transformed += aPos.xyz;
    }
  `;

// the things that stand on the floor, and how deep they are next to a block
const PESA = { [BLOQUE]: 1, [TECLA]: 1.05, [PUA]: 0.5, [PUITA]: 0.5, [TRAMPOLIN]: 0.55 };

const APOYA = { [BLOQUE]: 1, [REPISA]: 1, [TECLA]: 1 };

export class Lote {
  constructor(geo, mat, max, { caja = false, espejo = true, sombra = true } = {}) {
    const g = new THREE.InstancedBufferGeometry();
    g.index = geo.index;
    for (const [k, a] of Object.entries(geo.attributes)) {
      g.setAttribute(k, a);
    }
    this.a = ['aPos', 'aTam', 'aDat'].map((k) => {
      const b = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(k, b);
      return b;
    });
    this.g = g;
    this.max = max;
    this.n = 0;
    g.instanceCount = 0;
    const m = new THREE.Mesh(g, mat);
    m.frustumCulled = false;
    if (espejo) {
      m.layers.enable(CAPA_ESPEJO);
    }
    if (sombra) {
      m.castShadow = true;
      m.receiveShadow = true;
      const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
      d.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader
          .replace('#include <common>', `#include <common>\n${CAB}${caja ? 'attribute vec3 lado;' : ''}`)
          .replace('#include <begin_vertex>', `#include <begin_vertex>\nvNor = vec3(0.0);\n${caja ? VER.caja : VER.suelto}`);
      };
      d.customProgramCacheKey = () => `sombra${caja}`;
      m.customDepthMaterial = d;
    }
    this.malla = m;
  }
  vacia() {
    this.n = 0;
  }
  pon(x, y, z, giro, sx, sy, sz, b, d0, d1, d2, d3) {
    const n = this.n;
    if (n >= this.max) {
      return;
    }
    this.a[0].setXYZW(n, x, y, z, giro);
    this.a[1].setXYZW(n, sx, sy, sz, b);
    this.a[2].setXYZW(n, d0, d1, d2, d3);
    this.n++;
  }
  lista() {
    this.g.instanceCount = this.n;
    this.malla.visible = this.n > 0;
    if (this.n) {
      for (const b of this.a) {
        b.clearUpdateRanges();
        b.addUpdateRange(0, this.n * 4);
        b.needsUpdate = true;
      }
    }
  }
}
export const partesLote = (caja) => ({
  cabezaV: CAB + (caja ? 'attribute vec3 lado;' : ''),
  normalV: caja ? NOR.caja : NOR.suelto,
  vertice: caja ? VER.caja : VER.suelto,
});
const VARF = 'varying float vFilo; varying vec4 vDat; varying vec3 vLocal; varying vec3 vNor; varying vec3 vTam;';
// textures of the world, laid on each face by its direction so they never stretch
export const SUPERFICIE = {
  cabezaF: `
    ${VARF} uniform sampler2D uSup1, uSup2;
    uniform float uSupEsc;
    uniform vec3 uMarcoC;
    uniform vec4 uMarcoM;
    vec2 gUv;
    vec4 gA, gB;
    float gMar, gSur;
    vec2 gDir;
    void lee(vec3 p, vec3 n) {
      vec3 a = abs(n);
      gUv = a.z >= max(a.x, a.y) ? p.xy : a.y >= a.x ? vec2(p.x, -p.z * sign(n.y)) : vec2(-p.z * sign(n.x), p.y);
      gUv *= uSupEsc;
      gA = texture2D(uSup1, gUv);
      gB = texture2D(uSup2, gUv);
      vec3 q3 = 0.5 * vTam - abs(vLocal);
      vec2 q = a.z >= max(a.x, a.y) ? q3.xy : a.y >= a.x ? q3.xz : q3.zy;
      vec2 sg = a.z >= max(a.x, a.y) ? sign(vLocal.xy) : a.y >= a.x ? vec2(sign(vLocal.x), -sign(vLocal.z) * sign(n.y)) :
        vec2(-sign(vLocal.z) * sign(n.x), sign(vLocal.y));
      float d = min(q.x, q.y), an = min(uMarcoM.z, 0.24 * min(vTam.x, vTam.y));
      gMar = smoothstep(an + 0.006, an - 0.006, d);
      gSur = smoothstep(0.030, 0.0, abs(d - an - 0.018)) * uMarcoM.w;
      float la = smoothstep(an + 0.05, an + 0.02, d) - smoothstep(an + 0.018, an - 0.01, d);
      gDir = (q.x < q.y ? vec2(sg.x, 0.0) : vec2(0.0, sg.y)) * la * 0.75 * uMarcoM.w;
    }
  `,
  color: `
      lee(vMundo + vec3(0.0, 0.0, floor(vDat.y * 7.0) * 0.37), vNor);
      gA.rgb *= gA.rgb;
      diffuseColor.rgb = mix(gA.rgb, uMarcoC, gMar) * (1.0 - 0.8 * gSur);
    `,
  relieve: `
      {
        vec3 a = abs(vNor);
        vec3 T = a.z >= max(a.x, a.y) ? vec3(1.0, 0.0, 0.0) : a.y >= a.x ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, -sign(vNor.x));
        vec3 B = a.z >= max(a.x, a.y) ? vec3(0.0, 1.0, 0.0) : a.y >= a.x ? vec3(0.0, 0.0, -sign(vNor.y)) : vec3(0.0, 1.0, 0.0);
        vec2 d = (gB.xy * 2.0 - 1.0) * (1.0 - gMar) + gDir;
        vec3 tv = normalize((viewMatrix * vec4(T, 0.0)).xyz), bv = normalize((viewMatrix * vec4(B, 0.0)).xyz);
        normal = normalize(normal * sqrt(max(0.05, 1.0 - dot(d, d))) + tv * d.x + bv * d.y);
      }
    `,
  rugoso: 'roughnessFactor = clamp(mix(gB.z, uMarcoM.x, gMar), 0.06, 1.0); metalnessFactor = mix(gB.w, uMarcoM.y, gMar);',
};

// The top is the safe face, and seen almost flat it mirrors the studio and turns white, the color of danger: only what shines too much is held down
const CARA_SEGURA = `
      {
        float bl = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
        gl_FragColor.rgb /= 1.0 + 0.9 * bl * step(0.6, abs(vNor.y)) * (1.0 - mata);
      }
    `;
// Danger is a white edge on a black core. Next to a strong light the steel used to turn grey and the edge got lost in it
const NUCLEO = `
      {
        float nb = smoothstep(0.25, 0.6, fi);
        vec3 nc = gl_FragColor.rgb;
        gl_FragColor.rgb = mix(nc * 0.42 / (1.0 + 2.2 * max(nc.r, max(nc.g, nc.b))), nc, nb);
      }
    `;
// The face that kills on impact is outlined in white, like everything dangerous; the rest of the block is to be stepped on
const FRENTE = `
      vec2 fr = vNor.x < -0.6 ? 0.5 * vTam.zy - abs(vLocal.zy) : vec2(vLocal.x + 0.5 * vTam.x, 9.0);
      float fp = max(fwidth(vLocal.y), fwidth(vLocal.x)), aF = max(0.105, 1.5 * fp);
      float mata = vDat.w * (vNor.x < -0.6 ? 1.0 - smoothstep(aF, aF + max(0.012, fp), min(fr.x, fr.y)) :
        abs(vNor.y) > 0.6 ? 0.0 : 1.0 - smoothstep(0.8 * aF, 0.8 * aF + max(0.012, fp), fr.x));
      totalEmissiveRadiance += uFilo * mata * (1.3 + 0.55 * uPul) * uDestello;
    `;
// a block that continues another one of the same height has no face to crash into
function frentes(ob) {
  const f = [];
  const bl = ob.filter((o) => o.tipo === BLOQUE || o.tipo === TECLA);
  for (const o of bl) {
    f[o.i] = bl.some((q) => q !== o && Math.abs(q.x + q.w - o.x) < 0.06 && q.y <= o.y + 0.31 && q.y + q.h >= o.y + o.h - 0.31)
      ? 0
      : 1;
  }
  return f;
}

export function crearObjetos(escena, luzJugador) {
  const caja = cajaBisel(3),
    base = () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0 });
  // safe things: the texture of the world, and its color along the upper edge
  const mBloque = parchar(base(), {
    ...partesLote(true),
    ...SUPERFICIE,
    clave: 'bloque',
    salida: CARA_SEGURA,
    luz: 1.5,
    tope: 0.7,
    brilla: `
      float arr = smoothstep(0.42, 0.5, vLocal.y / vTam.y * vDat.z) ;
      float canto = smoothstep(0.35, 0.95, vFilo);
      vec3 qB = abs(vLocal) / vTam;
      ${FRENTE}
      totalRadianceBase(totalEmissiveRadiance, canto * (1.0 - mata), arr);
      diffuseColor.rgb *= mix(gA.a, 1.0, gMar);
    `,
  });
  mBloque.onBeforeCompile = ((ant) => (s) => {
    ant(s);
    s.fragmentShader = s.fragmentShader.replace(
      'void main() {',
      'void totalRadianceBase(inout vec3 e, float canto, float arr) { float h = clamp(vLocal.y / vTam.y * vDat.z + 0.5, 0.0, 1.0); vec3 c = uAcento; e += c * canto * (0.10 + 1.5 * arr) * (0.75 + 0.5 * uPul); e += c * (0.05 + 1.9 * vDat.x) * pow(h, 3.0) * 0.22; }\nvoid main() {',
    );
  })(mBloque.onBeforeCompile);
  // dangerous things: dark steel, always outlined in white. The line never gets thinner than a pixel and a half, however far it is
  const PELIGRO =
    'float fi = smoothstep(0.3, 0.9, vFilo); totalEmissiveRadiance += uFilo * fi * (1.9 + 0.8 * uPul + 3.0 * vDat.x) * uDestello;';
  // the tip that cuts a record: ground steel with the marks of the wheel, on a base with a groove
  const mPua = parchar(new THREE.MeshStandardMaterial({ color: 0x0f1116, roughness: 0.42, metalness: 0.8 }), {
    ...partesLote(false),
    cabezaF: VARF,
    clave: 'pua2',
    luz: 0.5,
    tope: 2.4,
    salida: NUCLEO,
    relieve: `
      float py = clamp(vLocal.y, 0.0, 1.0);
      float pr = py < 0.07 ? 0.485 : 0.474 * pow(1.0 - py, 1.05);
      float pd = pr - abs(abs(vNor.z) > abs(vNor.x) ? vLocal.x : vLocal.z);
      float pp = max(fwidth(pd), 1e-4), pq = fwidth(py);
      float muela = sin(py * 74.0 + sin(vLocal.x * 5.0 + vLocal.z * 5.0) * 0.5) * smoothstep(0.045, 0.012, pq);
      float hueco = smoothstep(0.075, 0.085, pd) * step(0.1, py);
      float surco = smoothstep(0.014, 0.0, abs(pd - 0.075)) * step(0.1, py) * smoothstep(0.03, 0.01, pp);
      normal = normalize(normal + (viewMatrix * vec4(0.0, muela * 0.10 * hueco + surco * 0.6, 0.0, 0.0)).xyz);
      diffuseColor.rgb *= (1.0 - 0.75 * surco) * mix(1.0, 0.62 + 0.10 * muela, hueco);
      `,
    brilla: `
      // the bevel alone gets thin and broken when it is seen from the side, so the edge also takes a strip of the face itself
      float gr = max(0.034, 1.4 * pp);
      float ra = 1.0 - smoothstep(gr, gr + max(0.006, pp), pd);
      float cerca = smoothstep(0.022, 0.009, pp);
      float hebra = smoothstep(0.007 + pp, 0.007, abs(pd - 0.088)) * step(0.115, py);
      float base = smoothstep(0.006 + pq, 0.006, abs(py - 0.115)) * step(0.088, pd);
      float marcas = smoothstep(0.80, 1.0, sin(py * 118.0)) * hueco * step(0.13, py) * smoothstep(0.012, 0.004, pq);
      float fi = max(smoothstep(0.4, 0.9, vFilo), ra * step(0.07, py));
      totalEmissiveRadiance += uFilo * fi * (1.25 + 0.6 * uPul + 3.0 * vDat.x) * uDestello;
      totalEmissiveRadiance += (0.42 * uFilo + 0.25 * uAcento) * max(hebra, base) * cerca + (0.05 * uFilo + 0.10 * uAcento) * marcas * (1.0 - 0.6 * py);
      totalEmissiveRadiance += uFilo * 0.07 * exp(-max(0.0, pd) * 16.0) * step(0.07, py) + uAcento * 0.10 * hueco * smoothstep(0.5, 0.0, py);
    `,
  });
  // a record with teeth: the grooves shine in two fans that stay still while it turns, as on any turntable
  const mSierra = parchar(new THREE.MeshStandardMaterial({ color: 0x24262e, roughness: 0.32, metalness: 0.75 }), {
    ...partesLote(false),
    cabezaF: VARF,
    clave: 'sierra2',
    luz: 1.2,
    relieve: `
      float rr = length(vLocal.xy), cara = step(0.8, abs(vNor.z));
      vec2 rd = vLocal.xy / max(rr, 1e-4);
      float rq = fwidth(rr);
      float disco = cara * smoothstep(0.29, 0.30, rr) * smoothstep(0.735, 0.725, rr);
      float corte = smoothstep(0.012, 0.004, abs(rr - 0.44)) + smoothstep(0.012, 0.004, abs(rr - 0.585)) + smoothstep(0.016, 0.006, abs(rr - 0.735));
      float hilo = sin(rr * 420.0) * smoothstep(0.012, 0.004, rq);
      normal = normalize(normal + (viewMatrix * vec4(rd * hilo * 0.22 * disco, 0.0, 0.0)).xyz);
      float etiq = cara * smoothstep(0.30, 0.29, rr);
      float gajo = step(0.0, vLocal.x * vLocal.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.78, 0.74, 0.64), uAcento * 0.55, max(gajo * step(rr, 0.235), smoothstep(0.012, 0.004, abs(rr - 0.262)))), etiq);
      diffuseColor.rgb *= 1.0 - 0.8 * corte * cara;
      float ang = atan(rd.y, rd.x) + vDat.y;
      float abanico = pow(abs(cos(ang - 2.2)), 14.0) + 0.45 * pow(abs(cos(ang - 0.75)), 22.0);
      `,
    rugoso: `
      metalnessFactor = mix(metalnessFactor, 0.0, step(length(vLocal.xy), 0.30) * step(0.8, abs(vNor.z)));
      roughnessFactor = mix(roughnessFactor, 0.55, step(length(vLocal.xy), 0.30));
    `,
    brilla: `
      float fd = fract(atan(vLocal.y, vLocal.x) / 6.2831853 * SIERRA_N);
      float orilla = fd < 0.62 ? mix(0.8, 1.0, fd / 0.62) : fd < 0.72 ? mix(1.0, 0.95, (fd - 0.62) / 0.1) : mix(0.95, 0.8, (fd - 0.72) / 0.28);
      float oa = max(0.030, 1.5 * rq);
      float ra = smoothstep(orilla - oa - max(0.012, rq), orilla - oa, rr) * step(0.76, rr);
      float fi = max(ra, smoothstep(0.4, 0.9, vFilo) * 0.8);
      totalEmissiveRadiance += uFilo * fi * (1.35 + 0.6 * uPul + 3.0 * vDat.x) * uDestello;
      totalEmissiveRadiance += (0.10 * uFilo + 0.55 * uAcento) * abanico * disco * (1.0 - corte) * (0.75 + 0.25 * hilo);
      totalEmissiveRadiance += diffuseColor.rgb * etiq * 0.28;
    `.replace('SIERRA_N', `${DIENTES}.0`),
  });
  const mBarra = parchar(new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.3, metalness: 0.4 }), {
    ...partesLote(true),
    cabezaF: VARF,
    clave: 'barra',
    luz: 1.2,
    brilla: `
      float ra = smoothstep(0.46, 0.5, abs(fract((vLocal.x + vLocal.y) * 1.4) - 0.5) + 0.22);
      totalEmissiveRadiance += uFilo * ra * 0.35 * step(0.7, abs(vNor.z));
      ${PELIGRO}
    `,
  });
  const mTecla = parchar(new THREE.MeshStandardMaterial({ color: 0xa69e8d, roughness: 0.3, metalness: 0 }), {
    ...partesLote(true),
    cabezaF: VARF,
    clave: 'tecla',
    salida: CARA_SEGURA,
    luz: 1.0,
    tope: 1.4,
    color: `
        float ty = vLocal.y / vTam.y + 0.5;
        diffuseColor.rgb *= mix(0.32, 1.0, smoothstep(0.0, 0.9, ty));
        float jx = abs(fract(vMundo.x) - 0.5);
        diffuseColor.rgb *= 1.0 - 0.75 * smoothstep(0.468, 0.482, jx);
        // ivory is almost white, and white means danger: a pressed key changes color instead of adding light, most of all under the foot
        float pie = vDat.x * (0.3 + 0.7 * exp(-0.35 * (vMundo.x - uAhora) * (vMundo.x - uAhora)));
        vec3 tinta = max(mix(vec3(dot(uAcento, vec3(0.2126, 0.7152, 0.0722))), uAcento, 1.5), 0.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, tinta * 0.55, 0.9 * pie * smoothstep(0.0, 0.7, ty));
      `,
    brilla: `
        totalEmissiveRadiance += tinta * (0.55 * pie * smoothstep(0.3, 1.0, ty) + smoothstep(0.4, 0.95, vFilo) * step(0.8, ty) *
          (0.35 + 0.9 * pie));
        ${FRENTE}
      `,
  });
  const mSalto = parchar(new THREE.MeshStandardMaterial({ color: 0x1b1c22, roughness: 0.38, metalness: 0.5 }), {
    ...partesLote(false),
    cabezaF: VARF,
    clave: 'salto',
    luz: 1,
    brilla: `
        vec3 cs = vDat.z > 1.5 ? vec3(0.10, 0.55, 1.6) : vec3(1.7, 0.82, 0.08);
        totalEmissiveRadiance += cs * smoothstep(0.1, 0.9, vFilo) * (1.6 + 1.4 * uPul + 6.0 * vDat.x);
      `,
  });
  const mOrbe = parchar(new THREE.MeshStandardMaterial({ color: 0x20222a, roughness: 0.15, metalness: 0.2 }), {
    ...partesLote(false),
    cabezaF: VARF,
    clave: 'orbe',
    luz: 1,
    brilla: `
        vec3 co = vDat.z > 2.5 ? vec3(0.1, 0.9, 0.35) : vDat.z > 1.5 ? vec3(0.10, 0.55, 1.6) : vec3(1.7, 0.82, 0.08);
        float fr = pow(1.0 - abs(normalize(normal).z), 2.0);
        totalEmissiveRadiance += co * (vFilo > 0.9 ? 0.9 + 1.7 * fr + 5.0 * vDat.x : 1.5) * (0.85 + 0.4 * uPul);
        if (vFilo > 0.9) { totalEmissiveRadiance += vec3(0.5) * smoothstep(0.25, 0.0, length(vLocal.xy)); }
      `,
  });
  const mAro = parchar(new THREE.MeshStandardMaterial({ color: 0x000000 }), {
    ...partesLote(false),
    cabezaF: VARF + 'uniform vec3 uGuia;',
    uniformes: { uGuia: luzJugador },
    clave: 'aro',
    // the rings that say when to press wear the light of the player: white is kept for what breaks.
    // whoever chose a white, grey or dark light gets mint: the first would look like danger and the last would not be seen
    brilla: `
        float viva = max(uGuia.r, max(uGuia.g, uGuia.b)) - min(uGuia.r, min(uGuia.g, uGuia.b));
        vec3 guia = viva > 0.2 ? uGuia : vec3(0.036, 0.694, 0.352);
        vec3 co = vDat.z > 3.5 ? vec3(2.1, 0.10, 0.05) : vDat.z > 2.5 ? guia * 1.25 + 0.06 : vDat.z > 1.5 ? vec3(0.10, 0.55, 1.6) : vec3(1.7, 0.82, 0.08);
        totalEmissiveRadiance += co * vDat.x;
      `,
  });
  Object.assign(mAro, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false });
  const mNota = parchar(new THREE.MeshStandardMaterial({ color: 0xffc14a, roughness: 0.22, metalness: 0.95 }), {
    ...partesLote(false),
    cabezaF: VARF,
    clave: 'nota',
    luz: 1.4,
    brilla: 'totalEmissiveRadiance += vec3(1.0, 0.62, 0.16) * (0.22 + 0.7 * vFilo + 4.0 * vDat.x);',
  });
  const mPortal = parchar(new THREE.MeshStandardMaterial({ color: 0x1a1b22, roughness: 0.28, metalness: 0.85 }), {
    cabezaV: 'attribute float filo; varying float vFilo;',
    vertice: 'vFilo = filo;',
    cabezaF: 'varying float vFilo; uniform vec3 uColorP;',
    clave: 'portal',
    luz: 1.2,
    uniformes: { uColorP: { value: new THREE.Color() } },
    brilla: 'totalEmissiveRadiance += uAcento * smoothstep(0.2, 0.9, vFilo) * (2.2 + 1.5 * uPul);',
  });
  // Where a thing touches the floor it gets dark. The sun has its own shadow, but it falls behind the thing and never under its edge.
  const mHuella = parchar(new THREE.MeshBasicMaterial({ color: 0x000000 }), {
    ...partesLote(false),
    cabezaF: VARF,
    clave: 'huella',
    salida: `
        vec2 hq = max(abs(vLocal.xz * vTam.xz) - (0.5 * vTam.xz - vDat.y), 0.0);
        // a ball touches in one point: its stain is round
        float ha = vDat.z > 0.5 ? clamp(1.45 - 2.9 * length(vLocal.xz), 0.0, 1.0) : max(0.0, 1.0 - length(hq) / vDat.y);
        gl_FragColor = vec4(0.0, 0.0, 0.0, vDat.x * pow(ha, 1.6));
      `,
  });
  Object.assign(mHuella, {
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  const plano = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  plano.setAttribute('filo', new THREE.BufferAttribute(new Float32Array(4), 1));
  const L = {
    huella: new Lote(plano, mHuella, 260, { sombra: false, espejo: false }),
    bloque: new Lote(caja, mBloque, 220, { caja: true }),
    tecla: new Lote(caja, mTecla, 60, { caja: true }),
    barra: new Lote(caja, mBarra, 24, { caja: true }),
    pua: new Lote(pua(1), mPua, 220),
    sierra: new Lote(sierra(DIENTES), mSierra, 30),
    salto: new Lote(altavoz(), mSalto, 24),
    orbe: new Lote(orbe(), mOrbe, 24),
    // over everything and out of the mirror: half a ring behind the floor and its reflection looked like two arches of the scenery
    aro: new Lote(aro(), mAro, 48, { sombra: false, espejo: false }),
    nota: new Lote(notaOro(), mNota, 8),
  };
  const g = new THREE.Group();
  for (const l of Object.values(L)) {
    g.add(l.malla);
  }
  // over the floor, under every light that is added later
  L.huella.malla.renderOrder = -1;
  escena.add(g);
  const gp = portal(),
    portales = [];
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(gp, mPortal);
    p.castShadow = true;
    p.layers.enable(CAPA_ESPEJO);
    p.visible = false;
    p.frustumCulled = false;
    g.add(p);
    portales.push(p);
  }

  const sube = (u) => {
    const c = 1.70158;
    return u <= 0 ? 0 : u >= 1 ? 1 : 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2;
  };
  // a dark stain on the floor: how wide and deep the thing is, how far the dark spreads, and how high the thing is over it
  const pisa = (x, y, z, w, d, m, alto, fuerza, redonda = false) => {
    const k = fuerza * Math.max(0, 1 - Math.abs(alto) / 1.6);
    if (k > 0.01) {
      L.huella.pon(x, y + 0.012, z, 0, w + 2 * m, 1, d + 2 * m, 0, k, m, redonda ? 1 : 0, 0);
    }
  };
  // `ahora`: x of the player; `nacer(o)`: second when it is put together, on a beat; `toques`: flashes of what was just used
  return {
    grupo: g,
    lotes: L,
    pisada: (x, y, bajo = 0, redonda = false) =>
      pisa(x, bajo, 0, 0.9, 0.9, 0.42 + 0.14 * Math.max(0, y - bajo), 0.5 * (y - bajo), 1, redonda),
    materiales: { mBloque, mPua, mSierra, mBarra, mTecla, mSalto, mOrbe, mNota, mPortal },
    pintar({
      nivel,
      t,
      x,
      x0,
      x1,
      luz,
      toques,
      oro,
      pistas = null,
      puntos = null,
      mata = -1,
      choca = 0,
      quieto = false,
      desde = 0,
      hasta = 1e9,
      brota = 0,
      yo = null,
      redonda = false,
    }) {
      for (const l of Object.values(L)) {
        l.vacia();
      }
      const ob = nivel.obj;
      if (this.deQuien !== nivel) {
        this.deQuien = nivel;
        this.frentes = frentes(ob);
        // in the caves the rock in front would cover half of what sticks out of it
        this.fondo = ob.map((o) => {
          const m = nivel.tramos.findLast((q) => q.x0 <= o.x)?.modo;
          return m === NAVE || m === ONDA ? 0.52 : 0;
        });
      }
      let lo = 0,
        hi = ob.length;
      while (lo < hi) {
        const m = (lo + hi) >> 1;
        if (ob[m].x < x0 - 12) {
          lo = m + 1;
        } else {
          hi = m;
        }
      }
      // the player stains whatever is right below: the floor or the top of a block
      let bajo = 0;
      for (let i = lo; i < ob.length; i++) {
        const o = ob[i];
        if (yo !== null && APOYA[o.tipo] && o.x < x + 0.5 && o.x + o.w > x - 0.5 && o.y + o.h <= yo + 0.15) {
          bajo = Math.max(bajo, o.y + o.h);
        }
        if (o.x > x1) {
          break;
        }
        if (o.x + o.w < x0 || o.x < desde || o.x > hasta) {
          continue;
        }
        // put together ahead of the player, on a beat; taken apart behind
        const u = quieto ? 1 : Math.max(sube((t - o.nace) / 0.34), brota > o.x ? sube((brota - o.x) / 3.5) : 0),
          fuera = quieto ? 0 : Math.max(0, (x - o.x - o.w - 4.5) / 4);
        if (u <= 0) {
          continue;
        }
        const cae = fuera * fuera * 2.2,
          s = o.giro ? 1 : -1,
          dy = s * ((1 - u) * 2.4 + cae),
          luzT = toques.get(o.i),
          f = luzT === undefined ? 0 : Math.max(0, 1 - (t - luzT) / 0.45) ** 2,
          cx = o.x + o.w / 2,
          cy = o.y + o.h / 2;
        if (o.y < 0.05 && !o.giro && PESA[o.tipo]) {
          pisa(cx, 0, this.fondo[o.i] - 0.1, o.w, 1.75 * PESA[o.tipo], 0.55, dy, 0.96);
        }
        switch (o.tipo) {
          case BLOQUE: {
            const alto = o.h,
              giro = o.sub === 8 ? Math.PI / 4 : 0;
            L.bloque.pon(
              cx,
              cy + dy,
              -0.1,
              giro,
              o.w - 0.02,
              Math.max(0.05, alto - 0.01),
              o.sub === 1 ? 1.5 : 1.8,
              0.055,
              f,
              (o.i * 0.37) % 1,
              o.giro ? -1 : 1,
              this.frentes[o.i] ?? 1,
            );
            luz.pon(cx, o.giro ? o.y + dy : o.y + o.h + dy, o.w * 0.5 + 1.4, 1.5, ...color(U.uAcento.value, 0.1 + 0.9 * f));
            break;
          }
          case REPISA:
            L.bloque.pon(cx, cy + dy, -0.1, 0, o.w - 0.02, o.h, 1.6, 0.05, f, (o.i * 0.37) % 1, 1, 0);
            luz.pon(cx, o.y - 0.3 + dy, o.w * 0.5 + 1.2, 1.7, ...color(U.uAcento.value, 0.2 + 0.8 * f));
            break;
          case TECLA: {
            const hunde = f * 0.12;
            const nk = Math.max(1, Math.round(o.w));
            for (let k = 0; k < nk; k++) {
              const w = o.w / nk;
              L.tecla.pon(
                o.x + (k + 0.5) * w,
                cy + dy - hunde,
                -0.1,
                0,
                w - 0.03,
                o.h,
                1.9,
                0.045,
                f,
                0,
                0,
                k ? 0 : this.frentes[o.i],
              );
            }
            luz.pon(cx, o.y + o.h + dy, o.w * 0.5 + 1.2, 1.4, ...color(U.uAcento.value, 0.12 + 0.6 * f));
            break;
          }
          case PUA:
          case PUITA: {
            const al = o.h;
            L.pua.pon(
              cx,
              (o.giro ? o.y + o.h : o.y) + dy,
              this.fondo[o.i],
              0,
              o.w * 0.98,
              o.giro ? -al : al,
              o.tipo === PUA ? 1 : 0.95,
              0,
              f,
              0,
              0,
              0,
            );
            luz.pon(cx, o.y + o.h * 0.5 + dy, 1.3, 1.3, 0.17, 0.17, 0.18);
            break;
          }
          case SIERRA: {
            const r = o.w / 2;
            {
              const a = -t * 5.2 - o.i;
              L.sierra.pon(cx, cy + dy, 1.7 * this.fondo[o.i], a, r * u, r * u, 1.25, 0, f, a % (2 * Math.PI), 0, 0);
            }
            luz.pon(cx, cy, r + 1.4, r + 1.4, 0.3, 0.3, 0.32);
            break;
          }
          case BARRA:
            L.barra.pon(cx, cy - s * 0 + (1 - u) * 3 + cae, 0, 0, o.w, o.h, 1.2, 0.05, f, 0, 0, 0);
            luz.pon(cx, o.y + dy, o.w * 0.5 + 1, 1.3, 0.2, 0.2, 0.21);
            break;
          case TRAMPOLIN: {
            const c = o.sub === 2 ? AZUL : AMBAR,
              h = 1 + f * 1.3;
            L.salto.pon(
              cx,
              (o.giro ? o.y + o.h : o.y) + dy,
              0,
              0,
              o.w * 1.06,
              (o.giro ? -1 : 1) * h * 1.35,
              o.w * 1.06,
              0,
              f,
              0,
              o.sub,
              0,
            );
            luz.pon(cx, cy + dy, 2.2, 2.2, ...color(c, 0.5 + 2 * f));
            break;
          }
          case ORBE: {
            const c = o.sub === 2 ? AZUL : AMBAR,
              falta = o.t - t,
              y = cy + 0.06 * Math.sin(t * 5 + o.i);
            if (f <= 0.02 && t > o.t + 0.25 && !quieto) {
              L.orbe.pon(cx, y, 0, t * 1.5, 0.8, 0.8, 0.8, 0, 0, 0, o.sub, 0);
            } else {
              L.orbe.pon(cx, y, 0, t * 1.5, u * (1 + 0.5 * f), u * (1 + 0.5 * f), u, 0, f, 0, o.sub, 0);
            }
            luz.pon(cx, y, 2.4, 2.4, ...color(c, 0.6 + 2 * f));
            // it closes on the outline of the cube and in front of it: any smaller and the player hides it at the very moment to press
            if (falta > -0.08 && falta < 0.9 && f <= 0) {
              const r = 0.82 + (quieto ? 0 : Math.max(0, falta) * 1.5);
              L.aro.pon(cx, y, 0.62, 0, r, r, 1, 0, 1.5 * (1 - Math.max(0, falta) / 0.9), 0, o.sub, 0);
            }
            if (f > 0) {
              const r = 0.5 + (1 - f) * 2.2;
              L.aro.pon(cx, y, 0.1, 0, r, r, 1, 0, 2 * f, 0, o.sub, 0);
            }
            break;
          }
          case NOTA_ORO: {
            if (oro & (1 << o.sub) && f <= 0) {
              break;
            }
            L.nota.pon(cx, cy + 0.1 * Math.sin(t * 3), 0, 0, u * Math.cos(t * 2.6) * (1 + f), u * (1 + f), u, 0, f, 0, 0, 0);
            luz.pon(cx, cy, 1.9, 1.9, 0.5, 0.32, 0.08);
            break;
          }
          default:
            break;
        }
      }
      if (puntos) {
        for (const q of puntos) {
          L.orbe.pon(q.x, q.y + 0.5, -0.7, t * 2, 0.8, 1.2, 0.8, 0, 0.1, 0, 3, 0);
          L.aro.pon(q.x, q.y + 0.5, -0.7, 0, 0.62, 0.62, 1, 0, 0.9, 0, 3, 0);
          luz.pon(q.x, q.y + 0.5, 2, 2, 0.12, 0.5, 0.25);
        }
      }
      if (pistas) {
        for (const q of pistas) {
          const falta = q.t - t;
          if (falta > 0.95) {
            break;
          }
          if (falta < -0.25) {
            continue;
          }
          if (falta > 0) {
            // two rings: a still one says where, and the one that closes on it says when. They meet at the moment to press
            const r = 0.62 + falta * 2.1,
              u = 1 - falta / 0.95;
            L.aro.pon(q.x, q.y, 0.55, 0, r, r, 1, 0, 0.35 + 1.7 * u, 0, 3, 0);
            L.aro.pon(q.x, q.y, 0.54, 0, 0.62, 0.62, 1, 0, 0.5 * Math.min(1, u * 4) + 0.7 * u ** 6, 0, 3, 0);
          } else {
            const r = 0.62 - falta * 6;
            L.aro.pon(q.x, q.y, 0.55, 0, r, r, 1, 0, 2.6 * (1 + falta * 4), 0, 3, 0);
          }
        }
      }
      if (mata >= 0 && ob[mata]) {
        // what broke the player gets marked while the song winds down
        const o = ob[mata],
          r = Math.max(0.75, Math.min(1.3, Math.max(o.h, Math.min(o.w, o.h)) * 0.5 + 0.45)),
          s = 1 + 0.9 * Math.max(0, 1 - choca * 5) + 0.05 * Math.sin(choca * 16),
          mx = o.tipo <= REPISA || o.tipo === TECLA ? o.x : o.x + o.w / 2;
        for (const k of [1, 0.86]) {
          L.aro.pon(mx, o.y + o.h / 2, 0.9, 0, r * s * k, r * s * k, 1, 0, 1.6, 0, 4, 0);
        }
        luz.pon(mx, o.y + o.h / 2, 2.6, 2.6, 1.2, 0.08, 0.05);
      }
      if (yo !== null) {
        this.pisada(x, yo, bajo, redonda);
      }
      let k = 0;
      for (const p of portales) {
        p.visible = false;
      }
      for (let i = 1; i < nivel.tramos.length; i++) {
        const q = nivel.tramos[i],
          a = nivel.tramos[i - 1];
        if (q.modo === a.modo || q.x0 < x0 - 2 || q.x0 > x1 || k >= portales.length || q.x0 < desde || q.x0 > hasta) {
          continue;
        }
        const p = portales[k++],
          alto = a.modo === 0 || a.modo === 5 ? 2.6 : (a.techo || 6) / 2;
        p.visible = true;
        p.position.set(q.x0, alto, 0);
        p.rotation.y = -0.5;
        luz.pon(q.x0, alto, 3, 4, ...color(U.uAcento.value, 0.9));
      }
      for (const l of Object.values(L)) {
        l.lista();
      }
    },
    // each object is born on a beat, far enough for the eye
    preparar(nivel, analisis) {
      const p = analisis.pulsos;
      for (const o of nivel.obj) {
        const llega = nivel.tiempoEn(o.x),
          quiere = llega - 1.3;
        let a = 0,
          b = p.length - 1;
        while (a < b) {
          const m = (a + b) >> 1;
          if (p[m] < quiere) {
            a = m + 1;
          } else {
            b = m;
          }
        }
        let q = p[a] ?? quiere;
        if (a > 0 && Math.abs(p[a - 1] - quiere) < Math.abs(q - quiere)) {
          q = p[a - 1];
        }
        o.nace = Math.min(Math.max(q, quiere - 0.4), llega - 1.02);
      }
    },
  };
}
const AZUL = new THREE.Color(0.1, 0.5, 1.5),
  AMBAR = new THREE.Color(1.5, 0.7, 0.07),
  tmp = [0, 0, 0];
function color(c, k) {
  tmp[0] = c.r * k;
  tmp[1] = c.g * k;
  tmp[2] = c.b * k;
  return tmp;
}
