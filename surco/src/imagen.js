// The path of a picture: light of the objects, far world (soft), mirror of the floor, the game, glow and color.
import * as THREE from 'three';
import { U } from './materia.js';

const TRI = new THREE.BufferGeometry();
TRI.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
TRI.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export function pantalla(frag, uniforms, extra = {}) {
  const m = new THREE.Mesh(
    TRI,
    new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: frag,
      uniforms,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      ...extra,
    }),
  );
  m.frustumCulled = false;
  return m;
}
const blanco = (w, h, extra = {}) =>
  new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    ...extra,
  });
export const CAPA_ESPEJO = 1;

export function crearImagen(lienzo) {
  const r = new THREE.WebGLRenderer({
    canvas: lienzo,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
    stencil: false,
  });
  r.outputColorSpace = THREE.LinearSRGBColorSpace;
  r.toneMapping = THREE.NoToneMapping;
  r.autoClear = false;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.shadowMap.autoUpdate = false;
  r.info.autoReset = false;
  const camU = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    esc = new THREE.Scene(),
    espejo = new THREE.PerspectiveCamera(),
    T = {};
  let w = 0,
    h = 0,
    cal = { muestras: 4, fondo: 0.5, reflejo: 0.5, brillo: 5 };
  const uB = {
    t: { value: null },
    d: { value: new THREE.Vector2() },
    k: { value: 0 },
    j: { value: new THREE.Vector4(0.5, 0.5, 0, 1.6) },
  };
  const baja = pantalla(
    `
      varying vec2 vUv;
      uniform sampler2D t;
      uniform vec2 d;
      uniform float k;
      uniform vec4 j;
      void main() {
        vec3 c = texture2D(t, vUv).rgb * 4.0;
        c += texture2D(t, vUv + d * vec2(1.0, 1.0)).rgb + texture2D(t, vUv + d * vec2(-1.0, 1.0)).rgb + texture2D(t, vUv + d *
          vec2(1.0, -1.0)).rgb + texture2D(t, vUv + d * vec2(-1.0, -1.0)).rgb;
        c /= 8.0;
        if (k > 0.0) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(k, k * 2.2, l); c = min(c, vec3(14.0)); }
        if (j.z > 0.0) {
          vec2 q = (vUv - j.xy - vec2(0.05, 0.0)) * vec2(j.w, 1.0);
          q.x *= q.x > 0.0 ? 0.62 : 1.0;
          float l = dot(c, vec3(0.3, 0.55, 0.15)), h = exp(-dot(q, q) * 9.0);
          c = mix(c, mix(vec3(l), c, 0.72) * (1.0 - j.z), h);
        }
        gl_FragColor = vec4(c, 1.0);
      }
    `,
    uB,
  );
  const uS = { t: { value: null }, d: { value: new THREE.Vector2() }, g: { value: 1 } };
  const sube = pantalla(
    `
      varying vec2 vUv;
      uniform sampler2D t;
      uniform vec2 d;
      uniform float g;
      void main() {
        vec3 c = texture2D(t, vUv + d * vec2(-2.0, 0.0)).rgb + texture2D(t, vUv + d * vec2(2.0, 0.0)).rgb + texture2D(t, vUv +
          d * vec2(0.0, 2.0)).rgb + texture2D(t, vUv + d * vec2(0.0, -2.0)).rgb + 2.0 * (texture2D(t, vUv + d).rgb +
          texture2D(t, vUv - d).rgb + texture2D(t, vUv + d * vec2(1.0, -1.0)).rgb + texture2D(t, vUv + d * vec2(-1.0,
          1.0)).rgb);
        gl_FragColor = vec4(c / 12.0 * g, 1.0);
      }
    `,
    uS,
    { blending: THREE.AdditiveBlending, transparent: true },
  );
  const uF = {
    t: { value: null },
    b: { value: null },
    uFuerza: { value: 0.55 },
    uExp: { value: 1 },
    uTinte: { value: new THREE.Color(1, 1, 1) },
    uSat: { value: 1.06 },
    uVin: { value: 0.32 },
    uFlash: { value: 0 },
    uApaga: { value: 0 },
    uGris: { value: 0 },
    uT: U.uT,
    uAro: { value: 0 }, // rim of the wave of color
    uOla: U.uOla,
    uOlaP: U.uOlaP,
    uAcento: U.uAcento,
  };
  const final = pantalla(
    `
      varying vec2 vUv;
      uniform sampler2D t, b;
      uniform float uFuerza, uExp, uSat, uVin, uFlash, uApaga, uGris, uT, uAro;
      uniform vec3 uTinte, uOla, uOlaP, uAcento;
      vec3 curva(vec3 x) { x = max(x, 0.0); return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
      void main() {
        vec2 uv = vUv;
        float aro = 0.0;
        if (uAro > 0.0) {
          vec2 o = (vUv - uOla.xy) * vec2(uOlaP.z, 1.0);
          float d = length(o), x = d - uOla.z;
          aro = (exp(-x * x * 16000.0) * 1.5 + (x > 0.0 ? exp(-x * x * 2600.0) : exp(-x * x * 420.0)) * 0.42) * uAro;
          uv -= o / max(d, 1e-3) * vec2(1.0 / uOlaP.z, 1.0) * exp(-x * x * 500.0) * 0.018 * uAro;
        }
        vec3 c = texture2D(t, uv).rgb + texture2D(b, uv).rgb * uFuerza + (uAcento * 0.55 + 0.1) * aro;
        vec2 q = vUv - 0.5;
        c *= 1.0 - uVin * smoothstep(0.18, 0.85, dot(q, q) * 2.2);
        c *= uExp * uTinte * 0.8;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, uSat * (1.0 - uGris));
        vec3 a = curva(c);
        float m = max(c.r, max(c.g, c.b));
        vec3 e = c / max(m, 1e-4) * curva(vec3(m));
        c = mix(a, e, 0.45);
        c = mix(c, vec3(1.0), uFlash);
        c *= 1.0 - uApaga;
        c = mix(12.92 * c, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
        float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        gl_FragColor = vec4(c + (n - 0.5) / 255.0, 1.0);
      }
    `,
    uF,
  );
  function pasar(malla, destino, limpia = true) {
    esc.clear();
    esc.add(malla);
    r.setRenderTarget(destino);
    if (limpia) {
      r.clear();
    }
    r.render(esc, camU);
  }
  function crear() {
    for (const t of Object.values(T).flat()) {
      t.dispose();
    }
    const f = (k) => [Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k))];
    T.fondo = blanco(...f(cal.fondo), { depthBuffer: true, samples: cal.muestras ? 4 : 0 });
    T.suave = blanco(...f(cal.fondo * 0.5));
    T.fondoListo = blanco(...f(cal.fondo));
    T.principal = blanco(w, h, { depthBuffer: true, samples: cal.muestras });
    T.reflejo = blanco(...f(cal.reflejo), {
      depthBuffer: true,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    T.brillo = [];
    for (let i = 0, k = 0.5; i < cal.brillo; i++, k /= 2) {
      T.brillo.push(blanco(...f(k)));
    }
    U.uFondoT.value = T.fondoListo.texture;
    U.uPantalla.value.set(w, h);
    U.uPantF.value.set(T.fondo.width, T.fondo.height);
  }
  // the front of color is measured in the picture that is being painted
  const mide = (b) => {
    U.uOlaP.value.set(1 / b.width, 1 / b.height, w / h);
  };
  const mt = new THREE.Matrix4(),
    v = new THREE.Vector3(),
    d = new THREE.Vector3(),
    up = new THREE.Vector3();
  const api = {
    r,
    T,
    final: uF,
    uReflejo: { t: { value: null }, m: { value: mt } },
    desenfoque: 1,
    medida(ancho, alto, densidad, calidad) {
      cal = { ...cal, ...calidad };
      r.setPixelRatio(1);
      w = Math.max(2, Math.round(ancho * densidad));
      h = Math.max(2, Math.round(alto * densidad));
      r.setSize(w, h, false);
      crear();
    },
    get ancho() {
      return w;
    },
    get alto() {
      return h;
    },
    // `foco` is the player: the far world goes quiet around it, so it reads over any color
    pintar({ fondo, juego, luz, camara, foco = null, sombras = true }) {
      r.info.reset();
      luz?.pintar(r);
      r.shadowMap.needsUpdate = sombras;
      // far world, a little out of focus: the eye stays on the track
      mide(T.fondo);
      r.setRenderTarget(T.fondo);
      r.clear();
      r.render(fondo, camara);
      uB.k.value = 0;
      uB.t.value = T.fondo.texture;
      uB.d.value.set(1 / T.fondo.width, 1 / T.fondo.height).multiplyScalar(api.desenfoque);
      pasar(baja, T.suave);
      uB.t.value = T.suave.texture;
      uB.d.value.set(1 / T.suave.width, 1 / T.suave.height).multiplyScalar(api.desenfoque * 0.8);
      if (foco) {
        v.copy(foco).project(camara);
        uB.j.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, 0.5, w / h);
      }
      pasar(baja, T.fondoListo);
      uB.j.value.z = 0;
      // mirror: the same camera under the floor
      if (cal.reflejo > 0.1) {
        espejo.copy(camara, false);
        v.setFromMatrixPosition(camara.matrixWorld);
        espejo.position.set(v.x, -v.y, v.z);
        d.set(0, 0, -1).transformDirection(camara.matrixWorld);
        up.set(0, 1, 0).transformDirection(camara.matrixWorld);
        d.y = -d.y;
        up.y = -up.y;
        up.negate();
        espejo.up.copy(up);
        espejo.lookAt(espejo.position.x + d.x, espejo.position.y + d.y, espejo.position.z + d.z);
        espejo.updateMatrixWorld();
        espejo.projectionMatrix.copy(camara.projectionMatrix);
        espejo.layers.set(CAPA_ESPEJO);
        mt.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
          .multiply(espejo.projectionMatrix)
          .multiply(espejo.matrixWorldInverse);
        mide(T.reflejo);
        r.setRenderTarget(T.reflejo);
        r.setClearColor(0, 0);
        r.clear();
        r.render(juego, espejo);
        api.uReflejo.t.value = T.reflejo.texture;
      }
      mide(T.principal);
      r.setRenderTarget(T.principal);
      r.clear();
      r.render(juego, camara);
      r.shadowMap.needsUpdate = false;
      let de = T.principal;
      T.brillo.forEach((b, i) => {
        uB.k.value = i === 0 ? 0.85 : 0;
        uB.t.value = de.texture;
        uB.d.value.set(1 / de.width, 1 / de.height);
        pasar(baja, b);
        de = b;
      });
      for (let i = T.brillo.length - 1; i > 0; i--) {
        uS.t.value = T.brillo[i].texture;
        uS.d.value.set(0.5 / T.brillo[i].width, 0.5 / T.brillo[i].height);
        uS.g.value = 0.85;
        pasar(sube, T.brillo[i - 1], false);
      }
      uF.t.value = T.principal.texture;
      uF.b.value = T.brillo[0].texture;
      pasar(final, null);
    },
  };
  return api;
}
