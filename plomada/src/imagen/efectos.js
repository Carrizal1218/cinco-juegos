// Everything that is not a block: grass, water, glass, chips, dust, flames and rain.
import * as THREE from 'three';
import { CABEZA, RUIDO, VIENTO, LUZ, VERTICE } from './glsl.js';

const MVP = 'uniform mat4 viewMatrix, projectionMatrix, modelMatrix; uniform vec2 uJit;';
const VS_PASTO = /* glsl */`${CABEZA}${RUIDO}${VIENTO}${MVP}
in highp uvec4 aT; uniform vec3 uCam, uPie; uniform float uAlto, uLejos, uAncho; out vec3 vP, vN, vC; out float vT;
void main() {
  int b = gl_VertexID / 7, k = gl_VertexID % 7; vec3 c = vec3(aT.xyz) + modelMatrix[3].xyz; uint f = aT.w & 15u; vec3 r = h33(vec3(c.xz * 1.37 + float(b) * 3.17, c.y + float(b) * .77)), r2 = h33(r * 91.7 + float(b)); float t = k < 2 ? 0. : k < 4 ? .40 : k < 6 ? .75 : 1., la = k == 6 ? 0. : (k & 1) == 0 ? -1. : 1.;
  vec2 mt = h33(vec3(c.xz * 2.11 + float(b % 7) * 5.3, c.y)).xy, q = b % 3 == 0 ? r.xy : clamp(mt + (r.xy - .5) * .30, .01, .99); vec3 raiz = vec3(c.x + q.x, c.y + .985, c.z + q.y); float d = distance(raiz.xz, uCam.xz), v = smoothstep(uLejos, uLejos * .72, d); float mata = textureLod(uRuido, raiz.xz * .021, 0.).g, fino = textureLod(uRuido, raiz.xz * .11, 0.).b;
  float al = uAlto * (.40 + .9 * r.z) * (.45 + 1.25 * smoothstep(.35, .75, mata)) * v; if (fino < .30) { al *= .35; } float an = r2.x * 6.2831; vec2 di = vec2(cos(an), sin(an)), pe = vec2(-di.y, di.x); float cur = (.25 + .7 * r2.y) * al;
  vec3 p = raiz + vec3(pe.x, 0., pe.y) * la * uAncho * (1. - t * t * .75) * (.6 + .8 * r2.z); vec3 fuera = vec3(0.); if ((f & 1u) != 0u && q.x < .16) { fuera.x = -1.; } if ((f & 2u) != 0u && q.x > .84) { fuera.x = 1.; } if ((f & 4u) != 0u && q.y < .16) { fuera.z = -1.; } if ((f & 8u) != 0u && q.y > .84) { fuera.z = 1.; }
  if (dot(fuera, fuera) > 0.) { float s = t * al * .95; p += fuera * (s * .55 + .09 * step(.1, t)); p.y += s * .30 - t * t * al * .85; } // over an edge the blades fall outwards
  else { p.xz += di * cur * t * t; p.y += al * t * (1. - .22 * t * cur / max(al, .01)); }
  vec3 br = brisa(raiz, r2.y, uTiempo) * t * t * al * 1.5; p += br; vec2 pi = p.xz - uPie.xz; float lp = length(pi); float ap = smoothstep(.75, .1, lp) * smoothstep(1.2, .2, abs(uPie.y - c.y - 1.)); p.xz += pi / max(lp, .05) * ap * .3 * t; p.y -= ap * al * .6 * t;
  vP = p; vT = t; vN = normalize(vec3(di.x * (-.55 + .3 * la) + pe.x * la * .5, 1.05, di.y * (-.55 + .3 * la) + pe.y * la * .5) + fuera * .8); float s = vnoise(vec3(raiz.x, c.y, raiz.z) * .13), seco = smoothstep(.72, .95, r2.z + .25 * (s - .5));
  vC = mix(mix(vec3(.150, .240, .046), vec3(.225, .285, .062), s), vec3(.33, .27, .11), seco * .6) * (.8 + .4 * r.z); vec4 cl = projectionMatrix * viewMatrix * vec4(p, 1.); cl.xy += uJit * cl.w; gl_Position = cl;
}`;
const FS_PASTO = /* glsl */`${CABEZA}
#define SOMBRA_N 3
${RUIDO}${LUZ}
in vec3 vP, vN, vC; in float vT; layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oVel;
void main() { Sup s; s.p = vP; s.n = normalize(vN); s.ng = vec3(0., 1., 0.); s.alb = vC * mix(.60, 1.12, smoothstep(0., .8, vT)); s.rug = .82; s.metal = 0.; s.oclu = mix(.78, 1., vT); s.trans = .42; s.emite = vec3(0.); float amb; vec3 c = ilumina(s, sombraSol(vP, vec3(0., 1., 0.), ign(gl_FragCoord.xy + uCuadro * 5.588)), amb); oColor = vec4(c, amb); oVel = vec4(0., 0., 0., 1.); }`;

