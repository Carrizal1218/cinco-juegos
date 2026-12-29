// Draws the sculpted models: hands, tools, creatures and the airship, with the same light as the blocks.
import * as THREE from 'three';
import { CABEZA, RUIDO, LUZ } from './glsl.js';

const VS = /* glsl */`${CABEZA}
in highp uvec4 aV; uniform mat4 viewMatrix, projectionMatrix, uVPant, uProyM, uMundo, uMundoA; uniform mat4 uHuesos[HUESOS], uHuesosA[HUESOS]; uniform float uEsc, uMano, uInfla; uniform vec2 uJit; uniform highp sampler2D uTabla;
out vec3 vP, vN, vL, vLn; flat out ivec2 vI; flat out vec4 vT0, vT1; out vec4 vD, vAhora, vAntes;
void main() {
  vec3 l = vec3(float(int(aV.x << 16u) >> 16), float(int(aV.x) >> 16), float(int(aV.y << 16u) >> 16)) * uEsc, n = vec3(float(int(aV.z << 24u) >> 24), float(int(aV.z << 16u) >> 24), float(int(aV.z << 8u) >> 24)) / 127.; int m = int((aV.y >> 16u) & 255u), h = int(aV.y >> 24u);
  vL = l; vLn = n; if (m == 61) { l += n * uInfla * .05; } mat4 M = uMundo * uHuesos[h]; vec4 p = M * vec4(l, 1.), a = uMundoA * uHuesosA[h] * vec4(l, 1.); vP = p.xyz; vN = mat3(M) * n; vI = ivec2(m, h); vD = vec4(float(aV.z >> 24u), float(aV.w & 255u), float((aV.w >> 8u) & 255u), 0.) / 255.;
  vec4 c0 = texelFetch(uTabla, ivec2(0, m), 0), c1 = texelFetch(uTabla, ivec2(1, m), 0), c2 = texelFetch(uTabla, ivec2(2, m), 0); vT0 = vec4(m == 7 || m == 9 || m == 13 ? c0.y : c0.x, c1.xyz); vT1 = c2;
  vec4 cl; if (uMano > .5) { cl = uProyM * viewMatrix * p; vAhora = cl; vAntes = uProyM * a; cl.xy += uJit * cl.w; cl.z = ((cl.z / cl.w * .5 + .5) * .018 * 2. - 1.) * cl.w; } else { cl = projectionMatrix * viewMatrix * p; vAhora = cl; vAntes = uVPant * a; cl.xy += uJit * cl.w; } gl_Position = cl;
}`;
const FS = /* glsl */`${CABEZA}
#define SOMBRA_N 6
${RUIDO}${LUZ}
uniform sampler2DArray uColor, uNormal; uniform float uDet, uBrillo, uMano, uTiempo, uHerida; uniform vec3 uTinte;
in vec3 vP, vN, vL, vLn; flat in ivec2 vI; flat in vec4 vT0, vT1; in vec4 vD, vAhora, vAntes; layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oVel;
void main() {
  vec3 ng = normalize(vN), an = abs(normalize(vLn)), w = an * an * an; w /= w.x + w.y + w.z; int m = vI.x; float e = vT0.y * uDet; vec3 q = vL * e + float(vI.y) * .37; vec2 a = vec2(q.z, -q.y), b = vec2(q.x, q.z), c = vec2(q.x, -q.y); if (m == 13 || m == 46) { b = q.xz * vec2(1., .3); }
  vec4 ca = texture(uColor, vec3(a, vT0.x)), cb = texture(uColor, vec3(b, vT0.x)), cc = texture(uColor, vec3(c, vT0.x)), na = texture(uNormal, vec3(a, vT0.x)), nb = texture(uNormal, vec3(b, vT0.x)), nc = texture(uNormal, vec3(c, vT0.x)); vec4 co = ca * w.x + cb * w.y + cc * w.z;
  vec3 dn = vec3(0., -(na.y - .5), na.x - .5) * w.x + vec3(nb.x - .5, 0., nb.y - .5) * w.y + vec3(nc.x - .5, -(nc.y - .5), 0.) * w.z; vec3 alb = co.rgb * co.rgb * vT1.rgb; float rug = (na.b * w.x + nb.b * w.y + nc.b * w.z) * vT0.w, oc = na.a * w.x + nb.a * w.y + nc.a * w.z, metal = 0., trans = 0., filo = vD.y * 2. - 1.; vec3 emite = vec3(0.);
  vec3 L = vL * uDet; float n1 = vnoise(L * 9.), n2 = vnoise(L * 31.); // hand-sized stains and small grain
  if (m == 41 || m == 59) { alb *= .55 + .75 * n1; float ga = smoothstep(.10, .55, filo + (n2 - .5) * .5); alb = mix(alb, alb * 2.1 + vec3(.03, .02, .012), ga * .6); rug = mix(rug, rug * .72, ga); alb *= mix(.55, 1., smoothstep(-.55, .0, filo)); }
  else if (m == 40 || m == 56 || m == 60) { metal = .92; float ma = vnoise(L * 22.) * .6 + n2 * .4; dn += (vec3(vnoise(L * 24. + 3.), vnoise(L * 24. + 7.), vnoise(L * 24. + 11.)) - .5) * (m == 40 ? .32 : .05); float ry = vnoise(vec3(L.x * 8., L.y * 210., L.z * 26.)); rug = mix(rug, m == 40 ? .52 : m == 60 ? .24 + .16 * ry : .30, .7); alb *= .75 + .5 * ma; if (m == 56) { alb = mix(vec3(.30, .185, .070), vec3(.44, .285, .115), smoothstep(.3, .7, ma)); rug = .34 + .22 * n1; } float ga = smoothstep(.12, .5, filo); alb = mix(alb, m == 56 ? vec3(.72, .50, .22) : vec3(.72, .73, .75), ga * .65); rug = mix(rug, .24, ga * .7); if (m != 60) { float su = smoothstep(.0, -.45, filo) + .4 * smoothstep(.62, .85, n1); alb *= 1. - .6 * min(su, 1.); rug = mix(rug, .75, min(su, 1.) * .7); } }
  else if (m == 48) { metal = .15; { float o = dot(alb, vec3(.6, .3, .1)); alb = mix(vec3(.045, .020, .012), vec3(.21, .088, .040), smoothstep(.05, .55, o)) * (.75 + .5 * n1); } float ga = smoothstep(.25, .6, filo + (n2 - .5) * .3); alb = mix(alb, vec3(.42, .40, .38), ga * .6); metal = mix(metal, .9, ga); rug = mix(rug, .4, ga); }
  else if (m == 46 || m == 13) { alb *= .75 + .45 * n1; float gu = smoothstep(.13, .02, abs(vL.y)) * uMano; alb = mix(alb, alb * .55, gu * .7); rug = mix(rug, .42, gu * .6); }
  else if (m == 49) { float r = vnoise(vL * 60.); alb *= .72 + .4 * r; alb *= mix(.42, 1.08, smoothstep(-.6, .35, filo)); alb = mix(alb, alb * vec3(.72, .60, .42), smoothstep(.55, .85, vnoise(vL * 6.)) * .55 + smoothstep(.55, .35, vL.y) * .4); trans = .35; rug = 1.; dn += (h33(floor(vL * 420.)) - .5) * .5; }
  else if (m == 51) { vec3 pe = vec3(vL.xy * 210. + 1.6 * vnoise(vL * 24.), vL.z * 34.); float r = vnoise(pe) * .6 + vnoise(pe * 2.1 + 5.) * .4; alb = mix(alb, vec3(dot(alb, vec3(.45, .45, .1))) * vec3(1.02, .92, .80), .55); alb *= .46 + 1.0 * r; alb = mix(alb, alb * vec3(1.75, 1.6, 1.35), smoothstep(.55, .9, vnoise(vec3(vL.xy * 70., vL.z * 16.))) * .8); dn += (vec3(r, vnoise(pe + 9.), .5) - .5) * .7; rug = .85; }
  else if (m == 50) { float r = vnoise(vec3(vL.xy * 220., vL.z * 40.)); alb *= .7 + .6 * r; dn += (r - .5) * .25; rug = .85; }
  else if (m == 52) { float r = vnoise(vec3(vL.xy * 240., vL.z * 34.)); alb *= .8 + .35 * r; alb = mix(alb, alb * vec3(.62, .38, .20), smoothstep(.50, .75, vnoise(vL * 11. + 4.)) * .8 * smoothstep(.45, .30, vL.y)); alb *= mix(.55, 1.05, smoothstep(-.5, .2, filo)); trans = .3; }
  else if (m == 53) { trans = .8; rug = .5; } else if (m == 58) { alb *= .7 + .5 * vnoise(vL * 70.); rug = .34; trans = .3; }
  else if (m == 57) { rug = mix(.3, .75, n2); alb *= .6 + .8 * n1; } else if (m == 54) { alb *= mix(vec3(.8, .62, .42), vec3(1.), smoothstep(-.3, .4, filo + n1 * .5)); rug = .42; } else if (m == 55) { rug = .06; }
  else if (m == 18) { alb = mix(vec3(.62, .60, .68), vec3(.82, .78, .88), n1); rug = .10; trans = .6; } else if (m == 45) { alb = vec3(.55, .62, .6); rug = .05; emite = vec3(1., .72, .36) * uBrillo * 6.; }
  else if (m == 43) { float p = vnoise(L * 46. + vec3(0., uTiempo * .8, 0.)) * .6 + vnoise(L * 130.) * .4; p = smoothstep(.42, .72, p) * smoothstep(-.7, .3, filo + .3); emite = mix(vec3(.45, .035, .0), vec3(1., .42, .10), p) * p * (.6 + uBrillo * 4.); alb = vec3(.022, .019, .017) * (.6 + n2); rug = .95; }
  else if (m == 61) { float v = abs(vnoise(vL * 20.) - .5), ve = smoothstep(.10, .0, v); alb = mix(alb, vec3(.10, .012, .006), ve * .7); alb = mix(alb, vec3(.34, .075, .020), .75); emite = mix(vec3(1., .16, .02), vec3(1., .36, .07), uBrillo) * (.06 + uBrillo * 1.9) * (1. - ve * .9) * (.45 + .8 * n1) * smoothstep(-.9, .1, filo); rug = .42; trans = .5; }
  else if (uBrillo > .0 && m == 9) { alb *= .8 + .4 * n1; float gr = smoothstep(.30, .72, uBrillo + .30 * (vnoise(vL * 7.) - .5)) * smoothstep(-.02, -.30, filo + .22 * (n2 - .5)); emite = vec3(1., .24, .03) * gr * uBrillo * 2.4; } // the fire inside shows through the bark before it bursts
  else { float ga = smoothstep(.15, .6, filo); alb = mix(alb, alb * 1.4, ga * .5); alb *= .8 + .4 * n1; }
  if (m == 8) { trans = .8; } alb *= uTinte; alb = mix(alb, vec3(.7, .04, .02), uHerida * .6);
  vec3 gN = mat3(1.) * dn * vT0.z * 1.7; // the relief comes in model space: it is turned with the same rotation as the normal
  vec3 T = normalize(dFdx(vP)), nl = normalize(vLn); vec3 dl = gN - nl * dot(gN, nl); mat3 J = mat3(cross(dFdx(vL), dFdy(vL)), dFdx(vL), dFdy(vL)), W = mat3(cross(dFdx(vP), dFdy(vP)), dFdx(vP), dFdy(vP)); float dt = abs(determinant(J)); vec3 dw = dt > 1e-24 ? W * (inverse(J) * dl) : vec3(0.); float es = length(dl) / max(length(dw), 1e-6); vec3 n = normalize(ng + dw * min(es, 1e6));
  Sup s; s.p = vP; s.n = n; s.ng = ng; s.alb = alb; s.rug = clamp(rug, .06, 1.); s.metal = metal; s.oclu = vD.x * mix(.5, 1., oc); s.trans = trans; s.emite = emite;
  float ru = ign(gl_FragCoord.xy + uCuadro * 5.588), so = dot(ng, uSolDir) > -.1 || trans > 0. ? sombraSol(vP, ng, ru) : 0.; if (uMano > .5) { s.p = uCam + (vP - uCam) * .35; s.ng = vec3(0.); }
  float amb; vec3 r = ilumina(s, so, amb); if (uMano > .5) { amb = 0.; } oColor = vec4(min(r, vec3(60.)), amb); oVel = vec4((vAhora.xy / vAhora.w - vAntes.xy / vAntes.w) * .5, 1., 1.);
}`;
const VS_SOM = /* glsl */`${CABEZA}
in highp uvec4 aV; uniform mat4 viewMatrix, projectionMatrix, uMundo; uniform mat4 uHuesos[HUESOS]; uniform float uEsc, uInfla;
void main() { vec3 l = vec3(float(int(aV.x << 16u) >> 16), float(int(aV.x) >> 16), float(int(aV.y << 16u) >> 16)) * uEsc; gl_Position = projectionMatrix * viewMatrix * uMundo * uHuesos[int(aV.y >> 24u)] * vec4(l, 1.); }`;

