// The house in memory: materials, rooms, what is visible from here, the light that reaches things that move, windows and flames.
import * as THREE from 'three';
import {imagen, json, luz, paquete, pixeles} from './carga.js';
import {CAPA} from './imagen.js';
import {U, crearMateria, geometria, materiaSombra} from './materia.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), un = (value) => ({value});
export const LUNA_COLOR = new THREE.Color(0.62, 0.76, 1.0);

export async function cargarCapas(renderer, lado) {
  const capas = await json('capas/capas.json'), n = Math.max(...Object.values(capas).map((q) => q.i)) + 1,
        gl = renderer.getContext(), niti = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const hoja = (srgb) => {
    const t = new THREE.DataArrayTexture(null, lado, lado, n);
    t.format = THREE.RGBAFormat;
    t.type = THREE.UnsignedByteType;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = niti;
    if (srgb) {
      t.colorSpace = THREE.SRGBColorSpace;
    }
    t.source.dataReady = false;
    t.needsUpdate = true;
    renderer.initTexture(t);
    return t;
  };
  const tc = hoja(true), tr = hoja(false), mano = (t) => renderer.properties.get(t).__webglTexture;
  const sube = (t, k, d) => {
    gl.activeTexture(gl.TEXTURE0);
    renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, mano(t));
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, lado, lado, 1, gl.RGBA, gl.UNSIGNED_BYTE, d);
  };
  const r = new Uint8Array(lado * lado * 4), N = lado * lado;
  await Promise.all(Array.from({length: n}, async (_, k) => {
    const id = String(k).padStart(2, '0'), c = await pixeles(`capas/${id}_color.webp`, lado, lado);
    sube(tc, k, new Uint8Array(c.data.buffer));
    const {data} = await pixeles(`capas/${id}_relieve.webp`, lado, lado * 4);
    // the four grey pictures become the four channels
    for (let i = 0; i < N; i++) {
      r[i * 4] = data[i * 4];
      r[i * 4 + 1] = data[(N + i) * 4];
      r[i * 4 + 2] = data[(2 * N + i) * 4];
      r[i * 4 + 3] = data[(3 * N + i) * 4];
    }
    sube(tr, k, r);
  }));
  for (const t of [tc, tr]) {
    renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, mano(t));
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  }
  renderer.resetState();
  U.tColor.value = tc;
  U.tRel.value = tr;
  return capas;
}

