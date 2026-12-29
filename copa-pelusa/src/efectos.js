// Turns what the simulation tells (a list of events and the state of each kart) into sparks, dust, marks, shakes and sounds.
import * as THREE from 'three';
import { K } from './simula.js';
const { min, max, abs, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), NIVEL = [[1, 0.9, 0.7], [0.25, 0.75, 2.6], [2.8, 1.05, 0.15], [1.9, 0.35, 2.7]], POLVO = { 0: [0.80, 0.70, 0.55], 1: [0.72, 0.66, 0.58], 2: [0.62, 0.55, 0.50], 3: [0.86, 0.84, 0.80], 6: [0.9, 0.88, 0.82], 9: [0.92, 0.76, 0.52], 10: [0.40, 0.28, 0.18] }, TINTAS = [[0.85, 0.16, 0.12], [0.95, 0.62, 0.1], [0.96, 0.82, 0.2], [0.3, 0.62, 0.28], [0.18, 0.5, 0.78], [0.5, 0.3, 0.68], [0.9, 0.48, 0.65], [0.95, 0.93, 0.88]];
export function crearEfectos({ chispas, huellas, camara, sonido, escenario, corredores, carrera, yo, vibra, avisa }) {
  const p = V(), l = V(), f = V(), u = V(), acum = new Float32Array(8), chapa = new Float32Array(8), q = new THREE.Quaternion(), col = (r) => TINTAS[Math.floor(r() * 8)];
  const estallido = (x, y, z, n, c, vel = 7, t0 = 0.22, dura = 0.45) => { chispas.varias(n, (r) => { const a = r() * PI * 2, e = r() * PI - PI / 2, v = vel * (0.4 + r() * 0.8); return { x, y, z, vx: Math.cos(a) * Math.cos(e) * v, vy: abs(Math.sin(e)) * v + 1.5, vz: Math.sin(a) * Math.cos(e) * v, cae: 14, frena: 1.5, dura: dura * (0.6 + r() * 0.8), t0: t0 * (0.6 + r() * 0.8), c }; }); };
  const estrellas = (x, y, z, n) => { chispas.varias(n, (r, i) => { const a = i / n * PI * 2 + r(); return { x, y: y + 0.5, z, vx: Math.cos(a) * 5, vy: 3.5 + r() * 3, vz: Math.sin(a) * 5, cae: 10, frena: 1, dura: 0.6 + r() * 0.3, t0: 0.55, t1: 0.2, vgiro: 6, c: [1, 0.86, 0.25], tipo: 4 }; }); };
  const trozos = (x, y, z, n, paleta, vel = 6) => { chispas.varias(n, (r) => ({ x, y: y + r() * 0.5, z, vx: (r() - 0.5) * vel * 2, vy: vel * (0.4 + r()), vz: (r() - 0.5) * vel * 2, cae: 20, frena: 0.6, dura: 0.7 + r() * 0.5, t0: 0.16 + r() * 0.16, t1: 0.1, vgiro: (r() - 0.5) * 20, c: paleta ?? col(r), tipo: 2, est: 0.6 })); };
  const E = {
    evento(tipo, i, x, y, z, a, b, c) {
      const mio = i === yo.i, k = i >= 0 ? carrera.k(i) : null, d = camara.cam.position.distanceTo(p.set(x, y, z)), cerca = d < 60, s = (n, o = {}) => { if (d < 90 || mio) { sonido.toca(n, { ...o, pos: mio ? null : p, mio }); } };
      switch (tipo) {
        case 'salto': s('salto', { vol: 0.5 }); break;
        case 'aterriza': if (a > 3) { corredores[i].pega(min(1, a / 22)); if (cerca) { chispas.polvo(x, y + 0.1, z, 3 + a * 0.35, POLVO[b] ?? POLVO[0], min(1.6, 0.4 + a / 18)); } s(b === 2 || b === 3 ? 'caeBlando' : b === 9 ? 'caeArena' : 'caeDuro', { vol: min(1, a / 16) }); if (mio && a > 7) { camara.golpear(min(0.9, a / 26)); vibra(min(0.8, a / 24), 90); } } break;
        case 'choque': corredores[i].pega(min(0.8, a / 20)); s('choque', { vol: min(1, a / 14) }); if (cerca) { trozos(x, y, z, min(8, a * 0.5), [0.8, 0.7, 0.55], 3); } if (mio && a > 4) { camara.golpear(min(1, a / 16)); vibra(min(1, a / 18), 120); avisa('choque', a); } break;
        case 'choqueKart': if (cerca) { estrellas(x, y, z, 5); } corredores[i].pega(0.5); s('topeKart', { vol: min(1, 0.3 + a / 12) }); if (mio || b === yo.i) { camara.golpear(min(0.7, a / 14)); vibra(0.5, 80); } break;
        case 'derrape': s('derrapa', { vol: 0.5 }); break;
        case 'nivel': if (cerca) { estallido(x, y + 0.2, z, 12, NIVEL[a], 5, 0.26); } if (mio) { sonido.toca('nivel', { tono: 1 + (a - 1) * 0.25, mio }); vibra(0.25, 40); } break;
        case 'miniturbo': if (cerca) { estallido(x, y + 0.3, z, 18 + a * 8, NIVEL[a] ?? NIVEL[2], 8, 0.3); } s('turbo', { vol: 0.5 + a * 0.15, tono: 0.95 + a * 0.08 }); if (mio) { vibra(0.45, 140); avisa('turbo', a); } break;
        case 'turbo': s('turbo', { vol: 0.8 }); if (cerca) { estallido(x, y + 0.3, z, 20, [2.4, 1.6, 0.4], 8, 0.3); } break;
        case 'salida': if (mio) { avisa('salida', a); } s('turbo', { vol: 0.9, tono: a === 2 ? 1.2 : 1 }); if (cerca) { estallido(x, y + 0.3, z, a === 2 ? 40 : 20, a === 2 ? NIVEL[3] : NIVEL[2], 9, 0.34); } break;
        case 'ahogo': s('ahogo', { vol: 0.9 }); if (cerca) { chispas.polvo(x, y + 0.6, z, 14, [0.3, 0.28, 0.27], 1.3); } if (mio) { avisa('ahogo'); } break;
        case 'caja': if (cerca) { trozos(x, y, z, 14); estallido(x, y, z, 10, [1.6, 1.5, 1.2], 6, 0.2); } s('caja', { vol: 0.8 }); if (mio) { avisa('caja'); vibra(0.3, 60); } break;
        case 'objeto': if (mio) { sonido.toca('objeto', { mio }); avisa('objeto', a); } break;
        case 'usa': if (a === 5) { escenario.llave(i); } s(['', 'lanza', 'lanza', 'plasta', 'burbuja', 'cuerda', 'resorte', 'iman', 'papel'][a] || 'lanza', { vol: 0.9 }); if (mio) { avisa('usa', a); } break;
        case 'golpe': if (cerca) { estrellas(x, y + 0.8, z, 8); if (c > 0) { chispas.varias(c * 2, (r) => ({ x, y: y + 1, z, vx: (r() - 0.5) * 9, vy: 6 + r() * 5, vz: (r() - 0.5) * 9, cae: 20, dura: 0.9, t0: 0.4, t1: 0.3, vgiro: 9, c: [0.95, 0.62, 0.16], tipo: 2, est: 1 })); } } corredores[i].pega(1); s(a === 3 ? 'aplasta' : 'golpe', { vol: 1 }); if (mio) { camara.golpear(1.2); vibra(1, 260); avisa('golpe', a, b, c); } else if (b === yo.i) { avisa('leDiste', i); } break;
        case 'moneda': if (cerca) { estallido(x, y, z, 6, [2.2, 1.5, 0.4], 4, 0.18, 0.35); } if (mio) { sonido.toca('moneda', { tono: 1 + min(10, a) * 0.03, mio }); avisa('moneda', a); } break;
        case 'vuelta': if (mio) { avisa('vuelta', a, b); } break;
        case 'meta': if (mio) { avisa('meta', a, b); } else { avisa('llega', i, a); } if (cerca) { chispas.confeti(x, y + 2, z, mio ? 160 : 40, 8, 10); } break;
        case 'rescate': s('rescate', { vol: 0.8 }); if (mio) { avisa('rescate'); } if (cerca) { chispas.polvo(x, y + 1, z, 8, [0.8, 0.76, 0.7], 1.2); } break;
        case 'vuelve': if (cerca) { estallido(x, y + 1, z, 16, [1.2, 1.4, 2], 5); } break;
        case 'truco': s('truco', { vol: 0.8, tono: 0.95 + Math.random() * 0.15 }); if (cerca) { estrellas(x, y + 0.6, z, 6); } if (mio) { avisa('truco'); } break;
        case 'cuenta': avisa('cuenta', a); break;
        case 'pieza': if (d < 45) { sonido.toca(['madera', 'goma', 'madera', 'plastico', 'plastico', 'plastico', 'plastico', 'papel', 'plastico'][b | 0] ?? 'madera', { vol: min(1, a / 16) * 0.8, tono: 0.85 + Math.random() * 0.35, pos: p }); if (a > 9 && i >= 0) { chispas.polvo(x, y, z, 2, POLVO[0], 0.6); } if (i === yo.i && i >= 0) { camara.golpear(min(0.35, a / 60)); } } break;
        case 'burbuja': if (cerca) { chispas.varias(14, (r) => { const t = r() * 6.28, e = r() * PI - PI / 2; return { x: x + Math.cos(t) * Math.cos(e) * 1.5, y: y + 0.9 + Math.sin(e) * 1.5, z: z + Math.sin(t) * Math.cos(e) * 1.5, vx: Math.cos(t) * 2, vy: r() * 2, vz: Math.sin(t) * 2, cae: 3, dura: 0.4 + r() * 0.3, t0: 0.3, t1: 0.1, tipo: 3, c: [0.9, 0.85, 1] }; }); } s('poc', { vol: 0.9 }); break;
        case 'rebote': corredores[i].pega(0.9); s('resorte', { vol: 0.7 }); if (mio) { vibra(0.4, 90); } break;
        case 'rompe': if (cerca) { const g = { 1: [0.3, 0.6, 0.85], 2: [0.85, 0.3, 0.2], 3: [0.4, 0.75, 0.3] }[a]; trozos(x, y, z, 14, g, 6); } s(a === 1 ? 'vidrio' : 'madera', { vol: 0.8 }); break;
        case 'adelanta': if (mio) { avisa('adelanta', a); } break;
        case 'pisada': camara.golpear(max(0, 1.1 - d / 45)); s('pisada', { vol: 1 }); if (cerca) { chispas.polvo(x, y + 0.3, z, 26, POLVO[9], 2.4); } break;
        case 'pegado': s('plasta', { vol: 0.9 }); if (cerca) { trozos(x, y, z, 10, [0.5, 0.78, 0.3], 4); } if (mio) { avisa('pegado'); vibra(0.7, 200); } break;
      }
    },
    // what a kart leaves behind while it moves
    cuadro(dt) {
      corredores.forEach((c, i) => {
        const k = carrera.k(i); if (!k[K.activo] || !c.raiz.visible) { return; } p.copy(c.raiz.position); if (camara.cam.position.distanceToSquared(p) > 4200) { huellas.marcar(i, 0, p, l, 0); huellas.marcar(i, 1, p, l, 0); return; }
        q.copy(c.raiz.quaternion); l.set(1, 0, 0).applyQuaternion(q); u.set(0, 1, 0).applyQuaternion(q); f.set(0, 0, 1).applyQuaternion(q); const piso = k[K.suelo] > 0 && k[K.avion] <= 0, der = k[K.derrapa], sobre = k[K.sobre], vel = abs(k[K.vel]), blando = sobre === 2 || sobre === 3 || sobre === 9 || sobre === 10 || sobre === 1, patina = piso && (der !== 0 || (k[K.acel] > 0.5 && vel < 5 && k[K.tiempo] > 0) || k[K.freno] > 0.5 && vel > 8), fuerza = patina ? (sobre === 9 ? 0 : 0.9) : 0;
        for (const w of [0, 1]) { const s = w ? -1 : 1, r = V().copy(p).addScaledVector(l, s * 0.62).addScaledVector(f, -0.72); huellas.marcar(i, w, r, l, fuerza); }
        if (sobre === 10 && piso && vel > 6) { chapa[i] -= dt; if (chapa[i] <= 0) { chapa[i] = 0.16 + 0.12 * chispas.azar(); sonido.toca('chapoteo', { vol: min(1, vel / 24), pos: i === yo.i ? null : p, mio: i === yo.i }); } } else { chapa[i] = 0; }
        acum[i] += dt * (sobre === 10 && piso && vel > 4 ? 90 : der && piso ? 60 : k[K.turbo] > 0 ? 70 : blando && piso && vel > 8 ? 16 : piso && vel > 13 ? (i === yo.i ? 9 : 4) : 0); let n = Math.floor(acum[i]); acum[i] -= n; n = min(6, n);
        for (let j = 0; j < n; j++) { const s = j % 2 ? -1 : 1, r = chispas.azar, bx = p.x + l.x * s * 0.66 - f.x * 0.78 + u.x * 0.08, by = p.y + l.y * s * 0.66 - f.y * 0.78 + u.y * 0.08, bz = p.z + l.z * s * 0.66 - f.z * 0.78 + u.z * 0.08;
          if (der && piso) { const N = k[K.nivel]; if (N > 0) { const v = 3 + r() * 5; chispas.uno({ x: bx, y: by, z: bz, vx: -f.x * v + l.x * s * r() * 4 + u.x * 2, vy: 2 + r() * 4.5, vz: -f.z * v + l.z * s * r() * 4, cae: 15, dura: 0.22 + r() * 0.25, t0: 0.16 + r() * 0.16, c: NIVEL[N] }); if (j === 0) { chispas.uno({ x: bx, y: by + 0.05, z: bz, dura: 0.08, t0: 0.9 + 0.3 * r(), t1: 0.6, c: NIVEL[N].map((v2) => v2 * 0.5) }); } } else if (r() < 0.35) { chispas.polvo(bx, by, bz, 1, POLVO[sobre] ?? POLVO[0], 0.5); } }
          else if (sobre === 10) { chispas.uno({ x: bx, y: by + 0.1, z: bz, vx: l.x * s * (2 + r() * 5) - f.x * r() * 4, vy: 3 + r() * 6, vz: l.z * s * (2 + r() * 5) - f.z * r() * 4, cae: 24, dura: 0.5, t0: 0.10 + 0.12 * r(), t1: 0.06, c: [0.80, 0.76, 0.68], tipo: 1 }); }
          else if (k[K.turbo] > 0) { const v = 6 + r() * 6; chispas.uno({ x: bx - l.x * s * 0.3, y: by + 0.35, z: bz - l.z * s * 0.3, vx: -f.x * v + (r() - 0.5) * 2 + k[K.vx] * 0.7, vy: (r() - 0.3) * 2, vz: -f.z * v + (r() - 0.5) * 2 + k[K.vz] * 0.7, dura: 0.12 + r() * 0.15, t0: 0.34, t1: 0.05, c: r() < 0.5 ? [2.6, 1.3, 0.25] : [2.8, 2.0, 0.6] }); }
          else if (r() < 0.6) { chispas.polvo(bx, by, bz, 1, POLVO[sobre] ?? POLVO[0], sobre === 9 ? 1 : 0.45); } else if (sobre === 2 || sobre === 3) { chispas.uno({ x: bx, y: by + 0.1, z: bz, vx: (r() - 0.5) * 3, vy: 1.5 + r() * 2, vz: (r() - 0.5) * 3, cae: 3, frena: 1.5, dura: 0.6, t0: 0.2, t1: 0.1, vgiro: 3, tipo: 5, c: [0.90, 0.84, 0.76] }); } }
        if (k[K.golpe] > 0 && chispas.azar() < dt * 20) { const a = chispas.azar() * 6.28; chispas.uno({ x: p.x + Math.cos(a), y: p.y + 2.2, z: p.z + Math.sin(a), vy: 0.6, dura: 0.4, t0: 0.45, t1: 0.2, vgiro: 5, tipo: 4, c: [1, 0.86, 0.25] }); }
      });
    },
  }; return E;
}
