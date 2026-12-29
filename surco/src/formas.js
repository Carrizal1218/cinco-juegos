// Our own models, made of numbers: boxes that change size without stretching their edges, spikes, saws, speakers, notes.
// `filo` marks the parts that glow: 1 on the edges, 0 on the body.
import * as THREE from 'three';

export class Malla {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.f = [];
    this.i = [];
  }
  v(x, y, z, nx, ny, nz, u = 0, w = 0, f = 0) {
    this.p.push(x, y, z);
    this.n.push(nx, ny, nz);
    this.u.push(u, w);
    this.f.push(f);
    return this.p.length / 3 - 1;
  }
  tri(a, b, c) {
    this.i.push(a, b, c);
  }
  // flat quad with its own normal, corners counterclockwise
  cara(a, b, c, d, f = 0) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    let l = Math.hypot(...n);
    if (l < 1e-9) {
      const e3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      n = [e1[1] * e3[2] - e1[2] * e3[1], e1[2] * e3[0] - e1[0] * e3[2], e1[0] * e3[1] - e1[1] * e3[0]];
      l = Math.hypot(...n) || 1;
    }
    n = n.map((q) => q / l);
    const F = Array.isArray(f) ? f : [f, f, f, f],
      k = [a, b, c, d].map((q, j) => this.v(...q, ...n, j === 1 || j === 2 ? 1 : 0, j > 1 ? 1 : 0, F[j]));
    this.tri(k[0], k[1], k[2]);
    this.tri(k[0], k[2], k[3]);
  }
  // ring by ring: `anillos` is a list of lists of points, joined with smooth or flat faces
  piel(anillos, { cierra = true, f = 0 } = {}) {
    for (let j = 0; j + 1 < anillos.length; j++) {
      const a = anillos[j],
        b = anillos[j + 1],
        n = a.length;
      for (let i = 0; i < (cierra ? n : n - 1); i++) {
        const k = (i + 1) % n;
        this.cara(a[i], a[k], b[k], b[i], typeof f === 'function' ? f(j, i) : f);
      }
    }
  }
  suma(g, { f = 0, m = null } = {}) {
    const q = m ? g.clone().applyMatrix4(m) : g,
      p = q.attributes.position,
      n = q.attributes.normal,
      u = q.attributes.uv,
      o = this.p.length / 3;
    for (let i = 0; i < p.count; i++) {
      this.v(
        p.getX(i),
        p.getY(i),
        p.getZ(i),
        n.getX(i),
        n.getY(i),
        n.getZ(i),
        u ? u.getX(i) : 0,
        u ? u.getY(i) : 0,
        typeof f === 'function' ? f(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)) : f,
      );
    }
    const ix = q.index;
    if (ix) {
      for (let i = 0; i < ix.count; i++) {
        this.i.push(o + ix.getX(i));
      }
    } else {
      for (let i = 0; i < p.count; i++) {
        this.i.push(o + i);
      }
    }
    return this;
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('filo', new THREE.Float32BufferAttribute(this.f, 1));
    g.setIndex(this.i);
    return g;
  }
}
export const mueve = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s),
  );

