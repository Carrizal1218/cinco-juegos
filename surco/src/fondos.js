// What is behind the track: the inside of eight machines that sound, at the scale of a city.
// Each row repeats for ever around the camera; every cell takes its size and pose from its own number, so nothing is stored.
import * as THREE from 'three';
import { U, CIELO, CON_OLA } from './materia.js';
import { Malla, mueve } from './formas.js';

const HASH = `
    vec4 azar(float n) {
      return fract(sin(vec4(n, n + 11.3, n + 27.1, n + 41.7) * vec4(12.9898, 78.233, 37.719, 93.989)) * 43758.5453);
    }
    mat2 g2(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
  `;
const VARS = 'varying float vFilo; varying vec3 vMundo, vLocal, vNorL; varying vec4 vAz; varying vec2 vUvF;';
// Each part of the song arranges the scenery in its own way: sunk and small when it is calm, growing while it builds up, huge and
// dancing in the chorus, and hanging from above in the bridge. `pie` is the height it grows from; `eje`, the one it turns over;
// with `solo` it only gets taller, for rows whose pieces touch each other
const ARMA = ({ pie = 0, eje = 6, min = 0.66, max = 1.28, baila = 0.5, solo = false }) => `
    {
      float es = mix(${min.toFixed(2)}, ${max.toFixed(2)}, parte.x);
      p.xy = vec2(X, ${pie.toFixed(2)}) + (p.xy - vec2(X, ${pie.toFixed(2)})) * ${solo ? 'vec2(1.0, es)' : 'es'};
      p.y += parte.w * ${baila.toFixed(2)} * uPul * (mod(cel, 2.0) < 0.5 ? 1.0 : 0.15);
      if (parte.y > 0.5) {
        p.xy = vec2(2.0 * X, ${(2 * eje).toFixed(2)}) - p.xy;
        n.xy = -n.xy;
      }
    }
  `;
