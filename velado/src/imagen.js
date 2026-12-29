// The picture: shadow maps, the scene in high range, dust in the air, glow, what stays on the retina after a flash, film grain,
// and the prints the camera gives back.
import * as THREE from 'three';
import {SOMBRAS, U, PROFUNDIDAD} from './materia.js';
import {tallas} from './tallas.js';

export const CAPA = {
  FIJO: 0,
  MOVIL: 1,
  OCULTO: 2,
  NORA: 3,
  FUERA: 4,
  SOLO_OJO: 5,
  SOMBRA: 6
};
const un = (value) => ({value}), v2 = (x = 0, y = 0) => new THREE.Vector2(x, y),
      v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const
    VER =
        'out vec2 uv; void main() { uv = vec2(position.x, position.y) * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    CAB = 'precision highp float; precision highp sampler2D; in vec2 uv; out vec4 sale;';
// three.js already owns the name `uv`
const sinUv = (s) => s.replace(/\buv\b/g, 'vU'), paso = (frag, uniforms, extra = {}) => new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  vertexShader: sinUv(VER),
  fragmentShader: sinUv(`${CAB}\n${frag}`),
  uniforms,
  depthTest: false,
  depthWrite: false,
  ...extra
});

const AIRE = `${SOMBRAS}
uniform sampler2D tZ; uniform mat4 uInv; uniform vec3 uOjo, uHumo; uniform vec4 uVela[4]; uniform vec3 uVelaC[4]; uniform float uT; uniform int uPasos;
float bruma(vec3 p) { p += vec3(uT * 0.03, -uT * 0.012, uT * 0.02); vec3 q = p * 1.35; float n = sin(q.x + sin(q.y * 1.3 + q.z)) * sin(q.y * 1.1 + sin(q.z * 1.2)) * sin(q.z + sin(q.x * 0.9)); q = p * 3.3; n += 0.5 * sin(q.x + sin(q.z)) * sin(q.y + sin(q.x)) * sin(q.z + sin(q.y)); return 0.72 + 0.42 * n; }
void main() {
  float z = texture(tZ, uv).r; vec4 q = uInv * vec4(uv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0); vec3 fin = q.xyz / q.w, d = fin - uOjo; float l = min(length(d), 17.0); d = normalize(d); float n = float(uPasos), h = l / n, j; { ivec2 g = ivec2(gl_FragCoord.xy) & 3; int b[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5); j = (float(b[g.y * 4 + g.x]) + 0.5) / 16.0; } vec3 s = vec3(0.0);
  float ml = max(dot(d, uLunaDir), 0.0), fase = 0.42 + 0.9 * pow(1.0 - abs(dot(d, uLunaDir)), 1.5) + 0.5 * pow(max(-dot(d, uLunaDir), 0.0), 6.0); bool luna = uLunaCol.b > 0.0, flash = uFlashCol.r > 0.0005;
  for (int i = 0; i < uPasos; i++) {
    float lejos = h * (float(i) + j); vec3 p = uOjo + d * lejos; float b = bruma(p) * uHumo.x;
    float claro = smoothstep(0.4, 3.2, lejos); // a moonbeam that crosses the lens itself only fogs the picture
    if (luna) { vec4 c = uLunaM * vec4(p, 1.0); vec3 k = c.xyz * 0.5 + 0.5; if (k.x > 0.0 && k.x < 1.0 && k.y > 0.0 && k.y < 1.0) { s += uLunaCol * (0.0165 * b * claro * fase * h * min(compara(tLunaE, k.xy, k.z - 0.0005), compara(tLunaD, k.xy, k.z - 0.001))); } }
    if (flash) { vec3 r = p - uFlashPos; float d2 = dot(r, r), c = conoFlash(-r / sqrt(d2)); if (c > 0.0) { vec4 g = uFlashM * vec4(p, 1.0); vec3 k = g.xyz / g.w * 0.5 + 0.5; s += uFlashCol * (0.0026 * b * c * h / (d2 + 1.6) * compara(tFlash, k.xy, k.z - 0.0002)); } }
  }
  // halo of each flame: light crossed by the view, worked out exactly
  for (int i = 0; i < 4; i++) { if (uVela[i].w > 0.0) { vec3 r = uVela[i].xyz - uOjo; float t = clamp(dot(r, d), 0.0, l), m = length(r - d * t) + 0.05, a = atan((l - dot(r, d)) / m) - atan(-dot(r, d) / m); s += uVelaC[i] * (0.0042 * a / m) * smoothstep(uVela[i].w, 0.0, m); } }
  sale = vec4(s, min(length(fin - uOjo), 60.0));
}`;
// the grain of the air repeats every 4x4 points: averaging exactly those sixteen removes it. Far things do not bleed on near ones
const LIMPIA =
    `uniform sampler2D t; void main() { ivec2 g = ivec2(gl_FragCoord.xy), m = textureSize(t, 0) - 1; float l = texelFetch(t, g, 0).a, w = 0.0; vec3 c = vec3(0.0);
  for (int y = -2; y < 2; y++) { for (int x = -2; x < 2; x++) { vec4 q = texelFetch(t, clamp(g + ivec2(x, y), ivec2(0), m), 0); float k = 1.0 / (0.02 + pow(abs(q.a - l) / (0.25 + 0.12 * l), 2.0)); c += q.rgb * k; w += k; } } sale = vec4(c / w, l); }`;