export class Modelos {
  constructor(datos, comun) {
    const l = new DataView(datos).getUint32(0, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(datos, 4, l))), o = 4 + l; this.comun = comun; this.geos = {}; this.info = j;
    for (const [n, m] of Object.entries(j)) { const g = new THREE.BufferGeometry(), a = new THREE.BufferAttribute(new Uint32Array(datos.slice(o + m.v, o + m.v + m.nv * 16)), 4); a.gpuType = THREE.IntType; g.setAttribute('aV', a); const c = m.nv < 65536; g.setIndex(new THREE.BufferAttribute(c ? new Uint16Array(datos.slice(o + m.i, o + m.i + m.ni * 2)) : new Uint32Array(datos.slice(o + m.i, o + m.i + m.ni * 4)), 1)); const r = m.esc * 32000; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), r * 1.8); this.geos[n] = g; m.r = r; }
  }
  // One instance with its own bones. `mano` draws it glued to the camera, over everything else
  crear(nombre, { mano = false, det = 1.6, sombra = true } = {}) {
    const m = this.info[nombre], n = m.partes.length, u = { ...this.comun, uHuesos: { value: Array.from({ length: n }, () => new THREE.Matrix4()) }, uHuesosA: { value: Array.from({ length: n }, () => new THREE.Matrix4()) }, uMundo: { value: new THREE.Matrix4() }, uMundoA: { value: new THREE.Matrix4() }, uEsc: { value: m.esc }, uMano: { value: mano ? 1 : 0 }, uInfla: { value: 0 }, uBrillo: { value: 0 }, uDet: { value: det }, uHerida: { value: 0 }, uTinte: { value: new THREE.Color(1, 1, 1) } }, base = { glslVersion: THREE.GLSL3, uniforms: u, defines: { HUESOS: n } };
    const malla = new THREE.Mesh(this.geos[nombre], new THREE.RawShaderMaterial({ ...base, vertexShader: VS, fragmentShader: FS })), som = sombra && !mano ? new THREE.Mesh(this.geos[nombre], new THREE.RawShaderMaterial({ ...base, vertexShader: VS_SOM, fragmentShader: `${CABEZA} void main() {}`, colorWrite: false, side: THREE.DoubleSide })) : null; malla.frustumCulled = !mano; malla.matrixAutoUpdate = false; malla.matrixWorldAutoUpdate = false; if (som) { som.matrixAutoUpdate = false; som.matrixWorldAutoUpdate = false; }
    return new Muneco(malla, som, u, m);
  }
}
const R = new THREE.Matrix4(), T = new THREE.Matrix4(), Eu = new THREE.Euler();
// Pose of a model: rotation, shift and scale per part around its own pivot
export class Muneco {
  constructor(malla, som, u, info) { this.malla = malla; this.som = som; this.u = u; this.info = info; this.pose = info.partes.map(() => ({ x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0, e: 1 })); this.idx = Object.fromEntries(info.partes.map((p, i) => [p.n, i])); this.mundo = new THREE.Matrix4(); this.nuevo = true; }
  parte(n) { return this.pose[this.idx[n]]; }
  aplicar(vistaAntes) { // vistaAntes: for the hands, whose previous place is kept in camera space
    const H = this.u.uHuesos.value, A = this.u.uHuesosA.value; this.u.uMundoA.value.copy(this.u.uMundo.value); this.u.uMundo.value.copy(this.mundo);
    this.info.partes.forEach((p, i) => { A[i].copy(H[i]); const q = this.pose[i], [x, y, z] = p.p; T.makeTranslation(x + q.dx, y + q.dy, z + q.dz); R.makeRotationFromEuler(Eu.set(q.x, q.y, q.z, 'YXZ')); T.multiply(R); if (q.e !== 1) { T.scale({ x: q.e, y: q.e, z: q.e }); } T.multiply(R.makeTranslation(-x, -y, -z)); if (p.de >= 0) { H[i].multiplyMatrices(H[p.de], T); } else { H[i].copy(T); } });
    if (this.nuevo) { H.forEach((h, i) => { A[i].copy(h); }); this.u.uMundoA.value.copy(this.mundo); this.nuevo = false; } if (vistaAntes) { this.u.uMundoA.value.copy(vistaAntes); }
    this.malla.matrixWorld.copy(this.mundo); if (this.som) { this.som.matrixWorld.copy(this.mundo); }
  }
  ver(v) { this.malla.visible = v; if (this.som) { this.som.visible = v; } }
  en(escena, sombra) { escena.add(this.malla); if (this.som && sombra) { sombra.add(this.som); } return this; }
  fuera() { this.malla.removeFromParent(); this.som?.removeFromParent(); this.malla.material.dispose(); this.som?.material.dispose(); }
}