const VS_AGUA = /* glsl */`${CABEZA}${VERTICE}${MVP}
uniform float uEscV; out vec3 vP, vN; flat out ivec2 vI; out float vO;
void main() { Vt v = abre(); vP = v.p * uEscV + modelMatrix[3].xyz; vN = v.n; vI = ivec2(v.mat, v.cara); vO = v.ao; vec4 cl = projectionMatrix * viewMatrix * vec4(vP, 1.); cl.xy += uJit * cl.w; gl_Position = cl; }`;
const FS_AGUA = /* glsl */`${CABEZA}
#define SOMBRA_N 4
${RUIDO}${LUZ}
uniform sampler2D tFondo, tFondoProf, uRuido, uLut; uniform mat4 uVP, uInvVP; uniform float uTiempo, uLluvia; in vec3 vP, vN; flat in ivec2 vI; in float vO; out vec4 oC;
vec3 cieloEn(vec3 d) { float el = asin(clamp(d.y, 0., 1.)), az = atan(d.z, d.x); return textureLod(uLut, vec2(az / 6.2831853, sqrt(el / 1.5707963)), 0.).rgb; }
vec3 mundoDe(vec2 u, float z) { vec4 h = uInvVP * vec4(u * 2. - 1., z * 2. - 1., 1.); return h.xyz / h.w; }
float alto(vec2 p, vec2 f) { float a = 0.; for (int i = 0; i < 2; i++) { float t = fract(uTiempo * .16 + float(i) * .5), w = 1. - abs(t * 2. - 1.); vec2 q = p - f * (t - .5) * 3.; a += w * (textureLod(uRuido, q * .055 + float(i) * .37, 0.).r * .65 + textureLod(uRuido, q * .19 + float(i) * .21, 0.).g * .28 + textureLod(uRuido, q * .55, 0.).b * .11); } return a; }
void main() {
  vec2 su = gl_FragCoord.xy / vec2(textureSize(tFondo, 0)); float zf = textureLod(tFondoProf, su, 0.).r; if (gl_FragCoord.z > zf) { discard; }
  vec3 v = uCam - vP; float D = length(v); v /= D; bool arriba = vI.y == 3; float rio = cos(vP.z * .028 + .8) * .336 + .284 * cos(vP.z * .071); vec2 fl = vI.x == 1 ? normalize(vec2(rio, 1.)) * .9 : vec2(.12); vec3 n = vN;
  if (arriba) { float e = .06; vec2 p = vP.xz; float h = alto(p, fl), hx = alto(p + vec2(e, 0.), fl), hz = alto(p + vec2(0., e), fl); float am = (vI.x == 1 ? .62 : .35) * exp(-D * .018) * (gl_FrontFacing ? 1. : 1.9); n = normalize(vec3((h - hx) / e * am * .34, 1., (h - hz) / e * am * .34)); if (uLluvia > 0.) { vec2 g = p * 2.2, ip = floor(g); float t = uTiempo * 1.6 + h12(ip) * 9.; vec2 o = fract(g) - .5 - (vec2(h12(ip + floor(t)), h12(ip + 7. + floor(t))) - .5) * .6; float l = length(o), an = sin((l - fract(t) * .5) * 40.) * smoothstep(.08, .0, abs(l - fract(t) * .5)) * (1. - fract(t)); n.xz += o / max(l, .01) * an * .5 * uLluvia; n = normalize(n); } }
  else { float s = textureLod(uRuido, vec2(vP.x + vP.z, vP.y * .3 + uTiempo * 1.2) * .3, 0.).g - .5; n = normalize(n + vec3(s, 0., s) * .5); }
  bool dentroAgua = !gl_FrontFacing; if (dentroAgua) { n = -n; }
  float zl = distance(mundoDe(su, zf), uCam), gr = max(zl - D, 0.); vec2 of = n.xz * min(gr, 1.6) * .09 / (1. + D * .06); vec2 ru = clamp(su + of, .002, .998); float z2 = textureLod(tFondoProf, ru, 0.).r; if (z2 < gl_FragCoord.z) { ru = su; z2 = zf; } vec3 pf = mundoDe(ru, z2); float g2 = z2 >= 1. ? 30. : distance(pf, vP), hondo = z2 >= 1. ? 30. : max(vP.y - pf.y, 0.);
  vec3 fondo = textureLod(tFondo, ru, 0.).rgb; GI gi = leeGI(vP + vec3(0., .55, 0.)); float so = sombraSol(vP, vec3(0., 1., 0.), ign(gl_FragCoord.xy + uCuadro * 5.588)), nl = max(uSolDir.y, 0.);
  if (arriba && !dentroAgua && hondo < 3.) { float ca = textureLod(uRuido, pf.xz * .23 + uTiempo * .035, 0.).r - textureLod(uRuido, pf.xz * .23 - uTiempo * .028 + .4, 0.).r; ca = pow(1. - min(abs(ca) * 4.5, 1.), 5.); fondo *= 1. + ca * so * .9 * nl * smoothstep(3., .4, hondo) * smoothstep(0., .3, hondo); } // light woven on the bottom
  vec3 tr = exp(-vec3(.62, .20, .17) * (g2 * .8 + hondo * .5)), dentro = (gi.color * vec3(.030, .085, .078) + uSolCol * so * nl * vec3(.006, .022, .019)) + gi.fuego * uFuegoCol * .01; vec3 c = fondo * tr + dentro * (1. - tr);
  vec3 r = reflect(-v, n); if (r.y < .02) { r.y = .02; r = normalize(r); } float F = .02 + .98 * pow(1. - clamp(dot(n, v), 0., 1.), 5.); vec3 ref = cieloEn(r) * smoothstep(.0, .5, dot(gi.color, vec3(.33)) / max(dot(uSolCol * .05 + cieloEn(vec3(0., 1., 0.)), vec3(.33)), .001) * 1.5 + .08); ref = mix(ref, vec3(dot(ref, vec3(.3, .55, .15))) * .7, uLluvia * .9); if (gi.fuego > 0.) { ref += uFuegoCol * gi.fuego * .15; }
  if (!dentroAgua) { float dt = .35, t = .15 + .35 * ign(gl_FragCoord.xy + uCuadro * 3.7); for (int i = 0; i < SSR_N; i++) { vec3 q = vP + r * t; vec4 h = uVP * vec4(q, 1.); vec2 u = h.xy / h.w * .5 + .5; if (h.w <= 0. || u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) { break; } float z = textureLod(tFondoProf, u, 0.).r; if (z < h.z / h.w * .5 + .5) { vec3 w = mundoDe(u, z); float dz = distance(uCam, q) - distance(uCam, w); if (dz < dt * 1.6 + .25 && z > .05) { vec2 bo = smoothstep(vec2(0.), vec2(.08), u) * smoothstep(vec2(1.), vec2(.92), u); ref = mix(ref, textureLod(tFondo, u, 0.).rgb, bo.x * bo.y); break; } } t += dt; dt *= 1.16; } }
  if (dentroAgua) { // from below the surface is a round window: straight up one sees the valley bent by the waves, and past the critical angle only the river itself
    float co = clamp(dot(n, v), 0., 1.), k = 1. - 1.77 * (1. - co * co), ve = smoothstep(-.02, .16, k); vec3 hondoC = dentro * 1.1 + gi.color * vec3(.006, .040, .042); c = mix(hondoC, fondo * vec3(.72, .95, .93) + dentro * .4, ve) + uSolCol * so * smoothstep(.10, .0, abs(k - .03)) * .012; ref = c;
  }
  c = mix(c, ref, F * float(!dentroAgua)); vec3 hv = normalize(v + uSolDir); float nh = max(dot(n, hv), 0.); c += uSolCol * so * pow(nh, 900.) * 9. * (F + .05) + uSolCol * so * pow(nh, 90.) * .10;
  float es = 0.; if (arriba) { float bor = smoothstep(.20, .0, hondo) * .8 * step(.001, hondo); es = max(bor, vO * .55 * smoothstep(.55, .0, hondo)); float tx = textureLod(uRuido, vP.xz * .35 - fl * uTiempo * .28, 0.).g * .6 + textureLod(uRuido, vP.xz * 1.1 - fl * uTiempo * .4, 0.).b * .5; es = smoothstep(.55, .95, es * .75 + tx * .55); } else { es = smoothstep(.45, .8, textureLod(uRuido, vec2((vP.x + vP.z) * .7, vP.y * .25 + uTiempo * .9), 0.).g); }
  c = mix(c, (gi.color + uSolCol * so * nl * .30 + uFuegoCol * gi.fuego * .4) * .46, es * .6); oC = vec4(c, 1.);
}`;
const FS_VIDRIO = /* glsl */`${CABEZA}
#define SOMBRA_N 2
${RUIDO}${LUZ}
uniform sampler2D tFondoProf, uLut; in vec3 vP, vN; flat in ivec2 vI; in float vO; out vec4 oC;
void main() { vec2 su = gl_FragCoord.xy / vec2(textureSize(tFondoProf, 0)); if (gl_FragCoord.z > textureLod(tFondoProf, su, 0.).r) { discard; } vec3 v = normalize(uCam - vP), n = normalize(vN); if (dot(n, v) < 0.) { n = -n; } n = normalize(n + (vec3(vnoise(vP * 3.), vnoise(vP * 3. + 9.), vnoise(vP * 3. + 17.)) - .5) * .05); GI g = leeGI(vP + n * .6); vec3 r = reflect(-v, n); float F = .05 + .95 * pow(1. - max(dot(n, v), 0.), 5.); float el = asin(clamp(r.y, 0., 1.)); vec3 s = textureLod(uLut, vec2(atan(r.z, r.x) / 6.2831853, sqrt(el / 1.5707963)), 0.).rgb; s = mix(g.color * 1.2, s, step(0., r.y) * .6) + uFuegoCol * g.fuego * .5; vec2 q = abs(fract(vec2(abs(vN.x) > .5 ? vP.z : vP.x, abs(vN.y) > .5 ? vP.z : vP.y)) - .5); float ma = smoothstep(.45, .47, max(q.x, q.y)); vec3 h = normalize(v + uSolDir); vec3 c = s * F + uSolCol * pow(max(dot(n, h), 0.), 400.) * 2. * sombraSol(vP, n, .5) + g.color * .02; oC = vec4(mix(c, g.color * .16, ma), mix(clamp(F + .10, 0., 1.), .9, ma)); }`;

