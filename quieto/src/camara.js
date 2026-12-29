// The two ways of looking: from behind the mask and over the shoulder. The change between them is a short glide, not a cut.
import * as THREE from 'three';
import { CUARTOS, ESCENARIO, alturaPiso } from './mapa.js';

// eye height, shoulder height, distance behind, distance to the side
const MEDIDA = [{ ojos: 1.86, hombro: 1.95, atras: 2.45, lado: 0.68, frente: 0.3 }, { ojos: 0.78, hombro: 0.98, atras: 1.85, lado: 0.42, frente: 0.2 }, { ojos: 2.12, hombro: 2.06, atras: 2.95, lado: 0.78, frente: 0.26 }];
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), suave = (x) => x * x * (3 - 2 * x), lleva = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

// the ceiling over a point, and how much air a lens wants under it: low rooms have beams and pipes
function techoEn(x, z) { for (const c of CUARTOS) { if (x >= c.x0 - 0.12 && x <= c.x1 + 0.12 && z >= c.z0 - 0.12 && z <= c.z1 + 0.12) { return c.rampa ? alturaPiso(x, z) + 2.2 : c.y + c.alto - (c.y < 0 ? 0.72 : 0.42); } } return 99; }

// bare bulbs of the basement: the lens ducks under them
const BOMBILLAS = [[-9.2, -18.4], [-12.4, -22.0], [-5.6, -22.4]];

