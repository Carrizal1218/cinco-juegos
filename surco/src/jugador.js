// The one who runs. Five bodies, all built here: cube, capsule, ball, dart and pick.
// Every one wears the same two colors and the same face, so the eye never loses it when the way of moving changes.
import * as THREE from 'three';
import { U, parchar } from './materia.js';
import { CAPA_ESPEJO } from './imagen.js';
import { Malla, mueve, cajaBisel } from './formas.js';
import { CUBO, NAVE, BOLA, ONDA, INVERTIDO, CUERDA } from './datos.js';

// rounded box at a fixed size, out of the same corner used by the blocks
function caja(m, x, y, z, w, h, d, b, f = 0, rot = null) {
  const g = cajaBisel(3),
    p = g.attributes.position,
    l = g.attributes.lado,
    fi = g.attributes.filo;
  for (let i = 0; i < p.count; i++) {
    p.setXYZ(
      i,
      l.getX(i) * (w / 2 - b) + p.getX(i) * b,
      l.getY(i) * (h / 2 - b) + p.getY(i) * b,
      l.getZ(i) * (d / 2 - b) + p.getZ(i) * b,
    );
  }
  const t = mueve(x, y, z, ...(rot ?? [0, 0, 0])),
    o = m.p.length / 3;
  m.suma(g, { m: t, f: 0 });
  for (let i = 0; i < p.count; i++) {
    m.f[o + i] = f === 'borde' ? fi.getX(i) : f;
  }
}
const plano = (pts, z, hondo, bis = 0.03) => {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => {
    if (i) {
      s.lineTo(x, y);
    } else {
      s.moveTo(x, y);
    }
  });
  const g = new THREE.ExtrudeGeometry(s, {
    depth: hondo,
    bevelEnabled: bis > 0,
    bevelThickness: bis,
    bevelSize: bis,
    bevelSegments: 2,
    curveSegments: 8,
  });
  g.translate(0, 0, z - hondo / 2);
  return g;
};

