// How everything looks: one shader for the whole world and another build of it for what moves.
// The still world reads its light from the baked map; what moves reads it from a grid of light in the air. Both share the sun, the soft shadow of the toys and the reflections.
import * as THREE from 'three';
import { baja } from './red.js';

const VERT = `
#ifdef ESTATICO
  in vec2 luzuv; out vec2 vLuz;
#endif
in vec4 tinte; out vec3 vPos, vNor, vCol, vObj, vNob; out vec2 vUv; flat out int vMat; out float vOcl;
#ifdef OCLUSION
  in float ocl;
#endif
#ifdef USE_INSTANCING
  in vec3 iTinte;
#endif
uniform float uTope; uniform vec3 uAplasta;
#ifdef DEFORMA
  DEFORMA_DECLARA
#endif
void main() {
  vec3 p = position, n = normal; vObj = p; vNob = n; vOcl = 1.0;
  #ifdef OCLUSION
    vOcl = ocl;
  #endif
  #ifdef DEFORMA
    DEFORMA_HAZ
  #endif
  vCol = tinte.rgb * tinte.rgb * uTope; vMat = int(tinte.a * 255.0 + 0.5); vUv = UV_DE;
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
    m = modelMatrix * instanceMatrix; vCol *= iTinte;
  #endif
  mat3 m3 = mat3(m); vec3 e = vec3(dot(m3[0], m3[0]), dot(m3[1], m3[1]), dot(m3[2], m3[2])); vNor = normalize(m3 * (n / max(e, vec3(1e-8)))); vObj *= sqrt(e);
  vec4 w = m * vec4(p, 1.0); vPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
  #ifdef ESTATICO
    vLuz = LUZ_DE;
  #endif
}`;