// box whose bevel keeps its size at any scale: `position` holds the rounded corner, `lado` which corner it belongs to
export function cajaBisel(seg = 3) {
  const m = new Malla(),
    lados = [],
    ang = [],
    sg = [];
  for (let i = 0; i <= seg; i++) {
    ang.push((-Math.PI / 4) * (1 - i / seg));
    sg.push(-1);
  }
  for (let i = 0; i <= seg; i++) {
    ang.push(((Math.PI / 4) * i) / seg);
    sg.push(1);
  }
  const N = ang.length;
  const ejes = [
    [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
    [
      [-1, 0, 0],
      [0, 1, 0],
      [0, 0, -1],
    ],
    [
      [0, 0, -1],
      [0, 1, 0],
      [1, 0, 0],
    ],
    [
      [0, 0, 1],
      [0, 1, 0],
      [-1, 0, 0],
    ],
    [
      [1, 0, 0],
      [0, 0, -1],
      [0, 1, 0],
    ],
    [
      [1, 0, 0],
      [0, 0, 1],
      [0, -1, 0],
    ],
  ];
  for (const [a, b, c] of ejes) {
    const k = [];
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const x = Math.tan(ang[i]),
          y = Math.tan(ang[j]),
          l = Math.hypot(x, y, 1),
          o = [0, 1, 2].map((q) => (a[q] * x + b[q] * y + c[q]) / l),
          s = [0, 1, 2].map((q) => a[q] * sg[i] + b[q] * sg[j] + c[q]);
        const borde = Math.max(Math.abs(ang[i]), Math.abs(ang[j])) / (Math.PI / 4);
        k.push(m.v(...o, ...o, 0, 0, borde));
        lados.push(...s);
      }
    }
    for (let j = 0; j + 1 < N; j++) {
      for (let i = 0; i + 1 < N; i++) {
        const q = j * N + i;
        m.tri(k[q], k[q + 1], k[q + N + 1]);
        m.tri(k[q], k[q + N + 1], k[q + N]);
      }
    }
  }
  const g = m.geo();
  g.setAttribute('lado', new THREE.Float32BufferAttribute(lados, 3));
  return g;
}

