// The sand of the sandbox. C++ owns the field of heights; here it is copied to the video card tile by tile and drawn with a mesh that is finer near the camera.
import * as THREE from 'three';

const NIVELES = 5, MEDIO = 64; // cells from the middle to the edge of each level

function malla(paso, mat) { // rings that double their step; the odd points of every outer edge sit on the line of their neighbours, so there are no cracks
  const pos = [], borde = [], ind = [], lugar = new Map(); const punto = (x, z, bx, bz) => { const k = `${x},${z},${bx},${bz}`; if (!lugar.has(k)) { lugar.set(k, pos.length / 3); pos.push(x, 0, z); borde.push(bx, bz); } return lugar.get(k); };
  for (let n = 0; n < NIVELES; n++) { const d = paso * 2 ** n, M = MEDIO; for (let j = -M; j < M; j++) { for (let i = -M; i < M; i++) {
    if (n && i >= -M / 2 && i < M / 2 && j >= -M / 2 && j < M / 2) { continue; }
    const v = (a, b) => punto(a * d, b * d, Math.abs(b) === M && a & 1 ? d : 0, Math.abs(a) === M && b & 1 ? d : 0), p = v(i, j), q = v(i + 1, j), r = v(i, j + 1), s = v(i + 1, j + 1); if ((i + j) & 1) { ind.push(p, r, q, q, r, s); } else { ind.push(p, r, s, p, s, q); }
  } } }
  const n = pos.length / 3, g = new THREE.BufferGeometry(), t = new Uint8Array(n * 4), nor = new Float32Array(n * 3); for (let i = 0; i < n; i++) { t.set([mat.color[0], mat.color[1], mat.color[2], mat.indice], i * 4); nor[i * 3 + 1] = 1; }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('borde', new THREE.BufferAttribute(new Float32Array(borde), 2)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('luzuv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('tinte', new THREE.BufferAttribute(t, 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(ind), 1)); return g;
}
// the place of every point in the light map is a plain function of where it is: found with four points of the baked mesh
function afin(t, ids) {
  let A = Array.from({ length: 4 }, () => [0, 0, 0, 0, 0, 0]); for (const id of ids) { const p = t[`p${id}`], l = t[`l${id}`]; for (let i = 0; i < p.length / 3; i += 7) { const f = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2], 1], b = [l[i * 2] / 65535, l[i * 2 + 1] / 65535]; for (let r = 0; r < 4; r++) { for (let c = 0; c < 4; c++) { A[r][c] += f[r] * f[c]; } A[r][4] += f[r] * b[0]; A[r][5] += f[r] * b[1]; } } }
  for (let c = 0; c < 4; c++) { let m = c; for (let r = c + 1; r < 4; r++) { if (Math.abs(A[r][c]) > Math.abs(A[m][c])) { m = r; } } [A[c], A[m]] = [A[m], A[c]]; for (let r = 0; r < 4; r++) { if (r === c) { continue; } const k = A[r][c] / A[c][c]; for (let q = c; q < 6; q++) { A[r][q] -= k * A[c][q]; } } }
  return [0, 1].map((e) => new THREE.Vector4(...A.map((f, i) => f[4 + e] / f[i])));
}
const COMUN = 'uniform highp sampler2D tArena; uniform vec4 uAr; uniform vec2 uCentro; vec4 arena(vec2 p) { return textureLod(tArena, (p - uAr.xy) * uAr.z + uAr.w, 0.0); }';
// where the race goes, seen from above: that sand is paler and flattened, the rest is darker and stays behind
function trazo(t, x0, z0, lado) {
  const M = 512, d = new Uint8Array(M * M), cel = lado / M, c = t.camino, n = t.nCamino ?? c.length / 10;
  for (let i = 0; i < n; i++) { const x = (c[i * 10] - x0) / cel, z = (c[i * 10 + 2] - z0) / cel, a = c[i * 10 + 6] / cel, f = 2.4 / cel, r = Math.ceil(a + f); if (c[i * 10 + 7] & 2) { continue; } for (let v = Math.max(0, Math.floor(z - r)); v <= Math.min(M - 1, z + r); v++) { for (let u = Math.max(0, Math.floor(x - r)); u <= Math.min(M - 1, x + r); u++) { const q = Math.max(0, Math.min(1, (a + f - Math.hypot(u - x, v - z)) / (2 * f))), w = v * M + u; d[w] = Math.max(d[w], Math.round(q * 255)); } } }
  const o = new THREE.DataTexture(d, M, M, THREE.RedFormat); o.minFilter = o.magFilter = THREE.LinearFilter; o.unpackAlignment = 1; o.needsUpdate = true; return o;
}
export function crearArena(render, materia, t, simula) {
  const m = simula.m, N = m._ladoArena(), [x0, z0, paso] = t.ambiente.arena, L = 80, ids = t.mallas.filter((q) => q.grupo === 'arena').map((q) => q.id), [lu, lv] = afin(t, ids), c0 = t[`c${ids[0]}`], tope = t.mallas.find((q) => q.grupo === 'arena').tope;
  const tex = new THREE.DataTexture(new Uint16Array(N * N * 4), N, N, THREE.RGBAFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const via = trazo(t, x0, z0, paso * N), uni = { tVia: { value: via }, tArena: { value: tex }, uAr: { value: new THREE.Vector4(x0, z0, 1 / (paso * N), 0.5 / N) }, uCentro: { value: new THREE.Vector2() }, uLimite: { value: new THREE.Vector4(x0 + paso, z0 + paso, x0 + (N - 2) * paso, z0 + (N - 2) * paso) }, uLu: { value: lu }, uLv: { value: lv } };
  const mat = materia.material({ estatico: true, tope, lados: THREE.FrontSide, uniforms: uni, define: { ARENOSO: 1 },
    deforma: { declara: `in vec2 borde; uniform vec4 uLimite, uLu, uLv; ${COMUN}`, uv: 'q', luz: 'vec2(dot(vec4(p, 1.0), uLu), dot(vec4(p, 1.0), uLv))',
      haz: 'vec2 q = clamp(p.xz + uCentro, uLimite.xy, uLimite.zw); p = vec3(q.x, 0.5 * (arena(q - borde).r + arena(q + borde).r), q.y); { float e = 0.5; n = normalize(vec3(arena(q - vec2(e, 0)).r - arena(q + vec2(e, 0)).r, 2.0 * e, arena(q - vec2(0, e)).r - arena(q + vec2(0, e)).r)); }' },
    extra: { declara: `${COMUN} uniform sampler2D tVia; float surco = 1.0; float azarA(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }`, mancha: `
      { vec2 q = vPos.xz; vec4 a = arena(q); float e = mix(0.16, 0.6, clamp(dist / 60.0, 0.0, 1.0)); vec3 na = normalize(vec3(arena(q - vec2(e, 0)).r - arena(q + vec2(e, 0)).r, 2.0 * e, arena(q - vec2(0, e)).r - arena(q + vec2(0, e)).r));
        float lejos = clamp(1.0 - dist / 70.0, 0.0, 1.0); vec4 g1 = texture(tNormal, vec3(q * 0.93, capa)), g2 = texture(tRuido, q * 0.31); vec3 gn = vec3(g1.x - 0.5, 0.0, g1.y - 0.5) * 0.55 * lejos;
        N = normalize(na + (N - Ng) * 0.8 + gn * (1.0 - 0.6 * a.b)); Ng = na;
        // pits are darker, what was dug shows the damp sand below, packed sand is smoother
        // on a steep side the picture is projected from the side, not from above: it does not stretch
        vec2 qg = q; { bool x = abs(na.x) > abs(na.z); vec2 l = x ? vec2(q.y, vPos.y) : vec2(q.x, vPos.y); vec3 px3 = dFdx(vPos), py3 = dFdy(vPos); vec2 lx = (x ? vec2(px3.z, px3.y) : vec2(px3.x, px3.y)) / A.y, ly = (x ? vec2(py3.z, py3.y) : vec2(py3.x, py3.y)) / A.y; float emp = 1.0 - smoothstep(0.52, 0.76, na.y); vec3 ca = texture(tColor, vec3(q / A.y, capa)).rgb; if (emp > 0.0) { vec3 cb = textureGrad(tColor, vec3(l / A.y, capa), lx, ly).rgb; col *= mix(vec3(1.0), cb / max(ca, vec3(0.06)), emp); } qg = mix(q, l, step(0.5, emp)); }
        float hondo = (arena(q + vec2(0.55, 0.0)).r + arena(q - vec2(0.55, 0.0)).r + arena(q + vec2(0.0, 0.55)).r + arena(q - vec2(0.0, 0.55)).r) * 0.25 - a.r; col *= 1.0 - clamp(hondo * 1.7, -0.10, 0.5); col *= mix(vec3(1.0), vec3(0.80, 0.74, 0.68), smoothstep(0.04, 0.22, -a.a) * 0.8 + a.b * 0.22);
        float via = smoothstep(0.25, 0.75, texture(tVia, (q - uAr.xy) * uAr.z).r + (g2.g - 0.5) * 0.35); col *= mix(vec3(0.74, 0.66, 0.58), vec3(1.07, 1.06, 1.05), via);
        // the low sun is stopped by the edges of the marks
        vec2 s = uSol.xz / max(uSol.y, 0.2); for (int i = 1; i <= 4; i++) { float k = float(i * i) * 0.055 + 0.05 * sitio; surco *= 1.0 - 0.75 * smoothstep(0.0, 0.10, arena(q + s * k).r - a.r - k); }
        // grains that shine and grains that do not
        // one by one, while they are wider than a pixel: this is what says how small the karts are
        { float px = length(fwidth(vPos)); for (int i = 0; i < 2; i++) { float k = i == 0 ? 27.0 : 10.5, ve = 1.0 - smoothstep(0.30, 1.0, px * k); if (ve <= 0.0) { continue; } vec2 u = qg * k + 0.6 * sin(qg.yx * k * 0.37), c = floor(u), f = fract(u) - 0.5; float h = azarA(c + float(i) * 17.0), h2 = azarA(c.yx + 5.3); f -= (vec2(h2, fract(h * 7.0)) - 0.5) * 0.4; float bulto = 1.0 - smoothstep(0.18, 0.48, length(f)); if (i == 1) { bulto *= step(0.86, h2); } vec3 tono = h < 0.16 ? vec3(0.50, 0.40, 0.31) : h < 0.40 ? vec3(1.10, 0.90, 0.66) : h < 0.80 ? vec3(1.06, 1.02, 0.96) : vec3(1.42, 1.38, 1.30); col *= mix(vec3(1.0), i == 0 ? mix(vec3(0.74), tono, bulto) : mix(vec3(1.0), tono, bulto), ve * (i == 0 ? 0.72 : 1.0)); N = normalize(N + vec3(f.x, 0.0, f.y) * bulto * ve * 1.1); } }
        float grano = texture(tRuido, q * 1.7).g; col *= 0.86 + 0.28 * grano; rug = mix(0.92, 0.62, step(0.86, texture(tRuido, q * 2.9 + 0.4).b) * lejos);
        float moja = smoothstep(0.02, 0.40, a.g + (g2.g - 0.5) * 0.22), agua = smoothstep(0.42, 0.60, a.g + (g2.r - 0.5) * 0.10); col *= mix(vec3(1.0), vec3(0.42, 0.37, 0.33), moja); rug = mix(rug, 0.42, moja * 0.7);
        if (agua > 0.0) { vec2 o = vec2(0.0); for (int i = 0; i < 3; i++) { float w = float(i) * 2.1 + 0.7; vec2 dd = vec2(cos(w), sin(w)); o += dd * cos(dot(q, dd) * (1.9 + float(i) * 1.3) + uTiempo * (2.4 + float(i))) * 0.022; } vec3 pl = normalize(vec3(o.x, 1.0, o.y)); N = normalize(mix(N, pl, agua)); Ng = normalize(mix(Ng, vec3(0, 1, 0), agua)); rug = mix(rug, 0.06, agua); col *= mix(vec3(1.0), vec3(0.50, 0.62, 0.66), agua); B.y = agua; B.x = 0.0; } }` } });
  const o = new THREE.Mesh(malla(paso, { color: [c0[0], c0[1], c0[2]], indice: c0[3] }), mat); o.frustumCulled = false; o.matrixAutoUpdate = false; const gl = render.getContext(), dir = new THREE.Vector3(); let nuevo = true;
  function sube(tope2) { const k = m._arenaCambios(tope2); if (!k) { return 0; } const pt = render.properties.get(tex).__webglTexture; if (!pt) { render.initTexture(tex); } const real = render.properties.get(tex).__webglTexture, cual = new Int32Array(m.HEAPF32.buffer, m._pArenaCuales(), k), base = m._pArenaPaquete(); render.state.bindTexture(gl.TEXTURE_2D, real); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); for (let i = 0; i < k; i++) { gl.texSubImage2D(gl.TEXTURE_2D, 0, cual[i] % (N / L) * L, Math.floor(cual[i] / (N / L)) * L, L, L, gl.RGBA, gl.HALF_FLOAT, new Uint16Array(m.HEAPF32.buffer, base + i * L * L * 8, L * L * 4)); } render.state.unbindTexture(); return k; }
  return {
    malla: o, mat, sube,
    cuadro(cam) { if (nuevo) { nuevo = false; while (sube(16)) { /* the whole field, once */ } } else { sube(12); } cam.getWorldDirection(dir); const l = Math.hypot(dir.x, dir.z) || 1, q = paso * 2 ** (NIVELES - 1); uni.uCentro.value.set(Math.round((cam.position.x + dir.x / l * 9) / q) * q, Math.round((cam.position.z + dir.z / l * 9) / q) * q); },
    entera() { nuevo = true; },
    soltar() { o.removeFromParent(); o.geometry.dispose(); materia.soltar(mat); tex.dispose(); via.dispose(); },
  };
}