const VIDRIO = {
  v: 'out vec3 vP; out vec2 q; void main() { q = uv; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  f: `precision highp float; in vec3 vP; in vec2 q; out vec4 sale; uniform vec3 uLuz, uN; uniform vec2 uTam; uniform float uSuc;
  float h(vec2 p) { vec3 k = fract(vec3(p.xyx) * 0.1031); k += dot(k, k.yzx + 33.33); return fract((k.x + k.y) * k.z); } float r(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  void main() { vec2 p = q * uTam + vP.xz * 0.7; float n = r(p * 3.0) * 0.5 + r(p * 9.0) * 0.3 + r(p * 40.0) * 0.2, b = 1.0 - smoothstep(0.0, 0.16, min(min(q.x, 1.0 - q.x) * uTam.x, min(q.y, 1.0 - q.y) * uTam.y)), chorro = r(vec2(p.x * 22.0, p.y * 0.8)); float s = clamp(0.10 + 0.34 * n * n + 0.45 * b + 0.12 * chorro, 0.0, 0.9) * uSuc; vec3 V = normalize(cameraPosition - vP); float fr = pow(1.0 - abs(dot(V, uN)), 4.0); sale = vec4(uLuz * s * (0.8 + 0.5 * n) + uLuz * fr * 0.15, s * 0.85 + fr * 0.2); }`
};
const LLAMA = {
  v: `in vec3 aPos; in float aAzar, aTam; out vec2 q; out float z; uniform float uT; void main() { q = position.xy; z = aAzar; vec3 c = aPos; vec3 der = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0])); float al = aTam * (1.0 + 0.10 * sin(uT * 9.0 + aAzar * 50.0) + 0.06 * sin(uT * 23.0 + aAzar * 90.0)); vec3 p = c + der * position.x * aTam * 0.9 + vec3(0.0, position.y * al * 1.5 + al * 0.5, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  f: `precision highp float; in vec2 q; in float z; out vec4 sale; uniform float uT; uniform float uFuerza; void main() { float y = q.y * 0.5 + 0.5; float sx = q.x + 0.16 * y * y * sin(uT * 5.0 + z * 40.0 + y * 3.0) + 0.05 * y * sin(uT * 13.0 + z * 70.0); float an = 0.30 * sqrt(clamp(y * 3.2, 0.0, 1.0)) * (1.0 - y * y) * 1.15; float d = abs(sx) / max(an, 1e-3); float c = smoothstep(1.0, 0.35, d) * smoothstep(1.0, 0.75, y) * smoothstep(0.02, 0.10, y); vec3 col = mix(vec3(1.0, 0.36, 0.06), vec3(1.0, 0.78, 0.36), smoothstep(1.0, 0.2, d)) * 1.0; col = mix(vec3(0.12, 0.22, 0.9), col, smoothstep(0.05, 0.3, y)); float halo = exp(-dot(q * vec2(1.0, 0.75), q * vec2(1.0, 0.75)) * 6.0) * 0.05; sale = vec4((col * c * 5.5 + vec3(1.0, 0.5, 0.16) * halo) * uFuerza, 1.0); }`
};
const CIELO = {
  v: 'out vec3 d; void main() { d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
  f: `precision highp float; in vec3 d; out vec4 sale; uniform vec3 uLunaDir; uniform float uRayo, uT, uBrilla, uAlba;
  float h(vec2 p) { vec3 k = fract(vec3(p.xyx) * 0.1031); k += dot(k, k.yzx + 33.33); return fract((k.x + k.y) * k.z); } float r(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  void main() { vec3 v = normalize(d); float m = max(dot(v, -uLunaDir), 0.0); vec2 p = v.xz / (abs(v.y) + 0.25) * 2.2 + uT * 0.006; float n = r(p) * 0.5 + r(p * 2.1) * 0.3 + r(p * 4.3) * 0.2; float nube = smoothstep(0.40, 0.75, n); vec3 c = mix(vec3(0.018, 0.026, 0.045), vec3(0.055, 0.075, 0.115), smoothstep(-0.1, 0.5, v.y)); c = mix(c, vec3(0.10, 0.125, 0.165) * (0.4 + 2.6 * pow(m, 4.0)), nube * 0.8); c += vec3(0.62, 0.76, 1.0) * (pow(m, 22.0) * 0.32 + smoothstep(0.99925, 0.99955, m) * 5.0 * (1.0 - nube * 0.75)); c += vec3(0.7, 0.8, 1.0) * uRayo * (0.35 + 0.9 * nube); c = mix(vec3(0.03, 0.04, 0.055) * (1.0 + 4.0 * uRayo), c, smoothstep(-0.03, 0.10, v.y)); vec3 dia = mix(vec3(1.5, 0.92, 0.55), vec3(0.42, 0.56, 0.80), smoothstep(-0.02, 0.55, v.y)); dia = mix(dia, vec3(1.35, 1.05, 0.85), nube * 0.55); c = mix(c, dia, uAlba); sale = vec4(c * uBrilla, 1.0); }`
};