const BAJA =
    `uniform sampler2D t; uniform vec2 px; uniform float corte; vec3 q(vec2 o) { return min(texture(t, uv + o * px).rgb, vec3(24.0)); }
void main() { vec3 c = q(vec2(0)) * 0.25 + (q(vec2(-1, -1)) + q(vec2(1, -1)) + q(vec2(-1, 1)) + q(vec2(1, 1))) * 0.125 + (q(vec2(-2, 0)) + q(vec2(2, 0)) + q(vec2(0, -2)) + q(vec2(0, 2))) * 0.0625; if (corte > 0.0) { float l = max(c.r, max(c.g, c.b)); c *= max(l - corte, 0.0) / max(l, 1e-4); } sale = vec4(c, 1.0); }`;
const SUBE =
    'uniform sampler2D t, mas; uniform vec2 px; void main() { vec3 c = vec3(0.0); for (int y = -1; y <= 1; y++) { for (int x = -1; x <= 1; x++) { c += texture(t, uv + vec2(x, y) * px).rgb * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0); } } sale = vec4(c / 16.0 * 0.85 + texture(mas, uv).rgb, 1.0); }';
export const TONO = /* glsl */ `
vec3 tono(vec3 x) { // soft shoulder, and a toe that keeps the dark readable
  x = max(x, 0.0); vec3 a = x * (2.35 * x + 0.055), b = x * (2.28 * x + 0.62) + 0.115; return clamp(a / b, 0.0, 1.0); }
vec3 aPantalla(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-6)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }`;
const FINAL = `${TONO}
uniform sampler2D tC, tAire, tBrillo, tRetina; uniform vec2 px; uniform float uExp, uBloom, uVin, uGrano, uT, uNegro, uBlanco, uPos, uNeg, uTinte, uGris, uDano, uBrillo, uVisor, uInv; uniform vec3 uLift, uGama, uGana;
float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 c = uv - 0.5; float r2 = dot(c, c); vec2 ab = c * r2 * (0.004 + 0.03 * uDano);
  vec3 col = vec3(texture(tC, uv + ab).r, texture(tC, uv).g, texture(tC, uv - ab).b);
  vec3 ai = vec3(0.0); for (int y = 0; y < 2; y++) { for (int x = 0; x < 2; x++) { ai += texture(tAire, uv + (vec2(x, y) - 0.5) * px * 1.4).rgb; } } col += ai * 0.25;
  col = col * uExp + texture(tBrillo, uv).rgb * uBloom * uExp;
  col *= 1.0 - uVin * smoothstep(0.12, 0.62, r2 * 1.5);
  col = tono(col); float l = dot(col, vec3(0.3, 0.59, 0.11));
  // colour of the scene: what the shadows, the middle and the lights lean to
  // the tint of the shadows needs something to tint: added to pure black it was a blue-grey veil over the whole house
  col = pow(max(col * uGana + uLift * (1.0 - col) * smoothstep(0.0, 0.035, l), 0.0), uGama); col = mix(col, vec3(l), uGris);
  col = col * col / (col + 0.0013) * 1.0013;
  // the retina: the flash stays burnt in, first as it was and then turned inside out
  if (uPos + uNeg > 0.001) { vec3 r = texture(tRetina, uv).rgb; float g = dot(r, vec3(0.3, 0.59, 0.11)); vec3 q = mix(r, vec3(0.30, 0.86, 0.78) * g * g * 0.9 + vec3(0.0, 0.02, 0.03) * g, uTinte); col = mix(max(col, q * uPos), 1.0 - (1.0 - col) * (1.0 - q * uPos), 0.18); col *= 1.0 - uNeg * smoothstep(0.1, 0.8, g); }
  // a hurt picture is a fogged one: light leaks in from the edges, orange first and then white, and it grows with the square
  if (uDano > 0.0) {
    vec2 q = uv * vec2(3.2, 2.0) + vec2(uT * 0.11, -uT * 0.07), i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f);
    float n = mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
    float b = smoothstep(0.08, 0.52, r2 + 0.16 * (n - 0.5) + 0.02 * sin(uT * 5.0)), k = uDano * uDano;
    col += (vec3(1.0, 0.30, 0.08) * b * 0.30 + vec3(1.0, 0.88, 0.70) * b * b * b * 0.75) * k;
  }
  col = aPantalla(clamp(col, 0.0, 1.0)); col = pow(col, vec3(1.0 / uBrillo));
  float n = h(gl_FragCoord.xy + fract(uT * 7.31) * 517.0) + h(gl_FragCoord.xy * 1.13 + fract(uT * 3.77) * 311.0) - 1.0; col += n * uGrano * (0.35 + 0.65 * (1.0 - l));
  if (uInv > 0.5) { col = (1.0 - col) * vec3(1.0, 0.88, 0.74); } // the whole house as the negative it is
  col = mix(col, vec3(1.0, 0.985, 0.95), uBlanco); sale = vec4(col * (1.0 - uNegro), 1.0);
}`;
const COPIA = `${
    TONO} uniform sampler2D tC, tAire; uniform float uExp; void main() { sale = vec4(tono((texture(tC, uv).rgb + texture(tAire, uv).rgb) * uExp), 1.0); }`;