const FRAG = `
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler3D; precision highp sampler2DShadow;
in vec3 vPos, vNor, vCol, vObj, vNob; in vec2 vUv; flat in int vMat; in float vOcl; out vec4 fuera;
uniform sampler2DArray tColor, tNormal; uniform sampler2D tEstampas, tRuido; uniform sampler3D tShR, tShG, tShB; uniform samplerCube tCubo; uniform sampler2DShadow tSombra;
uniform vec4 uA[32], uB[32]; uniform vec3 uSol, uSolC, uShLo, uShMed, uCajaMin, uCajaMax, uOjo, uDirS; uniform mat4 uSombraM; uniform float uEspejo, uLumOjo, uAlfa, uDestello, uSombraF, uVela, uVelo; uniform vec4 uYo; uniform vec3 uBrilla;
#ifdef ESTATICO
  in vec2 vLuz; uniform sampler2D tLuz, tSol; uniform vec2 uLuzK;
#else
  uniform sampler2DShadow tSombraSol; uniform mat4 uSolM;
#endif
FRAG_EXTRA
const float PI = 3.14159265;
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float trama(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void sondas(vec3 p, out vec4 r, out vec4 g, out vec4 b) { vec3 t = (p - uShLo) * uShMed; r = textureLod(tShR, t, 0.0); g = textureLod(tShG, t, 0.0); b = textureLod(tShB, t, 0.0); }
vec3 baja(vec3 n, vec4 r, vec4 g, vec4 b) { return max(vec3(r.x + dot(r.yzw, n), g.x + dot(g.yzw, n), b.x + dot(b.yzw, n)), 0.06 * vec3(r.x, g.x, b.x)); }
float suave(sampler2DShadow t, vec3 s, float radio, float giro) { // soft edge from a few taps, turned a little in every pixel
  if (any(lessThan(s, vec3(0.0))) || any(greaterThan(s, vec3(1.0)))) { return 1.0; } float v = 0.0;
  for (int i = 0; i < TOMAS; i++) { float a = float(i) * 2.399963 + giro, q = sqrt((float(i) + 0.5) / float(TOMAS)) * radio; v += texture(t, vec3(s.xy + vec2(cos(a), sin(a)) * q, s.z)); } return v / float(TOMAS);
}
vec2 lobulo(float rug, float nv) { vec4 r = rug * vec4(-1, -0.0275, -0.572, 0.022) + vec4(1, 0.0425, 1.04, -0.04); float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y; return vec2(-1.04, 1.04) * a + r.zw; }
float ggx(vec3 n, vec3 v, vec3 l, float rug) { vec3 h = normalize(v + l); float a = rug * rug, a2 = a * a, nh = max(dot(n, h), 0.0), d = nh * nh * (a2 - 1.0) + 1.0, nl = max(dot(n, l), 0.0), nv = max(dot(n, v), 1e-3), k = a * 0.5; return a2 / (PI * d * d) * 0.25 / ((nl * (1.0 - k) + k) * (nv * (1.0 - k) + k)); }
vec3 espejo(vec3 p, vec3 r, float rug) { vec3 a = (uCajaMax - p) / r, b = (uCajaMin - p) / r, m = max(a, b); float t = min(m.x, min(m.y, m.z)); return textureLod(tCubo, p + r * max(t, 0.0) - uOjo, rug * 7.0).rgb; }
void main() {
  vec4 A = uA[vMat], B = uB[vMat]; vec3 N = dot(vNor, vNor) > 1e-12 ? normalize(vNor) : normalize(cross(dFdx(vPos), dFdy(vPos))), V = normalize(cameraPosition - vPos); if (!gl_FrontFacing) { N = -N; } vec3 Ng = N; vec3 col = vCol; float rug = A.z, metal = A.w, dist = distance(cameraPosition, vPos), sitio = trama(gl_FragCoord.xy); vec3 emite = vec3(0.0); float tapa = 1.0;
  #ifdef FUERA
    fuera = vec4(texture(tEstampas, vUv).rgb * vCol, 1.0); return;
  #endif
  if (B.w > 0.5) { fuera = vec4(vCol * (1.0 + uDestello), 1.0); return; }
  // ---- surface
  vec4 nm; vec3 T, Bt; float capa = A.x;
  #ifdef TRES_CARAS
    if (uVelo > 0.0 && sitio < uVelo) { discard; } // a rival between the lens and your kart: all of it goes, in an instant
    if (uVelo < 0.0 && uYo.w > 0.0) { vec3 al = uYo.xyz - cameraPosition, de = vPos - cameraPosition; float q = dot(de, al) / dot(al, al); if (q < 0.9 && sitio > smoothstep(1.2, 2.4, length(de - al * q) + smoothstep(0.80, 0.9, q) * 2.4)) { discard; } } // a loose piece in front of your kart opens a window
    if (uVela > 0.0 && dist < uVela && sitio > smoothstep(uVela * 0.45, uVela, dist)) { discard; } // a toy stuck to the lens lets see the road
    // carved toys have no flat map: the grain is projected from the three sides of the object
    vec3 w3 = pow(abs(dot(vNob, vNob) > 1e-12 ? normalize(vNob) : vec3(0, 1, 0)), vec3(6.0)); w3 /= w3.x + w3.y + w3.z; vec3 q = vObj * 3.5 / A.y; vec3 c0 = vec3(0.0); nm = vec4(0.0); vec2 u3 = w3.x > max(w3.y, w3.z) ? q.zy : w3.y > w3.z ? q.xz : q.xy;
    c0 = texture(tColor, vec3(q.zy, capa)).rgb * w3.x + texture(tColor, vec3(q.xz, capa)).rgb * w3.y + texture(tColor, vec3(q.xy, capa)).rgb * w3.z; nm = texture(tNormal, vec3(q.zy, capa)) * w3.x + texture(tNormal, vec3(q.xz, capa)) * w3.y + texture(tNormal, vec3(q.xy, capa)) * w3.z; col *= c0 / 0.4; vec2 uvt = u3;
  #else
    vec2 uvt = vUv; if (capa == 16.0) { vec4 e = texture(tEstampas, vUv); col *= e.rgb; nm = vec4(0.5, 0.5, 0.5, 1.0); uvt = vUv * 90.0; } else { uvt = vUv / A.y; vec3 c0 = texture(tColor, vec3(uvt, capa)).rgb / 0.4; float g = texture(tRuido, vUv * 0.0137).r; col *= c0 * (0.86 + 0.28 * g); nm = texture(tNormal, vec3(uvt, capa)); }
  #endif
  vec2 nx = nm.xy * 2.0 - 1.0; rug *= nm.z * 2.0;
  #ifdef CERCA // seen from a hand away, even plastic has pores
    float cerca = clamp(1.0 - dist / 16.0, 0.0, 1.0); if (cerca > 0.0 && capa != 16.0) { vec4 f = texture(tNormal, vec3(uvt * 4.7 + 0.31, capa)); nx += (f.xy * 2.0 - 1.0) * 0.55 * cerca; rug *= mix(1.0, f.z * 2.0, 0.4 * cerca);
      // one picture covers what a hand covers, and the camera is a finger away: the same surface again, five times smaller and without its big stains, gives back the pores. Wood gets the most: it is the road
      
      #ifdef TRES_CARAS
        vec2 ud = uvt * 4.7 + 0.31;
      #else
        vec2 ud = capa < 3.5 ? vUv / 5.2 + 0.31 : uvt * 4.7 + 0.31;
      #endif
      vec3 fino = texture(tColor, vec3(ud, capa)).rgb, llano = texture(tColor, vec3(ud, capa), 5.0).rgb; col *= mix(vec3(1.0), clamp(fino / max(llano, vec3(0.02)), 0.4, 1.7), cerca * (capa < 3.5 ? 1.0 : 0.6)); }
  #endif
  nx *= B.x; vec3 px = dFdx(vPos), py = dFdy(vPos); vec2 ux = dFdx(uvt), uy = dFdy(uvt); float dt = ux.x * uy.y - ux.y * uy.x; vec3 Tt = abs(dt) > 1e-12 ? (px * uy.y - py * ux.y) * sign(dt) : vec3(1, 0, 0); T = Tt - Ng * dot(Tt, Ng); float lt = length(T); T = lt > 1e-9 ? T / lt : normalize(cross(Ng, vec3(0.31, 0.2, 0.9))); Bt = cross(Ng, T) * (abs(dt) > 1e-12 && dot(cross(Ng, T), (py * ux.x - px * uy.x) * sign(dt)) < 0.0 ? -1.0 : 1.0); N = normalize(Ng + T * nx.x + Bt * nx.y);
  // ---- dust: it settles on what looks up, in soft patches, with a few loose fibres
  float polvo = 0.0; if (metal < 2.0) { vec4 r1 = texture(tRuido, vPos.xz * 0.021), r2 = texture(tRuido, vPos.xz * 0.19); polvo = smoothstep(0.55, 1.0, Ng.y) * smoothstep(0.36, 0.86, r1.r * 0.65 + r2.g * 0.42) * uPolvo; polvo += smoothstep(0.55, 1.0, Ng.y) * smoothstep(0.80, 0.86, r2.b) * 0.10 * uPolvo * clamp(1.0 - dist / 40.0, 0.0, 1.0); }
  col = mix(col, vec3(0.50, 0.46, 0.40), polvo); rug = mix(rug, 0.95, polvo); FRAG_MANCHA
  // smooth bumps far away would sparkle: what the picture can no longer show becomes roughness
  vec3 dn = fwidth(N); rug = clamp(sqrt(rug * rug + min(dot(dn, dn) * 0.35, 0.22)), 0.045, 1.0); float nv = clamp(dot(N, V), 1e-3, 1.0); // rounding can pass 1, and the power of a negative number is not a number: the glow spread that pixel over a square of 200
  // ---- light
  vec4 sr, sg, sb; sondas(vPos + Ng * 1.6, sr, sg, sb); vec3 dom = sr.yzw * 0.2126 + sg.yzw * 0.7152 + sb.yzw * 0.0722; float amb = lum(vec3(sr.x, sg.x, sb.x)), fuerza = length(dom); vec3 domD = dom / max(fuerza, 1e-5); fuerza = clamp(fuerza / max(amb, 1e-5), 0.0, 1.0);
  vec3 luz; float vis;
  #ifdef ESTATICO
    vec3 lm = (exp2(texture(tLuz, vLuz).rgb * uLuzK.y) - 1.0) * uLuzK.x; float ra = clamp(lum(baja(N, sr, sg, sb)) / max(lum(baja(Ng, sr, sg, sb)), 1e-4), 0.35, 2.2); luz = lm * ra; vis = texture(tSol, vLuz).r;
  #else
    luz = baja(N, sr, sg, sb) * vOcl; vec4 ss = uSolM * vec4(vPos + Ng * 0.08, 1.0); vis = suave(tSombraSol, ss.xyz, 0.0007, sitio * 6.2831853) * mix(1.0, vOcl, 0.5);
  #endif
  // the shadow of the toys follows the strongest light of the place
  vec4 sp = uSombraM * vec4(vPos + Ng * 0.05, 1.0); float som = mix(1.0, suave(tSombra, sp.xyz, uSombraR, sitio * 6.2831853), uSombraF * step(0.02, dot(Ng, uDirS)) );
  #ifdef ARENOSO
    vis *= surco;
  #endif
  luz *= 1.0 - (1.0 - som) * clamp(dot(domD, uDirS), 0.0, 1.0) * mix(0.35, 0.92, fuerza); vis *= som;
  float nl = max(dot(N, uSol), 0.0); vec3 sol = uSolC * vis; vec3 F0 = mix(vec3(0.04), col, metal), dif = col * (1.0 - metal);
  vec3 c = dif / PI * (luz + sol * mix(nl, nl * 0.6 + 0.4 * smoothstep(-0.3, 1.0, dot(N, uSol)), B.z)); 
  // soft fuzz on cloth, rug and felt catches the light at the edges
  c += dif / PI * (luz * 1.4 + sol * 0.5) * pow(1.0 - nv, 3.0) * B.z;
  float tapado = clamp(lum(luz) / uLumOjo, 0.0, 1.0) , abre = min(tapado * 1.35 + 0.05, 1.25); vec2 lo = lobulo(rug, nv); vec3 R = reflect(-V, N); R.y = abs(R.y) < 1e-4 ? 1e-4 : R.y; vec3 bril = espejo(vPos, R, rug) * uEspejo * abre;
  c += bril * (F0 * lo.x + lo.y) * vOcl; c += sol * nl * ggx(N, V, uSol, max(rug, 0.09)) * (F0 + (1.0 - F0) * 0.05);
  if (B.y > 0.0) { float bz = B.y * (1.0 - polvo * 0.8), fr = (0.04 + 0.96 * pow(1.0 - clamp(dot(Ng, V), 0.0, 1.0), 5.0)) * bz; vec3 Nb = normalize(mix(Ng, N, 0.25)); c = c * (1.0 - fr) + espejo(vPos, reflect(-V, Nb), 0.13) * uEspejo * abre * fr * vOcl + sol * max(dot(Nb, uSol), 0.0) * ggx(Nb, V, uSol, 0.16) * 0.05 * bz; }
  #ifdef TRES_CARAS // toys are lit like in a studio: some fill, and a thin cool light behind that cuts them out of the background
    c += dif / PI * luz * 0.22 + (vec3(sr.x, sg.x, sb.x) * vec3(0.80, 0.98, 1.22) * 0.30 + 0.012) * pow(1.0 - nv, 3.0) * mix(0.4, 1.0, vOcl) * (0.45 + 0.55 * clamp(N.y + 0.4, 0.0, 1.0));
  #endif
  c += uBrilla * (0.02 + 0.98 * pow(1.0 - nv, 4.0)); FRAG_FIN
  fuera = vec4(c, uAlfa);
}`;