// faces of the player: drawn on a grid of 128, white over black. `ojos` is the band that blinks: from, to and middle row
export const CARAS = [
  {
    id: 'surco',
    nombre: 'Surco',
    d: (c) => {
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.arc(64, 64, 14 + i * 13, -2.4 + i * 0.5, 2.1 + i * 0.35);
        c.stroke();
      }
      c.beginPath();
      c.arc(64, 64, 5, 0, 7);
      c.fill();
    },
  },
  {
    id: 'ojos',
    ojos: [28, 78, 53],
    nombre: 'Carretes',
    // two tape reels looking ahead and a mouth that is a level meter
    d: (c) => {
      for (const x of [38, 88]) {
        c.beginPath();
        c.arc(x, 53, 20, 0, 7);
        c.arc(x + 6, 51, 7, 0, 7, true);
        c.fill();
      }
      [12, 22, 30, 18, 10].forEach((h, i) => {
        c.fillRect(35 + i * 13, 112 - h, 9, h);
      });
    },
  },
  {
    id: 'onda',
    nombre: 'Compás',
    d: (c) => {
      [20, 44, 70, 52, 30].forEach((h, i) => {
        c.fillRect(22 + i * 18, 64 - h / 2, 11, h);
      });
    },
  },
  {
    id: 'pausa',
    ojos: [56, 80, 65],
    nombre: 'Terco',
    d: (c) => {
      for (const x of [38, 90]) {
        c.beginPath();
        c.arc(x, 57, 20, 0, Math.PI);
        c.fill();
      }
      c.beginPath();
      c.arc(64, 112, 20, Math.PI * 1.15, Math.PI * 1.85);
      c.stroke();
    },
  },
  {
    id: 'corchea',
    nombre: 'Corchea',
    d: (c) => {
      c.beginPath();
      c.ellipse(48, 92, 17, 13, -0.35, 0, 7);
      c.fill();
      c.fillRect(57, 28, 9, 64);
      c.beginPath();
      c.moveTo(66, 28);
      c.quadraticCurveTo(98, 40, 90, 74);
      c.quadraticCurveTo(88, 54, 66, 52);
      c.fill();
    },
  },
  {
    id: 'rayo',
    nombre: 'Chispa',
    d: (c) => {
      c.beginPath();
      c.moveTo(74, 18);
      c.lineTo(34, 70);
      c.lineTo(60, 70);
      c.lineTo(50, 110);
      c.lineTo(94, 54);
      c.lineTo(68, 54);
      c.closePath();
      c.fill();
    },
  },
  {
    id: 'gato',
    ojos: [50, 82, 66],
    nombre: 'Bigotes',
    d: (c) => {
      c.beginPath();
      c.moveTo(24, 48);
      c.lineTo(30, 18);
      c.lineTo(52, 38);
      c.closePath();
      c.fill();
      c.beginPath();
      c.moveTo(104, 48);
      c.lineTo(98, 18);
      c.lineTo(76, 38);
      c.closePath();
      c.fill();
      c.fillRect(38, 56, 12, 20);
      c.fillRect(78, 56, 12, 20);
      c.beginPath();
      c.moveTo(56, 84);
      c.lineTo(72, 84);
      c.lineTo(64, 93);
      c.closePath();
      c.fill();
      c.lineWidth = 5;
      for (const s of [-1, 1]) {
        for (const k of [-6, 6]) {
          c.beginPath();
          c.moveTo(64 + s * 22, 90 + k / 3);
          c.lineTo(64 + s * 46, 88 + k);
          c.stroke();
        }
      }
    },
  },
  {
    id: 'diana',
    nombre: 'Diana',
    d: (c) => {
      c.beginPath();
      c.arc(64, 64, 42, 0, 7);
      c.stroke();
      c.beginPath();
      c.arc(64, 64, 18, 0, 7);
      c.fill();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        c.beginPath();
        c.moveTo(64 + Math.cos(a) * 34, 64 + Math.sin(a) * 34);
        c.lineTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54);
        c.stroke();
      }
    },
  },
  {
    id: 'robot',
    ojos: [48, 86, 66],
    nombre: 'Antena',
    d: (c) => {
      c.strokeRect(26, 42, 76, 52);
      c.beginPath();
      c.arc(48, 66, 9, 0, 7);
      c.arc(80, 66, 9, 0, 7);
      c.fill();
      c.fillRect(60, 22, 8, 20);
      c.beginPath();
      c.arc(64, 20, 8, 0, 7);
      c.fill();
    },
  },
  {
    id: 'estrella',
    nombre: 'Estrella',
    d: (c) => {
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5,
          r = i % 2 ? 20 : 48;
        c.lineTo(64 + Math.cos(a) * r, 66 + Math.sin(a) * r);
      }
      c.closePath();
      c.fill();
    },
  },
  {
    id: 'casete',
    nombre: 'Casete',
    d: (c) => {
      c.strokeRect(20, 34, 88, 60);
      c.beginPath();
      c.arc(46, 62, 11, 0, 7);
      c.stroke();
      c.beginPath();
      c.arc(82, 62, 11, 0, 7);
      c.stroke();
      c.fillRect(44, 82, 40, 8);
    },
  },
  {
    id: 'colmillos',
    ojos: [30, 68, 50],
    nombre: 'Colmillos',
    d: (c) => {
      c.beginPath();
      c.moveTo(24, 38);
      c.lineTo(54, 54);
      c.lineTo(28, 62);
      c.closePath();
      c.fill();
      c.beginPath();
      c.moveTo(104, 38);
      c.lineTo(74, 54);
      c.lineTo(100, 62);
      c.closePath();
      c.fill();
      c.beginPath();
      c.moveTo(28, 78);
      c.lineTo(100, 78);
      c.lineTo(88, 98);
      c.lineTo(80, 80);
      c.lineTo(48, 80);
      c.lineTo(40, 98);
      c.closePath();
      c.fill();
    },
  },
];
export function dibujarCara(id, lado = 256, tinta = '#fff', fondo = null) {
  const l = document.createElement('canvas');
  l.width = l.height = lado;
  const c = l.getContext('2d');
  if (fondo) {
    c.fillStyle = fondo;
    c.fillRect(0, 0, lado, lado);
  }
  c.scale(lado / 128, lado / 128);
  c.fillStyle = c.strokeStyle = tinta;
  c.lineWidth = 8;
  c.lineCap = c.lineJoin = 'round';
  (CARAS.find((q) => q.id === id) ?? CARAS[0]).d(c);
  return l;
}
export const COLORES = [
  '#ff5a3c',
  '#ff9f2e',
  '#ffd43c',
  '#9be84a',
  '#35d9a0',
  '#35c8f0',
  '#4a86ff',
  '#9a6cff',
  '#ff5fb0',
  '#f4efe6',
  '#8a93a6',
  '#262a36',
];

