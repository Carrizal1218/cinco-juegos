// The shaders of the blocks: solid faces, leaves, glass and their shadows. One program draws the valley and the pieces.
import * as THREE from 'three';
import { CABEZA, RUIDO, VIENTO, LUZ, VERTICE, GIRAR, PIEZA_V } from './glsl.js';

const VS = /* glsl */`${CABEZA}
${VERTICE}${GIRAR}${PIEZA_V}
uniform mat4 viewMatrix, projectionMatrix, modelMatrix, uVPant; uniform vec2 uJit; uniform highp sampler2D uTabla; uniform float uEscV;
#ifdef SUELTO
uniform mat4 uAntes, uProyM; uniform float uMano;
#endif
out vec3 vP, vN, vL; out vec4 vD; flat out ivec4 vI; flat out vec4 vT0, vT1; out vec4 vAhora, vAntes;
void main() {
  Vt v = abre(); vec3 l = v.p * uEscV, p, pa, n = v.n;
  #ifdef PIEZA
    int c = int(aC); vec4 a = texelFetch(uPoses, ivec2(0, c), 0), q = texelFetch(uPoses, ivec2(1, c), 0), o = texelFetch(uPoses, ivec2(2, c), 0), a0 = texelFetch(uPosesA, ivec2(0, c), 0), q0 = texelFetch(uPosesA, ivec2(1, c), 0);
    p = qrot(q, l) + a.xyz; n = qrot(q, n); pa = a0.w > .5 ? qrot(q0, l) + a0.xyz : p; vL = l + o.xyz; if (a.w < .5) { p = vec3(0., -99., 0.); }
  #elif defined(SUELTO)
    p = (modelMatrix * vec4(l, 1.)).xyz; n = normalize(mat3(modelMatrix) * n); pa = (uAntes * vec4(l, 1.)).xyz; vL = l + 20.5;
  #else
    p = l + modelMatrix[3].xyz; pa = p; vL = p;
  #endif
  vP = p; vN = n; vD = vec4(v.ao, v.tens, v.var, v.borde); int m = v.mat & 255, r = v.mat >> 8; bool viva = r == 2; if (viva) { r = 0; } vI = ivec4(m, v.cara, v.giro, r); // a living branch ends in bark: rings are only for what has been cut
  vec4 cap = texelFetch(uTabla, ivec2(0, m), 0); int fib = v.giro == 1 ? 0 : v.giro == 2 ? 2 : 1, eje = v.cara / 2; float capa = r == 1 ? cap.w : (eje == fib && !viva ? (v.cara == 2 ? cap.z : cap.x) : cap.y); vT0 = vec4(capa, texelFetch(uTabla, ivec2(1, m), 0).xyz); vT1 = texelFetch(uTabla, ivec2(r == 1 ? 3 : 2, m), 0);
  #ifdef SUELTO
  if (uMano > .5) { vec4 c = uProyM * viewMatrix * vec4(p, 1.); vAhora = c; vAntes = uProyM * vec4(pa, 1.); c.xy += uJit * c.w; c.z = ((c.z / c.w * .5 + .5) * .018 * 2. - 1.) * c.w; gl_Position = c; return; }
  #endif
  vec4 cl = projectionMatrix * viewMatrix * vec4(p, 1.); vAhora = cl; vAntes = uVPant * vec4(pa, 1.); cl.xy += uJit * cl.w; gl_Position = cl;
}`;