// Solid scraps: a small box per grain, with the texture of what it came from
const VS_TROZO = /* glsl */`${CABEZA}${MVP}
in vec3 position; in vec3 normal; in vec4 iA, iB, iC; uniform highp sampler2D uTabla; out vec3 vP, vN, vL, vC; out vec2 vH; flat out vec2 vM;
vec3 qrot(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() { int m = int(iC.x + .5); vec3 l = position * vec3(iA.w, iA.w * iC.y, iA.w * iC.z); vP = iA.xyz + qrot(iB, l); vN = qrot(iB, normal); vL = l + iB.xyz * 3.; vH = position.xz * 2.; vM = vec2(texelFetch(uTabla, ivec2(0, m), 0).y, iC.w); vC = texelFetch(uTabla, ivec2(2, m), 0).rgb; if (m == 63) { vM.x = -2.; vC = vec3(.10, .17, .035); } if (m == 62) { vM.x = -1.; vC = vec3(.055, .10, .04); } vec4 cl = projectionMatrix * viewMatrix * vec4(vP, 1.); cl.xy += uJit * cl.w; gl_Position = cl; }`;
const FS_TROZO = /* glsl */`${CABEZA}
#define SOMBRA_N 2
${RUIDO}${LUZ}
uniform sampler2DArray uColor; in vec3 vP, vN, vL, vC; in vec2 vH; flat in vec2 vM; layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oVel;
void main() { vec3 n = normalize(vN), alb = vC; if (vM.x < -1.5) { /* a leaf: pointed ends, three lobes and its rib */ float x = vH.x, w = (1. - x * x) * (.78 + .22 * cos(x * 11.)); if (abs(vH.y) > w) { discard; } alb *= mix(1.7, 1., smoothstep(.03, .10, abs(vH.y))) * (.82 + .3 * abs(vH.y)); } if (vM.x >= 0.) { vec3 c = texture(uColor, vec3(vL.xy + vL.z, vM.x)).rgb; alb *= c * c; } Sup s; s.p = vP; s.n = n; s.ng = n; s.alb = alb; s.rug = .85; s.metal = 0.; s.oclu = 1.; s.trans = vM.x < 0. ? .6 : 0.; s.emite = vM.y > 0. ? vec3(1., .32, .05) * vM.y * 14. : vec3(0.); float amb; vec3 c = ilumina(s, sombraSol(vP, n, ign(gl_FragCoord.xy)), amb); oColor = vec4(c, amb); oVel = vec4(0., 0., 1., 1.); }`;