export async function crearMundo(renderer, imagenes) {
  const scene = new THREE.Scene();
  scene.matrixAutoUpdate = false;
  const casa = await json('cuartos/casa.json'), cuartos = {},
        e = {visibles: new Set(), actual: null, luz: 0, rayo: 0, potencia: {}, lunaClave: ''};
  U.uLunaDir.value.set(...casa.LUNA).normalize();
  const uVid = {uLuz: un(v3()), uSuc: un(1)}, uLlama = {uT: U.uT, uFuerza: un(1)},
        uCielo = {uLunaDir: U.uLunaDir, uRayo: U.uRayo, uT: U.uT, uBrilla: un(1), uAlba: un(0)};
  const cielo = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: CIELO.v,
    fragmentShader: CIELO.f,
    uniforms: uCielo,
    side: THREE.BackSide,
    depthWrite: false
  }));
  cielo.frustumCulled = false;
  cielo.renderOrder = -10;
  scene.add(cielo);
  async function luces() {
    [U.tL0.value, U.tL1.value, U.tL2.value] = await Promise.all([0, 1, 2].map((k) => luz(`cuartos/luz${k}.webp`)));
    const d = await Promise.all(['dir0', 'dir1', 'dir2', 'ao'].map((n) => imagen(`cuartos/${n}.webp`, {color: false})));
    for (const t of d) {
      t.generateMipmaps = false;
      t.minFilter = THREE.LinearFilter;
      t.anisotropy = 1;
    }
    [U.tD0.value, U.tD1.value, U.tD2.value, U.tAO.value] = d;
  }

  function marcar(m, capa, sombra = true) {
    m.layers.set(capa);
    if (sombra) {
      m.userData.sombra = m.material.userData.sombra ??= materiaSombra(m.material, m.material.defines.PLANO ? 0.14 : 0);
    }
    return m;
  }
  // a room is one big mesh: cut in pieces of a few thousand triangles, each with its own box, what is behind the camera (or
  // outside the cone of the flash) is never sent to the graphics card. The pieces share the points, only the indices are split
  function trozar(m, tope = 9000) {
    const g = m.geometry, ix = g.index.array, P = g.attributes.position, n = ix.length / 3, O = m.material.uniforms.uCajaO.value,
          T = m.material.uniforms.uCajaT.value, c = [new Float32Array(n), new Float32Array(n), new Float32Array(n)],
          t = [T.x, T.y, T.z], o = [O.x, O.y, O.z], leer = [(i) => P.getX(i), (i) => P.getY(i), (i) => P.getZ(i)], hojas = [];
    for (let e = 0; e < 3; e++) {
      for (let k = 0; k < n; k++) {
        c[e][k] = (leer[e](ix[k * 3]) + leer[e](ix[k * 3 + 1]) + leer[e](ix[k * 3 + 2])) / 3 * t[e] + o[e];
      }
    }
    const parte = (lista) => {
      if (lista.length <= tope) {
        hojas.push(lista);
        return;
      }
      let eje = 0, largo = -1, medio = 0;
      for (let e = 0; e < 3; e++) {
        let a = 1e9, b = -1e9, suma = 0;
        for (const k of lista) {
          const v = c[e][k];
          a = Math.min(a, v);
          b = Math.max(b, v);
          suma += v;
        }
        if (b - a > largo) {
          largo = b - a;
          eje = e;
          medio = suma / lista.length;
        }
      }
      const de = c[eje], menos = lista.filter((k) => de[k] < medio);
      if (menos.length === 0 || menos.length === lista.length) {  // everything in one point: no way to cut it
        hojas.push(lista);
        return;
      }
      parte(menos);
      parte(lista.filter((k) => de[k] >= medio));
    };
    parte(Uint32Array.from({length: n}, (_, k) => k));
    return hojas.map((lista) => {
      const h = new THREE.BufferGeometry(), I = new ix.constructor(lista.length * 3), caja = new THREE.Box3(), p = v3();
      lista.forEach((k, j) => {  // the order the packer chose is kept: it is kind to the vertex cache
        for (let e = 0; e < 3; e++) {
          const i = ix[k * 3 + e];
          I[j * 3 + e] = i;
          caja.expandByPoint(p.set(P.getX(i) * t[0] + o[0], P.getY(i) * t[1] + o[1], P.getZ(i) * t[2] + o[2]));
        }
      });
      for (const [k, v] of Object.entries(g.attributes)) {
        h.setAttribute(k, v);
      }
      h.setIndex(new THREE.BufferAttribute(I, 1));
      h.boundingBox = caja;
      h.boundingSphere = caja.getBoundingSphere(new THREE.Sphere());
      return new THREE.Mesh(h, m.material);
    });
  }
  async function cuarto(id) {
    const {ficha, d} = await paquete(`cuartos/${id}.bin`), R = casa.CUARTOS[id], [x0, z0, x1, z1] = R.r,
                  grupo = new THREE.Group();
    grupo.name = id;
    grupo.visible = false;
    const propios = () => ({
      uCapas: q.uCapas,
      tCubo: q.tCubo,
      uCuboP: un(v3((x0 + x1) / 2, R.y + Math.min(1.7, R.h * 0.5), (z0 + z1) / 2)),
      uCuboA: un(v3(x0, R.y, z0)),
      uCuboB: un(v3(x1, R.y + R.h, z1)),
      uCuboK: q.uCuboK
    });
    const q = {
      id,
      ficha,
      R,
      grupo,
      uCapas: un(v3(1, 1, 0)),
      tCubo: un(null),
      uCuboK: un(v3(0, 0, 0)),
      caja: new THREE.Box3(v3(x0 - 0.3, R.y - 0.1, z0 - 0.3), v3(x1 + 0.3, R.y + (R.hueco?.[4] ?? R.h) + 0.1, z1 + 0.3)),
      sondas: d.sondas,
      caja0: null,
      luna: casa.VENTANAS.some((w) => w.c === id && (w.lado === 's' || w.lado === 'o')) || ficha.tragaluz.length > 0,
      elec: 1,
      azar: Math.random() * 50
    };
    const mS = crearMateria('SOLIDO', propios());
    mS.uniforms.uCajaO.value.set(...ficha.caja[0]);
    mS.uniforms.uCajaT.value.set(...ficha.caja[1]);
    const solido = new THREE.Mesh(geometria(d, 's_', 'SOLIDO'), mS),
          plano = new THREE.Mesh(geometria(d, 'p_', 'PLANO'), crearMateria('PLANO', propios()));
    plano.geometry.boundingBox = q.caja.clone();
    plano.geometry.boundingSphere = q.caja.getBoundingSphere(new THREE.Sphere());
    for (const m of [...trozar(solido), plano]) {
      marcar(m, CAPA.FIJO);
      m.matrixAutoUpdate = false;
      grupo.add(m);
    }
    if (d.o_pos) {
      const mO = crearMateria(
          'MOVIL', {...propios(), uSH: un(Array.from({length: 12}, () => v3())), uExtra: un(new THREE.Vector4(0, 0, 0, 0))},
          {OCULTO: 1});
      mO.uniforms.uCajaO.value.set(...ficha.cajaO[0]);
      mO.uniforms.uCajaT.value.set(...ficha.cajaO[1]);
      mO.polygonOffset = true;
      mO.polygonOffsetFactor = -2;
      mO.polygonOffsetUnits = -4;
      const o = new THREE.Mesh(geometria(d, 'o_', 'MOVIL'), mO);
      marcar(o, CAPA.OCULTO, false);
      o.frustumCulled = false;
      o.matrixAutoUpdate = false;
      q.oculto = o;
      grupo.add(o);
    }
    // beams outside the edges of the room: walls have no thickness, and the moon would come in through their corners
    {
      const G = 0.28, X = [x0, x1], Y = [R.y, R.y + R.h], Z = [z0, z1], gs = [], viga = (a, b) => {
        const g = new THREE.BoxGeometry(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
        gs.push(g);
      }, lado = (v, k) => (k ? [v, v + G] : [v - G, v]);
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 2; j++) {
          const [ya, yb] = lado(Y[i], i), [za, zb] = lado(Z[j], j), [xa, xb] = lado(X[i], i), [yc, yd] = lado(Y[j], j);
          viga([x0 - G, ya, za], [x1 + G, yb, zb]);
          viga([xa, yc, z0 - G], [xb, yd, z1 + G]);
          viga([xa, Y[0] - G, za], [xb, Y[1] + G, zb]);
        }
      }
      for (const g of gs) {
        const m = new THREE.Mesh(g, crearMateria('MOVIL'));
        marcar(m, CAPA.SOMBRA);
        m.matrixAutoUpdate = false;
        grupo.add(m);
      }
    }
    for (const w of ficha.vidrios) {
      const g = new THREE.BufferGeometry(), O = v3(...w.o), A = v3(...w.U), B = v3(...w.V);
      g.setAttribute(
          'position',
          new THREE.Float32BufferAttribute(
              [O, O.clone().add(A), O.clone().add(A).add(B), O.clone().add(B)].flatMap((p) => p.toArray()), 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: VIDRIO.v,
        fragmentShader: VIDRIO.f,
        uniforms: {...uVid, uN: un(v3(...w.n)), uTam: un(new THREE.Vector2(A.length(), B.length()))},
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      }));
      m.layers.set(CAPA.FIJO);
      m.renderOrder = 5;
      m.userData.vidrio = true;
      grupo.add(m);
    }
    const fl = ficha.luces.filter((l) => l.flama);
    if (fl.length) {
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute('aPos', new THREE.InstancedBufferAttribute(new Float32Array(fl.flatMap((l) => l.flama)), 3));
      g.setAttribute('aAzar', new THREE.InstancedBufferAttribute(new Float32Array(fl.map(() => Math.random())), 1));
      g.setAttribute('aTam', new THREE.InstancedBufferAttribute(new Float32Array(fl.map((l) => l.tam ?? 0.03)), 1));
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: LLAMA.v,
        fragmentShader: LLAMA.f,
        uniforms: {uT: U.uT, uFuerza: un(1)},
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      }));
      m.frustumCulled = false;
      m.renderOrder = 8;
      m.layers.set(CAPA.FIJO);
      q.flamas = m;
      grupo.add(m);
    }
    scene.add(grupo);
    cuartos[id] = q;
    return q;
  }
  async function exterior() {
    const {ficha, d} = await paquete('cuartos/exterior.bin'),
                  m = crearMateria(
                      'MOVIL', {uSH: un(Array.from({length: 12}, (_, k) => (k === 0 ? v3(0.05, 0.065, 0.10) : v3())))});
    m.uniforms.uCajaO.value.set(...ficha.caja[0]);
    m.uniforms.uCajaT.value.set(...ficha.caja[1]);
    const o = marcar(new THREE.Mesh(geometria(d, 's_', 'MOVIL'), m), CAPA.FUERA);
    o.frustumCulled = false;
    scene.add(o);
    cuartos.exterior = {malla: o};
  }

  const caminables = Object.keys(casa.CUARTOS).filter((id) => !casa.CUARTOS[id].escena);
  // room that holds a point; doorways belong to the nearest one
  function donde(p, antes = null) {
    const dentro = (id, m) => {
      const {r, y, h, hueco: H} = casa.CUARTOS[id];
      if (H && p.x > H[0] - m && p.x < H[2] + m && p.z > H[1] - m && p.z < H[3] + m && p.y > y - 0.6 && p.y < y + H[4]) {
        return true;
      }
      return p.x > r[0] - m && p.x < r[2] + m && p.z > r[1] - m && p.z < r[3] + m && p.y > y - 0.6 && p.y < y + h;
    };
    if (antes && dentro(antes, 0.02)) {
      return antes;
    }
    for (const id of caminables) {
      if (dentro(id, 0)) {
        return id;
      }
    }
    if (antes && dentro(antes, 0.32)) {
      return antes;
    }
    for (const id of caminables) {
      if (dentro(id, 0.32)) {
        return id;
      }
    }
    return antes;
  }
  // light for something that moves: the eight probes around it, for each of the three layers
  const tmpSH = new Float32Array(36);
  function sonda(id, p, destino) {
    const q = cuartos[id];
    if (!q?.sondas) {
      return;
    }
    const {nx, nz, altos} = q.ficha.sondas, [x0, z0, x1, z1] = q.R.r,
                   gx = Math.min(nx - 1.001, Math.max(0, (p.x - x0) / (x1 - x0) * nx - 0.5)),
                   gz = Math.min(nz - 1.001, Math.max(0, (p.z - z0) / (z1 - z0) * nz - 0.5));
    let k = 0;
    while (k < altos.length - 2 && p.y > altos[k + 1]) {
      k++;
    }
    const fy = Math.min(1, Math.max(0, (p.y - altos[k]) / (altos[k + 1] - altos[k]))), ix = Math.floor(gx), iz = Math.floor(gz),
          fx = gx - ix, fz = gz - iz;
    tmpSH.fill(0);
    for (let c = 0; c < 8; c++) {
      const a = c & 1, b = (c >> 1) & 1, d = c >> 2, w = (a ? fx : 1 - fx) * (b ? fz : 1 - fz) * (d ? fy : 1 - fy);
      if (w < 1e-4) {
        continue;
      }
      const o = (((k + d) * nz + iz + b) * nx + ix + a) * 36;
      for (let i = 0; i < 36; i++) {
        tmpSH[i] += q.sondas[o + i] * w;
      }
    }
    for (let i = 0; i < 12; i++) {
      destino[i].set(tmpSH[i * 3], tmpSH[i * 3 + 1], tmpSH[i * 3 + 2]);
    }
  }
  const union = new THREE.Box3();
  function mostrar(lista) {
    const clave = [...lista].sort().join();
    if (clave === e.lunaClave) {
      return;
    }
    e.lunaClave = clave;
    e.visibles = new Set(lista);
    let luna = false;
    union.makeEmpty();
    for (const [id, q] of Object.entries(cuartos)) {
      if (!q.grupo) {
        continue;
      }
      q.grupo.visible = e.visibles.has(id);
      if (q.grupo.visible && q.luna) {
        luna = true;
        union.union(q.caja);
      }
    }
    e.luna = luna;
    if (cuartos.exterior) {
      cuartos.exterior.malla.visible = [...lista].some((id) => cuartos[id]?.ficha.vidrios.length || cuartos[id]?.luna);
    }
    cielo.visible = cuartos.exterior?.malla.visible ?? true;
    if (luna) {
      imagenes.encuadrarLuna(union);
    }
  }
  // gains of the three layers of light, once per picture
  const ruido = (t) => 0.5 + 0.5 * Math.sin(t) * Math.sin(t * 1.7 + 1.3) * Math.sin(t * 0.61 + 4);
  const NOCHE = U.uNoche.value.clone(), ALBA = new THREE.Color(1.0, 0.80, 0.58);
  // What is left of each light when the house is dark. The flash has to be the only thing that really shows a room: with the moon, the candles and the
  // general light at full, everything could be seen without it. Lightning is not here on purpose, it lights as much as it did
  const OSCURO = {luna: 0.30, fuego: 0.50, elec: 0.55, noche: 0.18, ayuda: 0.68, reflejo: 0.30}, AYUDA = U.uAyuda.value.clone();
  // `alba`: 0 night, 1 the sun is out (only the endings). `oscuro`: 0 every light at its best, 1 the house as it is played
  function alumbrar(t, {rayo = 0, luna = 1, alba = 0, oscuro = 0} = {}) {
    const s = oscuro * (1 - alba), queda = (k) => 1 + (OSCURO[k] - 1) * s;
    luna *= queda('luna');
    U.uAyuda.value.copy(AYUDA).multiplyScalar(queda('ayuda'));
    U.uReflejo.value = queda('reflejo');
    e.queda = [queda('luna'), queda('fuego'), queda('elec')];
    U.uT.value = t;
    U.uRayo.value = rayo;
    uCielo.uAlba.value = alba;
    U.uNoche.value.set(NOCHE.x + 0.20 * alba, NOCHE.y + 0.17 * alba, NOCHE.z + 0.125 * alba).multiplyScalar(queda('noche'));
    U.uLunaCol.value
        .set(
            THREE.MathUtils.lerp(LUNA_COLOR.r, ALBA.r, alba), THREE.MathUtils.lerp(LUNA_COLOR.g, ALBA.g, alba),
            THREE.MathUtils.lerp(LUNA_COLOR.b, ALBA.b, alba))
        .multiplyScalar(e.luna ? 3.0 * luna + rayo * 22 : 0);
    uVid.uLuz.value.set(0.11, 0.145, 0.20).multiplyScalar(luna + rayo * 7);
    for (const id of e.visibles) {
      const q = cuartos[id];
      if (!q) {
        continue;
      }
      const f = 0.86 + 0.20 * ruido(t * 6.1 + q.azar) + 0.10 * ruido(t * 15.7 + q.azar * 2);
      q.uCapas.value.set(luna + rayo * 7, f * (q.fuego ?? 1) * queda('fuego'), q.elec * e.luz * queda('elec') * (q.parpadeo ? q.parpadeo(t) : 1));
      if (q.flamas) {
        q.flamas.material.uniforms.uFuerza.value = q.fuego ?? 1;
        q.flamas.visible = (q.fuego ?? 1) > 0.02;
      }
    }
  }
  // what the varnish reflects: one small picture around each room, taken by the game itself
  const camaras = {};
  function reflejos(ids, lado = 128) {
    const antes = [...e.visibles];
    for (const id of ids) {
      const q = cuartos[id];
      if (!q?.grupo) {
        continue;
      }
      mostrar([id]);
      alumbrar(3, {});
      imagenes.sombraLuna(scene, e.luna);
      q.uCuboK.value.x = 0;
      camaras[id] ??= new THREE.CubeCamera(
          0.05, 60,
          new THREE.WebGLCubeRenderTarget(
              lado, {type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter}));
      const c = camaras[id];
      c.layers.set(CAPA.FIJO);
      c.children.forEach((k) => {
        k.layers.set(CAPA.FIJO);
        k.layers.enable(CAPA.FUERA);
      });
      c.position.set((q.R.r[0] + q.R.r[2]) / 2, q.R.y + Math.min(1.7, q.R.h * 0.5), (q.R.r[1] + q.R.r[3]) / 2);
      if (id === 'vestibulo') {
        c.position.set(0, 1.7, 3.5);
      }
      c.update(renderer, scene);
      q.tCubo.value = c.renderTarget.texture;
      q.uCuboK.value.x = 1;
      for (const m of q.grupo.children) {
        if (m.material.uniforms.uCuboP) {
          m.material.uniforms.uCuboP.value.copy(c.position);
        }
      }
    }
    e.lunaClave = '';
    mostrar(antes);
  }
  return {
    scene,
    casa,
    cuartos,
    estado: e,
    luces,
    cuarto,
    exterior,
    donde,
    sonda,
    mostrar,
    alumbrar,
    reflejos,
    marcar,
    uVid,
    uCielo,
    cielo
  };
}