const FS = /* glsl */`${CABEZA}
#define SOMBRA_N __SN__
#ifdef LEJOS
#define LISO true
#else
#define LISO false
#endif
${RUIDO}${LUZ}
uniform float uMano;
uniform sampler2DArray uColor, uNormal; uniform sampler2D uGrieta, uRuido; uniform vec4 uPico; uniform float uPlomada, uTiempo; uniform vec4 uMarca, uObjB; uniform vec3 uObjA;
in vec3 vP, vN, vL; in vec4 vD; flat in ivec4 vI; flat in vec4 vT0, vT1; in vec4 vAhora, vAntes;
layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oVel;
vec3 ejes(int e) { return e == 0 ? vec3(1, 0, 0) : e == 1 ? vec3(0, 1, 0) : vec3(0, 0, 1); }
void main() {
  vec3 ng = normalize(vN), n = ng; int m = vI.x, eje = vI.y / 2, fib = vI.z == 1 ? 0 : vI.z == 2 ? 2 : 1; float dist = length(uCam - vP);
  // the texture follows the fibre of the wood; everything else stands upright
  int ej = eje; bool tr = (m == 7 || m == 9) && eje != fib; if ((m < 40 && m != 7 && m != 9 && m != 13) || tr) { vec3 gd = abs(normalize(cross(dFdx(vL), dFdy(vL)))); int e2 = gd.x > gd.y ? (gd.x > gd.z ? 0 : 2) : (gd.y > gd.z ? 1 : 2); if (gd[e2] > gd[eje] + (tr ? .01 : .06) && !(tr && e2 == fib)) { ej = e2; } } // a steep bevel takes the picture from the side it faces: from its own face it came out smeared
  int al = fib == ej ? (ej == 1 ? 2 : 1) : fib, ac = 3 - al - ej; vec3 T = ejes(ac), Bt = ejes(al); vec2 q = vec2(vL[ac], vL[al]);
  float capa = vT0.x, esc = vT0.y; vec2 uv = q * vec2(esc, -esc);
  bool tumba = capa == 8.; if (tumba) { uv = q.yx * vec2(esc, -esc); vec3 t = T; T = Bt; Bt = t; } // these boards run along the picture
  vec2 cel = floor(q); float va = vD.z;
  if (capa == 24.) { uv = q; } else if (vT1.w < .5 && ((m != 7 && m != 9) || ej == fib)) { uv += vec2(floor(va * 7.) * .37, floor(va * 5.) * .21); } // built blocks: each one is cut from another part of the board
  vec4 co = texture(uColor, vec3(uv, capa)), no = texture(uNormal, vec3(uv, capa));
  #ifdef FINO
  if (dist < 9. && m != 4) { vec3 vt = normalize(uCam - vP); float pro = smoothstep(9., 5., dist) * .035 * esc; uv -= vec2(dot(vt, T), -dot(vt, Bt)) / max(.35, dot(vt, ng)) * (.5 - co.a) * -pro; co = texture(uColor, vec3(uv, capa)); no = texture(uNormal, vec3(uv, capa)); }
  #endif
  if (vT1.w > .5) { // wide natural ground: a second reading at another scale and angle hides the repetition
    vec2 u2 = vec2(uv.y, -uv.x) * .61 + .37; vec4 c2 = texture(uColor, vec3(u2, capa)), n2 = texture(uNormal, vec3(u2, capa)); float k = smoothstep(.35, .65, vnoise(vL * .31) + (c2.a - co.a) * .35); co = mix(co, c2, k); n2.xy = vec2(-(n2.y - .5), n2.x - .5) + .5; no = mix(no, n2, k);
  }
  #ifdef LEJOS
  float borr = (vnoise(vP * .9) - .5) * .6 + (vnoise(vP * 2.6) - .5) * .4, al0 = vP.y + 14. * (vnoise(vP * .045) - .5) + 6. * (vnoise(vP * .17) - .5) + borr * 9., pe = ng.y + borr * .16 + .22 * (vnoise(vP * vec3(.09, .22, .09)) - .5) + .10 * (vnoise(vP * .45) - .5), nv0 = smoothstep(80., 86., al0) * smoothstep(.64, .69, pe), bo0 = smoothstep(77., 69., al0) * smoothstep(.65, .73, pe);
  vec2 ug = eje == 1 ? vP.xz : eje == 0 ? vP.zy : vP.xy; vec3 ro = texture(uColor, vec3(ug * .035, 4.)).rgb, r1 = texture(uColor, vec3(ug * .13 + .3, 19.)).rgb; ro *= ro; r1 *= r1; ro = mix(ro, r1, .5) * vec3(.62, .63, .66) * (.7 + .6 * vnoise(vP * vec3(.05, .4, .05))); float ar = vnoise(vP * .55) * .6 + vnoise(vP * 1.4) * .4; vec3 bs = mix(vec3(.020, .038, .016), vec3(.055, .085, .028), ar); vec3 alb = mix(mix(ro, bs, bo0), vec3(.80, .83, .88), nv0);
  no.xy = mix(no.xy, vec2(.5), .6); ng = normalize(ng + (vec3(vnoise(vP * .4), vnoise(vP * .4 + 9.), vnoise(vP * .4 + 21.)) - .5) * mix(.55, 1.1, bo0) * (1. - nv0 * .7)); co.a = .5; m = 2;
  #else
  vec3 alb = co.rgb * co.rgb; if (vT1.w < 0.) { alb = mix(alb, vec3(dot(alb, vec3(.3, .55, .15))), -vT1.w); } alb *= (m == 4 || m == 19) && eje != 1 ? vec3(.74, .70, .66) : vT1.rgb; if (capa == 1.) { alb = mix(alb, dot(alb, vec3(.35, .5, .15)) * vec3(1.12, .97, .80), .45); } // the tint of the turf is not for the soil under it, and the photo of the soil is too orange. A negative flag takes colour out of the photo before tinting it
  #endif
   #ifndef LEJOS
  if (capa == 24. && vI.w == 0) { float g = dot(alb, vec3(.4, .45, .15)); alb = mix(alb, g * vec3(1.03, .93, .79), .55) * .60; } // wood that was cut long ago has gone grey; a fresh cut keeps its colour
  #endif
   float rug = no.b * vT0.w, oc = no.a, metal = 0., alt = co.a; vec2 nxy = (no.xy * 2. - 1.) * vT0.z; vec3 emite = vec3(0.);
  float arriba = fract(vL.y); vec3 filoM = vec3(0.);
  if ((m == 4 || m == 19) && eje != 1 && vI.w == 0) { // turf hanging over the edge of the soil
    float cae = .50 + .24 * vnoise(vL * vec3(1.1, .3, 1.1) + 11.) + .18 * vnoise(vL * vec3(5., 1., 5.)) + .08 * vnoise(vL * 17.), k = smoothstep(cae - .04, cae + .05, arriba + alt * .05); vec2 u2 = q * vec2(.5, -.5); float c2 = m == 4 ? 0. : 15.; vec3 a2 = texture(uColor, vec3(u2, c2)).rgb; a2 *= a2; if (m == 4) { a2 *= vec3(.62, .78, .42); } alb = mix(alb * mix(1., .55, smoothstep(cae - .25, cae, arriba)), a2, k); rug = mix(rug, .9, k); nxy = mix(nxy, (texture(uNormal, vec3(u2, c2)).xy * 2. - 1.), k);
  }
  if (m == 4 && eje == 1) { rug = max(rug, .93); float s = vnoise(vL * .13), t = vnoise(vL * .6 + 7.); alb *= mix(vec3(.86, 1.02, .72), vec3(1.16, 1.02, .74), s) * (.82 + .36 * t); float hj = smoothstep(.62, .8, vnoise(vL * .21 + 31.)); vec3 ho = texture(uColor, vec3(uv * 1.1, 17.)).rgb; alb = mix(alb, ho * ho * .8, hj * .7); }
  #ifndef LEJOS
  if (m == 2 || (m >= 16 && m <= 18)) { // rock: beds of different stone, every block a little tilted and with its own tone, and long cracks through all of them
    float s = vnoise(vL * vec3(.07, .35, .07)), ca = vnoise(vec3(vL.x * .16, vL.y * 1.9 + 1.4 * vnoise(vL * .23), vL.z * .16)); vec3 hb = h33(floor(vL - ng * .4) + 5.3); alb *= mix(vec3(.74, .76, .82), vec3(1.16, 1.08, .97), s) * mix(.91, 1.08, hb.x) * mix(.70, 1.14, smoothstep(.25, .7, ca)); float ch = vnoise(vec3(vL.x * .55, vL.y * .045, vL.z * .55)) * .65 + vnoise(vec3(vL.x * 2.1, vL.y * .10, vL.z * 2.1)) * .35; if (eje != 1) { alb *= mix(.66, 1.06, smoothstep(.30, .56, ch)); } float lq = smoothstep(.60, .74, vnoise(vL * .42 + 40.) * .7 + vnoise(vL * 2.7) * .3 + ng.y * .06) * step(30., vP.y); alb = mix(alb, dot(alb, vec3(.33)) * vec3(1.05, 1.18, .62), lq * .55);
    vec4 kg = texture(uGrieta, q * .21 + .13); float cg = smoothstep(.10, .015, kg.r) * smoothstep(.42, .16, kg.g) * smoothstep(.36, .62, vnoise(vL * .37 + 3.)); alb *= 1. - .62 * cg; oc *= 1. - .5 * cg; nxy += (kg.ba - .5) * .8 * cg; if (vI.w == 0) { ng = normalize(ng + (hb - .5) * .16 * (1. - abs(ng))); }
  }
  #endif
  if (vI.w == 0 && vP.y < 25.8 && eje == 1 && (m == 5 || m == 6 || m == 3 || m == 2)) { // river bed: rounded stones the water has sorted, bare sand between the banks of them, and green slime where it runs slowly
    float ban = smoothstep(.40, .62, vnoise(vec3(vL.x * .34, 3., vL.z * .16)) * .8 + vnoise(vL * 1.3) * .2), lim = smoothstep(.52, .78, vnoise(vL * .27 + 60.)); alb = mix(alb, alb * vec3(.80, .78, .74), ban);
    for (int e = 0; e < 2; e++) { vec2 g = vL.xz * (e == 0 ? 1.25 : 3.1) + float(e) * 7.3, ip = floor(g), f = g - ip; for (int i = 0; i < 9; i++) { vec2 o = vec2(i % 3, i / 3) - 1.; vec3 h = h33(vec3(ip + o, 2. + float(e))); vec2 r = o + .2 + h.xy * .6 - f; r = vec2(r.x * (.8 + .5 * h.z), r.y); float ra = mix(.16, .46, h.z * h.x) * step(h.y, e == 0 ? .62 * ban : .30 + .70 * ban), d = length(r); if (d < ra) { float k = smoothstep(ra, ra * .82, d); vec3 pc = h.x < .12 ? vec3(.24, .225, .20) : h.x < .5 ? vec3(.085, .090, .098) : h.x < .78 ? vec3(.140, .112, .084) : vec3(.070, .062, .054); alb = mix(alb, pc * (.75 + .5 * co.a), k); nxy = mix(nxy, -r / ra * .75, k); oc *= mix(1., mix(.45, 1., smoothstep(ra, ra * .55, d)), k); } } }
    alb = mix(alb, dot(alb, vec3(.33)) * vec3(.62, .86, .34), lim * .6);
  }
  if (m >= 16 && m <= 18) { // ore: a band of packed crystals, each with its own flat faces, sunk in the rock
    float ma = vnoise(vL * 1.55 + float(m) * 5.) * .72 + vnoise(vL * 4.3 + 3.) * .34 + vnoise(vL * 15.) * .07, k = smoothstep(.565, .60, ma), ho = smoothstep(.50, .57, ma) * (1. - smoothstep(.57, .66, ma));
    if (k > 0.) {
      vec3 g = (m == 18 ? vec3(vL.x * 8. + vL.y * 3., vL.y * 3.2 - vL.x * 1.4, vL.z * 8. + vL.y * 2.) : vL * (m == 16 ? 10. : 9.)), ip = floor(g), f = g - ip; float d1 = 9., d2 = 9.; vec3 id = vec3(0.); for (int i = 0; i < 27; i++) { vec3 o = vec3(i % 3, (i / 3) % 3, i / 9) - 1., h = h33(ip + o + 3.7), r = o + h * .9 + .05 - f; float d = m == 18 ? max(abs(r.x + r.y * .3), max(abs(r.y - r.z * .3), abs(r.z + r.x * .3))) : length(r); if (d < d1) { d2 = d1; d1 = d; id = h; } else if (d < d2) { d2 = d; } }
      float bo = smoothstep(.0, .13, d2 - d1), v2 = vnoise(vL * 38.); vec3 a; float r; if (m == 16) { a = vec3(.013, .013, .016) * (.6 + 1.6 * id.y); r = mix(.16, .5, id.z); } else if (m == 17) { float br = step(.66, id.z); a = mix(mix(vec3(.20, .075, .032), vec3(.36, .17, .085), id.y) * (.7 + .5 * v2), vec3(.60, .52, .45), br); r = mix(.62, .30, br); metal = k * mix(.10, .85, br); } else { a = mix(vec3(.60, .58, .62), vec3(.74, .66, .74), id.y) * (.72 + .4 * id.z) * (.85 + .25 * v2); r = mix(.09, .24, id.x); }
      a *= mix(m == 18 ? .80 : .30, 1., bo); alb = mix(alb, a, k); rug = mix(rug, r, k); oc = mix(oc, mix(.45, 1., bo), k); filoM = (id - .5) * k * (m == 17 ? .9 : 1.5); nxy *= 1. - k * .8;
    }
    alb *= 1. - .55 * ho; oc *= 1. - .5 * ho;
  }
  #ifndef LEJOS
  if (m == 11 && vI.w == 0) { vec3 ct = h33(floor(vL - ng * .4) + 2.7); float g = dot(alb, vec3(.35, .5, .15)); alb = mix(alb, g * vec3(1.10, .97, .80), .38) * mix(.74, 1.10, ct.x) * mix(vec3(1.), vec3(1.05, .97, .90), ct.y); alb *= mix(.66, 1., smoothstep(.10, .34, alt)); float ch = vnoise(vec3(vL.x * 1.7, vL.y * .22, vL.z * 1.7)); if (eje != 1) { alb *= mix(.80, 1.03, smoothstep(.28, .6, ch)); } }
  #endif
  if (m == 14 || m == 30 || m == 15) { float mu = smoothstep(.45, .8, vnoise(vL * .8) * .7 + .4 * vnoise(vL * 5.) + (ng.y > .5 ? .12 : -.12)); vec3 mc = texture(uColor, vec3(uv * 1.3, 18.)).rgb; alb = mix(alb, alb * vec3(.62, .72, .42) + mc * mc * .06, mu * .55); }
  // seams between blocks, so that a wall still reads as metre cubes
  vec2 fr = abs(fract(q) - .5); float bo = max(fr.x, fr.y), se = m >= 40 || LISO ? 0. : smoothstep(.468, .5, bo + (vnoise(vL * 9.) - .5) * .02); float fu = m == 2 ? .20 : (m == 7 || m == 9) && ej != fib ? .06 : vT1.w > .5 ? .22 : .5; if (m == 4 && eje == 1) { fu = .1; } alb *= 1. - se * fu; oc *= 1. - se * fu * .7;
  // worn edges: lighter and smoother where hands, feet and weather reach
  float ga = vD.w * smoothstep(.25, .75, alt + vnoise(vL * 11.) * .5); if (vT1.w < .5 && m != 7 && m != 9) { alb = mix(alb, alb * 1.45 + .012, ga * .55); rug = mix(rug, rug * .82, ga); }
  alb *= .93 + .14 * va;
  // cracks: calm blocks show none, tired ones open up
  float te = vD.y, pico = 0.; if (uPico.w > 0. && all(lessThan(abs(floor(vL - ng * .4) - uPico.xyz), vec3(.5)))) { pico = uPico.w; } float gr = max(smoothstep(.62, 1., te), pico);
  if (gr > .01) { vec4 k = texture(uGrieta, q * .5 + vec2(va * 3.)); float an = gr * .13, c = smoothstep(an, an * .35, k.r + (1. - gr) * .3 * k.g); alb *= 1. - .88 * c; oc *= 1. - .6 * c; nxy += (k.ba - .5) * 1.1 * c; rug = mix(rug, 1., c); }
  if (uMojado > 0. || (vP.y < 26.4 && vP.y > 14.)) { float w = max(uMojado * clamp(leeGI(vP + ng * .6).color.b * 3., 0., 1.) * .8, smoothstep(26.5, 25.9, vP.y + .12 * vnoise(vP * 3.)) * step(18., vP.y)); alb *= mix(1., .48, w); rug = mix(rug, .28, w * .8); }
  if (m == 43) { float p = .55 + .45 * vnoise(vL * 7. + vec3(0., uTiempo * .5, 0.)); emite = vec3(1., .26, .04) * p * p * 5.; alb *= .2; }
  if (m == 40 || m == 48) { metal = .85 * (1. - .8 * float(m == 48)); }
  #if defined(PIEZA) || defined(SUELTO)
  { vec3 dx = dFdx(vP), dy = dFdy(vP), lx = dFdx(vL), ly = dFdy(vL); mat3 J = mat3(cross(lx, ly), lx, ly), W = mat3(cross(dx, dy), dx, dy); float dt = abs(determinant(J)); if (dt > 1e-24) { mat3 M = W * inverse(J); T = normalize(M * T); Bt = normalize(M * Bt); } }
  #endif
  n = normalize(ng + T * nxy.x + Bt * nxy.y + filoM);
  float ru = ign(gl_FragCoord.xy + uCuadro * 5.588); Sup s; s.p = vP; s.n = n; s.ng = ng; s.alb = alb; s.rug = clamp(rug, .08, 1.); s.metal = metal; s.oclu = oc * mix(.35, 1., vD.x); s.trans = 0.; s.emite = emite;
  float so = dot(ng, uSolDir) > -.05 ? sombraSol(vP, ng, ru) : 0.;
  #ifdef SUELTO
  if (uMano > .5) { s.p = uCam + (vP - uCam) * .35; s.ng = vec3(0.); }
  #endif
  so *= mix(1., vD.x, .15);
  #ifdef NUBES
  so *= mix(.35, 1., smoothstep(.62, .36, textureLod(uRuido, (vP.xz + uSolDir.xz / max(uSolDir.y, .15) * (120. - vP.y)) * .0021 + uTiempo * .0012, 0.).b));
  #endif
  if (vP.y < 25.9 && so > 0.) { vec2 w = vP.xz * 1.15 + ng.xz * vP.y; float a1 = vnoise(vec3(w, uTiempo * .55)), a2 = vnoise(vec3(w * 1.27 + 9., 4. - uTiempo * .47)), ca = pow(clamp(1. - abs(a1 - a2) * 2.6, 0., 1.), 5.); so *= mix(1., .45 + 2.1 * ca, smoothstep(25.9, 25.2, vP.y)); } // the river bends the sun into moving threads
  float amb; vec3 c = ilumina(s, so, amb);
  #ifdef SUELTO
  if (uMano > .5) { amb = 0.; }
  #endif
  if (uPlomada > 0. && vI.x != 1) { // the plumb line: green holds, red is about to go
    float t = te; vec3 k = t < .5 ? mix(vec3(.10, .75, .45), vec3(.95, .78, .15), t * 2.) : mix(vec3(.95, .78, .15), vec3(1., .12, .06), t * 2. - 1.); float al2 = m <= 6 || (m >= 16 && m <= 19) ? step(.3, t) * .75 : 1., on = clamp(uPlomada * 34. - distance(vP, uCam), 0., 1.); float l = dot(c, vec3(.3, .5, .2)); vec3 gris = mix(vec3(l), c, .62) * .82; vec3 mar = mix(c, k * (l * 1.9 + .04), mix(.42, .90, smoothstep(.15, .55, t))) + k * se * (.05 + l * .8); c = mix(c, mix(gris, mar, al2), on); // calm things keep their own colour under a light wash and a bright outline: painted solid, the first look said nothing
  }
  if (uMarca.w > 0.) { vec3 d = abs(floor(vL - ng * .4) - uMarca.xyz); if (max(d.x, max(d.y, d.z)) < .5) { c += (c * .6 + vec3(.012)) * smoothstep(.44, .5, bo) * uMarca.w; } }
  if (uObjB.w > 0.) { vec3 d = abs(vP - uObjA); if (all(lessThan(d, uObjB.xyz))) { float ola = .5 + .5 * sin(vP.y * 2.2 - uTiempo * 3.6), fil = pow(1. - clamp(dot(ng, normalize(uCam - vP)), 0., 1.), 2.), ln = dot(c, vec3(.3, .5, .2)); c = mix(c, ln * vec3(1.75, .92, .26), .55 * uObjB.w) + (ln * vec3(1.3, .52, .05) + vec3(.060, .024, .003)) * (.10 + .60 * ola * ola + 1.5 * fil) * uObjB.w; } } // what the mission asks for: a slow golden wave and a lit outline
  oColor = vec4(min(c, vec3(60.)), amb); vec2 ve = vAhora.xy / vAhora.w - vAntes.xy / vAntes.w; 
  #if defined(PIEZA) || defined(SUELTO)
  oVel = vec4(ve * .5, 1., 1.);
  #else
  oVel = vec4(0., 0., 0., 1.);
  #endif
}`;