export function crearJugador(escena) {
  const g = new THREE.Group(),
    gira = new THREE.Group();
  escena.add(g);
  g.add(gira);
  const u = {
    uUno: { value: new THREE.Color(COLORES[1]) },
    uDos: { value: new THREE.Color(COLORES[5]) },
    uCara: { value: null },
    uMira: { value: new THREE.Vector3() }, // where it looks, and how much the picture turns inside the screen
    uOjos: { value: new THREE.Vector4(0, 1, 0.5, 1) }, // eye band and how open it is
    uBrio: { value: 0 },
    uTurbo: { value: 0 },
  };
  // lacquer over metal: it wears first where the shape bends most, so the edges tell how much it has rolled
  const LACA = `
    float h3(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
    float v3(vec3 p) {
      vec3 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      vec2 e = vec2(0.0, 1.0);
      return mix(mix(mix(h3(i), h3(i + e.yxx), f.x), mix(h3(i + e.xyx), h3(i + e.yyx), f.x), f.y), mix(mix(h3(i + e.xxy), h3(i +
        e.yxy), f.x), mix(h3(i + e.xyy), h3(i + 1.0), f.x), f.y), f.z);
    }
    float ranura(float d) { return smoothstep(0.0075, 0.003, abs(d)); }
    float gasto, junta;
  `;
  const base = ({ juntas = '0.0', escala = 1, ...extra }) =>
    parchar(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.32,
        metalness: 0.15,
        clearcoat: 0.75,
        clearcoatRoughness: 0.1,
        ...extra.m,
      }),
      {
        uniformes: u,
        cabezaV: 'attribute float filo; varying float vFilo; varying vec3 vLocal, vNor;',
        normalV: 'vNor = objectNormal;',
        vertice: 'vFilo = filo; vLocal = position;',
        luz: 0.7,
        ...extra,
        color: `
          ${extra.color} {
            vec3 q = vLocal * ${(1 / escala).toFixed(2)};
            float pintado = (1.0 - osc) * (1.0 - lum), cur = length(fwidth(vNor)) / max(1e-4, length(fwidth(q))), ru = v3(q *
              8.0) * 0.6 + v3(q * 25.0) * 0.4, lejos = clamp(length(fwidth(q)) * 60.0, 0.0, 1.0);
            gasto = smoothstep(9.0, 26.0, cur) * smoothstep(0.50, 0.60, ru);
            gasto = max(gasto, 0.55 * (1.0 - lejos) * smoothstep(0.90, 0.95, v3(vec3(q.x * 2.0 + q.y * 1.4, q.y * 52.0 - q.x *
              31.0, q.z * 30.0))) * smoothstep(0.5, 0.7, v3(q * 3.0 + 7.0))) * pintado;
            junta = clamp(${juntas}, 0.0, 1.0) * pintado * (1.0 - 0.6 * lejos);
            diffuseColor.rgb *= 0.90 + 0.18 * v3(q * 4.0 + 3.0) * pintado;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.60, 0.58, 0.55), gasto) * (1.0 - 0.88 * junta);
          }
        `,
        relieve: `
            {
              vec3 q = vLocal * 34.0;
              float a = v3(q);
              vec3 gr = vec3(v3(q + vec3(0.35, 0.0, 0.0)) - a, v3(q + vec3(0.0, 0.35, 0.0)) - a, v3(q + vec3(0.0, 0.0, 0.35)) -
                a);
              normal = normalize(normal + normalMatrixF * gr * 0.10 * (1.0 - clamp(length(fwidth(vLocal)) * 60.0, 0.0, 1.0)));
            }
          `,
        rugoso: `${extra.rugoso} roughnessFactor = mix(roughnessFactor + 0.12 * v3(vLocal * 11.0) * (1.0 - osc), 0.38, gasto); metalnessFactor = mix(metalnessFactor, 1.0, gasto);`,
        cabezaF: `
          ${LACA} uniform mat3 normalMatrix;\n
#define normalMatrixF normalMatrix\n
          varying float vFilo;
          varying vec3 vLocal, vNor;
          uniform vec3 uUno, uDos;
          uniform sampler2D uCara;
          uniform float uBrio, uTurbo;
          uniform vec3 uMira;
          uniform vec4 uOjos;
// the picture turns, looks around and blinks; the grid of lamps stays bolted to the body
          vec2 gesto(vec2 c, float lado) {
            float a = uMira.z * lado, co = cos(a), si = sin(a);
            c -= 0.5;
            c = vec2(co * c.x + si * c.y, co * c.y - si * c.x) - uMira.xy * vec2(lado, 1.0) + 0.5;
            if (c.y > uOjos.x && c.y < uOjos.y) { c.y = clamp(uOjos.z + (c.y - uOjos.z) / uOjos.w, uOjos.x, uOjos.y); }
            return c;
          }
          ${extra.cabezaF ?? ''}
        `,
      },
    );
  // filo: 0 body in the first color, 0.5 dark parts, 1 light of the second color
  const comun = {
    color: `
        float osc = smoothstep(0.3, 0.45, vFilo) * (1.0 - smoothstep(0.6, 0.75, vFilo)), lum = smoothstep(0.75, 0.95, vFilo);
        diffuseColor.rgb = mix(uUno, vec3(0.018, 0.02, 0.028), osc);
        diffuseColor.rgb = mix(diffuseColor.rgb, uDos * 0.3, lum);
      `,
    rugoso: 'roughnessFactor = mix(roughnessFactor, 0.2, osc); metalnessFactor = mix(metalnessFactor, 0.6, osc);',
    brilla:
      'totalEmissiveRadiance += uUno * (0.10 + 0.25 * uBrio) * (1.0 - osc) + uDos * lum * (1.8 + 2.2 * uBrio + 0.8 * uPul);',
  };
  const cara = `
    if (abs(vNor.z) > 0.9) {
      vec2 cu = vec2(vLocal.x * sign(vNor.z), vLocal.y) / 0.70 + 0.5;
      bool en = cu.x > 0.0 && cu.x < 1.0 && cu.y > 0.0 && cu.y < 1.0;
      float N = 26.0, lej = smoothstep(0.10, 0.30, fwidth(cu.x) * N);
      vec2 ce = (floor(cu * N) + 0.5) / N;
      float pun = smoothstep(0.50, 0.36, length(fract(cu * N) - 0.5)), ca = en ? mix(smoothstep(0.35, 0.65, texture2D(uCara,
        gesto(ce, sign(vNor.z))).r) * pun * 1.25, texture2D(uCara, gesto(cu, sign(vNor.z))).r, lej) : 0.0;
      totalEmissiveRadiance = mix(totalEmissiveRadiance, uDos * (1.9 + 2.4 * uBrio + 0.6 * uPul) + 0.12, min(1.0, ca));
      if (en) { totalEmissiveRadiance += uDos * 0.045 * pun * (1.0 - lej) * osc; }
    }
  `;
  // machined corner pieces: a groove across each bar, near its ends
  const ESQUINAS =
    'step(0.36, max(abs(q.x), abs(q.y))) * max(ranura(abs(q.x) - 0.325) * step(0.36, abs(q.y)), ranura(abs(q.y) - 0.325) * step(0.36, abs(q.x))) + ranura(abs(q.z) - 0.325) * step(0.36, max(abs(q.x), abs(q.y)))';
  const mCubo = base({ ...comun, juntas: ESQUINAS, clave: 'jug-cara', brilla: comun.brilla + cara }),
    mBola = base({
      ...comun,
      clave: 'jug-bola',
      juntas: 'ranura(sin(atan(q.y, q.x) * 5.0 + 1.57) * 0.09) * step(0.36, length(q.xy))',
    }),
    mDardo = base({
      ...comun,
      clave: 'jug-dardo',
      juntas: 'ranura(q.x + 0.12) + ranura(abs(q.y) - 0.012 - 0.0) * step(q.x, -0.12)',
    });
  // panels of the ship: nose ring, belly line, louvres near the tail and a riveted plate
  const mNave = base({
    ...comun,
    clave: 'jug-nave',
    juntas:
      'ranura(q.x - 0.47 - 0.22 * q.y) + ranura(q.x - 0.505 - 0.22 * q.y) + ranura(q.y + 0.215) * step(q.x, 0.47) * step(-0.52, q.x) + ranura(q.x + 0.30) * step(q.y, -0.10) + (step(-0.66, q.x) * step(q.x, -0.44) * step(-0.12, q.y) * step(q.y, 0.09)) * smoothstep(0.35, 0.15, abs(fract((q.x + 0.4 * q.y) * 24.0) - 0.5)) * 0.9 + smoothstep(0.013, 0.008, length(vec2(fract(q.x * 9.0) - 0.5, (q.y + 0.27) * 9.0)) / 9.0) * step(-0.25, q.x) * step(q.x, 0.42)',
  });
  const pieza = (hace, mat) => {
    const m = new Malla();
    hace(m);
    const q = new THREE.Mesh(m.geo(), mat);
    q.castShadow = true;
    q.layers.enable(CAPA_ESPEJO);
    return q;
  };
  const cuerpoCubo = (m, k = 1) => {
    caja(m, 0, 0, 0, 0.9 * k, 0.9 * k, 0.9 * k, 0.07 * k, 0.5);
    const e = 0.455 * k,
      b = 0.1 * k;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        caja(m, sx * e * 0.93, sy * e * 0.93, 0, b * 1.5, b * 1.5, 0.99 * k, 0.03 * k, 0);
        caja(m, sx * e * 0.93, 0, sy * e * 0.93, b * 1.5, 0.99 * k, b * 1.5, 0.03 * k, 0);
        caja(m, 0, sx * e * 0.93, sy * e * 0.93, 0.99 * k, b * 1.5, b * 1.5, 0.03 * k, 0);
      }
    }
    for (const s of [-1, 1]) {
      caja(m, s * 0.462 * k, 0, 0, 0.03 * k, 0.42 * k, 0.42 * k, 0.012 * k, 1);
      caja(m, 0, s * 0.462 * k, 0, 0.42 * k, 0.03 * k, 0.42 * k, 0.012 * k, 1);
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          m.suma(new THREE.CylinderGeometry(0.03 * k, 0.034 * k, 0.018 * k, 12), {
            f: 0.5,
            m: mueve(sx * 0.424 * k, sy * 0.424 * k, s * 0.498 * k, Math.PI / 2),
          });
        }
      }
    }
  };
  const cubo = pieza((m) => cuerpoCubo(m), mCubo);
  // capsule: the shell of a phonograph cartridge with the cube sitting inside and a needle for a keel
  const nave = new THREE.Group();
  nave.add(
    pieza((m) => {
      m.suma(
        plano(
          [
            [-0.78, -0.02],
            [-0.62, -0.26],
            [-0.2, -0.34],
            [0.42, -0.3],
            [0.95, -0.12],
            [1.02, -0.05],
            [0.72, 0.02],
            [0.44, 0.06],
            [0.34, -0.1],
            [-0.36, -0.1],
            [-0.42, 0.12],
            [-0.74, 0.16],
          ],
          0,
          0.62,
          0.05,
        ),
        { f: 0 },
      );
      m.suma(
        plano(
          [
            [-0.7, 0.1],
            [-0.98, 0.42],
            [-0.72, 0.42],
            [-0.4, 0.12],
          ],
          0,
          0.07,
          0.02,
        ),
        { f: 0 },
      );
      for (const s of [-1, 1]) {
        m.suma(
          plano(
            [
              [-0.62, -0.12],
              [-1.05, -0.2],
              [-0.95, -0.28],
              [0.1, -0.24],
              [0.3, -0.14],
            ],
            s * 0.44,
            0.12,
            0.02,
          ),
          { f: 0.5 },
        );
        caja(m, -0.1, -0.2, s * 0.372, 0.7, 0.045, 0.03, 0.012, 1);
      }
      m.suma(new THREE.CylinderGeometry(0.17, 0.21, 0.16, 20, 1), { f: 0.5, m: mueve(-0.84, -0.08, 0, 0, 0, Math.PI / 2) });
      m.suma(new THREE.CylinderGeometry(0.12, 0.12, 0.17, 20, 1), { f: 1, m: mueve(-0.85, -0.08, 0, 0, 0, Math.PI / 2) });
      m.suma(new THREE.CylinderGeometry(0.028, 0.012, 0.2, 8), { f: 0.5, m: mueve(0.5, -0.4, 0, 0, 0, 0.5) });
      m.suma(new THREE.ConeGeometry(0.03, 0.07, 6), { f: 1, m: mueve(0.555, -0.5, 0, Math.PI, 0, 0.5) });
    }, mNave),
  );
  const dentro = pieza(
    (m) => cuerpoCubo(m, 0.52),
    base({
      ...comun,
      juntas: ESQUINAS,
      escala: 0.52,
      clave: 'jug-dentro',
      brilla: comun.brilla + cara.replace('/ 0.70', '/ 0.37'),
    }),
  );
  dentro.position.set(-0.02, 0.17, 0);
  nave.add(dentro);
  const bola = pieza((m) => {
    m.suma(new THREE.SphereGeometry(0.4, 36, 24), { f: 0.5 });
    m.suma(new THREE.TorusGeometry(0.43, 0.07, 12, 48), { f: 0 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 2 * Math.PI;
      caja(m, Math.cos(a) * 0.23, Math.sin(a) * 0.23, 0, 0.34, 0.085, 0.8 - 0.06, 0.03, i % 5 === 0 ? 1 : 0, [0, 0, a]);
    }
    m.suma(new THREE.CylinderGeometry(0.13, 0.13, 0.84, 24), { f: 1, m: mueve(0, 0, 0, Math.PI / 2) });
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.5) / 10) * 2 * Math.PI;
      for (const s of [-1, 1]) {
        m.suma(new THREE.CylinderGeometry(0.016, 0.018, 0.02, 10), {
          f: 0.5,
          m: mueve(Math.cos(a) * 0.43, Math.sin(a) * 0.43, s * 0.072, Math.PI / 2),
        });
      }
    }
  }, mBola);
  const dardo = pieza((m) => {
    // a dark plate around it: over a light floor the orange alone gets lost
    m.suma(
      plano(
        [
          [0.56, 0],
          [-0.42, 0.35],
          [-0.25, 0],
          [-0.42, -0.35],
        ],
        0,
        0.1,
        0.03,
      ),
      { f: 0.5 },
    );
    m.suma(
      plano(
        [
          [0.42, 0],
          [-0.32, 0.27],
          [-0.17, 0],
          [-0.32, -0.27],
        ],
        0,
        0.14,
        0.035,
      ),
      { f: 0 },
    );
    m.suma(
      plano(
        [
          [0.26, 0],
          [-0.18, 0.13],
          [-0.1, 0],
          [-0.18, -0.13],
        ],
        0,
        0.26,
        0.01,
      ),
      { f: 1 },
    );
  }, mDardo);
  dardo.scale.setScalar(1.12);
  const pua = pieza(
    (m) => {
      const s = new THREE.Shape();
      s.moveTo(0, -0.46);
      s.bezierCurveTo(0.16, -0.42, 0.46, 0.1, 0.42, 0.28);
      s.bezierCurveTo(0.38, 0.45, -0.38, 0.45, -0.42, 0.28);
      s.bezierCurveTo(-0.46, 0.1, -0.16, -0.42, 0, -0.46);
      const g2 = new THREE.ExtrudeGeometry(s, {
        depth: 0.2,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.04,
        bevelSegments: 4,
        curveSegments: 14,
      });
      g2.translate(0, 0, -0.1);
      m.suma(g2, { f: 0 });
      const g3 = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 14 });
      g3.scale(0.72, 0.72, 1);
      g3.translate(0, 0.035, -0.17);
      m.suma(g3, { f: 0.5 });
    },
    base({
      ...comun,
      color: `
        ${comun.color} {
          vec3 q = vLocal * 3.2;
          float n = v3(q + 2.0 * v3(q * 1.7)) * 0.7 + v3(q * 5.0) * 0.3;
          diffuseColor.rgb *= mix(vec3(0.16, 0.10, 0.10), vec3(1.15), smoothstep(0.42, 0.56, n));
        }
      `,
      clave: 'jug-pua',
      brilla: comun.brilla + cara.replace('vLocal.y)', 'vLocal.y - 0.07)').replace('/ 0.70', '/ 0.50'),
    }),
  );
  const cuerpos = [cubo, nave, bola, dardo, cubo, pua];
  for (const c of new Set(cuerpos)) {
    gira.add(c);
    c.visible = false;
  }
  let modo = -1,
    giro = 0,
    aplasta = 0,
    vAplasta = 0,
    faz = 0, // turn of the picture inside the screen
    abre = 1,
    aprieta = 0,
    vive = 0,
    cambio = 0;
  const api = {
    grupo: g,
    u,
    cuerpos,
    get giro() {
      return giro;
    },
    cambio: 0,
    vestir({ cara: id, uno, dos }) {
      u.uUno.value.set(uno);
      u.uDos.value.set(dos);
      u.uCara.value?.dispose();
      const t = new THREE.CanvasTexture(dibujarCara(id, 256, '#fff', '#000'));
      t.anisotropy = 8;
      t.colorSpace = THREE.NoColorSpace;
      u.uCara.value = t;
      const [de, a, medio] = CARAS.find((c) => c.id === id)?.ojos ?? [4, 124, 64];
      u.uOjos.value.set(1 - a / 128, 1 - de / 128, 1 - medio / 128, 1);
    },
    ver(si) {
      g.visible = si;
    },
    reiniciar() {
      giro = 0;
      aplasta = vAplasta = faz = aprieta = 0;
      abre = 1;
      cambio = 0;
      modo = -1;
    },
    // squash when it lands or is thrown
    golpe(f) {
      aprieta = 0.11;
      vAplasta -= f;
    },
    brillo(b) {
      u.uBrio.value = b;
    },
    // e: state of the simulation; dt: time since the last picture
    mover(e, dt, v, T) {
      if (e.modo !== modo) {
        for (const c of cuerpos) {
          c.visible = false;
        }
        cuerpos[e.modo].visible = true;
        modo = e.modo;
        cambio = 1;
        if (modo === CUBO || modo === INVERTIDO) {
          giro = (Math.round(giro / (Math.PI / 2)) * Math.PI) / 2;
        }
      }
      cambio = Math.max(0, cambio - dt * 4);
      const cy = e.y + (e.modo === CUERDA ? 0.44 : e.medio);
      g.position.set(e.x, cy, e.z ?? 0);
      vAplasta += (-aplasta * 420 - vAplasta * 20) * dt;
      aplasta = Math.max(-0.4, Math.min(0.4, aplasta + vAplasta * dt));
      const s = 1 + aplasta,
        k = 1 + 0.35 * cambio * cambio;
      let rz = 0,
        rx = 0;
      if (e.modo === CUBO || e.modo === INVERTIDO) {
        if (e.suelo) {
          const m = Math.PI / 2,
            meta = Math.round(giro / m) * m;
          giro += (meta - giro) * Math.min(1, dt * 26);
        } else {
          giro -= (e.grav * dt * Math.PI) / (T * 1.12);
        }
        rz = giro;
      } else if (e.modo === BOLA) {
        giro -= ((e.grav * dt * v) / 0.5) * 0.8;
        rz = giro;
      } else if (e.modo === NAVE) {
        rz = Math.atan2(e.vy, v) * 0.75;
        giro = rz;
        rx = 0;
      } else if (e.modo === ONDA) {
        const q = Math.atan2(e.vy, v);
        giro += (q - giro) * Math.min(1, dt * 40);
        rz = giro;
      } else {
        const q = e.suelo ? -0.2 - 0.5 * e.tension : Math.atan2(e.vy, v * 1.6);
        giro += (q - giro) * Math.min(1, dt * 16);
        rz = giro;
      }
      gira.rotation.set(rx, 0, rz);
      g.scale.set(k / Math.sqrt(s), k * s, k / Math.sqrt(s));
      u.uTurbo.value = e.boton ? 1 : 0;
      // the face rolls with the body in the air and straightens up once it lands, as if the screen knew which way is down
      vive += dt;
      aprieta -= dt;
      const rueda = e.modo === CUBO || e.modo === INVERTIDO,
        arriba = rueda && e.grav < 0 ? Math.PI : 0,
        falta = rueda ? arriba - rz - faz : -faz,
        vuelta = Math.atan2(Math.sin(falta), Math.cos(falta));
      if (!rueda || e.suelo) {
        faz += vuelta * (1 - Math.exp(-dt * 13));
      }
      const n = Math.floor(vive / 2.3),
        azar = Math.abs(Math.sin(n * 91.7) * 4375.5) % 1,
        parpadea = vive - n * 2.3 - azar * 1.9,
        sube = e.vy * e.grav,
        meta = aprieta > 0 ? 0.35 : parpadea > 0 && parpadea < 0.12 ? 0.1 : e.suelo ? 1 : sube > 0 ? 1.35 : 1.15;
      abre += (meta - abre) * (1 - Math.exp(-dt * 45));
      u.uOjos.value.w = abre;
      const l = Math.hypot(v, e.vy) || 1,
        a = -(rz + faz),
        mx = v / l,
        my = e.vy / l,
        q = 0.062,
        k2 = 1 - Math.exp(-dt * 16),
        M = u.uMira.value;
      M.x += (q * (mx * Math.cos(a) - my * Math.sin(a)) - M.x) * k2;
      M.y += (q * (mx * Math.sin(a) + my * Math.cos(a)) - M.y) * k2;
      M.z = faz;
    },
  };
  return api;
}

