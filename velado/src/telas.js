// Skirts, coat tails and aprons: a real sheet around the waist. It hangs, stretches a little, falls behind when the body turns and is always
// pushed out by thighs, shins and feet. A cape is the same sheet hung from the shoulders, and what pushes it are the arms. The six chains of bones it had before only met the legs at six places: between two of them the leg came through.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), N = 32, M = 12, CZ = -0.01, PASO = 1 / 110, VUELTAS = 5, HOLGURA = 0.026, total = N * M;
const reposos = new WeakMap();

// where each point of the sheet hangs on the still body, measured on the mesh itself: the shape of every skirt stays the sculptor's
// `fuera`: only the outer face counts. The cape is hollow and closed at the hem, and the average of its two faces was a crumpled sheet
function reposo(geo, caja, y0, y1, fuera) {
  if (!reposos.has(geo)) {
    const p = geo.getAttribute('position'), w = geo.getAttribute('aTela'), S = new Float32Array(total), W = new Float32Array(total), r = new Float32Array(total);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) * caja[1].x + caja[0].x, y = p.getY(i) * caja[1].y + caja[0].y, z = p.getZ(i) * caja[1].z + caja[0].z - CZ;
      if (w.getX(i) < 0.02 && y < y0 - 0.02) {
        continue;
      }
      const a = (Math.atan2(x, z) / (2 * Math.PI) * N + N) % N, f = (y0 - y) / (y0 - y1) * (M - 1), l = Math.hypot(x, z);
      for (let j = Math.max(0, Math.floor(f)); j <= Math.min(M - 1, Math.floor(f) + 1); j++) {
        for (let q = 0; q < 2; q++) {
          const k = Math.max(0, 1 - Math.abs(f - j)) * (q ? a % 1 : 1 - a % 1) + 1e-6, n = j * N + (Math.floor(a) + q) % N;
          if (!fuera) {
            S[n] += l * k;
            W[n] += k;
          } else if (k > 0.2 && l > S[n]) {
            S[n] = l;
            W[n] = 1;
          }
        }
      }
    }
    for (let n = 0; n < total; n++) {  // an apron does not go all the way round, but the sheet under it does
      r[n] = W[n] > 1e-3 ? S[n] / W[n] : n >= N ? r[n - N] : 0.16;
    }
    if (fuera) {  // the farthest point of each cell is noisy: it is evened out with its neighbours
      for (let v = 0; v < 3; v++) {
        const q = r.slice();
        for (let n = 0; n < total; n++) {
          const j = (n / N) | 0, i = n % N, s = (a, b) => q[Math.min(M - 1, Math.max(0, a)) * N + (b + N) % N];
          r[n] = q[n] * 0.4 + (s(j - 1, i) + s(j + 1, i) + s(j, i - 1) + s(j, i + 1)) * 0.15;
        }
      }
    }
    reposos.set(geo, r);
  }
  return reposos.get(geo);
}

const puntosDe = (m) => m.geometry.getAttribute('aTela').array.reduce((s, x) => s + x, 0),
      tubosDe = (h, tramos, ancho = 1) => ['I', 'D'].flatMap((L) => tramos.filter(([a, b]) => h[a + L] && h[b + L]).map(([a, b, ra, rb]) => ({a: h[a + L], b: h[b + L], ra: ra * ancho + HOLGURA, rb: rb * ancho + HOLGURA, p: V(), q: V(), p0: V(), q0: V(), P: V(), Q: V()})));