// a silver print: grey, with the grain and the borders of paper that has been in water
const PAPEL = `${TONO} uniform sampler2D tC, tAire; uniform float uExp, uT, uMalo; uniform vec2 px;
float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float rui(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() { vec2 c = uv - 0.5; vec3 x = (texture(tC, uv).rgb + texture(tAire, uv).rgb * 0.5) * uExp;
  // paper has a long shoulder: a white dress next to the flash keeps its folds and the face its features
  x /= 1.0 + 0.5 * max(dot(x, vec3(0.34, 0.54, 0.12)) - 0.6, 0.0); float g = dot(tono(x), vec3(0.34, 0.54, 0.12)); g = pow(g, 0.78); g = smoothstep(0.0, 0.97, g); g *= 1.0 - 0.55 * smoothstep(0.10, 0.52, dot(c, c)); float n = rui(uv * vec2(420.0, 315.0) + uT) - 0.5 + 0.6 * (rui(uv * vec2(210.0, 158.0) + uT * 3.0) - 0.5); g += n * 0.10 * (1.0 - 0.5 * g); g = clamp(g, 0.0, 1.0);
  float man = smoothstep(0.62, 0.8, rui(uv * 3.0 + uT) * 0.6 + rui(uv * 9.0 + uT) * 0.4); g = mix(g, g * 0.86 + 0.09, man * 0.5); vec3 p = mix(vec3(0.045, 0.040, 0.040), vec3(0.93, 0.90, 0.83), g); sale = vec4(aPantalla(pow(p, vec3(1.6))), 1.0); }`;