// The mark it leaves. A strip of recent positions; `estilo` changes how it is drawn.
export const ESTELAS = [
  ['cinta', 'Cinta'],
  ['pulso', 'Pulso'],
  ['cuadros', 'Cuadros'],
  ['doble', 'Doble surco'],
  ['chispas', 'Chispas'],
  ['onda', 'Onda'],
  ['humo', 'Humo'],
  ['cometa', 'Cometa'],
];
export function crearEstela(escena, uJ) {
  const N = 150,
    g = new THREE.BufferGeometry(),
    p = new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage),
    q = new THREE.BufferAttribute(new Float32Array(N * 2 * 2), 2).setUsage(THREE.DynamicDrawUsage),
    ix = [];
  for (let i = 0; i + 1 < N; i++) {
    ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
  }
  g.setAttribute('position', p);
  g.setAttribute('aQ', q);
  g.setIndex(ix);
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uUno: uJ.uUno,
      uDos: uJ.uDos,
      uEstilo: { value: 0 },
      uX: { value: 0 },
      uT: U.uT,
      uPul: U.uPul,
      uFz: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
        attribute vec2 aQ;
        varying vec2 vQ;
        varying float vX;
        void main() { vQ = aQ; vX = position.x; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
      `,
    fragmentShader: `
      varying vec2 vQ;
      varying float vX;
      uniform vec3 uUno, uDos;
      uniform float uEstilo, uX, uT, uPul, uFz;
      float az(float n) { return fract(sin(n * 127.1) * 43758.5453); }
      void main() {
        float v = vQ.y * 2.0 - 1.0, a = vQ.x, d = 1.0 - a, s = 0.0;
        vec3 c = mix(uDos, uUno, a);
        int e = int(uEstilo + 0.5);
        if (e == 0) { s = smoothstep(1.0, 0.75, abs(v)) * d * 0.8; s += smoothstep(0.16, 0.0, abs(abs(v) - 0.86)) * d; }
        else if (e == 1) {
          float w = 0.25 + 0.7 * abs(sin(vX * 2.4));
          s = smoothstep(w, w - 0.12, abs(v)) * d * (0.8 + 0.6 * uPul);
        }
        else if (e == 2) {
          vec2 k = vec2(vX * 2.4, vQ.y * 2.0);
          vec2 f = abs(fract(k) - 0.5);
          s = step(max(f.x, f.y), 0.36) * step(a, 0.25 + 0.75 * az(floor(k.x) * 7.0 + floor(k.y))) * d * 1.1;
        }
        else if (e == 3) { s = (smoothstep(0.2, 0.05, abs(v - 0.62)) + smoothstep(0.2, 0.05, abs(v + 0.62))) * d * 1.5; }
        else if (e == 4) {
          vec2 k = vec2(vX * 5.0, vQ.y * 5.0);
          vec2 id = floor(k);
          float r = az(id.x * 3.1 + id.y * 17.0);
          vec2 f = fract(k) - 0.5;
          s = smoothstep(0.32 * r, 0.0, length(f)) * step(0.55, r) * step(a, r) * 3.0 * d;
        }
        else if (e == 5) { float w = 0.55 * sin(vX * 5.0) * (0.3 + a); s = smoothstep(0.24, 0.04, abs(v - w)) * d * 1.7; }
        else if (e == 6) {
          float n = sin(vX * 1.9 + v * 2.0) * sin(vX * 0.7 - v) * 0.5 + 0.5;
          s = smoothstep(1.0, 0.1, abs(v)) * d * d * (0.25 + 0.6 * n);
        }
        else { float w = 0.95 * d * d; s = smoothstep(w, w * 0.2, abs(v)) * (0.4 + 1.6 * d * d); }
        gl_FragColor = vec4(c * s * uFz, 1.0);
      }
    `,
  });
  const malla = new THREE.Mesh(g, m);
  malla.frustumCulled = false;
  malla.renderOrder = 3;
  escena.add(malla);
  let h = [];
  return {
    malla,
    estilo(id) {
      m.uniforms.uEstilo.value = Math.max(
        0,
        ESTELAS.findIndex((e) => e[0] === id),
      );
    },
    vaciar() {
      h = [];
      malla.visible = false;
    },
    u: m.uniforms,
    pon(x, y, alto, corta = false) {
      if (h.length && x < h[h.length - 1].x) {
        h = [];
      }
      h.push({ x, y, a: alto, c: corta });
      while (h.length > N) {
        h.shift();
      }
    },
    pintar(x, largo = 7) {
      const n = h.length;
      malla.visible = n > 2;
      if (n < 3) {
        return;
      }
      for (let i = 0; i < N; i++) {
        const e = h[Math.max(0, n - 1 - i)],
          a = Math.min(1, (x - e.x) / largo);
        p.setXYZ(2 * i, e.x, e.y - e.a, -0.05);
        p.setXYZ(2 * i + 1, e.x, e.y + e.a, -0.05);
        q.setXY(2 * i, a, 0);
        q.setXY(2 * i + 1, a, 1);
      }
      p.needsUpdate = q.needsUpdate = true;
    },
  };
}
