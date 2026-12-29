// The light every material shares, as one set of uniforms: probes for what is baked, one living spotlight with a shadow (the camera that is
// looking), four small lamps without one, and the smooth shade that bodies leave on the floor and walls.
import * as THREE from 'three';

const v3 = () => new THREE.Vector3(), v4 = (...a) => new THREE.Vector4(...a), lista = (n, f) => Array.from({ length: n }, f);
export const CAPS = 21;
export const U = {
  uTiempo: { value: 0 }, uCuadro: { value: 0 }, uCerca: { value: 0 }, uMira: { value: new THREE.Vector4(0, 0, 0, 0) }, uContra: { value: v3() }, uOjo: { value: v3() }, uPx: { value: 0.0008 }, uCapas: { value: new THREE.Vector4(1, 1, 0, 0) }, // strength of each baked layer: night, mains, show
  uFP: { value: v3() }, uFD: { value: v3() }, uFC: { value: v3() }, uFA: { value: new THREE.Vector2(0.7, 0.85) }, uFM: { value: new THREE.Matrix4() }, tFS: { value: null }, uFK: { value: 1 },
  uLP: { value: lista(4, () => v4(0, -99, 0, 1)) }, uLC: { value: lista(4, v3) }, uCA: { value: lista(CAPS, () => v4(0, -99, 0, 0)) }, uCB: { value: lista(CAPS, () => v4(0, -99, 0, 0)) }, uCE: { value: lista(3, () => v4(0, -99, 0, 0)) },
  tEnt: { value: null }, uEntK: { value: 1 }, tDet: { value: null }, tDetN: { value: null }, uNiebla: { value: v4(0.02, 0.022, 0.04, 0.012) },
};
export const GLSL_LUZ = /* glsl */`
  uniform vec3 uContra; uniform float uCuadro, uCerca; uniform vec4 uMira; float puntea() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * uCuadro, vec2(0.06711056, 0.00583715)))); }
  uniform float uTiempo, uFK, uEntK; uniform vec3 uOjo, uFP, uFD, uFC; uniform vec4 uCapas, uNiebla; uniform vec2 uFA; uniform mat4 uFM; uniform highp sampler2DShadow tFS; uniform vec4 uLP[4]; uniform vec3 uLC[4]; uniform samplerCube tEnt;
  float azar(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  float sombraFoco(vec3 p, vec3 n) {
    vec4 q = uFM * vec4(p + n * 0.012, 1.0); vec3 s = q.xyz / q.w; if (q.w <= 0.0 || any(greaterThan(abs(s.xy - 0.5), vec2(0.5)))) { return 0.0; }
    float a = azar(gl_FragCoord.xy) * 6.2832, r = 0.0; mat2 g = mat2(cos(a), sin(a), -sin(a), cos(a)); s.z -= 0.0006;
    r += texture(tFS, vec3(s.xy + g * vec2(0.35, 0.1) * 0.0032, s.z)); r += texture(tFS, vec3(s.xy + g * vec2(-0.6, 0.45) * 0.0032, s.z)); r += texture(tFS, vec3(s.xy + g * vec2(0.1, -0.85) * 0.0032, s.z)); r += texture(tFS, vec3(s.xy + g * vec2(-0.15, 0.95) * 0.0032, s.z)); r += texture(tFS, vec3(s.xy, s.z)); return r * 0.2;
  }
  // light of the spot that reaches a point, before asking about its surface
  vec3 focoEn(vec3 p, vec3 n, out vec3 l) { vec3 d = uFP - p; float r = length(d); l = d / r; float c = smoothstep(uFA.x, uFA.y, dot(-l, uFD)); if (c <= 0.0 || uFC.r + uFC.g + uFC.b <= 0.0) { return vec3(0); } return uFC * c / (1.0 + 0.16 * r * r) * sombraFoco(p, n); }
  float D(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0; return a2 / (3.14159 * d * d + 1e-5); }
  float V(float nl, float nv, float a) { float k = a * 0.5 + 0.02; return 0.25 / ((nl * (1.0 - k) + k) * (nv * (1.0 - k) + k)); }
  vec3 F(vec3 f0, float vh) { return f0 + (1.0 - f0) * pow(1.0 - vh, 5.0); }
  vec3 una(vec3 n, vec3 v, vec3 l, vec3 c, vec3 dif, vec3 f0, float a) { float nl = max(dot(n, l), 0.0); if (nl <= 0.0) { return vec3(0); } vec3 h = normalize(l + v); float nv = max(dot(n, v), 0.03); return c * nl * (dif + D(max(dot(n, h), 0.0), a) * V(nl, nv, a) * F(f0, max(dot(v, h), 0.0))); }
  vec3 reflejo(vec3 n, vec3 v, vec3 f0, float rug) { vec3 r = reflect(-v, n); float nv = max(dot(n, v), 0.0); vec3 e = textureLod(tEnt, r, rug * 6.0).rgb * uEntK; vec2 ab = vec2(-1.04, 1.04) * (min((1.0 - rug) * (1.0 - rug), exp2(-9.28 * nv)) * (1.0 - rug) + rug * -0.0275 + 0.0425) + vec2(rug * -0.572 + 1.04, rug * 0.022 - 0.04); return e * (f0 * ab.x + ab.y); }
  vec3 bruma(vec3 c, float d) { float k = 1.0 - exp(-d * uNiebla.w); return mix(c, uNiebla.rgb, k); }
`;

// Layers of pictures in one texture. The pictures go straight to the card, so nothing is multiplied by its transparency on the way.
export async function capasDeTextura(render, bajar, rutas, lado, { srgb = true, aniso = 8 } = {}) {
  const t = new THREE.DataArrayTexture(null, lado, lado, rutas.length); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.source.dataReady = false; t.needsUpdate = true;
  const gl = render.getContext(), fotos = await Promise.all(rutas.map(async (r) => createImageBitmap(new Blob([await bajar(r)], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeWidth: lado, resizeHeight: lado, resizeQuality: 'high' })));
  render.initTexture(t); const h = render.properties.get(t).__webglTexture; render.state.activeTexture(gl.TEXTURE0); render.state.bindTexture(gl.TEXTURE_2D_ARRAY, h); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  fotos.forEach((f, i) => { gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, lado, lado, 1, gl.RGBA, gl.UNSIGNED_BYTE, f); f.close(); }); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); return t;
}