const VS_HOJA = /* glsl */`${CABEZA}
${RUIDO}${VERTICE}${GIRAR}${PIEZA_V}${VIENTO}
uniform mat4 viewMatrix, projectionMatrix, modelMatrix, uVPant; uniform vec2 uJit; uniform float uEscV;
out vec3 vP, vN; out vec2 vU; flat out ivec2 vI; out vec2 vD; out vec4 vAhora, vAntes;
void main() {
  Vt v = abre(); vec3 l = v.p * uEscV, p, pa, n = v.n;
  int e = int(aV.z >> 24u) & 3, til = (int(aV.z >> 24u) >> 2) & 3; vec2 u = vec2(e == 1 || e == 2 ? 1. : 0., e > 1 ? 1. : 0.);
  #ifdef PIEZA
    int c = int(aC); vec4 a = texelFetch(uPoses, ivec2(0, c), 0), q = texelFetch(uPoses, ivec2(1, c), 0), a0 = texelFetch(uPosesA, ivec2(0, c), 0), q0 = texelFetch(uPosesA, ivec2(1, c), 0); p = qrot(q, l) + a.xyz; n = qrot(q, n); pa = a0.w > .5 ? qrot(q0, l) + a0.xyz : p; if (a.w < .5) { p = vec3(0., -99., 0.); }
  #else
    p = l + modelMatrix[3].xyz; vec3 b = brisa(p, v.var, uTiempo) * (.10 + .16 * u.y); pa = p + b; p += b;
  #endif
  vP = p; vN = n; vI = ivec2(v.mat & 255, til | ((v.mat & 256) != 0 ? 4 : 0)); vU = u; vD = vec2(v.ao, v.var); vec4 cl = projectionMatrix * viewMatrix * vec4(p, 1.); vAhora = cl; vAntes = uVPant * vec4(pa, 1.); cl.xy += uJit * cl.w; gl_Position = cl;
}`;
const FS_HOJA = /* glsl */`${CABEZA}
#define SOMBRA_N __SN__
${RUIDO}${LUZ}
uniform sampler2D uHojas, uHojasN; uniform float uPlomada;
in vec3 vP, vN; in vec2 vU; flat in ivec2 vI; in vec2 vD; in vec4 vAhora, vAntes; layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oVel;
void main() {
  vec2 u = (vU * .98 + .01 + vec2(vI.y & 1, vI.x == 8 ? 0 : 1)) * .5; vec4 c = texture(uHojas, u); float ru = ign(gl_FragCoord.xy + uCuadro * 5.588); float ojo = smoothstep(.45, 1.5, distance(vP, uCam)); if (c.a < .38 + .16 * (ru - .5) || ojo < ru) { discard; } /* a leaf pressed against the eye is a flat paper: it thins out before getting there */
  vec3 nt = texture(uHojasN, u).xyz * 2. - 1., n = normalize(vN * (gl_FrontFacing ? 1. : .85) + nt * .55); vec3 alb = c.rgb * c.rgb; alb *= mix(vec3(.72, .92, .78), vec3(1.10, .98, .66), vD.y * .7 + .4 * vnoise(vP * .2)) * (vI.x == 8 ? .95 : .72); if (vI.y > 3) { alb = dot(alb, vec3(.3, .6, .1)) * mix(vec3(.95, .50, .20), vec3(.72, .47, .26), vD.y); } // needles of a dead pine
  Sup s; s.p = vP; s.n = n; s.ng = vN * .4; s.alb = alb; s.rug = .62; s.metal = 0.; s.oclu = vD.x * vD.x; s.trans = .85; s.emite = vec3(0.);
  float amb; vec3 r = ilumina(s, sombraSol(vP + uSolDir * .12, normalize(vN), ru), amb); if (uPlomada > 0.) { r = mix(r, vec3(dot(r, vec3(.33))) * .6, .7); }
  oColor = vec4(r, amb); vec2 ve = vAhora.xy / vAhora.w - vAntes.xy / vAntes.w;
  #ifdef PIEZA
  oVel = vec4(ve * .5, 1., 1.);
  #else
  oVel = vec4(0., 0., 0., 1.);
  #endif
}`;

