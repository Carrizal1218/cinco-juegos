// The track is the wave of the song. The cut in front shows it carved in columns, the floor is its upper edge,
// and in the flying stretches the same columns rise and hang until they become the tunnel.
import * as THREE from 'three';
import { U, parchar } from './materia.js';
import { Malla } from './formas.js';
import { PASO_T, NAVE, ONDA, CUERDA, BOLA, INVERTIDO, CALMA, SUBIDA, CLIMAX, PUENTE, VERSO, pico } from './datos.js';

const ANCHO = 1024,
  PISOS = 12;
const LEE = 'vec4 celda(sampler2D t, float i) { int k = int(max(i, 0.0)); return texelFetch(t, ivec2(k % 1024, k / 1024), 0); }';
const flotante = (n) => {
  const alto = Math.max(1, Math.ceil(n / ANCHO)),
    t = new THREE.DataTexture(new Float32Array(ANCHO * alto * 4), ANCHO, alto, THREE.RGBAFormat, THREE.FloatType);
  t.needsUpdate = true;
  return t;
};
// The scenery is arranged by the part of the song: this says to each place how much energy it has and if things hang from above
const ENERGIA = { [CALMA]: 0.08, [SUBIDA]: 0.4, [CLIMAX]: 1, [PUENTE]: 0.45, [VERSO]: 0.5 };
function partesDe(n, a) {
  const N = 1024,
    x0 = -60,
    x1 = n.X(a.duracion ?? a.secciones.at(-1).t1) + 60,
    T = new THREE.DataTexture(new Float32Array(N * 4), N, 1, THREE.RGBAFormat, THREE.FloatType),
    s = a.secciones.map((q) => ({ x0: n.X(q.t0), x1: n.X(q.t1), tipo: q.tipo }));
  let k = 0;
  for (let i = 0; i < N; i++) {
    const x = x0 + ((i + 0.5) / N) * (x1 - x0);
    while (k + 1 < s.length && x >= s[k + 1].x0) {
      k++;
    }
    const q = s[k];
    T.image.data[4 * i] =
      q.tipo === SUBIDA ? 0.3 + 0.65 * Math.min(1, Math.max(0, (x - q.x0) / (q.x1 - q.x0))) : (ENERGIA[q.tipo] ?? 0.5);
    T.image.data[4 * i + 1] = q.tipo === PUENTE ? 1 : 0;
    T.image.data[4 * i + 2] = k;
    T.image.data[4 * i + 3] = q.tipo === CLIMAX ? 1 : 0;
  }
  T.needsUpdate = true;
  U.uSecT.value?.dispose();
  U.uSecT.value = T;
  U.uSecX.value.set(x0, 1 / (x1 - x0));
}
// unit column: x, z in 0..1 and y 0 (foot) to 1 (tip); `filo` marks the tip
function columna() {
  const m = new Malla(),
    a = 0,
    b = 1;
  m.cara([a, 0, 1], [b, 0, 1], [b, 1, 1], [a, 1, 1], [0, 0, 1, 1]);
  m.cara([a, 1, 1], [b, 1, 1], [b, 1, 0], [a, 1, 0], 2);
  m.cara([a, 0, 0], [a, 0, 1], [a, 1, 1], [a, 1, 0], [0, 0, 1, 1]);
  m.cara([b, 0, 1], [b, 0, 0], [b, 1, 0], [b, 1, 1], [0, 0, 1, 1]);
  return m.geo();
}
function hileras(geo, n) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = geo.index;
  for (const [k, v] of Object.entries(geo.attributes)) {
    g.setAttribute(k, v);
  }
  const a = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    a[i] = i;
  }
  g.setAttribute('aI', new THREE.InstancedBufferAttribute(a, 1));
  g.instanceCount = n;
  return g;
}