const LADO_RUIDO = 256;
function ruido() { // four channels of soft noise that repeats, made once
  const n = LADO_RUIDO, d = new Uint8Array(n * n * 4); let s = 7919; const az = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let c = 0; c < 4; c++) { const suma = new Float32Array(n * n); let am = 1, tot = 0; for (let f = 4; f <= 128; f *= 2) { const g = Float32Array.from({ length: f * f }, az); for (let y = 0; y < n; y++) { for (let x = 0; x < n; x++) { const X = x / n * f, Y = y / n * f, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p, r) => g[(r % f) * f + p % f]; suma[y * n + x] += am * ((q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b); } } tot += am; am *= c === 2 ? 0.95 : 0.55; } for (let i = 0; i < n * n; i++) { d[i * 4 + c] = Math.max(0, Math.min(255, ((suma[i] / tot - 0.5) * 1.9 + 0.5) * 255)); } }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const nada3 = () => { const t = new THREE.Data3DTexture(new Uint8Array([90, 0, 0, 0]), 1, 1, 1); t.needsUpdate = true; return t; };

export function crearMateria() {
  const v = (value) => ({ value }), U = {
    tColor: v(null), tNormal: v(null), tEstampas: v(null), tRuido: v(ruido()), tShR: v(nada3()), tShG: v(nada3()), tShB: v(nada3()), tCubo: v(null), tSombra: v(null), tSombraSol: v(null), tLuz: v(null), tSol: v(null), uLuzK: v(new THREE.Vector2(1, 1)),
    uA: v(Array.from({ length: 32 }, () => new THREE.Vector4())), uB: v(Array.from({ length: 32 }, () => new THREE.Vector4())), uSol: v(new THREE.Vector3(0, 1, 0)), uSolC: v(new THREE.Vector3()), uShLo: v(new THREE.Vector3()), uShMed: v(new THREE.Vector3(1, 1, 1)), uCajaMin: v(new THREE.Vector3(-90, 0, -80)), uCajaMax: v(new THREE.Vector3(90, 122, 80)), uOjo: v(new THREE.Vector3(0, 20, 0)),
    uDirS: v(new THREE.Vector3(0, 1, 0)), uSombraM: v(new THREE.Matrix4()), uSolM: v(new THREE.Matrix4()), uSombraF: v(1), uSombraR: v(0.012), uEspejo: v(0), uLumOjo: v(1), uPolvo: v(0.42), uTiempo: v(0), uVela: v(0), uYo: v(new THREE.Vector4()),
  };
  const lista = new Set(), cada = { CERCA: 1, TOMAS: 9 };
  // o: { estatico, fuera, tresCaras, oclusion, transparente, tope, deforma: { declara, haz }, extra: { declara, mancha, fin }, uniforms }
  function material(o = {}) {
    const d = { ...cada }; if (o.estatico) { d.ESTATICO = 1; } if (o.fuera) { d.FUERA = 1; } if (o.tresCaras) { d.TRES_CARAS = 1; } if (o.oclusion) { d.OCLUSION = 1; } if (o.deforma) { d.DEFORMA = 1; } Object.assign(d, o.define);
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, defines: d, side: o.lados ?? (o.estatico ? THREE.DoubleSide : THREE.FrontSide), transparent: !!o.transparente, depthWrite: !o.transparente, uniforms: { ...U, uTope: v(o.tope ?? 1), uAplasta: v(new THREE.Vector3(1, 1, 1)), uAlfa: v(o.alfa ?? 1), uDestello: v(0), uBrilla: v(new THREE.Vector3()), uVelo: v(0), ...o.uniforms },
      vertexShader: VERT.replace('UV_DE', o.deforma?.uv ?? 'uv').replace('LUZ_DE', o.deforma?.luz ?? 'luzuv').replace('DEFORMA_DECLARA', o.deforma?.declara ?? '').replace('DEFORMA_HAZ', o.deforma?.haz ?? ''), fragmentShader: FRAG.replace('FRAG_EXTRA', `uniform float uPolvo, uSombraR, uTiempo; ${o.extra?.declara ?? ''}`).replace('FRAG_MANCHA', o.extra?.mancha ?? '').replace('FRAG_FIN', o.extra?.fin ?? '') });
    lista.add(m); return m;
  }
  return {
    U, material, tabla(t) { t.forEach((f, i) => { U.uA.value[i].set(f[0], f[1], f[2], f[3]); U.uB.value[i].set(f[4], f[5], f[6], f[7]); }); },
    nivel({ cerca, tomas }) { if (cada.CERCA === (cerca ? 1 : undefined) && cada.TOMAS === tomas) { return; } if (cerca) { cada.CERCA = 1; } else { delete cada.CERCA; } cada.TOMAS = tomas; for (const m of lista) { if (cerca) { m.defines.CERCA = 1; } else { delete m.defines.CERCA; } m.defines.TOMAS = tomas; m.needsUpdate = true; } },
    soltar(m) { lista.delete(m); m.dispose(); },
  };
}