const VS_SOM = /* glsl */`${CABEZA}
${RUIDO}${VERTICE}${GIRAR}${PIEZA_V}${VIENTO}
uniform mat4 viewMatrix, projectionMatrix, modelMatrix; uniform float uEscV; out vec2 vU; flat out ivec2 vI;
void main() {
  Vt v = abre(); vec3 l = v.p * uEscV, p; int e = int(aV.z >> 24u) & 3; vU = vec2(e == 1 || e == 2 ? 1. : 0., e > 1 ? 1. : 0.); vI = ivec2(v.mat & 255, (int(aV.z >> 24u) >> 2) & 3);
  #ifdef PIEZA
    int c = int(aC); vec4 a = texelFetch(uPoses, ivec2(0, c), 0), q = texelFetch(uPoses, ivec2(1, c), 0); p = qrot(q, l) + a.xyz; if (a.w < .5) { p = vec3(0., -99., 0.); }
  #else
    p = l + modelMatrix[3].xyz;
    #ifdef HOJA
    p += brisa(p, v.var, uTiempo) * (.10 + .16 * vU.y);
    #endif
  #endif
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const FS_SOM = /* glsl */`${CABEZA}
uniform sampler2D uHojas; in vec2 vU; flat in ivec2 vI;
void main() {
  #ifdef HOJA
  vec2 u = (vU * .98 + .01 + vec2(vI.y & 1, vI.x == 8 ? 0 : 1)) * .5; if (texture(uHojas, u).a < .4) { discard; }
  #endif
}`;

export function crearMateriales(comun, calidad) {
  const sn = String(calidad.taps ?? 6), hace = (vs, fs, defines = {}, extra = {}) => { const { uniforms, ...resto } = extra; return new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs.replaceAll('__SN__', sn), uniforms: { ...comun, uEscV: { value: 1 / 512 }, ...uniforms }, defines, ...resto }); };
  const fino = calidad.fino ? { FINO: 1 } : {}, nubes = { NUBES: 1 };
  return {
    bloque: hace(VS, FS, { ...fino, ...nubes }), pieza: hace(VS, FS, { ...fino, ...nubes, PIEZA: 1 }), lejos: hace(VS, FS, { ...nubes, LEJOS: 1 }, { uniforms: { uEscV: { value: 1 / 32 } } }),
    suelto: (u) => hace(VS, FS, { ...fino, SUELTO: 1 }, { uniforms: u }),
    hoja: hace(VS_HOJA, FS_HOJA, {}, { side: THREE.DoubleSide }), hojaPieza: hace(VS_HOJA, FS_HOJA, { PIEZA: 1 }, { side: THREE.DoubleSide }),
    somBloque: hace(VS_SOM, FS_SOM, {}, { colorWrite: false, side: THREE.DoubleSide }), somPieza: hace(VS_SOM, FS_SOM, { PIEZA: 1 }, { colorWrite: false, side: THREE.DoubleSide }), somHoja: hace(VS_SOM, FS_SOM, { HOJA: 1 }, { side: THREE.DoubleSide, colorWrite: false }), somHojaPieza: hace(VS_SOM, FS_SOM, { HOJA: 1, PIEZA: 1 }, { side: THREE.DoubleSide, colorWrite: false }),
  };
}
