// Sparks, pieces and rings. Each one is written once when it is born; the card moves it from there on.
import * as THREE from 'three';
import { parchar } from './materia.js';
import { cajaBisel } from './formas.js';

const MAX = 700,
  TROZOS = 160;
export function crearEfectos(escena, uJ) {
  const at = (n, k) => new THREE.InstancedBufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage),
    quad = new THREE.PlaneGeometry(2, 2),
    uAh = { value: 0 };
  const g = new THREE.InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  const A = at(MAX, 4),
    B = at(MAX, 4),
    C = at(MAX, 4),
    D = at(MAX, 4);
  g.setAttribute('aA', A);
  g.setAttribute('aB', B);
  g.setAttribute('aC', C);
  g.setAttribute('aD', D);
  for (let i = 0; i < MAX; i++) {
    A.setW(i, -99);
    B.setW(i, 0.1);
  }
  // aA: place and birth; aB: speed and life; aC: color and size; aD: kind (0 spark, 1 ring, 2 soft), weight, drag, turn
  const m = new THREE.ShaderMaterial({
    uniforms: { uAh },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      attribute vec4 aA, aB, aC, aD;
      varying vec2 q;
      varying vec4 c;
      varying float k, tipo;
      uniform float uAh;
      void main() {
        float t = uAh - aA.w, a = t / aB.w;
        k = a;
        q = position.xy;
        tipo = aD.x;
        c = aC;
        if (a < 0.0 || a > 1.0) { gl_Position = vec4(9.0, 9.0, 9.0, 1.0); return; }
        float fr = aD.z, s = fr > 0.0 ? (1.0 - exp(-fr * t)) / fr : t;
        vec3 p = aA.xyz + aB.xyz * s + vec3(0.0, -0.5 * aD.y * t * t, 0.0);
        vec4 v = viewMatrix * vec4(p, 1.0);
        float r = aC.w;
        if (tipo < 0.5) {
          vec3 vel = aB.xyz * exp(-fr * t) + vec3(0.0, -aD.y * t, 0.0);
          vec2 d = (viewMatrix * vec4(vel, 0.0)).xy;
          float l = length(d);
          vec2 e = l > 0.01 ? d / l : vec2(1.0, 0.0);
          r *= 1.0 - a * a;
          v.xy += e * q.x * (r + min(0.6, l * 0.022)) + vec2(-e.y, e.x) * q.y * r;
        }
        else if (tipo < 1.5) { r *= 1.0 - pow(1.0 - a, 3.0); v.xy += q * r; }
        else { v.xy += q * r * (0.5 + a); }
        gl_Position = projectionMatrix * v;
      }
    `,
    fragmentShader: `
      varying vec2 q;
      varying vec4 c;
      varying float k, tipo;
      void main() {
        float d = length(q), s;
        if (tipo < 0.5) { s = smoothstep(1.0, 0.2, d) * (1.0 - k); }
        else if (tipo < 1.5) {
          float w = 0.05 + 0.16 * (1.0 - k);
          s = smoothstep(w, 0.0, abs(d - 0.92 + w)) * (1.0 - k) * (1.0 - k);
        }
        else { s = pow(max(0.0, 1.0 - d), 2.0) * (1.0 - k) * min(1.0, k * 8.0); }
        gl_FragColor = vec4(c.rgb * s, 1.0);
      }
    `,
  });
  const malla = new THREE.Mesh(g, m);
  malla.frustumCulled = false;
  malla.renderOrder = 5;
  escena.add(malla);
  const caja = cajaBisel(1),
    gt = new THREE.InstancedBufferGeometry();
  gt.index = caja.index;
  for (const [k, v] of Object.entries(caja.attributes)) {
    gt.setAttribute(k, v);
  }
  const TA = at(TROZOS, 4),
    TB = at(TROZOS, 4),
    TC = at(TROZOS, 4);
  gt.setAttribute('aA', TA);
  gt.setAttribute('aB', TB);
  gt.setAttribute('aC', TC);
  for (let i = 0; i < TROZOS; i++) {
    TA.setW(i, -99);
    TB.setW(i, 0.1);
  }
  const mt = parchar(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.2 }), {
    uniformes: { uAh, uUno: uJ.uUno, uDos: uJ.uDos },
    clave: 'trozos',
    cabezaV: `
        attribute vec4 aA, aB, aC;
        attribute vec3 lado;
        attribute float filo;
        varying vec2 vP;
        uniform float uAh;
        mat3 giraT(vec3 e, float a) {
          float c = cos(a), s = sin(a), t = 1.0 - c;
          return mat3(t*e.x*e.x+c, t*e.x*e.y+s*e.z, t*e.x*e.z-s*e.y, t*e.x*e.y-s*e.z, t*e.y*e.y+c, t*e.y*e.z+s*e.x,
            t*e.x*e.z+s*e.y, t*e.y*e.z-s*e.x, t*e.z*e.z+c);
        }
      `,
    normalV:
      'float tt = uAh - aA.w; mat3 gg = giraT(normalize(aC.xyz + 0.001), length(aC.xyz) * tt); objectNormal = gg * objectNormal;',
    vertice: `
        float ka = tt / aB.w;
        vP = vec2(ka, aC.w);
        float r = 0.145 * step(0.0, ka) * step(ka, 1.0) * (1.0 - ka * ka) * (0.6 + 0.7 * fract(aC.w * 7.3));
        vec3 lo = lado * r * 0.8 + position * r * 0.2;
        transformed = gg * lo;
        float ts = max(0.0, tt);
        vec3 pp = aA.xyz + aB.xyz * (1.0 - exp(-1.6 * ts)) / 1.6;
        pp.y -= 9.0 * ts * ts;
        pp.y = max(pp.y, r);
        transformed += pp;
      `,
    cabezaF: 'varying vec2 vP; uniform vec3 uUno, uDos;',
    color:
      'float ds = step(0.7, fract(vP.y * 3.7)); diffuseColor.rgb = mix(uUno, vec3(0.03), step(0.5, fract(vP.y * 5.1)) * (1.0 - ds));',
    brilla: 'totalEmissiveRadiance += mix(uUno * 0.2, uDos * 2.4, ds) * (1.0 - vP.x);',
  });
  const mallaT = new THREE.Mesh(gt, mt);
  mallaT.frustumCulled = false;
  mallaT.castShadow = false;
  escena.add(mallaT);
  let n = 0,
    k = 0,
    sucio = false,
    semilla = 7;
  const az = () => {
      semilla = (semilla * 16807) % 2147483647;
      return semilla / 2147483647;
    },
    r = (a, b) => a + (b - a) * az();
  const pon = (x, y, z, vx, vy, vz, vida, c, tam, tipo = 0, peso = 9, freno = 1.5, tarda = 0) => {
    A.setXYZW(n, x, y, z, uAh.value + tarda);
    B.setXYZW(n, vx, vy, vz, vida);
    C.setXYZW(n, c.r, c.g, c.b, tam);
    D.setXYZW(n, tipo, peso, freno, 0);
    n = (n + 1) % MAX;
    sucio = true;
  };
  const T = new THREE.Color(),
    tono = (c, s) => T.copy(c).multiplyScalar(s);
  return {
    pon,
    tono,
    pintar(t) {
      uAh.value = t;
      if (sucio) {
        for (const b of [A, B, C, D, TA, TB, TC]) {
          b.needsUpdate = true;
        }
        sucio = false;
      }
      malla.visible = true;
    },
    limpiar() {
      for (let i = 0; i < MAX; i++) {
        A.setW(i, -99);
      }
      for (let i = 0; i < TROZOS; i++) {
        TA.setW(i, -99);
      }
      sucio = true;
    },
    salto(x, y, g_, c) {
      for (let i = 0; i < 9; i++) {
        pon(
          x - 0.3 + r(-0.2, 0.2),
          y,
          r(-0.3, 0.5),
          r(-5, -1),
          g_ * r(0.6, 3),
          r(-1, 1.5),
          r(0.2, 0.42),
          tono(c, r(1, 2.6)),
          r(0.025, 0.05),
          0,
          7 * g_,
        );
      }
    },
    cae(x, y, g_, c, f = 1) {
      for (let i = 0; i < 12 * f; i++) {
        pon(
          x + r(-0.45, 0.45),
          y,
          r(-0.4, 0.6),
          r(-3, 3.5),
          g_ * r(1, 3.6),
          r(-1, 2),
          r(0.18, 0.4),
          tono(c, r(1, 2.4)),
          r(0.02, 0.045),
          0,
          12 * g_,
        );
      }
    },
    roce(x, y, g_, c) {
      pon(
        x - 0.42,
        y + g_ * 0.03,
        r(-0.3, 0.45),
        r(-6, -2.5),
        g_ * r(0.3, 2),
        r(-0.4, 0.8),
        r(0.12, 0.3),
        tono(c, r(0.7, 1.8)),
        r(0.014, 0.03),
        0,
        8 * g_,
      );
    },
    motor(x, y, c, fuerte) {
      pon(
        x - 0.9,
        y - 0.08 + r(-0.05, 0.05),
        r(-0.06, 0.06),
        r(-4, -1),
        r(-0.6, 0.6),
        0,
        r(0.14, 0.3),
        tono(c, fuerte ? r(2, 3.4) : r(0.5, 1)),
        r(0.03, 0.07),
        0,
        0,
      );
    },
    aro(x, y, c, tam = 2, vida = 0.45, tarda = 0) {
      pon(x, y, 0.1, 0, 0, 0, vida, c, tam, 1, 0, 0, tarda);
    },
    estalla(x, y, c, cuantas = 24, v = 7) {
      for (let i = 0; i < cuantas; i++) {
        const a = r(0, 6.283),
          q = r(0.3, 1) * v;
        pon(x, y, 0, Math.cos(a) * q, Math.sin(a) * q, r(-2, 3), r(0.25, 0.7), tono(c, r(1, 3)), r(0.025, 0.06), 0, 6, 2.5);
      }
    },
    romper(x, y, vx, vy, c, c2) {
      for (let i = 0; i < 64; i++) {
        const ix = (i % 4) / 3 - 0.5,
          iy = ((i >> 2) % 4) / 3 - 0.5,
          iz = (i >> 4) / 3 - 0.5;
        TA.setXYZW(k, x + ix * 0.8, y + iy * 0.8, iz * 0.8, uAh.value);
        TB.setXYZW(
          k,
          vx * 0.35 + ix * r(5, 13) - r(0, 3),
          vy * 0.3 + iy * r(5, 12) + r(1, 6),
          iz * r(4, 10) + r(0, 2.5),
          r(1.3, 2.1),
        );
        TC.setXYZW(k, r(-9, 9), r(-9, 9), r(-9, 9), az() + 0.01);
        k = (k + 1) % TROZOS;
      }
      for (let i = 0; i < 46; i++) {
        const a = r(0, 6.283),
          q = r(2, 13);
        pon(
          x,
          y,
          0.2,
          Math.cos(a) * q,
          Math.sin(a) * q,
          r(-2, 4),
          r(0.25, 0.8),
          tono(i % 2 ? c : c2, r(1.5, 4)),
          r(0.03, 0.075),
          0,
          7,
          2.4,
        );
      }
      pon(x, y, 0.3, 0, 0, 0, 0.5, tono(c, 2.6), 4.2, 1, 0, 0);
      pon(x, y, 0.3, 0, 0, 0, 0.22, tono(c2, 3), 2.4, 2, 0, 0);
      sucio = true;
    },
  };
}