// ---- pictures
export async function imagen(url, avance) { const b = await baja(url); avance?.(b.size); return createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
export async function pilas(ruta, n, lado, render, avance) { // both stacks: colour and relief, one layer for each kind of surface
  const lienzo = new OffscreenCanvas(lado, lado), x = lienzo.getContext('2d', { willReadFrequently: true }), color = new Uint8Array(lado * lado * 4 * n), normal = new Uint8Array(lado * lado * 4 * n);
  await Promise.all(Array.from({ length: n }, async (_, i) => { const id = String(i).padStart(2, '0'), [a, b] = await Promise.all([imagen(`${ruta}/${id}_c.webp`, avance), imagen(`${ruta}/${id}_n.webp`, avance)]); for (const [q, d] of [[a, color], [b, normal]]) { x.drawImage(q, 0, 0, lado, lado); d.set(x.getImageData(0, 0, lado, lado).data, i * lado * lado * 4); q.close(); } }));
  return [color, normal].map((d, i) => { const t = new THREE.DataArrayTexture(d, lado, lado, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = i ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, render.capabilities.getMaxAnisotropy()); t.needsUpdate = true; render.initTexture(t); t.source.data = { width: lado, height: lado, depth: n, data: null }; return t; });
}
export function deImagen(b, { color = false, mips = false, rojo = false, repite = false } = {}) { const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (rojo) { t.format = THREE.RedFormat; } t.generateMipmaps = mips; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter; if (repite) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } t.needsUpdate = true; return t; }