export function crearCamara(nucleo, ajustes) {
  const cam = new THREE.PerspectiveCamera(62, 16 / 9, 0.06, 90), e = { giro: Math.PI, cabeceo: -0.06, ojos: 1, meta: 1, fov: 62, tiembla: 0, dist: 2.4, y: 0, foco: 0, t: 0, desvio: 0, cuesta: 0, baja: 0 };
  const f = v(), d = v(), p1 = v(), p3 = v(), piv = v(), mira = v(), q = v(), hom = v(), h2 = v();
  return {
    cam, e, get enOjos() { return e.ojos > 0.6; },
    mirar(mx, my) { e.giro -= mx; e.cabeceo = Math.max(-1.1, Math.min(0.85, e.cabeceo - my)); while (e.giro > Math.PI) { e.giro -= 2 * Math.PI; } while (e.giro < -Math.PI) { e.giro += 2 * Math.PI; } },
    vista(aOjos, yaMismo) { e.meta = aOjos ? 1 : 0; e.justo = false; e.sinAire = -0.5; if (yaMismo) { e.ojos = e.meta; } }, sacudir(k) { e.tiembla = Math.max(e.tiembla, k * (ajustes.vibracion ?? 1)); },
    // the way "forward" walks. When the camera swings around a corner the heading is kept until the keys change, or the figure would turn by itself
    paso(x, y) { const l = Math.hypot(x, y); if (l < 0.05 || !e.anda || (x * e.anda.x + y * e.anda.y) / l < 0.8) { e.rumbo = e.desvio * (1 - e.ojos); e.anda = l < 0.05 ? null : { x: x / l, y: y / l }; } const g = e.giro + e.rumbo; return { fx: Math.sin(g), fz: Math.cos(g), dx: -Math.cos(g), dz: Math.sin(g) }; }, get rumbo() { return e.giro + (e.anda ? e.rumbo : e.desvio * (1 - e.ojos)); },
    ejes() { const g = e.giro + e.desvio * (1 - e.ojos); return { fx: Math.sin(g), fz: Math.cos(g), dx: -Math.cos(g), dz: Math.sin(g) }; },
    // fig: {x, y, z} already interpolated; cual: which figure; paso: bob of its step (0-1)
    seguir(fig, cual, dt, { enDucto = false, quieto = 0, bamboleo = 0 } = {}) {
      e.t += dt; const m = MEDIDA[cual], ojos = enDucto || e.justo ? 1 : e.meta; e.ojos = Math.abs(ojos - e.ojos) < 0.002 ? ojos : lleva(e.ojos, ojos, 7, dt); e.y = Math.abs(fig.y - e.y) > 1.5 ? fig.y : lleva(e.y, fig.y, 14, dt);
      // how much of the way to its place the camera would have, turned by `s`: two rays, one for each side of the lens
      const alto = e.y + m.hombro * 0.95, rec = (s) => { const g = e.giro + s, sx = Math.sin(g), cx = Math.cos(g), la = m.lado * (1 - 0.55 * Math.min(1, Math.abs(s) / 1.3)); let r = 1; for (const o of [la + 0.2, la - 0.2]) { const ax = fig.x - cx * o, az = fig.z + sx * o; r = Math.min(r, nucleo.rayo(fig.x, alto, fig.z, ax, alto, az) < 1 ? 0.3 : 1, nucleo.rayo(ax, alto, az, ax - sx * (m.atras + 0.2), alto, az - cx * (m.atras + 0.2))); } return r; };
      let mejor = 0; if (e.ojos < 0.99) { const ya = e.metaDesvio ?? 0; let nota = Math.min(0.75, rec(0)) + 0.1; for (const s of [0.6, -0.6, 1.0, -1.0, 1.4, -1.4]) { const n = Math.min(0.75, rec(s)) - Math.abs(s) * 0.1 + (Math.abs(ya - s) < 0.01 ? 0.1 : 0); if (n > nota) { nota = n; mejor = s; } } } e.metaDesvio = mejor; e.desvio = lleva(e.desvio, mejor, 4.5, dt);
      const giro = e.giro + e.desvio * (1 - suave(e.ojos)), sg = Math.sin(giro), cg = Math.cos(giro), cp = Math.cos(e.cabeceo), sp = Math.sin(e.cabeceo); f.set(sg * cp, sp, cg * cp); d.set(-cg, 0, sg);
      const ao = enDucto ? 0.42 : m.ojos; p1.set(fig.x + sg * m.frente, e.y + ao + bamboleo * 0.035, fig.z + cg * m.frente);
      // over the shoulder: a ray keeps walls and furniture from getting in between
      const rampa = CUARTOS.some((c) => c.rampa && fig.x > c.x0 && fig.x < c.x1 && fig.z > c.z0 - 0.6 && fig.z < c.z1 + 0.6), tablas = fig.x > ESCENARIO.x0 && fig.x < ESCENARIO.x1 && fig.z < ESCENARIO.z1 && fig.y > 0.3, cu = enDucto || tablas || !rampa ? 0 : Math.max(-0.75, Math.min(0.75, (alturaPiso(fig.x, fig.z) - alturaPiso(fig.x - sg * 1.2, fig.z - cg * 1.2)) / 1.2)); e.cuesta = lleva(e.cuesta, cu, 5, dt);
      e.baja = lleva(e.baja, Math.max(0, e.y + m.hombro + 0.12 - techoEn(fig.x, fig.z)), 8, dt); piv.set(fig.x, e.y + m.hombro - e.baja, fig.z); const atras = m.atras * (1 - 0.22 * quieto), lado = m.lado * (1 + 0.12 * quieto) * (1 - 0.55 * Math.min(1, Math.abs(e.desvio) / 1.3)); 
      // first to the side, then back: with a wall close behind it climbs next to the shoulder instead of ending inside the figure
      const lib = (a, b) => nucleo.rayo(a.x, a.y, a.z, b.x, b.y, b.z), cerca = 1 - Math.min(1, e.dist), ancho = lado * (1 + 0.65 * cerca); q.copy(piv).addScaledVector(d, ancho + 0.2); const al = Math.min(1, lib(piv, q)); hom.copy(piv).addScaledVector(d, Math.max(0, (ancho + 0.2) * al - 0.2)); if (tablas) { hom.z = Math.max(hom.z, -5.95 - 0.85 * Math.max(0, Math.min(1, f.z * 1.6))); /* walking across, the lens stays away from the lit sign; looking at the tables it may step back */ } f.y += e.cuesta * 0.92; /* on the stairs it follows the slope: going down, the lens stays above */
      let libre = 1; for (const s of [-0.14, 0.14]) { h2.copy(hom).addScaledVector(d, s * al); q.copy(h2).addScaledVector(f, -atras - 0.24); libre = Math.min(libre, Math.max(0, (lib(h2, q) * (atras + 0.24) - 0.24) / atras)); }
      if (tablas && f.z > 0.02) { libre = Math.min(libre, Math.max(0, (hom.z + 7.15) / (f.z * atras))); } // the lit sign and the backdrop of the stage
      // no room behind at all: for a moment you look through the mask, until there is air again
      e.sinAire = Math.max(-0.5, Math.min(0.35, (e.sinAire ?? -0.5) + (libre * al < 0.24 ? dt : libre * al > 0.46 ? -dt : 0))); if (e.sinAire >= 0.35) { e.justo = true; } else if (e.sinAire <= -0.5) { e.justo = false; }
      e.dist = libre < e.dist ? lleva(e.dist, libre, 30, dt) : lleva(e.dist, libre, 5, dt); p3.copy(hom).addScaledVector(f, -atras * e.dist); p3.y += 0.12 + cerca * cerca * 0.9 * (m.hombro / 1.95); p3.y = Math.min(p3.y, techoEn(p3.x, p3.z)); for (const [x, z] of BOMBILLAS) { if (p3.y < -0.5) { p3.y -= 0.42 * Math.max(0, 1 - Math.hypot(p3.x - x, p3.z - z) / 0.8); } } f.y -= e.cuesta * 0.92;
      const k = suave(e.ojos); cam.position.lerpVectors(p3, p1, k); e.tiembla *= Math.exp(-dt * 5); const tb = e.tiembla * 0.05; cam.position.x += Math.sin(e.t * 61) * tb; cam.position.y += Math.sin(e.t * 73 + 1) * tb;
      mira.copy(cam.position).add(f); mira.y += (e.cuesta * 0.62 - cerca * cerca * 0.34) * (1 - k); cam.up.set(Math.sin(e.t * 47) * tb * 0.3, 1, 0); cam.lookAt(mira); e.foco = lleva(e.foco, quieto, 3, dt); const base = (ajustes.campo ?? 66) + k * 6; cam.fov = base - 8 * e.foco; cam.updateProjectionMatrix();
    },
    // moves the whole picture to one side, for the title: part of the screen belongs to the text
    corrida(x, y = 0) { if (x || y) { const w = innerWidth, h = innerHeight; cam.setViewOffset(w, h, -x * w, -y * h, w, h); } else if (cam.view) { cam.clearViewOffset(); } },
    poner(p, m, fov = 50) { cam.position.set(...p); cam.up.set(0, 1, 0); cam.lookAt(...m); cam.fov = fov; cam.updateProjectionMatrix(); },
  };
}