export function crearPista(escena, imagen) {
  const V = {
    uA: { value: null },
    uB: { value: null },
    uP: { value: null },
    uSal: { value: new Float32Array(PISOS + 1) },
    uTope: { value: 0 },
    uBase: { value: 0 },
    uPaso: { value: PASO_T },
    uNiv: { value: 0 },
    uMez: { value: 1 },
    uEsc: { value: 1 },
    uDes: { value: 0 },
    uDobla: { value: 0 },
    uCentro: { value: 0 },
    uAlto: { value: 2.7 },
    uPliega: { value: 1 },
    uJ: { value: 0 },
    uMide: { value: 1e9 },
    uTine: { value: 1 },
    uSec: { value: [0, 1, 2, 3, 4].map(() => new THREE.Color(1, 1, 1)) },
    uRef: imagen.uReflejo.t,
    uRefM: imagen.uReflejo.m,
    uFondoT: U.uFondoT,
    uPantalla: U.uPantalla,
    uEspejo: { value: 1 },
    uVib: { value: new THREE.Vector4() },
    uTenso: { value: new THREE.Vector3() },
    uSuelo: { value: 1 },
    uHondo: { value: 1 }, // how far down the wave of the floor hangs: a tall screen has room for all of it
    uLejos: { value: 0 },
    uRecoge: { value: 0 },
    uVer: { value: 1e6 },
    uVerX: { value: 0 },
  };
  const g = new THREE.Group(),
    geo = columna(),
    N = 720;
  escena.add(g);
  let nivel = null,
    texA = null,
    texB = null,
    texP = null;
  const UN = `
      uniform sampler2D uA, uB, uP;
      uniform float uSal[13];
      uniform float uTope, uBase, uPaso, uNiv, uMez, uEsc, uDes, uDobla, uCentro, uAlto, uPliega, uRecoge;
      uniform vec3 uSec[5];
    `;
  // Bent, a long song would go round more than once and lie on top of itself: what passes over the top is folded away.
  // --- the wave: every column splits in two as it comes closer, so the whole song and one beat are the same drawing
  const ondaMat = (arriba) =>
    parchar(new THREE.MeshStandardMaterial({ color: 0x0a0b10, roughness: 0.35, metalness: 0.2 }), {
      uniformes: V,
      clave: `onda${arriba}`,
      luz: 0.7,
      cabezaV: `
        ${UN}${LEE} attribute float aI;
        attribute float filo;
        varying float vFilo, vX, vH, vAlt;
        varying vec3 vCol;
        float alto(float n, float i) {
          int k = int(n);
          return celda(uP, uSal[k] + min(i, max(0.0, uSal[k + 1] - uSal[k] - 1.0))).r;
        }
      `,
      // the lower half is the upper one turned around, not mirrored: a mirror would leave every face looking inwards
      normalV: arriba ? '' : 'objectNormal.xy *= -1.0;',
      vertice: `
        float idx = uBase + aI, par = floor(idx * 0.5), lado = mod(idx, 2.0), h = mix(alto(uNiv + 1.0, par), alto(uNiv, idx),
          uMez);
        float cabe = smoothstep(0.6, 0.97, uPaso * uEsc / ${PASO_T.toFixed(2)});
        float afuera = mix(0.20, 0.10, uMez) * cabe, adentro = 0.10 * uMez * cabe;
        float ga = lado < 0.5 ? afuera : adentro, gb = lado < 0.5 ? adentro : afuera;
        float xl = (idx + mix(ga, 1.0 - gb, ${arriba ? 'position.x' : '1.0 - position.x'})) * uPaso;
        vX = xl;
        vAlt = position.y;
        float hh = max(0.05, h * uAlto) * step(idx * uPaso, uTope) * step(0.0, idx);
        vH = h;
        vFilo = filo;
        vec4 ce = celda(uA, min(floor((idx + 0.5) * uPaso / ${PASO_T.toFixed(2)}), uSal[1] - 1.0));
        int se = int(mod(ce.a, 8.0));
        vCol = uSec[se];
        float X = xl * uEsc + uDes, an = (X - uCentro) * uDobla;
        hh *= smoothstep(3.9, 3.1, abs(an));
        vec2 eje = abs(uDobla) < 1e-5 ? vec2(X, 0.0) : vec2(uCentro + sin(an) / uDobla, (1.0 - cos(an)) / uDobla);
        vec2 nn = vec2(-sin(an), cos(an));
        ${arriba ? 'float fi = uPliega * 1.5708; float y = position.y * hh * (1.0 - uRecoge); vec2 yz = vec2(y * cos(fi), 1.35 - y * sin(fi) * 2.6 - position.z * 0.3 * cos(fi)); transformed = vec3(eje + nn * (yz.x + 0.02 * uPliega), yz.y);' : 'float y = -0.14 - position.y * hh; transformed = vec3(eje + nn * y, 1.12 + position.z * 0.24);'}
      `,
      cabezaF: `
          varying float vFilo, vX, vH, vAlt;
          varying vec3 vCol;
          uniform float uJ, uMide, uTine, uSuelo, uLejos, uHondo;
          uniform sampler2D uRef;
          uniform vec2 uPantalla;
          uniform sampler2D uFondoT;
        `,
      brilla: `
        float ya = step(vX, uJ), cerca = exp(-abs(vX - uJ) * 0.9), med = smoothstep(uMide + 0.01, uMide - 0.01, vX);
        vec3 cc = mix(vec3(0.5, 0.52, 0.58) * (0.35 + 0.65 * med), vCol, uTine * med);
        float fuerza = mix(0.24 + 0.16 * vH, 1.05 + 0.5 * uGra, ya) + cerca * ya * 2.2 * (0.4 + uGra);
        float corazon = 0.40 + 0.24 * vH, denso = smoothstep(corazon + 0.05, corazon - 0.05, vAlt), lejos = mix(0.50 - 0.26 *
          vAlt, 1.02 - 0.30 * vAlt, denso) * (0.55 + 0.5 * med);
        cc = mix(cc, cc * cc * 1.25, (1.0 - denso) * uLejos * 0.7);
        fuerza = mix(fuerza, lejos, uLejos);
        totalEmissiveRadiance += cc * fuerza * mix(1.0, 0.28, vAlt * (1.0 - uLejos)) + vec3(1.0) * cc * smoothstep(0.86, 1.0,
          min(vFilo, 1.0)) * 0.35 * (0.3 + ya);
      `,
      salida: arriba
        ? ''
        : `
          {
            vec3 fo = atras(texture2D(uFondoT, gl_FragCoord.xy / uPantalla).rgb, gl_FragCoord.y / uPantalla.y);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fo, smoothstep(-2.6 * uHondo, -4.6 * uHondo, vMundo.y) * uSuelo);
          }
        `,
    });
  const abajo = new THREE.Mesh(hileras(geo, N), ondaMat(false)),
    arriba = new THREE.Mesh(hileras(geo, N), ondaMat(true));
  arriba.visible = false;
  arriba.material.side = THREE.DoubleSide;
  for (const m of [abajo, arriba]) {
    m.frustumCulled = false;
    g.add(m);
  }
  // --- floor: polished, with a line on every beat
  const F =
    `
      uniform sampler2D uSup1, uSup2;
      uniform vec3 uPisoC;
      uniform vec4 uPisoM;
      uniform float uPisoL;
      uniform float uSupEsc;
      vec4 gB;
      uniform float uVer, uVerX, uHondo;
      varying float vFilo;
      uniform sampler2D uRef, uFondoT, uA, uB;
      uniform mat4 uRefM;
      uniform vec2 uPantalla;
      uniform float uEspejo, uJ;
      uniform vec3 uSec[5];
      uniform vec4 uVib;
    ` + LEE;
  const LINEAS = `
    vec4 cb = celda(uB, floor(vMundo.x / ${PASO_T.toFixed(2)}));
    vec4 ca = celda(uA, floor(vMundo.x / ${PASO_T.toFixed(2)}));
    int se = int(mod(ca.a, 8.0));
    vec3 cs = uSec[se];
    float fw = fwidth(vMundo.x) * 1.2;
    float fuerte = step(0.5, fract(cb.b));
    float xb = floor(cb.b) / 256.0;
    float li = smoothstep(0.02 + fw, 0.012, abs(vMundo.x - xb)) * mix(0.35, 1.0, fuerte);
    float pasa = exp(-max(0.0, uJ - vMundo.x) * 0.55) * step(vMundo.x, uJ + 0.2);
  `;
  const suelo = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    parchar(new THREE.MeshStandardMaterial({ color: 0x15171f, roughness: 0.22, metalness: 0.35 }), {
      uniformes: V,
      clave: 'suelo',
      luz: 1.15,
      cabezaV: 'varying float vFilo;',
      vertice: 'vFilo = 0.0;',
      cabezaF: F,
      color: `
        ${LINEAS} vec2 su = vec2(vMundo.x, -vMundo.z) * uSupEsc * 0.7;
        vec4 gA = texture2D(uSup1, su);
        gB = texture2D(uSup2, su);
        gA.rgb *= gA.rgb;
        // the white points have to stand out from the floor in every world
        diffuseColor.rgb = mix(uPisoC, gA.rgb * gA.a, uPisoM.z) * uPisoL;
      `,
      relieve: `
          {
            vec2 d = (gB.xy * 2.0 - 1.0) * uPisoM.z * 0.5;
            vec3 tv = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz), bv = normalize((viewMatrix * vec4(0.0, 0.0, -1.0,
              0.0)).xyz);
            normal = normalize(normal + tv * d.x + bv * d.y);
          }
        `,
      rugoso: 'roughnessFactor = mix(uPisoM.x, gB.z, uPisoM.z * 0.6); metalnessFactor = mix(uPisoM.y, gB.w, uPisoM.z * 0.6);',
      brilla: `
        vec4 rr = uRefM * vec4(vMundo, 1.0);
        vec2 ru = rr.xy / rr.w + (gB.xy - 0.5) * 0.035 * uPisoM.z;
        vec4 re = textureLod(uRef, ru, 0.6 + 7.0 * uPisoM.x) * 0.65 + textureLod(uRef, ru, 2.4 + 6.0 * uPisoM.x) * 0.35;
        float fre = 0.16 + 0.55 * pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
        totalEmissiveRadiance += re.rgb * fre * uPisoM.w * 1.5;
        float hondo = smoothstep(-6.0, 1.0, vMundo.z);
        totalEmissiveRadiance += cs * li * hondo * (0.16 + 0.5 * fuerte * uGra + 1.3 * pasa);
        float canto = smoothstep(0.92, 1.08, vMundo.z);
        totalEmissiveRadiance += cs * canto * (0.45 + 1.7 * step(vMundo.x, uJ) + 2.0 * exp(-abs(vMundo.x - uJ)) );
      `,
      salida: `
          {
            vec3 fo = atras(texture2D(uFondoT, gl_FragCoord.xy / uPantalla).rgb, gl_FragCoord.y / uPantalla.y);
            float velo = smoothstep(uVer - 1.5, uVer, length(vec2(vMundo.x - uVerX, vMundo.z * 2.0)));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fo, max(velo, smoothstep(-3.0, -8.5, vMundo.z)));
          }
        `,
    }),
  );
  suelo.receiveShadow = true;
  suelo.frustumCulled = false;
  g.add(suelo);
  const frente = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    parchar(new THREE.MeshStandardMaterial({ color: 0x0c0d13, roughness: 0.6, metalness: 0.1 }), {
      uniformes: V,
      clave: 'frente',
      luz: 0.9,
      cabezaV: 'varying float vFilo;',
      vertice: 'vFilo = 0.0;',
      cabezaF: F,
      color: LINEAS,
      brilla: 'totalEmissiveRadiance += cs * 0.03 + cs * li * fuerte * 0.05;',
      salida: `
          {
            vec3 fo = atras(texture2D(uFondoT, gl_FragCoord.xy / uPantalla).rgb, gl_FragCoord.y / uPantalla.y);
            float velo = smoothstep(uVer - 1.5, uVer, length(vec2(vMundo.x - uVerX, vMundo.z * 2.0)));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fo, max(velo, smoothstep(-1.2 * uHondo, -4.4 * uHondo, vMundo.y)));
          }
        `,
    }),
  );
  frente.frustumCulled = false;
  g.add(frente);
  // --- terrain of the flying stretches: the tips follow the exact line that collides
  const terreno = (techo) => {
    const m = new THREE.Mesh(
      hileras(geo, 260),
      parchar(new THREE.MeshStandardMaterial({ color: 0x1a1c26, roughness: 0.45, metalness: 0.2 }), {
        uniformes: V,
        clave: `terreno${techo}`,
        luz: 1.3,
        cabezaV: `
          ${UN}${LEE} attribute float aI;
          attribute float filo;
          varying float vFilo, vAlt;
          varying vec3 vCol;
          varying float vMuerde, vDist, vPx;
          uniform float uBaseT;
        `,
        normalV: `
          {
            float ix = uBaseT + aI;
            float a = celda(uA, ix).${techo ? 'b' : 'g'}, b = celda(uA, ix + 1.0).${techo ? 'b' : 'g'};
            if (abs(objectNormal.y) > 0.5) {
              objectNormal = normalize(vec3(-(b - a) / ${PASO_T.toFixed(2)}, 1.0, 0.0)) * ${techo ? '-1.0' : '1.0'};
            }
          }
        `,
        vertice: `
          float idx = uBaseT + aI;
          vec4 c0 = celda(uA, idx), c1 = celda(uA, idx + 1.0), cb = celda(uB, idx);
          float modo = floor(c0.a / 8.0), vuela = step(0.5, modo) * step(modo, 1.5) + step(2.5, modo) * step(modo, 3.5);
          vMuerde = step(2.5, modo);
          float px = position.x;
          vPx = px;
          float h = mix(c0.${techo ? 'b' : 'g'}, c1.${techo ? 'b' : 'g'}, px);
          vCol = uSec[int(mod(c0.a, 8.0))];
          vFilo = filo;
          vAlt = position.y;
          // whole cells only: a corner sent to the origin would stretch its edge across the track
          ${techo ? 'float hay = step(min(c0.b, c1.b), cb.g - 0.02) * vuela; float y = mix(cb.g + 0.02, h, position.y);' : 'float hay = step(0.02, max(c0.g, c1.g)) * vuela; float y = position.y * h;'} vDist = abs(normal.x) > 0.5 ? 9.0 : filo > 1.5 ? (1.0 - position.z) * 2.5 : (1.0 - position.y) * ${techo ? '(cb.g - h)' : 'h'};
          transformed = vec3((idx + px) * ${PASO_T.toFixed(2)}, y, mix(-1.5, 1.0, position.z)) * hay;
        `,
        cabezaF: 'varying float vFilo, vAlt, vDist, vPx; varying vec3 vCol; varying float vMuerde; uniform float uJ;',
        // the columns touch; the joint is only painted, so nothing behind shines through it
        color:
          'float junta = smoothstep(0.045, 0.02, min(vPx, 1.0 - vPx)); diffuseColor.rgb *= (0.55 + 0.45 * vAlt) * (1.0 - 0.75 * junta);',
        brilla: `
            float punta = smoothstep(0.11, 0.05, vDist);
            float ya = exp(-max(0.0, uJ - vMundo.x) * 0.35) * smoothstep(uJ + 2.6, uJ - 1.4, vMundo.x);
            vec3 ct = mix(vCol, uFilo, vMuerde);
            totalEmissiveRadiance += (1.0 - 0.6 * junta) * ct * punta * mix(0.7 + 1.2 * ya, 1.7 + 0.5 * uPul, vMuerde) + vCol *
              vAlt * vAlt * (0.09 + 0.46 * ya * (0.5 + uGra));
          `,
      }),
    );
    m.material.side = techo ? THREE.DoubleSide : THREE.FrontSide;
    m.frustumCulled = false;
    m.castShadow = false;
    m.receiveShadow = true;
    m.layers.enable(1);
    g.add(m);
    return m;
  };
  V.uBaseT = { value: 0 };
  const tierra = terreno(false),
    boveda = terreno(true);
  // --- ceilings: one slab for each stretch that has one, with the wave growing upwards
  const techos = new THREE.Group();
  g.add(techos);
  const mTecho = parchar(
    new THREE.MeshStandardMaterial({ color: 0x14161e, roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide }),
    {
      uniformes: V,
      clave: 'techo',
      luz: 1.1,
      cabezaV: 'varying float vFilo; attribute float filo;',
      vertice: 'vFilo = filo;',
      cabezaF: F,
      color: LINEAS,
      brilla: `
          float canto = smoothstep(0.93, 0.995, vFilo);
          totalEmissiveRadiance += cs * canto * (0.4 + 1.6 * smoothstep(uJ + 0.8, uJ - 0.8, vMundo.x)) + cs * li * 0.12;
        `,
      salida: `
          {
            vec3 fo = atras(texture2D(uFondoT, gl_FragCoord.xy / uPantalla).rgb, gl_FragCoord.y / uPantalla.y);
            float lejos = smoothstep(-2.0, -6.5, vMundo.z) + smoothstep(0.0, 1.0, vUvT);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fo, clamp(lejos, 0.0, 1.0));
          }
        `,
    },
  );
  mTecho.onBeforeCompile = ((a) => (s) => {
    a(s);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vUvT;')
      .replace('vFilo = filo;', 'vFilo = filo; vUvT = position.z > 0.999 ? max(0.0, (position.y - 0.25) / 0.75) : 0.0;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUvT;');
  })(mTecho.onBeforeCompile);
  const gTecho = (() => {
    const m = new Malla();
    m.cara([0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1], [0, 0, 1, 1]);
    m.cara([0, 0, 1], [1, 0, 1], [1, 0.03, 1], [0, 0.03, 1], 1);
    m.cara([0, 0.03, 1], [1, 0.03, 1], [1, 1, 1], [0, 1, 1], 0);
    return m.geo();
  })();
  // --- the string: a cable that follows the melody, bends under the weight and trembles when it is let go
  const gc = (() => {
    const m = new Malla(),
      L = 480,
      R = 8,
      ix = [];
    for (let i = 0; i <= L; i++) {
      const f = [];
      for (let k = 0; k < R; k++) {
        const a = (k / R) * 2 * Math.PI;
        f.push(m.v(i, Math.cos(a), Math.sin(a), 0, Math.cos(a), Math.sin(a)));
      }
      ix.push(f);
    }
    for (let i = 0; i < L; i++) {
      for (let k = 0; k < R; k++) {
        const q = (k + 1) % R;
        m.tri(ix[i][k], ix[i][q], ix[i + 1][q]);
        m.tri(ix[i][k], ix[i + 1][q], ix[i + 1][k]);
      }
    }
    return m.geo();
  })();
  const cable = new THREE.Mesh(
    gc,
    parchar(new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.25, metalness: 0.9 }), {
      uniformes: V,
      clave: 'cable',
      luz: 1,
      cabezaV: `${UN}${LEE} uniform float uBaseC, uJ; uniform vec4 uVib; uniform vec3 uTenso; varying vec3 vCol; varying float vHay;`,
      vertice: `
        float px = uBaseC + position.x * 0.125, k = px / ${PASO_T.toFixed(2)}, k0 = floor(k);
        vec4 a0 = celda(uA, k0), b0 = celda(uB, k0), b1 = celda(uB, k0 + 1.0);
        vHay = step(4.5, floor(a0.a / 8.0));
        float cy = mix(b0.r, b1.r, k - k0);
        vCol = uSec[int(mod(a0.a, 8.0))];
        float d = px - uTenso.x;
        cy -= uTenso.y * (d < 0.0 ? exp(d * 0.55) : exp(-d * 0.8));
        float dv = px - uVib.x;
        cy += uVib.y * sin(uVib.z * 46.0 - abs(dv) * 2.6) * exp(-abs(dv) * 0.22) * exp(-uVib.z * 3.6);
        float gr = 0.055 * vHay;
        transformed = vec3(px, cy + position.y * gr - gr, position.z * gr);
      `,
      cabezaF: 'varying vec3 vCol; varying float vHay; uniform float uJ; uniform vec4 uVib;',
      color: 'diffuseColor.rgb *= 0.75 + 0.25 * sin(vMundo.x * 90.0);',
      brilla: 'totalEmissiveRadiance += vCol * (0.35 + 1.6 * step(vMundo.x, uJ) + 2.5 * exp(-abs(vMundo.x - uJ) * 0.7));',
    }),
  );
  V.uBaseC = { value: 0 };
  cable.frustumCulled = false;
  cable.castShadow = true;
  cable.layers.enable(1);
  g.add(cable);
  // two rows of the wave above the ceilings
  const alta = new THREE.Mesh(
    hileras(geo, 260),
    parchar(new THREE.MeshStandardMaterial({ color: 0x0a0b10, roughness: 0.35, metalness: 0.2 }), {
      uniformes: V,
      clave: 'alta',
      luz: 0.6,
      cabezaV: `${UN}${LEE} attribute float aI; attribute float filo; varying float vX, vAlt; varying vec3 vCol; uniform float uBaseT, uHondo;`,
      vertice: `
        float idx = uBaseT + aI;
        vec4 ca = celda(uA, idx), cb = celda(uB, idx);
        vCol = uSec[int(mod(ca.a, 8.0))];
        vAlt = position.y;
        vX = (idx + 0.13 + 0.74 * position.x) * ${PASO_T.toFixed(2)};
        transformed = vec3(vX, cb.g + 0.14 + position.y * max(0.05, ca.r * 2.4 * uHondo), 1.12 + position.z * 0.24) * step(0.5, cb.g);
      `,
      cabezaF: 'varying float vX, vAlt; varying vec3 vCol; uniform float uJ;',
      brilla: `
          float ya = step(vX, uJ);
          totalEmissiveRadiance += vCol * (mix(0.14, 0.9 + 0.5 * uGra, ya) + 2.0 * ya * exp(-abs(vX - uJ) * 0.9)) * (1.0 - 0.8 *
            vAlt);
        `,
    }),
  );
  alta.frustumCulled = false;
  g.add(alta);

  function piramide(base) {
    const niveles = [base];
    for (let k = 0; k < PISOS - 1; k++) {
      const a = niveles[k],
        b = new Float32Array(Math.max(1, Math.ceil(a.length / 2)));
      for (let i = 0; i < b.length; i++) {
        b[i] = Math.max(a[2 * i], a[2 * i + 1] ?? 0);
      }
      niveles.push(b);
    }
    let n = 0;
    const sal = V.uSal.value;
    for (let k = 0; k < PISOS; k++) {
      sal[k] = n;
      n += niveles[k].length;
    }
    sal[PISOS] = n;
    texP?.dispose();
    texP = flotante(n);
    for (let k = 0; k < PISOS; k++) {
      for (let i = 0; i < niveles[k].length; i++) {
        texP.image.data[4 * (sal[k] + i)] = niveles[k][i];
      }
    }
    texP.needsUpdate = true;
    V.uP.value = texP;
  }
  const api = {
    grupo: g,
    V,
    partes: { abajo, arriba, suelo, frente, tierra, boveda, techos, cable, alta },
    largo: 0,
    // before there is a level: the wave alone, `n` columns with their height
    soloOnda(alturas, seccionDe) {
      const n = alturas.length;
      piramide(alturas);
      texA?.dispose();
      texA = flotante(n);
      for (let i = 0; i < n; i++) {
        texA.image.data[4 * i] = alturas[i];
        texA.image.data[4 * i + 3] = seccionDe ? seccionDe(i / n) : 4;
      }
      texA.needsUpdate = true;
      V.uA.value = texA;
      V.uTope.value = n * PASO_T;
      api.largo = n * PASO_T;
      nivel = null;
    },
    cargar(n, a) {
      nivel = n;
      const m = n.piso.length,
        alt = new Float32Array(m);
      texA?.dispose();
      texB?.dispose();
      texA = flotante(m);
      texB = flotante(m);
      const A = texA.image.data,
        B = texB.image.data;
      let q = 0,
        p = 0;
      const xp = Array.from(a.pulsos, (t) => n.X(t));
      for (let i = 0; i < m; i++) {
        const x = i * PASO_T;
        while (q + 1 < n.tramos.length && x >= n.tramos[q + 1].x0) {
          q++;
        }
        const tr = n.tramos[q],
          t = tr.t0 + (x - tr.x0) / tr.v;
        alt[i] = Math.pow(pico(a, t, t + PASO_T / tr.v), 0.85);
        let s = 0;
        while (s + 1 < a.secciones.length && t >= a.secciones[s + 1].t0) {
          s++;
        }
        A[4 * i] = alt[i];
        A[4 * i + 1] = n.piso[i];
        A[4 * i + 2] = n.cielo[i];
        A[4 * i + 3] = (a.secciones[s]?.tipo ?? 4) + 8 * tr.modo;
        while (p + 1 < xp.length && Math.abs(xp[p + 1] - x - PASO_T / 2) < Math.abs(xp[p] - x - PASO_T / 2)) {
          p++;
        }
        B[4 * i] = n.cuerda[i] ?? 0;
        B[4 * i + 1] = tr.techo;
        B[4 * i + 2] = Math.floor((xp[p] ?? -99) * 256) + (a.lugar[p] === 0 ? 0.75 : 0.25);
        B[4 * i + 3] = t;
      }
      texA.needsUpdate = texB.needsUpdate = true;
      partesDe(n, a);
      V.uA.value = texA;
      V.uB.value = texB;
      piramide(alt);
      V.uTope.value = n.largo;
      api.largo = n.largo;
      techos.clear();
      n.tramos.forEach((t, i) => {
        if (t.techo > 0) {
          const x1 = n.tramos[i + 1]?.x0 ?? n.largo,
            w = new THREE.Mesh(gTecho, mTecho);
          w.position.set(t.x0, t.techo, -7);
          w.scale.set(x1 - t.x0, 4.2, 8.1);
          w.receiveShadow = false;
          techos.add(w);
        }
      });
    },
    // tallest bar between two places of the wave
    altura(x0, x1) {
      const d = texA.image.data,
        n = d.length / 4,
        i1 = Math.min(n - 1, Math.floor(x1 / PASO_T));
      let m = 0;
      for (let i = Math.max(0, Math.floor(x0 / PASO_T)); i <= i1; i++) {
        m = Math.max(m, d[4 * i]);
      }
      return m;
    },
    colores(mundo) {
      mundo.secciones.forEach((s, i) => {
        V.uSec.value[i].copy(s.acento);
      });
    },
    get alto() {
      return 2.7 * V.uHondo.value;
    },
    aspecto(v) {
      V.uHondo.value = v < 1 ? Math.min(2.6, 1.15 / v) : 1;
    },
    // normal play: real scale, only what is around the camera
    mover({ x, cx, ancho }) {
      const b = Math.floor((cx - ancho) / PASO_T);
      V.uJ.value = x;
      if (V.uSuelo.value === 1) {
        V.uBase.value = b;
        V.uPaso.value = PASO_T;
        V.uNiv.value = 0;
        V.uMez.value = 1;
        V.uEsc.value = 1;
        V.uDes.value = 0;
        V.uDobla.value = 0;
        V.uAlto.value = api.alto;
        abajo.geometry.instanceCount = Math.min(N, Math.ceil((2 * ancho) / PASO_T));
      }
      const nt = Math.min(260, Math.ceil((2 * ancho) / PASO_T));
      V.uBaseT.value = b;
      for (const m of [tierra, boveda, alta]) {
        m.geometry.instanceCount = nt;
      }
      V.uBaseC.value = Math.max(0, x - 22);
      suelo.position.set(cx, 0, -3.95);
      suelo.scale.set(ancho * 2.4, 1, 10.1);
      frente.position.set(cx, -2.3 * V.uHondo.value, 1.1);
      frente.scale.set(ancho * 2.4, 4.6 * V.uHondo.value, 1);
      for (const t of techos.children) {
        t.visible = t.position.x < cx + ancho && t.position.x + t.scale.x > cx - ancho;
      }
    },
    // which ways of moving are near, to skip what cannot be seen
    cerca(x0, x1) {
      let vuela = false,
        cuerda = false,
        techo = false;
      if (nivel) {
        nivel.tramos.forEach((t, i) => {
          const f = nivel.tramos[i + 1]?.x0 ?? nivel.largo;
          if (t.x0 < x1 && f > x0) {
            vuela ||= t.modo === NAVE || t.modo === ONDA;
            cuerda ||= t.modo === CUERDA;
            techo ||= t.modo === BOLA || t.modo === INVERTIDO || t.modo === NAVE || t.modo === ONDA;
          }
        });
      }
      const si = V.uSuelo.value === 1;
      tierra.visible = boveda.visible = vuela && si;
      cable.visible = cuerda && si;
      alta.visible = techo && si;
    },
  };
  return api;
}