// Soft things: 0 dust and smoke, 1 flame, 2 spark, 3 drop, 4 rain, 5 ember glow, 6 snow or mote, 7 blast
const VS_MOTA = /* glsl */`${CABEZA}
#define SOMBRA_N 1
${RUIDO}__LUZ__${MVP}
in vec4 iA, iB, iC; out vec2 vU; out vec3 vLuz, vP; out vec4 vC; flat out vec3 vT;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vec3 X = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Y = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); int t = int(iC.x + .5); vU = q; float a = iC.y; vec2 k = q;
  if (t == 1) { Y = vec3(0., 1., 0.); k.y = q.y + .55; k *= vec2(.6, 1.); } else if (t == 4) { Y = normalize(vec3(uDestello.w * 0. + iC.y, -1., iC.z)); X = normalize(cross(Y, uCam - iA.xyz)); k = q * vec2(max(.0085, distance(iA.xyz, uCam) * .0019 / iA.w), 1.); } else { k = mat2(cos(a), sin(a), -sin(a), cos(a)) * q; if (t == 2) { k *= .5; } }
  vP = iA.xyz + (X * k.x + Y * k.y) * iA.w; vC = iB; if (t == 4) { vC.a *= smoothstep(.7, 2.4, distance(iA.xyz, uCam)); } // a drop against the eye would cross the whole screen like a rope
 vT = vec3(float(t), iC.w, iC.z); vLuz = vec3(1.); if (t == 0 || t == 3 || t == 4 || t == 6) { GI g = leeGI(iA.xyz); float so = sombraSol(iA.xyz, vec3(0., 1., 0.), .5), c = dot(normalize(iA.xyz - uCam), uSolDir); vLuz = mix(vec3(dot(g.color, vec3(.30, .55, .15))), g.color, .30) * .95 + uSolCol * so * (.10 + .22 * pow(max(c, 0.), 4.)) + uFuegoCol * g.fuego * .5; }
  vec4 cl = projectionMatrix * viewMatrix * vec4(vP, 1.); cl.xy += uJit * cl.w; gl_Position = cl;
}`;
const FS_MOTA = /* glsl */`${CABEZA}
#define SOMBRA_N 1
${RUIDO}__LUZ__
uniform sampler2D tFondoProf, uRuido; uniform mat4 uInvVP; uniform float uTiempo; in vec2 vU; in vec3 vLuz, vP; in vec4 vC; flat in vec3 vT; out vec4 oC;
void main() {
  ivec2 px = ivec2(gl_FragCoord.xy); float z = texelFetch(tFondoProf, px, 0).r; if (gl_FragCoord.z > z) { discard; } int t = int(vT.x + .5); float r2 = dot(vU, vU), sua = 1.;
  if (t != 4) { vec2 u = gl_FragCoord.xy / vec2(textureSize(tFondoProf, 0)); vec4 h = uInvVP * vec4(u * 2. - 1., z * 2. - 1., 1.); sua = clamp(distance(h.xyz / h.w, uCam) - distance(vP, uCam), 0., .6) / .6; }
  if (t == 0) { float n = texture(uRuido, vU * .23 + vT.y * 7.).r * .6 + texture(uRuido, vU * .6 + vT.y * 3.).g * .4, a = smoothstep(1., .05, r2 + (n - .5) * 1.3) * sua; a *= a; vec3 n3 = vec3(vU, sqrt(max(1. - r2, 0.))); oC = vec4(vC.rgb * vLuz * (.75 + .5 * vU.y * .5 + .4 * (n - .5)), a * vC.a); }
  else if (t == 1) { float y = vU.y * .5 + .5, w = (texture(uRuido, vec2(vU.x * .3 + vT.y, y * .4 - uTiempo * .9 + vT.y * 5.)).g - .5); float x = vU.x + w * y * 1.1; float le = texture(uRuido, vec2(vU.x * .9 + vT.y * 3., y * .8 - uTiempo * 1.5 + vT.y)).b - .5; float an = (.60 * pow(1. - y, .85) + .04 * (1. - y)) * smoothstep(-.06, .20, y) * (1. + le * 1.3 * y); float d = smoothstep(an, an * .2, abs(x)); float nu = smoothstep(an * .55, 0., abs(x)) * smoothstep(.75, .1, y); vec3 c = mix(vec3(1., .22, .03), vec3(1., .62, .16), d) * d * 5. + vec3(1., .85, .5) * nu * 9.; c += vec3(.12, .30, 1.) * smoothstep(.22, .05, y) * d * .6; oC = vec4(c * vC.a * mix(.3, 1., sua), d * .5 * vC.a); }
  else if (t == 2) { float d = smoothstep(1., .1, r2); oC = vec4(vC.rgb * d * vC.a, 0.); }
  else if (t == 3) { float d = smoothstep(1., .75, r2), bo = smoothstep(.25, .95, r2) * d, br = smoothstep(.22, .0, length(vU - vec2(-.28, .40))); oC = vec4(vLuz * (.05 * d + bo * (.22 + .22 * vU.y) + br * .9) * vC.a, d * (.06 + .20 * bo) * vC.a); } // a drop is seen by its rim and its spark, not by its body
  else if (t == 4) { float d = 1. - abs(vU.x); d *= 1. - vU.y * vU.y; oC = vec4(vLuz * vec3(1.25, 1.36, 1.5) * d * vC.a, d * vC.a * .45); }
  else if (t == 5) { float d = exp(-r2 * 3.5) * (1. - r2); oC = vec4(vC.rgb * max(d, 0.) * vC.a * sua, 0.); }
  else if (t == 6) { float d = smoothstep(1., .3, r2); oC = vec4(vC.rgb * vLuz * d * vC.a, d * vC.a); }
  else { float n = texture(uRuido, vU * .35 + vT.y * 3.).r * .6 + texture(uRuido, vU * .9 - vT.y).g * .4, d = smoothstep(1., .0, r2 + (n - .5) * 1.5); vec3 c = mix(vec3(.9, .16, .02), vec3(1., .78, .36), d * d) * d * 14. * vC.a; oC = vec4(c, d * vC.a * .8); }
  if (oC.a < .002 && dot(oC.rgb, vec3(1.)) < .0005) { discard; }
}`;