export function crearImagen(renderer) {
  const escena = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
        tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute(
            'position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)));
  tri.frustumCulled = false;
  escena.add(tri);
  const HF = THREE.HalfFloatType, LIN = THREE.LinearFilter,
        rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(
            Math.max(1, Math.round(w)), Math.max(1, Math.round(h)),
            {type: HF, minFilter: LIN, magFilter: LIN, depthBuffer: false, generateMipmaps: false, ...o});
  const pinta = (m, destino) => {
    tri.material = m;
    renderer.setRenderTarget(destino);
    renderer.render(escena, cam);
  };
  const conZ = (w, h, samples = 0) => {
    const t = rt(w, h, {depthBuffer: true, samples});
    t.depthTexture = new THREE.DepthTexture(t.width, t.height, THREE.UnsignedIntType);
    t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter;
    return t;
  };
  const soloZ = (n) => {
    const t = new THREE.WebGLRenderTarget(n, n, {
      format: THREE.RedFormat,
      type: THREE.UnsignedByteType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false
    });
    t.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedIntType);
    t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter;
    return t;
  };

  const S = {lunaE: null, lunaD: null, flash: null}, camLuna = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 60),
        camFlash = new THREE.PerspectiveCamera(116, 1, 0.1, 26);
  function sombras(n) {
    for (const t of Object.values(S)) {
      t?.dispose();
      t?.depthTexture.dispose();
    }
    S.lunaE = soloZ(n);
    S.lunaD = soloZ(n / 2);
    S.flash = soloZ(n);
    U.tLunaE.value = S.lunaE.depthTexture;
    U.tLunaD.value = S.lunaD.depthTexture;
    U.tFlash.value = S.flash.depthTexture;
    U.uLunaPx.value = U.uFlashPx.value = 1 / n;
    e.lunaSucia = true;
  }
  const mAire = paso(AIRE, {
    tZ: un(null),
    uInv: un(new THREE.Matrix4()),
    uOjo: un(v3()),
    uHumo: un(v3(1, 0, 0)),
    uVela: un([0, 1, 2, 3].map(() => new THREE.Vector4())),
    uVelaC: un([0, 1, 2, 3].map(() => v3())),
    uT: U.uT,
    uPasos: un(14),
    uLunaM: U.uLunaM,
    uFlashM: U.uFlashM,
    tLunaE: U.tLunaE,
    tLunaD: U.tLunaD,
    tFlash: U.tFlash,
    uLunaPx: U.uLunaPx,
    uFlashPx: U.uFlashPx,
    uLunaDir: U.uLunaDir,
    uLunaCol: U.uLunaCol,
    uFlashPos: U.uFlashPos,
    uFlashDir: U.uFlashDir,
    uFlashCol: U.uFlashCol
  });
  const mBaja = paso(BAJA, {t: un(null), px: un(v2()), corte: un(0)}), mLimpia = paso(LIMPIA, {t: un(null)}),
        mSube = paso(SUBE, {t: un(null), mas: un(null), px: un(v2())}),
        mCopia = paso(COPIA, {tC: un(null), tAire: un(null), uExp: un(1)}),
        mPapel = paso(PAPEL, {tC: un(null), tAire: un(null), uExp: un(1), uT: un(0), uMalo: un(0), px: un(v2())});
  const ajuste = {
    uExp: un(1),
    uBloom: un(0.05),
    uVin: un(0.55),
    uGrano: un(0.03),
    uT: U.uT,
    uNegro: un(0),
    uBlanco: un(0),
    uPos: un(0),
    uNeg: un(0),
    uTinte: un(0),
    uGris: un(0),
    uDano: un(0),
    uBrillo: un(1),
    uVisor: un(0),
    uInv: un(0),
    uLift: un(v3()),
    uGama: un(v3(1, 1, 1)),
    uGana: un(v3(1, 1, 1))
  };
  const mFinal = paso(FINAL, {tC: un(null), tAire: un(null), tBrillo: un(null), tRetina: un(null), px: un(v2()), ...ajuste});
  const e = {
    w: 1,
    h: 1,
    principal: null,
    aire: null,
    brillo: [],
    sube: [],
    retina: null,
    lunaSucia: true,
    op: {muestras: 4, pasos: 14, resplandor: true},
    fotos: null
  };
  function medida(w, h, op) {
    Object.assign(e.op, op);
    e.w = Math.max(2, Math.round(w));
    e.h = Math.max(2, Math.round(h));
    for (const t of [e.principal, e.aire, e.retina, ...e.brillo, ...e.sube]) {
      t?.dispose();
      t?.depthTexture?.dispose();
    }
    e.principal = conZ(e.w, e.h, e.op.muestras);
    e.aire = rt(e.w / 2, e.h / 2);
    e.aire0?.dispose();
    e.aire0 = rt(e.w / 2, e.h / 2);
    e.retina = rt(e.w / 2, e.h / 2);
    e.brillo = [];
    e.sube = [];
    for (let k = 1; k <= 5; k++) {
      e.brillo.push(rt(e.w / 2 ** k, e.h / 2 ** k));
      e.sube.push(rt(e.w / 2 ** k, e.h / 2 ** k));
    }
    mAire.uniforms.uPasos.value = e.op.pasos;
  }
  const limpia = (t, c = 0x000000, a = 1) => {
    renderer.setRenderTarget(t);
    renderer.setClearColor(c, a);
    renderer.clear();
  };
  function sombra(t, camara, scene, capas) {
    limpia(t, 0xffffff);
    tallas();
    camara.layers.disableAll();
    for (const c of capas) {
      camara.layers.enable(c);
    }
    const antes = scene.background;
    scene.background = null;
    scene.traverseVisible((o) => {
      if (o.isMesh && o.userData.sombra) {
        o.userData.mat = o.material;
        o.material = o.userData.sombra;
      }
    });
    renderer.render(scene, camara);
    scene.traverseVisible((o) => {
      if (o.isMesh && o.userData.mat) {
        o.material = o.userData.mat;
        o.userData.mat = null;
      }
    });
    scene.background = antes;
  }
  // orthographic view of the moon around a box of the world
  function encuadrarLuna(caja) {
    const c = caja.getCenter(v3()), d = U.uLunaDir.value, r = caja.getSize(v3()).length() / 2;
    camLuna.position.copy(c).addScaledVector(d, -34);
    camLuna.up.set(0, 1, 0);
    camLuna.lookAt(c);
    camLuna.updateMatrixWorld(true);
    const inv = camLuna.matrixWorldInverse, p = v3();
    let a = 1e9, b = -1e9, m = 1e9, M = -1e9;
    for (let k = 0; k < 8; k++) {
      p.set(k & 1 ? caja.max.x : caja.min.x, k & 2 ? caja.max.y : caja.min.y, k & 4 ? caja.max.z : caja.min.z).applyMatrix4(inv);
      a = Math.min(a, p.x);
      b = Math.max(b, p.x);
      m = Math.min(m, p.y);
      M = Math.max(M, p.y);
    }
    Object.assign(camLuna, {left: a - 0.3, right: b + 0.3, bottom: m - 0.3, top: M + 0.3, near: 0.5, far: 34 + r + 3});
    camLuna.updateProjectionMatrix();
    U.uLunaM.value.multiplyMatrices(camLuna.projectionMatrix, camLuna.matrixWorldInverse);
    e.lunaSucia = true;
  }
  const inv = new THREE.Matrix4();
  function aireDe(camara, destino, z) {
    const u = mAire.uniforms;
    u.tZ.value = z;
    inv.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse).invert();
    u.uInv.value.copy(inv);
    u.uOjo.value.setFromMatrixPosition(camara.matrixWorld);
    const sucio = destino.width === e.aire0.width && destino.height === e.aire0.height ?
        e.aire0 :
        (e.fotos.aire0 ??= rt(destino.width, destino.height));
    pinta(mAire, sucio);
    mLimpia.uniforms.t.value = sucio.texture;
    pinta(mLimpia, destino);
  }
  function resplandor(t) {
    let de = t;
    e.brillo.forEach((b, k) => {
      mBaja.uniforms.t.value = de.texture;
      mBaja.uniforms.px.value.set(1 / de.width, 1 / de.height);
      mBaja.uniforms.corte.value = k === 0 ? 0.35 : 0;
      pinta(mBaja, b);
      de = b;
    });
    let arriba = e.brillo[4];
    for (let k = 3; k >= 0; k--) {
      mSube.uniforms.t.value = arriba.texture;
      mSube.uniforms.mas.value = e.brillo[k].texture;
      mSube.uniforms.px.value.set(1 / arriba.width, 1 / arriba.height);
      pinta(mSube, e.sube[k]);
      arriba = e.sube[k];
    }
    return arriba;
  }
  return {
    estado: e,
    ajuste,
    humo: mAire.uniforms.uHumo.value,
    camFlash,
    vela: mAire.uniforms.uVela.value,
    velaC: mAire.uniforms.uVelaC.value,
    medida,
    sombras,
    encuadrarLuna,
    pinta,
    rt,
    lunaSucia() { e.lunaSucia = true; },
    sombraLuna(scene, hay) {
      if (!hay) {
        return;
      }
      if (e.lunaSucia) {
        sombra(S.lunaE, camLuna, scene, [CAPA.FIJO, CAPA.FUERA, CAPA.SOMBRA]);
        e.lunaSucia = false;
      }
      sombra(S.lunaD, camLuna, scene, [CAPA.MOVIL, CAPA.NORA]);
    },
    sombraFlash(scene) {
      camFlash.position.copy(U.uFlashPos.value);
      camFlash.up.set(0, 1, 0);
      camFlash.lookAt(v3().copy(U.uFlashPos.value).add(U.uFlashDir.value));
      camFlash.updateMatrixWorld(true);
      camFlash.updateProjectionMatrix();
      U.uFlashM.value.multiplyMatrices(camFlash.projectionMatrix, camFlash.matrixWorldInverse);
      sombra(S.flash, camFlash, scene, [CAPA.FIJO, CAPA.MOVIL]);
    },
    cuadro(scene, camara) {
      limpia(e.principal);
      tallas(camara);
      renderer.render(scene, camara);
      aireDe(camara, e.aire, e.principal.depthTexture);
      const b = e.op.resplandor ? resplandor(e.principal) : e.brillo[0];
      const u = mFinal.uniforms;
      u.tC.value = e.principal.texture;
      u.tAire.value = e.aire.texture;
      u.tBrillo.value = b.texture;
      u.tRetina.value = e.retina.texture;
      u.px.value.set(1 / e.aire.width, 1 / e.aire.height);
      pinta(mFinal, null);
    },
    quemarRetina() {
      mCopia.uniforms.tC.value = e.principal.texture;
      mCopia.uniforms.tAire.value = e.aire.texture;
      mCopia.uniforms.uExp.value = ajuste.uExp.value;
      pinta(mCopia, e.retina);
    },
    // renders the print and returns it as a canvas. With `luego` the pixels arrive a few frames later (canvas.lista): waiting for
    // the graphics card in the middle of a flash is a stumble that can be felt
    foto(scene, camara, w, h, exp, luego = false) {
      e.fotos ??= {
        a: conZ(w, h, 4),
        aire: rt(w / 2, h / 2),
        p: new THREE.WebGLRenderTarget(w, h, {depthBuffer: false}),
        b: new Uint8Array(w * h * 4)
      };
      const f = e.fotos;
      U.uFoto.value = 1;
      limpia(f.a);
      tallas(camara);
      renderer.render(scene, camara);
      U.uFoto.value = 0;
      aireDe(camara, f.aire, f.a.depthTexture);
      mPapel.uniforms.tC.value = f.a.texture;
      mPapel.uniforms.tAire.value = f.aire.texture;
      mPapel.uniforms.uExp.value = exp;
      mPapel.uniforms.uT.value = (U.uT.value * 3.7) % 100;
      pinta(mPapel, f.p);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const escribe = (b) => {
        const g = c.getContext('2d'), im = g.createImageData(w, h);
        for (let y = 0; y < h; y++) {
          im.data.set(b.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
        }
        g.putImageData(im, 0, 0);
        return c;
      };
      if (luego) {
        c.lista = renderer.readRenderTargetPixelsAsync(f.p, 0, 0, w, h, new Uint8Array(w * h * 4)).then(escribe);
        // three leaves its buffer tied until the pixels arrive, and any other reading in between would fail
        const gl = renderer.getContext();
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      } else {
        renderer.readRenderTargetPixels(f.p, 0, 0, w, h, f.b);
        escribe(f.b);
      }
      renderer.setRenderTarget(null);
      return c;
    },
    PROFUNDIDAD,
  };
}