// `cuerpo` places one piece: it can use `cel`, `az`, `X` (center of its cell) and moves `p` and `n`; `luz` adds light; `color` changes `c`, `rug`, `met`
function fila(
  g,
  geo,
  {
    n,
    paso,
    semilla = 1,
    cuerpo = '',
    color = '',
    luz = '',
    salida = '',
    base = 0x888888,
    rug = 0.5,
    met = 0,
    niebla = 0.013,
    cristal = false,
    doble = false,
    refleja = 0.35,
    arma = null,
  },
) {
  const q = new THREE.InstancedBufferGeometry();
  q.index = geo.index;
  for (const [k, v] of Object.entries(geo.attributes)) {
    q.setAttribute(k, v);
  }
  const a = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    a[i] = i;
  }
  q.setAttribute('aI', new THREE.InstancedBufferAttribute(a, 1));
  q.instanceCount = n;
  const m = new THREE.MeshStandardMaterial({
    color: base,
    roughness: rug,
    metalness: met,
    side: doble ? THREE.DoubleSide : THREE.FrontSide,
  });
  if (cristal) {
    Object.assign(m, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\n
          ${VARS} attribute float aI, filo;
          uniform float uT, uPul, uGra, uVol, uCx;
          uniform sampler2D uSecT;
          uniform vec2 uSecX;
          ${HASH} vec3 gP, gN;
          void pone() {
            float cel = floor(uCx / ${paso.toFixed(3)}) + aI - ${Math.floor(n / 2).toFixed(1)}, X = (cel + 0.5) *
              ${paso.toFixed(3)};
            vec4 parte = texture2D(uSecT, vec2((X - uSecX.x) * uSecX.y, 0.5));
            vec4 az = azar(cel * 1.37 + ${semilla.toFixed(1)} * 7.13${arma ? ' + parte.z * 3.71' : ''});
            vec3 p = position, n = normal;
            vAz = az;
            ${cuerpo} ${arma ? ARMA(arma) : ''} gP = p;
            gN = n;
          }
        `,
      )
      .replace(
        '#include <beginnormal_vertex>',
        'vLocal = position; vNorL = normal; vFilo = filo; vUvF = uv; pone(); vec3 objectNormal = gN;',
      )
      .replace('#include <begin_vertex>', 'vec3 transformed = gP; vMundo = gP;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n
          ${VARS} ${CIELO} uniform float uT, uPul, uGra, uVol, uCx, uDestello;
          uniform vec3 uAcento, uSegundo, uNieB;\n
          ${CON_OLA} ${HASH}
        `,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\n
          vec3 c = diffuseColor.rgb, p = vLocal, n = vNorL;
          vec4 az = vAz;
          float rug = roughness, met = metalness;
          vec3 e = vec3(0.0);
          ${color} diffuseColor.rgb = c;
        `,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rug;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = met;')
      .replace(
        '#include <emissivemap_fragment>',
        `float borde = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0); ${luz} totalEmissiveRadiance += e;`,
      )
      .replace(
        '#include <opaque_fragment>',
        `#include <opaque_fragment>\n
          float lej = 1.0 - exp(-max(0.0, -vMundo.z - 7.0) * ${niebla.toFixed(4)});
          ${cristal ? `gl_FragColor = vec4((e + outgoingLight * ${refleja.toFixed(2)}) * (1.0 - lej), 1.0);` : 'gl_FragColor.rgb = mix(gl_FragColor.rgb, cielo(gl_FragCoord.xy / uPantF), lej);'} ${salida}
        `,
      );
  };
  m.customProgramCacheKey = () => `fila${arma ? JSON.stringify(arma) : ''}${semilla}${cuerpo.length}${color}${luz}${cuerpo}`;
  const o = new THREE.Mesh(q, m);
  o.frustumCulled = false;
  o.renderOrder = cristal ? 10 : 0;
  g.add(o);
  return o;
}
const torno = (p, k = 32) =>
    new THREE.LatheGeometry(
      p.map(([r, y]) => new THREE.Vector2(r, y)),
      k,
    ),
  cil = (r, h, k = 20, r2 = r) => new THREE.CylinderGeometry(r2, r, h, k),
  caja = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const M = (...f) => {
  const m = new Malla();
  for (const [g, x = 0, y = 0, z = 0, o = {}] of f) {
    m.suma(g, { f: o.f ?? 0, m: mueve(x, y, z, o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, o.s ?? 1) });
  }
  return m.geo();
};
const forma = (d, hondo, bis = 0) => {
  const s = new THREE.Shape();
  d(s);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: hondo,
    bevelEnabled: bis > 0,
    bevelThickness: bis,
    bevelSize: bis,
    bevelSegments: 2,
    curveSegments: 20,
  });
  g.translate(0, 0, -hondo / 2);
  return g;
};
const hueco = (s, x, y, r) => {
  const h = new THREE.Path();
  h.absarc(x, y, r, 0, 2 * Math.PI, true);
  s.holes.push(h);
};
const tubo = (pts, r, k = 60, lados = 10) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), k, r, lados);
const lamina = (w = 1, h = 1, a = 1, b = 1) => {
  const g = new THREE.PlaneGeometry(w, h, a, b);
  return M([g]);
};
const GIRA = (e, a) =>
  ({
    x: `p.yz = g2(${a}) * p.yz; n.yz = g2(${a}) * n.yz;`,
    y: `p.xz = g2(${a}) * p.xz; n.xz = g2(${a}) * n.xz;`,
    z: `p.xy = g2(${a}) * p.xy; n.xy = g2(${a}) * n.xy;`,
  })[e];

const MUNDO = {
  vinilo(g) {
    const disco = M([
      torno(
        [
          [0.32, 0.16],
          [2.95, 0.16],
          [3.1, 0.12],
          [8.7, 0.12],
          [8.95, 0.07],
          [9, 0],
          [8.95, -0.07],
          [8.7, -0.12],
          [0.32, -0.12],
        ].reverse(),
        72,
      ),
      0,
      0,
      0,
      { rx: Math.PI / 2 },
    ]);
    const cara = `
        float ra = length(p.xy), an = atan(p.y, p.x);
        float eti = smoothstep(3.04, 3.0, ra);
        float su = 0.5 + 0.5 * sin(ra * 58.0), pista = smoothstep(0.045, 0.0, abs(fract(ra * 0.62 + az.y) - 0.5));
        c = mix(vec3(0.012, 0.012, 0.016), mix(uAcento, uSegundo, step(0.5, az.z)) * 0.55, eti);
        if (eti > 0.5) {
          float li = step(0.5, fract(ra * 1.7));
          c *= 0.55 + 0.6 * li;
          c = mix(c, vec3(0.9, 0.85, 0.74), step(abs(ra - 1.2), 0.16));
        }
        rug = mix(0.32, 0.6, eti);
        met = 0.0;
      `;
    fila(g, disco, {
      n: 5,
      paso: 21,
      semilla: 2,
      arma: { pie: 1, eje: 6 },
      niebla: 0.011,
      cuerpo: `
        float gi = uT * 0.9 * (az.x > 0.5 ? 1.0 : -1.0) + az.y * 6.28;
        ${GIRA('z', 'gi')} float ta = 0.55 * (az.z - 0.5);
        ${GIRA('y', '-0.5 + ta')} float es = 0.8 + 0.5 * az.w;
        p = p * es + vec3(X + 5.0 * (az.x - 0.5), 4.0 + 5.0 * az.y, -26.0 - 7.0 * az.z);
      `,
      color: cara,
      luz: `
        vec3 vv = normalize(vViewPosition);
        float brill = 0.0;
        vec2 ej = normalize(vMundo.xy - vec2(0.0));
        vec3 tv = normalize(cross(normal, vec3(0.0, 0.0, 1.0)) + 1e-4);
        float aw = atan(vNorL.y, vNorL.x);
        vec2 rd = normalize((viewMatrix * vec4(vMundo, 1.0)).xy);
        float ph = an + uT * 0.9 * (az.x > 0.5 ? 1.0 : -1.0) + az.y * 6.28;
        float ab = pow(abs(cos(ph - 0.9)), 26.0) + 0.6 * pow(abs(cos(ph - 2.0)), 40.0);
        e += (1.0 - eti) * (uNieB * 0.75 + uAcento * 0.35) * ab * (0.55 + 0.45 * su) * smoothstep(9.0, 8.4, ra) * (0.8 + 0.5 *
          uGra) * (1.0 - 0.7 * pista);
        e += eti * c * 0.30;
      `,
    });
    // the edges of thousands of grooves, like a canyon
    fila(g, lamina(1, 1, 90, 40), {
      n: 6,
      paso: 26,
      semilla: 3,
      niebla: 0.011,
      doble: true,
      base: 0x14141c,
      rug: 0.35,
      met: 0.3,
      cuerpo: `
          float u = X + p.x * 26.0, v = p.y + 0.5;
          float on = 1.6 * sin(u * 0.21) + 0.9 * sin(u * 0.47 + 1.0) + 0.35 * sin(u * 1.3);
          float al = v * 15.0;
          float dz = 2.6 * abs(fract(al * 0.27) - 0.5) * 2.0;
          p = vec3(u, -9.0 + al + on * (1.0 - 0.5 * v), -44.0 - 10.0 * v + dz);
          float s = fract(al * 0.27) < 0.5 ? -1.0 : 1.0;
          n = normalize(vec3(0.15 * cos(u * 0.21), 0.55 * s + 0.25, 0.8));
        `,
      luz: `
        float f = abs(fract((vUvF.y * 15.0) * 0.27) - 0.5) * 2.0;
        e += mix(uNieB, uAcento, 0.35) * smoothstep(0.80, 1.0, f) * (0.35 + 0.5 * uGra);
      `,
    });
    // pickup arms resting on the groove
    const brazo = M(
      [
        tubo(
          [
            [0, 0, 0],
            [-2.6, 0.9, 0],
            [-6, 2.4, -0.4],
            [-9, 3.2, -1.4],
            [-15, 6.8, -3],
          ],
          0.17,
          60,
          12,
        ),
      ],
      [
        forma(
          (s) => {
            s.moveTo(-0.9, -0.24);
            s.lineTo(0.9, -0.34);
            s.lineTo(1.25, -0.1);
            s.lineTo(1.05, 0.24);
            s.lineTo(-0.9, 0.3);
            s.closePath();
          },
          0.9,
          0.05,
        ),
        0.4,
        -0.15,
      ],
      [
        forma(
          (s) => {
            s.moveTo(-0.55, -0.35);
            s.lineTo(0.42, -0.35);
            s.lineTo(0.66, 0.0);
            s.lineTo(0.5, 0.35);
            s.lineTo(-0.55, 0.35);
            s.closePath();
          },
          0.62,
          0.04,
        ),
        0.55,
        -0.72,
        0,
        { f: 0.5 },
      ],
      [cil(0.03, 0.7, 8, 0.05), 0.9, -1.32, 0, { rz: 0.45, f: 0 }],
      [new THREE.SphereGeometry(0.1, 12, 8), 1.08, -1.62, 0, { f: 1 }],
      [
        tubo(
          [
            [1.1, 0.0, 0.3],
            [1.5, 0.25, 0.5],
            [1.75, 0.65, 0.55],
          ],
          0.05,
          16,
          8,
        ),
      ],
    );
    fila(g, brazo, {
      n: 3,
      paso: 39,
      semilla: 4,
      niebla: 0.01,
      base: 0xc9ccd6,
      rug: 0.24,
      met: 1,
      cuerpo:
        'float ba = 0.05 * sin(uT * 1.1 + az.x * 6.0) + 0.06 * uGra; ' +
        GIRA('z', 'ba * 0.4') +
        ' p = p * 1.45 + vec3(X + 9.0 * (az.x - 0.5), 4.9 + ba * 3.0, -13.5);',
      color: 'float os = step(0.3, vFilo) * step(vFilo, 0.7); c = mix(c, uAcento * 0.35, os); met = mix(1.0, 0.1, os);',
      luz: 'e += step(0.9, vFilo) * vec3(1.0, 0.95, 0.85) * (2.0 + 3.0 * uPul);',
    });
    fila(
      g,
      M([
        torno(
          [
            [0, 0.07],
            [1.0, 0.07],
            [3.9, 0.06],
            [4.0, 0],
            [3.9, -0.06],
            [1, -0.07],
            [0, -0.07],
          ].reverse(),
          40,
        ),
      ]),
      {
        n: 60,
        paso: 1,
        semilla: 5,
        niebla: 0.014,
        base: 0x101016,
        rug: 0.25,
        cuerpo: `
            float col = floor(cel / 10.0), k = cel - col * 10.0;
            vec4 ac = azar(col * 3.1);
            p = p * (0.95 + 0.1 * az.x) + vec3(col * 10.0 + 5.0 + 5.0 * (ac.x - 0.5) + 0.25 * (az.y - 0.5), -4.2 + k * (0.26 +
              0.18 * ac.y), -13.0 - 4.0 * ac.z);
            float bo = 0.05 * (az.z - 0.5);
            p.y += bo * position.x;
            vAz.w = az.w;
          `,
        color: 'c = az.w > 0.8 ? uAcento * 0.22 : az.w > 0.68 ? uSegundo * 0.18 : c;',
      },
    );
  },
  piano(g) {
    const marco = M([
      forma(
        (s) => {
          s.moveTo(-13, -12);
          s.lineTo(13, -12);
          s.lineTo(13, 14);
          s.bezierCurveTo(6, 13, 2, 19, -13, 20);
          s.closePath();
          hueco(s, -7.5, 9.5, 3.1);
          hueco(s, 0.2, 7.2, 2.7);
          hueco(s, 6.9, 5.4, 2.3);
          hueco(s, -7, 1.6, 2.4);
          hueco(s, 0, 0.4, 2.0);
          hueco(s, 6.4, -0.6, 1.8);
        },
        1,
        0.3,
      ),
    ]);
    fila(g, marco, {
      n: 4,
      paso: 26.2,
      semilla: 6,
      niebla: 0.012,
      base: 0xb07a30,
      rug: 0.34,
      met: 0.9,
      cuerpo: 'p += vec3(X, 0.0, -33.0);',
      luz: 'e += c * 0.05;',
    });
    fila(g, lamina(26.2, 46), {
      n: 4,
      paso: 26.2,
      semilla: 7,
      niebla: 0.008,
      base: 0x7a4a22,
      rug: 0.6,
      cuerpo: 'p += vec3(X, 4.0, -40.0);',
      color: `
          float ve = 0.5 + 0.5 * sin(vMundo.x * 9.0 + sin(vMundo.y * 0.4) * 2.0) * sin(vMundo.x * 3.1);
          c *= 0.55 + 0.5 * ve;
          c *= 0.4 + 0.6 * smoothstep(0.0, 0.08, abs(fract(vMundo.x / 5.2) - 0.5));
        `,
      luz: 'e += c * (0.12 + 0.16 * uGra);',
    });
    // strings: they tremble with the bass
    fila(g, M([new THREE.CylinderGeometry(1, 1, 1, 7, 60, true)]), {
      n: 74,
      paso: 0.95,
      semilla: 8,
      niebla: 0.014,
      base: 0xd8dbe0,
      rug: 0.25,
      met: 1,
      cuerpo: `
          float gr = mod(cel, 3.0) < 0.5 ? 0.075 : 0.05, v = p.y + 0.5;
          float am = (0.10 + 0.32 * uGra * step(0.6, azar(cel + floor(uT * 2.0)).x)) * sin(v * 3.1416 * 3.0 + az.x * 6.0) *
            sin(uT * 60.0 + az.y * 6.0) * sin(v * 3.1416);
          vec3 q = vec3(p.x * gr + am, 0.0, p.z * gr);
          p = vec3(X + v * 11.0 - 5.0, -12.0 + v * 34.0, -24.0 + 4.0 * v) + q;
          vAz.w = mod(cel, 3.0);
        `,
      color: 'c = az.w < 0.5 ? vec3(0.62, 0.30, 0.14) : c;',
      luz: 'e += c * 0.16 + uAcento * 0.10 * uGra;',
    });
    // hammers: each beat a few of them strike. Red felt: in white they looked like one more row of spikes
    const mazo = M(
      [
        forma(
          (s) => {
            s.moveTo(-0.42, -0.7);
            s.bezierCurveTo(-0.6, 0.1, -0.34, 0.75, 0, 0.98);
            s.bezierCurveTo(0.34, 0.75, 0.6, 0.1, 0.42, -0.7);
            s.closePath();
          },
          0.85,
          0.09,
        ),
        0,
        5.2,
        0,
        { f: 1 },
      ],
      [
        forma(
          (s) => {
            s.moveTo(-0.22, -0.95);
            s.lineTo(-0.17, 0.62);
            s.lineTo(0.17, 0.62);
            s.lineTo(0.22, -0.95);
            s.closePath();
          },
          1.0,
          0.03,
        ),
        0,
        4.8,
      ],
      [cil(0.13, 5.4, 10), 0, 1.9],
      [caja(0.8, 0.5, 1.0), 0, -0.6],
    );
    fila(g, mazo, {
      n: 30,
      paso: 1.62,
      semilla: 9,
      arma: { pie: -4.3, eje: 4.5, max: 1.2 },
      niebla: 0.012,
      rug: 0.7,
      base: 0xb98650,
      cuerpo:
        'float pega = step(0.72, azar(cel + floor(uT * 2.05) * 3.0).x), an = -0.62 + 0.85 * pega * pow(uPul, 0.55); ' +
        GIRA('x', 'an') +
        ' p += vec3(X, -4.3, -12.5); vAz.w = pega;',
      color: 'c = mix(c, vec3(0.36, 0.075, 0.07), vFilo); rug = mix(0.4, 0.95, vFilo);',
      luz: 'e += c * 0.05 + vFilo * uAcento * az.w * uPul * 0.7;',
    });
    fila(g, M([cil(0.24, 1.5, 12), 0, 0, 0, { rx: Math.PI / 2 }], [cil(0.4, 0.3, 16), 0, 0, -0.5, { rx: Math.PI / 2 }]), {
      n: 48,
      paso: 1.5,
      semilla: 10,
      niebla: 0.012,
      base: 0xcfd4dc,
      rug: 0.22,
      met: 1,
      cuerpo: 'float r = mod(cel, 3.0); p = p * 0.9 + vec3(X, 13.2 + r * 1.35, -21.0);',
    });
  },
  cinta(g) {
    const aro = M(
      [
        forma(
          (s) => {
            s.absarc(0, 0, 8, 0, 2 * Math.PI, false);
            for (let k = 0; k < 3; k++) {
              const a0 = k * 2.0944 + 0.28,
                a1 = a0 + 1.53,
                h = new THREE.Path();
              h.absarc(0, 0, 7.1, a0, a1, false);
              h.absarc(0, 0, 2.7, a1 - 0.12, a0 + 0.12, true);
              h.closePath();
              s.holes.push(h);
            }
            hueco(s, 0, 0, 0.7);
          },
          0.18,
          0.06,
        ),
        0,
        0,
        0.95,
      ],
      [cil(5.9, 1.3, 80), 0, 0, 0.2, { rx: Math.PI / 2, f: 1 }],
      [
        torno(
          [
            [0.7, -0.5],
            [2.1, -0.5],
            [2.1, 1.5],
            [1.4, 1.8],
            [0.7, 1.8],
          ],
          40,
        ),
        0,
        0,
        0,
        { rx: Math.PI / 2 },
      ],
      ...[0, 1, 2].map((k) => [
        caja(0.5, 1.6, 0.3),
        Math.cos(k * 2.0944) * 0.95,
        Math.sin(k * 2.0944) * 0.95,
        1.85,
        { rz: k * 2.0944 - Math.PI / 2 },
      ]),
    );
    fila(g, aro, {
      n: 5,
      paso: 19,
      semilla: 11,
      arma: { pie: 1, eje: 6.4 },
      niebla: 0.011,
      base: 0xb9bcc2,
      rug: 0.3,
      met: 1,
      cuerpo: `
        float gi = -uT * (0.8 + 0.5 * az.x) + az.y * 6.0;
        ${GIRA('z', 'gi')} ${GIRA('y', '-0.32')} p = p * (0.86 + 0.3 * az.z) + vec3(X, 6.4 + 1.6 * az.w, -24.0);
      `,
      color: `
          float ra = length(p.xy);
          c = mix(c, vec3(0.085, 0.040, 0.022) * (0.8 + 0.4 * sin(ra * 60.0)), vFilo);
          rug = mix(rug, 0.35, vFilo);
          met = mix(1.0, 0.0, vFilo);
        `,
      luz: `
        float ph = atan(p.y, p.x);
        float ab = pow(abs(cos(ph + (-uT * (0.8 + 0.5 * az.x) + az.y * 6.0) - 0.9)), 18.0);
        e += (uNieB + uAcento * 0.3) * ab * mix(0.3, 0.35, vFilo) * step(0.9, abs(n.z));
        e += c * 0.04;
      `,
    });
    // meters that follow the volume
    const med = M(
      [
        forma(
          (s) => {
            s.moveTo(-3.9, -2.3);
            s.lineTo(3.9, -2.3);
            s.lineTo(3.9, 2.3);
            s.lineTo(-3.9, 2.3);
            s.closePath();
          },
          0.8,
          0.18,
        ),
        0,
        0,
        0,
      ],
      [new THREE.PlaneGeometry(7.2, 4.1), 0, 0, 0.62, { f: 1 }],
    );
    fila(g, med, {
      n: 6,
      paso: 13,
      semilla: 12,
      niebla: 0.01,
      base: 0x17120e,
      rug: 0.4,
      cuerpo: 'p = p * 1.25 + vec3(X, 14.5, -33.0);',
      luz: `
        if (vFilo > 0.5) {
          vec2 q = p.xy + vec2(0.0, 1.9);
          float r = length(q), a = atan(q.x, q.y);
          float v = clamp(uVol * (0.75 + 0.35 * az.x) + 0.12 * uPul, 0.0, 1.0), ag = mix(-0.85, 0.85, v);
          vec3 luzM = vec3(1.0, 0.72, 0.36) * (0.62 + 0.25 * smoothstep(3.6, 0.5, length(p.xy)));
          float tinta = smoothstep(0.05, 0.02, abs(r - 3.0)) * step(abs(a), 0.86);
          tinta = max(tinta, smoothstep(0.03, 0.012, abs(fract(a * 6.0 + 0.5) - 0.5) / 6.0) * step(3.0, r) * step(r, 3.35) *
            step(abs(a), 0.87));
          vec3 k = mix(vec3(0.05, 0.03, 0.02), vec3(0.75, 0.06, 0.02), step(0.42, a));
          luzM = mix(luzM, k, tinta);
          float ng = smoothstep(0.045, 0.02, abs(sin(a - ag)) * r) * step(r, 3.3) * step(0.0, cos(a - ag));
          luzM = mix(luzM, vec3(0.02), ng);
          e += luzM * 0.85;
        }
      `,
    });
    // the tape running between rollers
    fila(g, lamina(1, 1, 40, 1), {
      n: 12,
      paso: 9,
      semilla: 13,
      niebla: 0.012,
      doble: true,
      base: 0x3a1d10,
      rug: 0.22,
      cuerpo: `
          float u = X + p.x * 9.0;
          float on = 2.1 + 2.3 * sin(u * 0.349) + 0.8 * sin(u * 0.17);
          n = normalize(vec3(-2.3 * 0.349 * cos(u * 0.349), 1.0, 0.25));
          p = vec3(u, on, -13.0 + p.y * 1.7);
        `,
      luz: 'float pa = smoothstep(0.75, 1.0, sin((vMundo.x + uT * 9.0) * 0.5)); e += uAcento * 0.16 * pa + uNieB * 0.10;',
    });
    fila(
      g,
      M(
        [cil(0.95, 2.1, 36), 0, 0, 0, { rx: Math.PI / 2 }],
        [cil(1.25, 0.18, 36), 0, 0, 1.1, { rx: Math.PI / 2 }],
        [cil(0.3, 0.3, 16), 0, 0, 1.3, { rx: Math.PI / 2, f: 1 }],
      ),
      {
        n: 12,
        paso: 9.0,
        semilla: 14,
        niebla: 0.012,
        base: 0xdadde2,
        rug: 0.14,
        met: 1,
        cuerpo: `
            float u = X, s = mod(cel, 2.0) < 0.5 ? 1.0 : -1.0;
            p = p * vec3(0.95, 0.95, 1.0) + vec3(u, 2.1 + 2.3 * sin(u * 0.349) + 0.8 * sin(u * 0.17) - 1.1 * sign(sin(u *
              0.349) + 0.01) * -1.0, -13.0);
          `,
        color: 'c = mix(c, vec3(0.02), vFilo);',
      },
    );
    fila(
      g,
      M(
        [
          torno(
            [
              [0, 1.6],
              [0.85, 1.6],
              [0.98, 1.5],
              [1, 0],
              [1.25, 0],
              [1.25, -0.3],
            ].reverse(),
            40,
          ),
          0,
          0,
          0,
          { rx: Math.PI / 2 - 0.5 },
        ],
        [caja(0.1, 0.75, 0.06), 0, 0.95, 1.55, { rx: -0.5, f: 1 }],
      ),
      {
        n: 16,
        paso: 4.2,
        semilla: 15,
        niebla: 0.012,
        base: 0x1c1a19,
        rug: 0.35,
        met: 0.4,
        cuerpo: `${GIRA('z', '(az.x - 0.5) * 4.0 + 0.3 * sin(uT * 0.5 + az.y * 6.0)')} p += vec3(X, -2.6, -12.0);`,
        luz: 'e += vFilo * uAcento * 1.2;',
      },
    );
  },
  arena(g) {
    const placa = M(
      [caja(9.4, 0.22, 9.4), 0, 0, 0, { f: 0 }],
      [cil(0.22, 12, 16), 0, -6, 0, { f: 1 }],
      [cil(1.0, 0.4, 24), 0, -0.3, 0, { f: 1 }],
    );
    fila(g, placa, {
      n: 6,
      paso: 14.5,
      semilla: 16,
      arma: { pie: 0, eje: 6 },
      niebla: 0.011,
      base: 0xb8823a,
      rug: 0.3,
      met: 1,
      cuerpo: `
        if (filo < 0.5) { p.y += 0.04 * sin(uT * 70.0) * uGra; }
        ${GIRA('y', '0.35 + (az.x - 0.5) * 0.5')} ${GIRA('x', '0.62')} p += vec3(X, 5.6 + 3.0 * az.y, -22.0 - 5.0 * az.z);
      `,
      color: `
          if (vFilo < 0.5 && n.y > 0.5) {
            vec2 q = p.xz / 9.4 * 3.14159;
            float k = floor(uT / 4.0 + az.x * 7.0), me = smoothstep(0.55, 1.0, fract(uT / 4.0 + az.x * 7.0));
            vec4 r0 = floor(azar(k) * 5.0) + 1.0, r1 = floor(azar(k + 1.0) * 5.0) + 1.0;
            r0.y += step(abs(r0.x - r0.y), 0.5) * 2.0;
            r1.y += step(abs(r1.x - r1.y), 0.5) * 2.0;
            vec2 h = q + 1.5708;
            float A = cos(r0.x * h.x) * cos(r0.y * h.y) - cos(r0.y * h.x) * cos(r0.x * h.y), B = cos(r1.x * h.x) * cos(r1.y *
              h.y) - cos(r1.y * h.x) * cos(r1.x * h.y);
            float gr = fract(sin(dot(floor(p.xz * 26.0), vec2(12.9898, 78.233))) * 43758.5453);
            float X = mix(A, B, me);
            float ar = smoothstep(0.20 + 0.2 * sin(me * 3.1416), 0.03, abs(X)) * smoothstep(0.12, 0.45, gr);
            c = mix(c * 0.55, vec3(0.62, 0.50, 0.33), ar);
            rug = mix(0.24, 0.95, ar);
            met = 1.0 - ar;
          }
        `,
      luz: 'e += c * 0.07;',
    });
    // tuning forks
    const dia = M(
      [
        tubo(
          [
            [-0.72, 7.4, 0],
            [-0.72, 2.2, 0],
            [-0.62, 1.2, 0],
            [0, 0.72, 0],
            [0.62, 1.2, 0],
            [0.72, 2.2, 0],
            [0.72, 7.4, 0],
          ],
          0.25,
          90,
          12,
        ),
        0,
        0,
        0,
      ],
      [cil(0.24, 3.6, 16), 0, -1.1, 0],
      [new THREE.SphereGeometry(0.42, 20, 14), 0, -3, 0],
    );
    fila(g, dia, {
      n: 8,
      paso: 8.6,
      semilla: 17,
      niebla: 0.012,
      base: 0xd9dce4,
      rug: 0.2,
      met: 1,
      cuerpo:
        'float v = max(0.0, p.y - 2.0) / 5.4; p.x += sign(p.x) * v * v * 0.17 * sin(uT * 90.0 + az.x * 6.0) * (0.15 + uPul); ' +
        GIRA('z', '(az.x - 0.5) * 0.35') +
        ' p = p * (0.7 + 0.45 * az.y) + vec3(X + 3.0 * (az.z - 0.5), -1.5, -12.0 - 2.5 * az.w);',
      luz: 'e += uAcento * smoothstep(5.0, 7.6, p.y) * uPul * 0.5;',
    });
    fila(g, lamina(1, 1, 70, 12), {
      n: 10,
      paso: 22,
      semilla: 18,
      niebla: 0.013,
      base: 0xb98a52,
      rug: 0.95,
      cuerpo: `
          float ca = mod(cel, 2.0), u = X + (p.x) * 44.0, v = p.y + 0.5;
          float al = 2.0 + 2.6 * sin(u * 0.085 + ca * 2.0) + 1.3 * sin(u * 0.21 + ca) ;
          float y = -14.0 + v * (14.0 + al + ca * 4.0);
          n = normalize(vec3(-0.22 * cos(u * 0.085 + ca * 2.0) - 0.27 * cos(u * 0.21 + ca), 0.75, 0.75));
          p = vec3(u, y, -38.0 - 14.0 * ca - v * 6.0);
        `,
      color: 'c *= 0.8 + 0.2 * sin((vMundo.y * 2.4 + 0.7 * sin(vMundo.x * 0.5)) * 3.0);',
      luz: 'e += c * uNieB * 0.35;',
    });
    fila(g, lamina(1, 1), {
      n: 9,
      paso: 8.0,
      semilla: 19,
      niebla: 0.012,
      cristal: true,
      refleja: 0,
      cuerpo: 'p = vec3(X + 3.0 * (az.x - 0.5) + p.x * (0.20 + 0.25 * az.y), 6.0 + p.y * 26.0, -17.0 - 6.0 * az.z);',
      luz: `
        float x = vUvF.x * 2.0 - 1.0;
        float gr = fract(sin(dot(floor(vec2(vUvF.x * 14.0, vUvF.y * 420.0 + uT * 190.0)), vec2(12.9898, 78.233))) * 43758.5453);
        e = vec3(1.0, 0.80, 0.50) * (1.0 - x * x) * smoothstep(0.45, 1.0, gr) * 0.55 * smoothstep(0.0, 0.2, vUvF.y);
      `,
    });
  },
  cristal(g) {
    const FR = 'e = (mix(uNieB, vec3(0.7, 0.9, 1.0), 0.45) * (borde * 1.5 + 0.05)) ;',
      copa = M([
        torno(
          [
            [2.2, 0],
            [2.15, 0.1],
            [0.5, 0.28],
            [0.17, 0.7],
            [0.14, 3.3],
            [0.32, 3.8],
            [1.5, 4.5],
            [2.15, 5.9],
            [2.25, 7.2],
            [2.0, 9.0],
          ],
          48,
        ),
      ]),
      agua = M([
        torno(
          [
            [0.02, 3.9],
            [0.3, 3.95],
            [1.42, 4.6],
            [2.04, 5.9],
            [2.1, 6.6],
            [0.02, 6.6],
          ],
          40,
        ),
      ]);
    const SITIO =
      'p = p * vec3(0.62 + 0.3 * az.x) * vec3(1.0, 0.8 + 0.5 * az.y, 1.0) + vec3(X + 1.6 * (az.z - 0.5), -4.6, -12.0 - 5.0 * az.w);';
    fila(g, lamina(1, 1), {
      n: 26,
      paso: 3.1,
      semilla: 23,
      niebla: 0.008,
      cristal: true,
      refleja: 0,
      cuerpo: `
          float s = 0.5 + 1.6 * az.x * az.x;
          p = p * s + vec3(X, -2.0 + 20.0 * az.y + 0.7 * sin(uT * 0.4 + az.z * 6.0), -22.0 - 22.0 * az.w);
        `,
      luz: `
        float d = length(vUvF - 0.5) * 2.0;
        e = mix(uAcento, uSegundo, az.z) * (smoothstep(1.0, 0.86, d) * 0.10 + smoothstep(0.12, 0.0, abs(d - 0.88)) * 0.10) *
          (0.7 + 0.6 * uPul * step(0.6, az.w));
      `,
    });
    fila(g, copa, {
      n: 14,
      paso: 4.7,
      semilla: 20,
      arma: { pie: -4.6, eje: 5 },
      niebla: 0.011,
      cristal: true,
      doble: true,
      rug: 0.05,
      cuerpo: SITIO,
      luz: `${FR} e += uAcento * 0.10 * smoothstep(3.0, 9.0, p.y) * uPul;`,
    });
    fila(g, agua, {
      n: 14,
      paso: 4.7,
      semilla: 20,
      arma: { pie: -4.6, eje: 5 },
      niebla: 0.011,
      rug: 0.05,
      base: 0x08141c,
      cuerpo: 'p.y += (p.y > 6.5 ? 1.0 : 0.0) * (0.5 * az.x + 0.05 * sin(uT * 12.0 + p.x * 4.0) * uGra);' + SITIO,
      luz: `
        vec3 k = mix(uAcento, uSegundo, step(0.5, az.x));
        e = k * (0.12 + 0.35 * smoothstep(4.0, 6.8, p.y) + 0.6 * borde + 0.5 * uPul * step(0.66, azar(floor(uT * 2.0) + az.z *
          40.0).x));
      `,
    });
    const barra = M(
      [new THREE.CylinderGeometry(0.62, 0.62, 1, 6, 1), 0, 0, 0],
      [new THREE.CylinderGeometry(0.02, 0.62, 0.06, 6, 1), 0, 0.53, 0],
      [new THREE.CylinderGeometry(0.62, 0.02, 0.06, 6, 1), 0, -0.53, 0, { f: 1 }],
    );
    fila(g, barra, {
      n: 40,
      paso: 1.75,
      semilla: 21,
      arma: { pie: 17.5, eje: 5, max: 1.16, baila: 0 },
      niebla: 0.012,
      base: 0x1a3444,
      rug: 0.08,
      met: 0.2,
      cuerpo:
        'float l = 6.0 + 5.0 * abs(sin(cel * 0.32)) + 2.0 * az.x; float v = position.y; p.y = v * l; ' +
        GIRA('z', '0.05 * sin(uT * 1.3 + cel) * (0.4 + uGra)') +
        ' p += vec3(X, 17.5 - l * 0.5, -19.0); vAz.w = step(0.7, azar(cel + floor(uT * 2.0) * 5.0).x);',
      luz: `
        float v = p.y + 0.5;
        e = mix(uNieB, vec3(0.6, 0.85, 1.0), 0.35) * (0.10 + 0.55 * borde) + uAcento * (0.35 * smoothstep(0.35, 0.0, v) + 0.8 *
          az.w * uPul * smoothstep(0.6, 0.0, v));
      `,
    });
    fila(g, M([new THREE.ConeGeometry(1, 1.3, 6, 1), 0, 1.65, 0], [new THREE.CylinderGeometry(1, 0.86, 1, 6, 1), 0, 0.5, 0]), {
      n: 26,
      paso: 5.2,
      semilla: 22,
      niebla: 0.012,
      base: 0x27485c,
      rug: 0.12,
      met: 0.1,
      cuerpo:
        'float h = 5.0 + 11.0 * az.x * az.x; p *= vec3(1.6 + 1.4 * az.y, h, 1.6 + 1.4 * az.y) * 0.62; ' +
        GIRA('y', 'az.z * 3.0') +
        GIRA('z', '(az.w - 0.5) * 0.9') +
        ' p += vec3(X, -9.0, -34.0 - 10.0 * az.y);',
      luz: 'e = uNieB * 0.35 * borde + mix(uNieB, uAcento, 0.3) * 0.18;',
    });
  },
  organo(g) {
    const tubos = M(
      [
        torno(
          [
            [0.1, -3.2],
            [0.52, -1.2],
            [0.58, 0],
            [0.58, 1],
            [0.5, 1],
            [0.5, 0.6],
          ],
          22,
        ),
      ],
      [
        forma(
          (s) => {
            s.moveTo(-0.34, 0);
            s.lineTo(0.34, 0);
            s.lineTo(0.05, 1.5);
            s.lineTo(-0.05, 1.5);
            s.closePath();
          },
          0.08,
          0.02,
        ),
        0,
        0.0,
        0.57,
        { f: 0.5 },
      ],
      [caja(0.66, 0.17, 0.12), 0, -0.13, 0.54, { f: 1 }],
    );
    const TUB = (z, k, y, l0, l1, w) =>
      `
        float ci = abs(mod(cel, ${w.toFixed(1)}) - ${(w / 2).toFixed(1)}) / ${(w / 2).toFixed(1)}, l = mix(${l0.toFixed(1)},
          ${l1.toFixed(1)}, ci * ci);
        if (position.y > 0.55 && filo < 0.3) { p.y = p.y + l; }
        p *= ${k.toFixed(2)};
        p += vec3(X, ${y.toFixed(1)}, ${z.toFixed(1)});
        vAz.w = step(0.62, azar(cel + floor(uT * 2.0) * 7.0).y);
        vAz.z = l;
      `;
    const LU = `
        float os = step(0.9, vFilo);
        c = mix(c, vec3(0.01), os);
        c = mix(c, vec3(0.80, 0.52, 0.20), step(0.3, vFilo) * step(vFilo, 0.7));
      `;
    fila(g, tubos, {
      n: 40,
      paso: 1.72,
      semilla: 24,
      arma: { pie: -1.5, eje: 6, solo: true, baila: 0.35 },
      niebla: 0.013,
      base: 0xc6c9d2,
      rug: 0.24,
      met: 1,
      cuerpo: TUB(-17, 1.3, -1.5, 6, 13, 13),
      color: LU,
      luz: 'e += step(0.9, vFilo) * uAcento * (0.35 + 2.2 * az.w * uPul); e += uAcento * 0.10 * az.w * uPul;',
    });
    fila(g, tubos, {
      n: 26,
      paso: 4.1,
      semilla: 25,
      arma: { pie: 0, eje: 9, solo: true, baila: 0 },
      niebla: 0.013,
      base: 0x9a7a48,
      rug: 0.36,
      met: 0.9,
      cuerpo: TUB(-38, 3.1, 0, 4, 9, 9),
      color: LU,
      luz: 'e += step(0.9, vFilo) * uAcento * (0.3 + 0.9 * uGra);',
    });
    fila(g, lamina(1, 1), {
      n: 40,
      paso: 1.72,
      semilla: 24,
      arma: { pie: -1.5, eje: 6, solo: true, baila: 0.35 },
      niebla: 0.01,
      cristal: true,
      refleja: 0,
      cuerpo: `
          float ci = abs(mod(cel, 13.0) - 6.5) / 6.5, l = mix(6.0, 13.0, ci * ci), si = step(0.62, azar(cel + floor(uT * 2.0) *
            7.0).y);
          p = vec3(X + p.x * 1.3, (l + 1.0) * 1.3 - 1.5 + (p.y + 0.5) * 9.0, -17.0);
          vAz.w = si;
        `,
      luz: `
        float x = vUvF.x * 2.0 - 1.0;
        e = mix(uAcento, vec3(1.0, 0.9, 0.7), 0.3) * pow(1.0 - abs(x), 2.0) * pow(1.0 - vUvF.y, 2.0) * az.w * uPul * 0.75;
      `,
    });
    // stops: porcelain knobs on a carved rail
    fila(
      g,
      M(
        [
          torno(
            [
              [0, 0.9],
              [0.62, 0.9],
              [0.72, 0.82],
              [0.7, 0.62],
              [0.34, 0.42],
              [0.2, 0],
              [0.2, -1.2],
            ].reverse(),
            28,
          ),
          0,
          0,
          0,
          { rx: Math.PI / 2 },
        ],
        [new THREE.CircleGeometry(0.52, 28), 0, 0, 0.92, { f: 1 }],
      ),
      {
        n: 26,
        paso: 2.1,
        semilla: 26,
        niebla: 0.012,
        base: 0x20100a,
        rug: 0.25,
        cuerpo: `
            float sa = step(0.55, azar(cel + floor(uT * 0.5)).z);
            p = p * 0.95 + vec3(X, mod(cel, 2.0) < 0.5 ? -2.4 : -0.5, -12.0 + 0.9 * sa);
            vAz.w = sa;
          `,
        color: `
            c = mix(c, vec3(0.88, 0.85, 0.76), vFilo);
            if (vFilo > 0.5) {
              float r = length(p.xy);
              c = mix(c, uAcento * 0.5, step(abs(r - 0.42), 0.035));
              c = mix(c, vec3(0.05), step(abs(p.y), 0.04) * step(abs(p.x), 0.2 + 0.15 * az.x));
            }
          `,
        luz: 'e += vFilo * c * (0.10 + 0.35 * az.w);',
      },
    );
    fila(
      g,
      M([caja(1, 6.4, 1.4), 0, 0, 0], [caja(1, 0.24, 1.8), 0, 3.25, 0, { f: 1 }], [caja(1, 0.16, 1.7), 0, 0.92, 0.1, { f: 1 }]),
      {
        n: 20,
        paso: 4.2,
        semilla: 27,
        niebla: 0.012,
        base: 0x3a1c0e,
        rug: 0.42,
        cuerpo: 'p.x *= 4.2; p += vec3(X, -3.4, -14.2);',
        color: `
            c *= 0.75 + 0.4 * abs(sin(p.x * 14.0 + 1.5 * sin(p.y * 1.2)));
            c = mix(c, vec3(0.70, 0.44, 0.16), vFilo);
            met = vFilo;
            rug = mix(rug, 0.26, vFilo);
          `,
      },
    );
  },
  valvulas(g) {
    const bulbo = M([
        torno(
          [
            [1.05, 0],
            [1.3, 0.5],
            [1.34, 3.4],
            [1.2, 4.6],
            [0.7, 5.3],
            [0.26, 5.62],
            [0.12, 6.0],
            [0.0, 6.1],
          ],
          40,
        ),
      ]),
      dentro = M(
        [caja(1.25, 2.3, 0.72), 0, 2.4, 0, { f: 0 }],
        ...[-1, 1].map((s) => [cil(0.05, 3.9, 8), s * 0.78, 2.2, 0, { f: 0 }]),
        [cil(0.86, 0.06, 28), 0, 3.75, 0],
        [cil(0.86, 0.06, 28), 0, 1.0, 0],
        [cil(0.09, 3.3, 10), 0, 2.5, 0.38, { f: 1 }],
        [
          torno(
            [
              [0, 4.75],
              [0.42, 4.75],
              [0.5, 4.95],
              [0.3, 5.1],
              [0, 5.1],
            ].reverse(),
            20,
          ),
          0,
          0,
          0,
          { f: 0.5 },
        ],
        [
          torno(
            [
              [1.34, -1.5],
              [1.36, -0.1],
              [1.2, 0.05],
              [0, 0.05],
            ],
            32,
          ),
          0,
          0,
          0,
          { f: 0.3 },
        ],
        [
          torno(
            [
              [1.75, -2.2],
              [1.75, -1.5],
              [1.4, -1.4],
              [1.36, -1.2],
            ],
            32,
          ),
          0,
          0,
          0,
          { f: 0 },
        ],
      );
    const SI = (z, k, a) =>
        `
          p *= vec3(${k.toFixed(2)}) * (0.82 + 0.4 * az.x);
          p += vec3(X + ${a.toFixed(1)} * (az.y - 0.5), -1.6, ${z.toFixed(1)} - 4.0 * az.z);
        `,
      LU = `
          float tr = 0.65 + 0.35 * uGra + 0.05 * sin(uT * 31.0 + az.x * 9.0);
          vec3 fu = vec3(1.0, 0.36, 0.09);
          e = vFilo > 0.9 ? fu * 7.0 * tr : fu * 0.55 * tr * smoothstep(1.7, 0.2, abs(p.y - 2.3)) * step(vFilo, 0.1);
        `;
    fila(g, dentro, {
      n: 14,
      paso: 5.6,
      semilla: 28,
      arma: { pie: -1.6, eje: 5.5 },
      niebla: 0.011,
      base: 0x3a3b40,
      rug: 0.45,
      met: 0.8,
      cuerpo: SI(-12.5, 1.15, 1.8),
      color: `
          if (vFilo > 0.2 && vFilo < 0.4) { c = vec3(0.045, 0.028, 0.022); met = 0.0; rug = 0.3; }
          if (vFilo > 0.4 && vFilo < 0.6) { c = vec3(0.75); rug = 0.15; }
        `,
      luz: LU,
    });
    fila(g, bulbo, {
      n: 14,
      paso: 5.6,
      semilla: 28,
      arma: { pie: -1.6, eje: 5.5 },
      niebla: 0.011,
      cristal: true,
      rug: 0.04,
      cuerpo: SI(-12.5, 1.15, 1.8),
      luz: `
        e = (mix(uNieB, vec3(0.8, 0.9, 1.0), 0.4) * borde * 0.9 + vec3(1.0, 0.42, 0.12) * (0.05 + 0.10 * borde) * (0.7 + 0.8 *
          uGra));
        e += vec3(0.55, 0.65, 0.8) * 0.45 * smoothstep(0.05, 0.0, abs(atan(n.x, n.z) + 0.85) - 0.06) * step(0.6, p.y) *
          step(p.y, 4.4);
      `,
    });
    fila(g, dentro, {
      n: 16,
      paso: 9.5,
      semilla: 29,
      arma: { pie: -1.6, eje: 8, baila: 0 },
      niebla: 0.012,
      base: 0x3a3b40,
      rug: 0.45,
      met: 0.8,
      cuerpo: SI(-34, 2.7, 4),
      luz: LU,
    });
    fila(g, bulbo, {
      n: 16,
      paso: 9.5,
      semilla: 29,
      arma: { pie: -1.6, eje: 8, baila: 0 },
      niebla: 0.012,
      cristal: true,
      cuerpo: SI(-34, 2.7, 4),
      luz: 'e = mix(uNieB, vec3(1.0, 0.6, 0.35), 0.4) * borde * 0.6 + vec3(1.0, 0.4, 0.1) * 0.05;',
    });
    const trafo = M(
      [
        forma(
          (s) => {
            s.moveTo(-2.3, 0);
            s.lineTo(2.3, 0);
            s.lineTo(2.3, 3.9);
            s.absarc(1.7, 3.9, 0.6, 0, Math.PI / 2, false);
            s.lineTo(-1.7, 4.5);
            s.absarc(-1.7, 3.9, 0.6, Math.PI / 2, Math.PI, false);
            s.closePath();
          },
          2.6,
          0.12,
        ),
        0,
        0,
        0,
      ],
      [caja(5.4, 4.1, 0.7), 0, 2.0, 0, { f: 1 }],
      ...[-2.35, 2.35].flatMap((x) => [0.4, 3.6].map((y) => [cil(0.2, 0.9, 6), x, y, 0.3, { rx: Math.PI / 2, f: 0.5 }])),
    );
    fila(g, trafo, {
      n: 7,
      paso: 12.4,
      semilla: 30,
      niebla: 0.012,
      base: 0x101114,
      rug: 0.32,
      met: 0.3,
      cuerpo: 'p *= 1.25 + 0.4 * az.x; ' + GIRA('y', '-0.25') + ' p += vec3(X + 3.0 * (az.z - 0.5), -3.4, -20.0);',
      color: `
          if (vFilo > 0.9) { c = vec3(0.30, 0.29, 0.28) * (0.65 + 0.35 * step(0.5, fract(p.z * 9.0))); met = 0.8; }
          if (vFilo > 0.4 && vFilo < 0.6) { c = vec3(0.7, 0.55, 0.3); met = 1.0; }
        `,
      luz: 'e += uAcento * 0.10 * borde;',
    });
    fila(g, lamina(1, 1), {
      n: 12,
      paso: 7,
      semilla: 31,
      niebla: 0.008,
      cristal: true,
      refleja: 0,
      cuerpo: 'p = vec3(X + p.x * 16.0, 1.5 + p.y * 14.0, -29.0);',
      luz: 'float d = length((vUvF - 0.5) * 2.0); e = vec3(1.0, 0.32, 0.08) * pow(max(0.0, 1.0 - d), 2.0) * 0.17 * (0.6 + uGra);',
    });
  },
  modular(g) {
    const panel = M(
      [caja(4.5, 19, 0.4), 0, 0, 0],
      [caja(4.66, 0.5, 0.7), 0, 9.6, 0, { f: 0.3 }],
      [caja(4.66, 0.5, 0.7), 0, -9.6, 0, { f: 0.3 }],
    );
    // the front of each module: sockets, printed lines, lights and a small screen with the wave
    fila(g, panel, {
      n: 16,
      paso: 4.6,
      semilla: 32,
      arma: { pie: 7, eje: 7, min: 0.86, max: 1.06, baila: 0.7 },
      niebla: 0.011,
      base: 0x2a2c33,
      rug: 0.4,
      met: 0.5,
      cuerpo: 'p += vec3(X, 7.0, -20.0);',
      color: `
        float tipo = az.x;
        c = tipo > 0.82 ? uAcento * 0.16 : tipo < 0.25 ? vec3(0.42, 0.42, 0.44) : tipo < 0.4 ? uSegundo * 0.13 : c;
        if (vFilo > 0.2) { c = vec3(0.55); met = 1.0; }
        vec2 q = p.xy;
        vec2 k = floor(q * vec2(0.8, 0.8)), f = fract(q * vec2(0.8, 0.8)) - 0.5;
        vec4 ak = azar(k.x * 7.0 + k.y * 31.0 + az.y * 90.0);
        float d = length(f);
        if (n.z > 0.5 && vFilo < 0.2 && abs(q.y) < 9.0) {
          if (q.y < -2.0 && ak.x > 0.25) {
            c = mix(c, vec3(0.75), smoothstep(0.27, 0.25, d));
            met = max(met, smoothstep(0.27, 0.25, d));
            c = mix(c, vec3(0.005), smoothstep(0.15, 0.13, d));
          }
          float li = smoothstep(0.03, 0.015, abs(d - 0.36)) * step(0.4, ak.y);
          c = mix(c, vec3(tipo < 0.25 ? 0.05 : 0.75), li * 0.8);
        }
      `,
      luz: `
        if (n.z > 0.5 && vFilo < 0.2) {
          vec2 q = p.xy;
          vec2 k = floor(q * vec2(0.8, 0.8)), f = fract(q * vec2(0.8, 0.8)) - 0.5;
          vec4 ak = azar(k.x * 7.0 + k.y * 31.0 + az.y * 90.0);
          if (q.y > -2.0 && ak.z > 0.66) {
            float pr = step(0.5, azar(k.y * 3.0 + k.x + floor(uT * 4.1) + az.z * 50.0).x);
            vec3 lu = ak.w > 0.5 ? uAcento : uSegundo;
            e += lu * smoothstep(0.13, 0.09, length(f)) * (0.25 + 3.0 * pr * (0.35 + 0.65 * uPul));
            e += lu * 0.10 * smoothstep(0.5, 0.0, length(f)) * pr * uPul;
          }
          if (az.w > 0.55) {
            vec2 s = (q - vec2(0.0, 5.6)) / vec2(1.8, 1.5);
            if (max(abs(s.x), abs(s.y)) < 1.0) {
              float on = 0.55 * sin(s.x * (5.0 + 9.0 * az.y) + uT * 9.0) * (0.25 + uVol) * (0.6 + 0.4 * sin(s.x * 13.0 + uT *
                5.0));
              e = uAcento * (0.05 + 1.9 * smoothstep(0.10, 0.02, abs(s.y - on)) + 0.05 * step(0.92, max(fract(s.x * 3.0),
                fract(s.y * 3.0))));
              diffuseColor.rgb *= 0.04;
            }
          }
        }
      `,
    });
    const perilla = M(
      [
        torno(
          [
            [0, 0.9],
            [0.52, 0.9],
            [0.62, 0.82],
            [0.72, 0.1],
            [0.95, 0],
            [0.95, -0.1],
          ].reverse(),
          36,
        ),
        0,
        0,
        0,
        { rx: Math.PI / 2 },
      ],
      [caja(0.09, 0.62, 0.06), 0, 0.3, 0.92, { f: 1 }],
    );
    fila(g, perilla, {
      n: 60,
      paso: 1.53,
      semilla: 33,
      niebla: 0.011,
      base: 0x16171b,
      rug: 0.4,
      cuerpo: `
        ${GIRA('z', '(az.x - 0.5) * 4.6 + 0.5 * sin(uT * (0.3 + az.y)) * step(0.6, az.z)')} float f = floor(az.w * 4.0);
        p = p * (0.72 + 0.3 * az.y) + vec3(X, 1.6 + f * 3.1, -19.7);
      `,
      luz: 'e += vFilo * vec3(0.9);',
    });
    // patch cords
    const cable = M([new THREE.CylinderGeometry(1, 1, 1, 10, 40, true)]);
    fila(g, cable, {
      n: 26,
      paso: 2.7,
      semilla: 34,
      niebla: 0.012,
      rug: 0.42,
      base: 0xffffff,
      cuerpo: `
          float v = p.y + 0.5, L = 5.0 + 9.0 * az.x, y0 = 1.0 + 8.0 * az.y, y1 = 0.0 + 9.0 * az.z, ca = 2.0 + 5.0 * az.w +
            0.25 * sin(uT * 2.0 + az.x * 6.0) * (0.3 + uGra);
          vec3 ej = vec3(X + v * L, mix(y0, y1, v) - ca * 4.0 * v * (1.0 - v), -18.6 + 5.0 * 4.0 * v * (1.0 - v) * (0.5 + 0.5 *
            az.x)), dj = vec3(L, y1 - y0 - ca * 4.0 * (1.0 - 2.0 * v), 0.0);
          vec2 t = normalize(dj.xy);
          vec3 lat = vec3(-t.y, t.x, 0.0);
          float gr = 0.17;
          n = lat * position.x + vec3(0.0, 0.0, 1.0) * position.z;
          p = ej + n * gr;
        `,
      color: `
          float k = floor(az.x * 5.0);
          c = k < 1.0 ? uAcento * 0.75 : k < 2.0 ? uSegundo * 0.75 : k < 3.0 ? vec3(0.03) : k < 4.0 ? vec3(0.72, 0.70, 0.66) :
            mix(uAcento, uSegundo, 0.5) * 0.6;
        `,
      luz: 'float pa = smoothstep(0.96, 1.0, sin(vUvF.y * 6.28 - uT * 6.0 + az.y * 6.0)); e += c * (0.05 + 0.9 * pa * (0.4 + uPul));',
    });
    fila(g, M([caja(1, 7, 2)]), {
      n: 12,
      paso: 8,
      semilla: 35,
      niebla: 0.012,
      base: 0x3a2214,
      rug: 0.5,
      cuerpo: 'p.x *= 8.0; p += vec3(X, -6.6, -18.8);',
      color: 'c *= 0.7 + 0.4 * sin(vMundo.x * 1.7 + 3.0 * sin(vMundo.y * 1.1));',
    });
  },
};
export function crearFondo(id, escena) {
  const g = new THREE.Group();
  escena.add(g);
  MUNDO[id](g);
  return {
    grupo: g,
    quitar() {
      escena.remove(g);
      for (const m of g.children) {
        m.geometry.dispose();
        m.material.dispose();
      }
    },
  };
}