const VS_ABETO = /* glsl */`${CABEZA}${RUIDO}${MVP}
in vec3 position, normal; in vec4 iA, iB; uniform float uTiempo; out vec3 vP, vN, vC; out float vT;
void main() { float c = cos(iB.x), s = sin(iB.x); mat3 G = mat3(c, 0., -s, 0., 1., 0., s, 0., c); vec3 q = position; q.xz *= .82 + .5 * iB.z; q.x += position.y * position.y * .012 * sin(uTiempo * 1.1 + iA.x * .2); vP = iA.xyz + G * q * iA.w; vN = G * normal; vT = position.y;
  float r = clamp(length(position.xz) / max(.27 * (1.05 - position.y), .02), 0., 1.); vC = mix(vec3(.020, .046, .022), vec3(.070, .105, .034), iB.y * .55 + .45 * vnoise(iA.xyz * .021)) * mix(.45, 1.25, r); vec4 cl = projectionMatrix * viewMatrix * vec4(vP, 1.); cl.xy += uJit * cl.w; gl_Position = cl; }`;
const FS_ABETO = /* glsl */`${CABEZA}
#define SOMBRA_N 1
${RUIDO}${LUZ}
in vec3 vP, vN, vC; in float vT; layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oVel;
void main() { Sup s; s.p = vP; float a = vnoise(vP * 1.3), b = vnoise(vP * 3.1 + 7.); s.n = normalize(normalize(vN) + (vec3(a, vnoise(vP * 1.3 + 19.), b) - .5) * 1.1); s.ng = normalize(vN); s.alb = vC * (.55 + .5 * a + .45 * b); s.rug = .85; s.metal = 0.; s.oclu = mix(.55, 1., vT); s.trans = .35; s.emite = vec3(0.); float amb; vec3 c = ilumina(s, 1., amb); oColor = vec4(c, amb); oVel = vec4(0., 0., 0., 1.); }`;
export const mat = (vs, fs, uniforms, extra = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms, ...extra });
export function crearEfectos(comun, calidad) {
  const u = { ...comun, uEscV: { value: 1 / 512 } }, pas = (uAlto, uLejos, uAncho) => mat(VS_PASTO, FS_PASTO, { ...comun, uAlto: { value: uAlto }, uLejos: { value: uLejos }, uAncho: { value: uAncho } }, { side: THREE.DoubleSide });
  const mota = mat(VS_MOTA.replace('__LUZ__', LUZ), FS_MOTA.replace('__LUZ__', LUZ), comun, { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide });
  // dust writes plain colour: it is multiplied by its own coverage here so that fire and dust share one blend
  mota.fragmentShader = mota.fragmentShader.replace('if (oC.a < .002', 'if (t == 0 || t == 6) { oC.rgb *= oC.a; } if (oC.a < .002');
  return {
    pastoCerca: pas(0.30, calidad.pasto, 0.011), pastoLejos: pas(0.30, calidad.pasto, 0.026), agua: mat(VS_AGUA, FS_AGUA, u, { defines: { SSR_N: calidad.reflejos }, side: THREE.DoubleSide }), vidrio: mat(VS_AGUA, FS_VIDRIO, u, { transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    trozo: mat(VS_TROZO, FS_TROZO, comun), mota, abeto: mat(VS_ABETO, FS_ABETO, comun, { side: THREE.DoubleSide }),
  };
}

// Blades of one square metre, shared by every section
export function matas(n) {
  const i = []; for (let b = 0; b < n; b++) { const o = b * 7; i.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4, o + 4, o + 3, o + 5, o + 4, o + 5, o + 6); }
  return new THREE.BufferAttribute(new Uint16Array(i), 1);
}

const G = 9.8, PI2 = Math.PI * 2, az = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
// Two pools with a fixed ceiling: when one is full the oldest grain gives way
export class Particulas {
  constructor(m, nucleo, maxT = 900, maxM = 2800) {
    this.nu = nucleo; this.maxT = maxT; this.maxM = maxM; this.trozos = []; this.motas = []; this.fijas = []; this.cantidad = 1; const inst = (base, max) => { const g = new THREE.InstancedBufferGeometry(); if (base) { g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('normal', base.attributes.normal); } else { g.setIndex([0, 1, 2, 2, 1, 3]); } for (const n of ['iA', 'iB', 'iC']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); } g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9); return g; };
    this.mTrozo = new THREE.Mesh(inst(new THREE.BoxGeometry(1, 1, 1), maxT), m.trozo); this.mMota = new THREE.Mesh(inst(null, maxM), m.mota); this.mTrozo.frustumCulled = this.mMota.frustumCulled = false; this.mMota.renderOrder = 20;
  }
  trozo(x, y, z, vx, vy, vz, tam, id, o = {}) { if (this.trozos.length >= this.maxT) { this.trozos.shift(); } this.trozos.push({ x, y, z, vx, vy, vz, tam, id, a: o.a ?? az(0.5, 1), b: o.b ?? az(0.5, 1), brasa: o.brasa ?? 0, vida: o.vida ?? az(2, 5), hoja: o.hoja ?? 0, e: az(PI2), f: az(PI2), g: az(PI2), we: az(-9, 9), wf: az(-9, 9), quieto: false }); }
  mota(t, x, y, z, vx, vy, vz, tam, crece, vida, r, g, b, a, o = {}) { if (this.motas.length >= this.maxM) { this.motas.shift(); } this.motas.push({ t, x, y, z, vx, vy, vz, tam, crece, vida, v0: vida, r, g, b, a, roce: o.roce ?? 1.6, sube: o.sube ?? 0, gira: o.gira ?? az(-0.5, 0.5), ang: az(PI2), s: az(1), entra: o.entra ?? 0.08 }); }
  polvo(x, y, z, n, radio, col, fuerza = 1, a = 0.5) { n = Math.ceil(n * this.cantidad); for (let i = 0; i < n; i++) { const an = az(PI2), r = Math.sqrt(az()) * radio; this.mota(0, x + Math.cos(an) * r, y + az(0.3) * radio, z + Math.sin(an) * r, Math.cos(an) * az(0.4, 1.8) * fuerza, az(0.2, 1.1) * fuerza, Math.sin(an) * az(0.4, 1.8) * fuerza, az(0.25, 0.6) * (0.6 + radio * 0.4), az(0.5, 1.1), az(1.4, 3.6), col[0], col[1], col[2], a * az(0.5, 1), { roce: 1.8, sube: 0.05 }); } }
  // the dust a crushed floor throws out: it leaves by the four sides close to the ground and rises once it has lost its speed
  nube(x, y, z, radio, cuanto, col) { const n = Math.ceil(46 * cuanto * this.cantidad); for (let i = 0; i < n; i++) { const an = az(PI2), c = Math.cos(an), s = Math.sin(an), m = radio / Math.max(Math.abs(c), Math.abs(s)) * az(0.75, 1.05), f = az(2.5, 8.5), q = az(0.86, 1.1); this.mota(0, x + c * m, y + az(0.2, 2.6), z + s * m, c * f, az(0.3, 1.8), s * f, az(0.9, 1.7), az(1.0, 1.9), az(3.2, 6), col[0] * q, col[1] * q, col[2] * q, az(0.35, 0.7), { roce: 1.15, sube: 0.22, entra: 0.12 }); } }
  astillas(x, y, z, id, n, f = 1, d = null, tam = 1) { n = Math.ceil(n * this.cantidad); for (let i = 0; i < n; i++) { this.trozo(x + az(-0.3, 0.3), y + az(-0.3, 0.3), z + az(-0.3, 0.3), az(-2, 2) * f + (d ? d.x * 2.2 : 0), az(0.6, 3.4) * f + (d ? d.y * 1.5 : 0), az(-2, 2) * f + (d ? d.z * 2.2 : 0), az(0.03, 0.10) * tam, id); } }
  hojas(x, y, z, n, radio, pino) { n = Math.ceil(n * this.cantidad); for (let i = 0; i < n; i++) { this.trozo(x + az(-radio, radio), y + az(-radio, radio) * 0.7, z + az(-radio, radio), az(-1, 1), az(-0.5, 1), az(-1, 1), pino ? az(0.05, 0.10) : az(0.06, 0.11), pino ? 62 : 63, { a: 0.03, b: pino ? 0.18 : 0.62, hoja: 1, vida: az(3, 8) }); } }
  chispas(x, y, z, n, col = [6, 2.6, 0.7], f = 1) { for (let i = 0; i < n; i++) { this.mota(2, x, y, z, az(-3, 3) * f, az(0.5, 4) * f, az(-3, 3) * f, az(0.012, 0.03), 0, az(0.25, 0.7), ...col, 1, { roce: 0.6, sube: -8 }); } }
  gotas(x, y, z, n, radio, f = 1) { n = Math.ceil(n * this.cantidad); for (let i = 0; i < n; i++) { const an = az(PI2); this.mota(3, x + Math.cos(an) * az(radio), y, z + Math.sin(an) * az(radio), Math.cos(an) * az(0.4, 2.2) * f, az(1.5, 5) * f, Math.sin(an) * az(0.4, 2.2) * f, az(0.02, 0.06) * (0.25 + 0.75 * Math.min(1, f)), 0, az(0.5, 1.1) * (f < 0.5 ? 0.45 : 1), 1, 1, 1, 0.9, { roce: 0.3, sube: -G, entra: 0.01 }); } }
  paso(dt, viento, cam) {
    const e = this.nu.e; let k = 0, A = this.mTrozo.geometry.attributes.iA, D = this.mTrozo.geometry.attributes.iB, E = this.mTrozo.geometry.attributes.iC;
    for (let i = 0; i < this.trozos.length; i++) {
      const p = this.trozos[i]; p.vida -= dt; if (p.vida <= 0) { this.trozos[i] = this.trozos[this.trozos.length - 1]; this.trozos.pop(); i--; continue; }
      if (!p.quieto) {
        if (p.hoja) { const q = 1 - Math.exp(-dt * 2.6); p.vx += (viento.x * 1.3 + Math.sin(p.e + p.vida * 3) * 0.9 - p.vx) * q; p.vz += (viento.z * 1.3 + Math.cos(p.f + p.vida * 2.6) * 0.9 - p.vz) * q; p.vy += (-1.1 - p.vy) * q; } else { p.vy -= G * dt; }
        const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt, nz = p.z + p.vz * dt, b = e.bloqueEn(Math.floor(nx), Math.floor(ny - p.tam * 0.4), Math.floor(nz));
        if (b && b !== 25 && b !== 29 && !(p.hoja && (b === 8 || b === 10))) { if (p.vy < 0 && !e.bloqueEn(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))) { p.y = Math.floor(ny - p.tam * 0.4) + 1 + p.tam * p.a * 0.5; if (Math.abs(p.vy) < 1.1 || p.hoja) { p.quieto = true; p.e = 0; p.g = 0; } p.vy *= -0.28; p.vx *= 0.55; p.vz *= 0.55; p.we *= 0.5; p.wf *= 0.5; } else { p.vx *= -0.3; p.vz *= -0.3; p.x += p.vx * dt; p.z += p.vz * dt; p.y = ny; } } else { p.x = nx; p.y = ny; p.z = nz; }
        p.e += p.we * dt; p.f += p.wf * dt;
      }
      const s = Math.min(1, p.vida * 2), c1 = Math.cos(p.e / 2), s1 = Math.sin(p.e / 2), c2 = Math.cos(p.f / 2), s2 = Math.sin(p.f / 2); A.setXYZW(k, p.x, p.y, p.z, p.tam * s); D.setXYZW(k, s1 * c2, c1 * s2, s1 * s2, c1 * c2); E.setXYZW(k, p.id, p.a, p.b, p.brasa * s); k++;
    }
    this.mTrozo.geometry.instanceCount = k; for (const a of [A, D, E]) { a.clearUpdateRanges(); a.addUpdateRange(0, k * 4); a.needsUpdate = true; }
    A = this.mMota.geometry.attributes.iA; D = this.mMota.geometry.attributes.iB; E = this.mMota.geometry.attributes.iC; k = 0;
    for (let i = 0; i < this.motas.length; i++) { const p = this.motas[i]; p.vida -= dt; if (p.vida <= 0) { this.motas.splice(i--, 1); continue; } const q = Math.exp(-p.roce * dt); if (p.t === 0) { p.vx += (viento.x * 0.5 - p.vx) * (1 - q); p.vz += (viento.z * 0.5 - p.vz) * (1 - q); } else { p.vx *= q; p.vz *= q; } p.vy = p.vy * q + p.sube * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.tam += p.crece * dt; p.ang += p.gira * dt; const t = 1 - p.vida / p.v0, a = p.a * Math.min(1, t / p.entra) * (1 - t) ** 1.3; A.setXYZW(k, p.x, p.y, p.z, p.tam); D.setXYZW(k, p.r, p.g, p.b, a); E.setXYZW(k, p.t, p.ang, 0, p.s); k++; }
    for (const p of this.fijas) { if (k >= this.maxM) { break; } A.setXYZW(k, p.x, p.y, p.z, p.tam); D.setXYZW(k, p.r ?? 1, p.g ?? 1, p.b ?? 1, p.a); E.setXYZW(k, p.t, p.dx ?? 0, p.dz ?? 0, p.s ?? 0); k++; }
    this.mMota.geometry.instanceCount = k; for (const a of [A, D, E]) { a.clearUpdateRanges(); a.addUpdateRange(0, k * 4); a.needsUpdate = true; }
  }
}