export function crearFalda(cuerpo, o = {}) {
  const {huesos: h, sitio, ficha} = cuerpo, puntas = ficha?.puntas ?? [];
  if (!puntas.length) {
    return null;
  }
  // two pieces of leg and the foot on each side, with room for the thickness of the cloth
  const tubos = tubosDe(h, [['muslo', 'pantorrilla', 0.078, 0.062], ['pantorrilla', 'pie', 0.062, 0.050], ['pie', 'dedos', 0.050, 0.040]], Math.max(1, (sitio.cadera.y / 0.8952) ** 1.6));  // measured on Nora; who is taller is wider still
  return tejer(cuerpo.mallas.filter((m) => m.geometry.getAttribute('aTela') && m.name !== 'capa'), h.cadera, sitio.cadera, sitio.f0a.y, puntas[0][1], tubos, o);
}
// the black cloth of the Developer. It was tied to his shoulders and the sleeves came out through it
export function crearCapa(cuerpo) {
  const {huesos: h, sitio, ficha} = cuerpo, con = cuerpo.mallas.filter((m) => m.name === 'capa');
  if (!con.length) {
    return null;
  }
  const tubos = tubosDe(h, [['brazo', 'antebrazo', 0.106, 0.112], ['antebrazo', 'mano', 0.112, 0.052], ['mano', '20', 0.050, 0.040]]);
  return tejer(con, h.torax, sitio.torax, ficha.capa[0], ficha.capa[1], tubos, {freno: 16, encima: true});
}
// `encima`: what pushes can point anywhere, even forwards, and the sheet has to end up lying on it
function tejer(con, cad, C, y0, y1, tubos, {rigidez = 1, freno = 3.4, encima = false}) {
  // the sheet can come in several pieces: its shape is measured on the one that carries most of it
  const grande = con.reduce((a, b) => (puntosDe(b) > puntosDe(a) ? b : a)), u = grande.material.uniforms, radio = reposo(grande.geometry, [u.uCajaO.value, u.uCajaT.value], y0, y1, encima);
  const fondo = new Float32Array(total * 3), dirs = new Float32Array(N * 3), X = new Float32Array(total * 3), A = new Float32Array(total * 3), VEL = new Float32Array(total * 3), R = new Float32Array(total * 3),
        R0 = new Float32Array(total * 3), RT = new Float32Array(total * 3), D = new Float32Array(N * 3), dato = new Float32Array(total * 8), jala = new Float32Array(M), Y = new Float32Array(total * 3);
  for (let j = 0; j < M; j++) {
    const t = j / (M - 1);
    jala[j] = rigidez * (150 * (1 - t) ** 2 + 20);
    for (let i = 0; i < N; i++) {
      const a = i / N * 2 * Math.PI, n = (j * N + i) * 3, r = radio[j * N + i];
      fondo[n] = Math.sin(a) * r - C.x;
      fondo[n + 1] = y0 + (y1 - y0) * t - C.y;
      fondo[n + 2] = Math.cos(a) * r + CZ - C.z;
      dirs[i * 3] = Math.sin(a);
      dirs[i * 3 + 2] = Math.cos(a);
    }
  }
  // threads: down, around and across. [a, b, length, how short it can get, how long]
  const hilos = [], largo = (a, b) => Math.hypot(fondo[a * 3] - fondo[b * 3], fondo[a * 3 + 1] - fondo[b * 3 + 1], fondo[a * 3 + 2] - fondo[b * 3 + 2]), ata = (a, b, min, max) => { hilos.push([a, b, largo(a, b) * min, largo(a, b) * max]); };
  for (let j = 0; j < M; j++) {
    for (let i = 0; i < N; i++) {
      const n = j * N + i, d = j * N + (i + 1) % N;
      if (j) {
        ata(n, d, 0.55, 1.05);
        ata(n, n - N, 0.94, 1.02);
        ata(n, d - N, 0.6, 1.06);
        ata(d, n - N, 0.6, 1.06);
      }
    }
  }
  const tela = new THREE.DataTexture(dato, N, M * 2, THREE.RGBAFormat, THREE.FloatType);
  for (const m of con) {
    m.material.uniforms.tTela.value = tela;
    m.material.uniforms.uTela.value.set(y0, y1, N, M);
  }
  const t = V(), g = V(), qc = new THREE.Quaternion(), qi = new THREE.Quaternion(), c0 = V(), antes = V(), n0 = V(), n1 = V(), e1 = V(), e2 = V(), giro = new THREE.Quaternion();
  let listo = false;

  // The leg can only be inside: whatever is level with it goes to its far side, measured from the waist outwards. Pushing to the nearest side
  // would leave the cloth behind the leg as soon as a step is quicker than the sheet
  function saca(X) {
    for (const c of tubos) {
      const ux = c.Q.x - c.P.x, uy = c.Q.y - c.P.y, uz = c.Q.z - c.P.z, uu = ux * ux + uy * uy + uz * uz + 1e-9;
      for (let j = 1; j < M; j++) {
        for (let i = 0; i < N; i++) {
          const n = (j * N + i) * 3;
          let dx = D[i * 3], dy = D[i * 3 + 1], dz = D[i * 3 + 2];
          if (encima) {  // out of an arm that hangs and up over an arm that points: always square to it, never along it
            dy += 0.8;
            const s = (dx * ux + dy * uy + dz * uz) / uu;
            dx -= s * ux;
            dy -= s * uy;
            dz -= s * uz;
            const l = Math.hypot(dx, dy, dz) + 1e-9;
            dx /= l;
            dy /= l;
            dz /= l;
          }
          let k = ((X[n] - c.P.x) * ux + (X[n + 1] - c.P.y) * uy + (X[n + 2] - c.P.z) * uz) / uu;
          k = k < 0 ? 0 : k > 1 ? 1 : k;
          const wx = X[n] - c.P.x - ux * k, wy = X[n + 1] - c.P.y - uy * k, wz = X[n + 2] - c.P.z - uz * k, s = wx * dx + wy * dy + wz * dz, lx = wx - s * dx, ly = wy - s * dy, lz = wz - s * dz,
                r = c.ra + (c.rb - c.ra) * k, l2 = lx * lx + ly * ly + lz * lz, falta = r * r - l2;
          if (falta > 0) {
            const debe = Math.sqrt(falta) - s;
            if (debe > 0) {
              X[n] += dx * debe;
              X[n + 1] += dy * debe;
              X[n + 2] += dz * debe;
            }
          }
        }
      }
    }
  }
  function hila() {
    for (const [a, b, min, max] of hilos) {
      const p = a * 3, q = b * 3, x = X[p] - X[q], y = X[p + 1] - X[q + 1], z = X[p + 2] - X[q + 2], l = Math.sqrt(x * x + y * y + z * z) + 1e-9, sobra = l > max ? l - max : l < min ? l - min : 0;
      if (sobra) {
        const fijoB = b < N, k = sobra / l, ka = fijoB ? k : k * 0.5, kb = fijoB ? 0 : k * 0.5;
        X[p] -= x * ka;
        X[p + 1] -= y * ka;
        X[p + 2] -= z * ka;
        X[q] += x * kb;
        X[q + 1] += y * kb;
        X[q + 2] += z * kb;
      }
    }
  }
  function paso(dt) {
    const f = Math.exp(-freno * dt);
    A.set(X);
    for (let n = 0; n < total; n++) {
      const j = (n / N) | 0, k = jala[j] * dt;
      for (let q = 0; q < 3; q++) {
        const i = n * 3 + q;
        if (!j) {
          X[i] = RT[i];
        } else {
          // the shape on the still body already carries its weight: only what the lean of the hips changes is left to pull
          VEL[i] = (VEL[i] + (RT[i] - X[i]) * k + (q === 0 ? g.x : q === 1 ? g.y : g.z) * dt) * f;
          X[i] += VEL[i] * dt;
        }
      }
    }
    // a thick cloth does not make a corner where the knee pushes: what one point moves, the ones beside it follow
    for (let j = 1; j < M; j++) {
      for (let i = 0; i < N; i++) {
        const n = (j * N + i) * 3, a = (j * N + (i + 1) % N) * 3, b = (j * N + (i + N - 1) % N) * 3;
        for (let q = 0; q < 3; q++) {
          X[n + q] += 0.16 * ((X[a + q] - RT[a + q] + X[b + q] - RT[b + q]) * 0.5 - X[n + q] + RT[n + q]);
        }
      }
    }
    for (let v = 0; v < VUELTAS; v++) {
      hila();
      saca(X);
    }
    for (let i = N * 3; i < total * 3; i++) {
      const v = (X[i] - A[i]) / dt;
      VEL[i] = v > 6 ? 6 : v < -6 ? -6 : v;
    }
  }
  // The cape is not a chain that hangs from a hem to a waist: with an arm under it, threads rolled it up to the neck and it stayed there.
  // It always starts from the shape it was sculpted with and rises only where there is an arm; it gets there late, like any heavy cloth
  function pasoCapa(dt) {
    Y.set(RT);
    for (let v = 0; v < 6; v++) {
      saca(Y);
      if (v === 5) {
        break;
      }
      for (let i = 0; i < total * 3; i++) {
        A[i] = Y[i] - RT[i];
      }
      for (let j = 1; j < M; j++) {
        const b = Math.min(M - 1, j + 1);
        for (let i = 0; i < N; i++) {
          for (let q = 0; q < 3; q++) {
            const s = (f, c) => A[(f * N + (c + N) % N) * 3 + q];
            Y[(j * N + i) * 3 + q] = RT[(j * N + i) * 3 + q] + s(j, i) * 0.4 + (s(j - 1, i) + s(b, i)) * 0.1 + (s(j, i - 1) + s(j, i + 1)) * 0.2;
          }
        }
      }
    }
    const f = Math.exp(-freno * dt);
    for (let n = 0; n < total; n++) {
      const j = (n / N) | 0, k = (420 - 260 * j / (M - 1)) * dt;
      for (let q = 0; q < 3; q++) {
        const i = n * 3 + q;
        A[i] = X[i];
        if (!j) {
          X[i] = RT[i];
        } else {
          VEL[i] = (VEL[i] + (Y[i] - X[i]) * k) * f;
          X[i] += VEL[i] * dt;
        }
      }
      if (j) {  // the chest is under it all the time: it can lift away from it, not go in
        const i = n * 3, d = (n % N) * 3, s = (X[i] - Y[i]) * D[d] + (X[i + 1] - Y[i + 1]) * D[d + 1] + (X[i + 2] - Y[i + 2]) * D[d + 2] + 0.010;
        if (s < 0) {
          X[i] -= s * D[d];
          X[i + 1] -= s * D[d + 1];
          X[i + 2] -= s * D[d + 2];
        }
      }
    }
    saca(X);
    for (let i = N * 3; i < total * 3; i++) {
      VEL[i] = Math.max(-6, Math.min(6, (X[i] - A[i]) / dt));
    }
  }
  const lee = (B, i, j, v) => v.fromArray(B, (Math.min(M - 1, Math.max(0, j)) * N + (i + N) % N) * 3), normal = (B, i, j, v) => v.crossVectors(lee(B, i, j + 1, e1).sub(lee(B, i, j - 1, t)), lee(B, i + 1, j, e2).sub(lee(B, i - 1, j, t))).normalize();
  return function actualizar(dt) {
    cad.updateWorldMatrix(true, false);
    cad.getWorldQuaternion(qc);
    cad.getWorldPosition(c0);
    const nuevo = !listo || c0.distanceTo(antes) > 0.6;
    if (!nuevo && dt < 1e-6) {
      return;
    }
    antes.copy(c0);
    R0.set(R);
    for (let n = 0; n < total * 3; n += 3) {
      t.fromArray(fondo, n).applyQuaternion(qc).add(c0).toArray(R, n);
    }
    for (let i = 0; i < N * 3; i += 3) {
      t.fromArray(dirs, i).applyQuaternion(qc).toArray(D, i);
    }
    g.set(0, -9.8, 0).sub(t.set(0, -9.8, 0).applyQuaternion(qc));
    for (const c of tubos) {
      c.p0.copy(c.p);
      c.q0.copy(c.q);
      c.a.getWorldPosition(c.p);
      c.b.getWorldPosition(c.q);
      if (nuevo) {
        c.p0.copy(c.p);
        c.q0.copy(c.q);
      }
    }
    if (nuevo) {
      X.set(R);
      R0.set(R);
      VEL.fill(0);
      listo = true;
    }
    const seg = nuevo ? PASO * 24 : Math.min(dt, 0.1), pasos = Math.max(1, Math.ceil(seg / PASO - 1e-6));
    for (let s = 1; s <= pasos; s++) {  // hips and legs also move between two pictures: in one jump they would hit the sheet like a hammer
      const k = s / pasos;
      for (let i = 0; i < total * 3; i++) {
        RT[i] = R0[i] + (R[i] - R0[i]) * k;
      }
      for (const c of tubos) {
        c.P.lerpVectors(c.p0, c.p, k);
        c.Q.lerpVectors(c.q0, c.q, k);
      }
      (encima ? pasoCapa : paso)(seg / pasos);
    }
    for (let j = 0; j < M; j++) {
      for (let i = 0; i < N; i++) {
        const n = j * N + i, o = n * 4, q = (total + n) * 4;
        dato[o] = X[n * 3] - R[n * 3];
        dato[o + 1] = X[n * 3 + 1] - R[n * 3 + 1];
        dato[o + 2] = X[n * 3 + 2] - R[n * 3 + 2];
        giro.setFromUnitVectors(normal(R, i, j, n0), normal(X, i, j, n1)).toArray(dato, q);
      }
    }
    tela.needsUpdate = true;
  };
}