// spike: a body of dark glass whose four edges are cut flat; those cuts are what glows
export function pua(alto = 1) {
  const m = new Malla(),
    perfil = [
      [0, 0.485],
      [0.05, 0.485],
      [0.09, 0.43],
      [0.3, 0.315],
      [0.55, 0.195],
      [0.8, 0.088],
      [0.97, 0.02],
      [1, 0.004],
    ],
    an = perfil.map(([y, r]) => {
      const c = Math.min(r * 0.72, 0.05 + 0.012 * (1 - y)),
        z = r * 0.98;
      return [
        [-r + c, y * alto, z],
        [r - c, y * alto, z],
        [r, y * alto, z - c],
        [r, y * alto, -z + c],
        [r - c, y * alto, -z],
        [-r + c, y * alto, -z],
        [-r, y * alto, -z + c],
        [-r, y * alto, z - c],
      ];
    });
  m.piel(an, { f: (j, i) => (j === 0 ? 0 : i % 2 || j === 1 ? 1 : 0) });
  return m.geo();
}
export const DIENTES = 14;
export function sierra(dientes) {
  const s = new THREE.Shape();
  for (let i = 0; i < dientes; i++) {
    const a = (i / dientes) * 2 * Math.PI,
      b = ((i + 0.62) / dientes) * 2 * Math.PI,
      c = ((i + 0.72) / dientes) * 2 * Math.PI,
      p = [
        [0.8, a],
        [1, b],
        [0.95, c],
      ];
    p.forEach(([r, q], k) => {
      const x = Math.cos(q) * r,
        y = Math.sin(q) * r;
      if (i === 0 && k === 0) {
        s.moveTo(x, y);
      } else {
        s.lineTo(x, y);
      }
    });
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.016,
    bevelSegments: 1,
    curveSegments: 6,
  });
  g.translate(0, 0, -0.06);
  g.computeVertexNormals();
  const m = new Malla();
  m.suma(g, { f: (x, y, z, nx, ny, nz) => (Math.abs(nz) < 0.9 ? 1 : 0) });
  const cubo = new THREE.LatheGeometry(
    [
      [0, 0.17],
      [0.04, 0.17],
      [0.055, 0.155],
      [0.06, 0.11],
      [0.085, 0.105],
      [0.09, 0],
    ]
      .map(([r, y]) => new THREE.Vector2(r, y))
      .reverse(),
    24,
  );
  m.suma(cubo, { f: 0, m: mueve(0, 0, 0, Math.PI / 2) });
  m.suma(cubo, { f: 0, m: mueve(0, 0, 0, -Math.PI / 2) });
  return m.geo();
}
// a loudspeaker lying on its back: basket, rubber, cone and dust cap
export function altavoz() {
  const m = new Malla(),
    gira = (p, n = 40) =>
      new THREE.LatheGeometry(
        p.map(([r, y]) => new THREE.Vector2(r, y)),
        n,
      );
  m.suma(
    gira([
      [0.46, 0],
      [0.47, 0.13],
      [0.45, 0.17],
      [0.405, 0.18],
      [0.395, 0.15],
    ]),
    { f: 0 },
  );
  m.suma(
    gira([
      [0.395, 0.15],
      [0.375, 0.205],
      [0.34, 0.215],
      [0.31, 0.16],
    ]),
    { f: (x, y) => (y > 0.18 ? 1 : 0.3) },
  );
  m.suma(
    gira([
      [0.31, 0.16],
      [0.13, 0.07],
      [0.12, 0.075],
    ]),
    { f: 0.12 },
  );
  m.suma(
    gira([
      [0.13, 0.075],
      [0.105, 0.135],
      [0.055, 0.165],
      [0, 0.172],
    ]),
    { f: 0.6 },
  );
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 2 * Math.PI;
    m.suma(
      gira(
        [
          [0.022, 0],
          [0.022, 0.012],
          [0, 0.014],
        ],
        8,
      ),
      { f: 0, m: mueve(Math.cos(a) * 0.428, 0.176, Math.sin(a) * 0.428) },
    );
  }
  return m.geo();
}
export function orbe() {
  const m = new Malla();
  m.suma(new THREE.IcosahedronGeometry(0.3, 4), { f: 1 });
  m.suma(new THREE.TorusGeometry(0.47, 0.036, 8, 56), { f: 0.35 });
  return m.geo();
}
export function aro() {
  const m = new Malla();
  m.suma(new THREE.TorusGeometry(1, 0.03, 6, 64), { f: 1 });
  return m.geo();
}
// eighth note, thick as a medal
export function notaOro() {
  const s = new THREE.Shape();
  s.moveTo(0.02, -0.22);
  s.lineTo(0.02, 0.42);
  s.lineTo(0.09, 0.42);
  s.bezierCurveTo(0.12, 0.3, 0.34, 0.26, 0.3, -0.02);
  s.bezierCurveTo(0.28, 0.1, 0.16, 0.14, 0.09, 0.16);
  s.lineTo(0.09, -0.27);
  s.bezierCurveTo(0.09, -0.46, -0.3, -0.52, -0.3, -0.3);
  s.bezierCurveTo(-0.3, -0.13, -0.08, -0.1, 0.02, -0.22);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 3,
    curveSegments: 12,
  });
  g.translate(0, 0.03, -0.045);
  const m = new Malla();
  m.suma(g, { f: (x, y, z, nx, ny, nz) => (Math.abs(nz) < 0.85 ? 0.8 : 0.15) });
  return m.geo();
}
// gate between two ways of moving: an oval frame made of plates, like the ring of an old lens
export function portal() {
  const m = new Malla(),
    N = 28,
    S = [
      [-0.13, -0.16],
      [0.13, -0.16],
      [0.19, -0.09],
      [0.19, 0.09],
      [0.13, 0.16],
      [-0.13, 0.16],
      [-0.16, 0.05],
      [-0.16, -0.05],
    ];
  const an = [];
  for (let k = 0; k <= N * 3; k++) {
    const a = (k / (N * 3)) * 2 * Math.PI,
      c = Math.cos(a),
      s = Math.sin(a),
      pl = k % 3 === 0 ? 0.9 : 1;
    an.push(S.map(([r, x]) => [x * 1.5 * pl, s * (2.5 + r * pl), c * (1.25 + r * pl)]));
  }
  m.piel(an, { f: (j, i) => (i === 6 ? 1 : j % 3 === 2 && i === 2 ? 0.6 : 0) });
  return m.geo();
}
