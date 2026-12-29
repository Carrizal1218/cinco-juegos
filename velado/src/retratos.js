// Pictures taken by the game for its own scenes: the letter, the family, the ending. Same lamp, same paper as the player's.
export function crearRetratos({THREE, renderer, x, U, CAPA, W, H}) {
  const cam = new THREE.PerspectiveCamera(45, W / H, 0.05, 60), v = (a) => new THREE.Vector3(...a);
  for (const c of [CAPA.MOVIL, CAPA.OCULTO, CAPA.FUERA, CAPA.NORA]) {
    cam.layers.enable(c);
  }
  const hechos = {};
  // `pone` places the people, `quita` leaves everything as it was, `dibuja` works on the finished print
  function tomar({salas, de, mira, fov = 45, exp = 1.0, luz = 1, luna = 1, pone, quita, dibuja}) {
    const {mundo, imagen} = x,
                  antes =
                      [
                        U.uFlashCol.value.clone(), U.uFlashPos.value.clone(), U.uFlashDir.value.clone(), U.uRebC.value.clone(),
                        U.uRebP.value.clone()
                      ],
                  vis = [...mundo.estado.visibles];
    mundo.mostrar(salas);
    x.dormida.pintar(new Set(salas));
    pone?.();
    mundo.alumbrar(U.uT.value, {luna});
    cam.position.copy(v(de));
    cam.up.set(0, 1, 0);
    cam.lookAt(v(mira));
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    const d = v(mira).sub(v(de)).normalize();
    U.uFlashPos.value.copy(v(de)).add(new THREE.Vector3(0.12, 0.1, 0));
    U.uFlashDir.value.copy(d);
    U.uFlashCol.value.set(26 * luz, 25 * luz, 23.4 * luz);
    U.uRebP.value.copy(v(de)).addScaledVector(d, 1.6);
    U.uRebC.value.set(1.2 * luz, 1.14 * luz, 1.08 * luz);
    imagen.lunaSucia();
    imagen.sombraLuna(mundo.scene, mundo.estado.luna);
    imagen.sombraFlash(mundo.scene);
    const c = imagen.foto(mundo.scene, cam, W, H, exp);
    quita?.();
    [U.uFlashCol.value, U.uFlashPos.value, U.uFlashDir.value, U.uRebC.value, U.uRebP.value].forEach((u, i) => u.copy(antes[i]));
    mundo.mostrar(vis);
    imagen.lunaSucia();
    dibuja?.(c.getContext('2d'));
    return c;
  }
  const una = (k, f) => () => {
    const c = hechos[k] ??= f(), d = document.createElement('canvas');
    d.width = c.width;
    d.height = c.height;
    d.getContext('2d').drawImage(c, 0, 0);
    return d;
  };
  // body in a place, still
  function posa(cuerpo, an, sala, p, yaw) {
    const n = x.nucleo;
    x.mundo.sonda(sala, {x: p[0], y: p[1] + 1.1, z: p[2]}, cuerpo.uSH.value);
    for (const m of cuerpo.mallas) {
      m.material.uniforms.uCapas.value.copy(x.mundo.cuartos[sala].uCapas.value);
      m.material.uniforms.uBrillo.value.setScalar(0.02);
    }
    cuerpo.grupo.visible = true;
    const piso = (a, b) => {
      const y = n.w.piso(a, b, p[1] + 0.05);
      return Number.isFinite(y) && Math.abs(y - p[1]) < 0.4 ? y : p[1];
    };
    for (let k = 0; k < 4; k++) {
      an.actualizar(0.03, {pos: v(p), vel: {x: 0, z: 0}, yaw, piso});
    }
    cuerpo.grupo.updateMatrixWorld(true);
  }
  const capas = (cuerpo) => cuerpo.mallas.map((m) => m.layers.mask), vuelve = (cuerpo, L) => cuerpo.mallas.forEach((m, i) => {
    m.layers.mask = L[i];
  });
  const conAdela = (sala, p, yaw, senala, alza, f) => {
    const a = x.adela, e = {...a.estado}, L = capas(a.cuerpo);
    a.cuerpo.mallas.forEach((m) => m.layers.set(CAPA.MOVIL));
    a.an.reiniciar();
    a.estado.senala = v(senala);
    a.estado.alza = alza;
    posa(a.cuerpo, a.an, sala, p, yaw);
    f?.();
    return () => {
      Object.assign(a.estado, e);
      vuelve(a.cuerpo, L);
      a.cuerpo.grupo.visible = false;
      a.an.reiniciar();
    };
  };
  const conRev = (sala, p, yaw) => {
    const e = x.entes.lista[6], era = e.cuerpo.grupo.visible, b = e.brazos;
    e.brazos = 0;
    e.an.reiniciar();
    posa(e.cuerpo, e.an, sala, p, yaw);
    return () => {
      e.cuerpo.grupo.visible = era;
      e.brazos = b;
      e.an.reiniciar();
    };
  };
  const conNora = (sala, p, yaw, mano) => {
    const n = x.nora, je = x.jugador.estado, an = x.jugador.animador, antes = {
      t: je.tieneCamara,
      m: je.manoPuerta,
      f: je.manoFija,
      q: je.puntoPuerta,
      v: n.grupo.visible,
      u: n.mallas.map((m) => m.material.uniforms.uExtra.value.clone())
    };
    je.tieneCamara = false;
    je.apunta = 0;
    n.mallas.forEach((m) => m.material.uniforms.uExtra.value.set(0, 0, 0, 0));
    if (mano) {
      je.manoFija = true;
      je.manoPuerta = 1;
      je.puntoPuerta = v(mano);
      an.mano.D.peso = 1;
    }
    an.reiniciar();
    posa(n, an, sala, p, yaw);
    return () => {
      je.tieneCamara = antes.t;
      je.manoPuerta = antes.m;
      je.manoFija = antes.f;
      je.puntoPuerta = antes.q;
      n.grupo.visible = antes.v;
      n.mallas.forEach((m, i) => {
        m.material.uniforms.uExtra.value.copy(antes.u[i]);
        m.material.uniforms.uBrillo.value.setScalar(0);
      });
      an.reiniciar();
    };
  };
  let des = null;
  const abre = (k) => {
    const q = x.puertas.lista.principal;
    q.abierta = q.meta = k;
    x.nucleo.puerta('principal', k, q.cerrada);
    x.puertas.refrescar();
    x.puertas.pintar('vestibulo', new Set(['vestibulo', 'jardin']));
  };
  // the lamp of the house finds her where she fell. Of the ways she could be facing, the one with most room in front
  function retratoCaida(sala, p, yaw, veces) {
    let mejor = yaw, L = 0;
    for (let k = 0; k < 12; k++) {
      const a = yaw + k * Math.PI / 6, l = 2.0 * x.nucleo.w.hasta(p[0], p[1] + 1.45, p[2], p[0] + 2.0 * Math.sin(a), p[1] + 1.5, p[2] + 2.0 * Math.cos(a), 0.14);
      if (l > L + 0.05) {
        L = l;
        mejor = a;
      }
    }
    const d = Math.max(0.75, L - 0.1), s = Math.sin(mejor), c = Math.cos(mejor);
    let q = null;
    const otros = [...x.entes.lista.filter(Boolean).map((e) => e.cuerpo.grupo), x.adela.cuerpo.grupo], vistos = otros.map((g) => g.visible);
    return tomar({
      salas: [sala],
      de: [p[0] + s * d + c * 0.12, p[1] + 1.52, p[2] + c * d - s * 0.12],
      mira: [p[0], p[1] + 1.42, p[2]],
      fov: 38,
      luz: 0.30 + 0.12 * d,
      pone() {
        otros.forEach((g) => {
          g.visible = false;
        });
        q = conNora(sala, p, mejor);
      },
      quita() {
        q();
        otros.forEach((g, i) => {
          g.visible = vistos[i];
        });
      },
      dibuja(g) {
        // each copy comes out a little clearer than the one before
        g.save();
        g.filter = `grayscale(1) sepia(0.28) contrast(1.12) brightness(${(1.04 + 0.13 * veces).toFixed(2)})`;
        g.drawImage(g.canvas, 0, 0);
        g.restore();
        const f = g.createRadialGradient(W * 0.5, H * 0.42, H * 0.25, W * 0.5, H * 0.5, W * 0.62);
        f.addColorStop(0, 'rgba(20,14,8,0)');
        f.addColorStop(1, 'rgba(20,14,8,0.62)');
        g.fillStyle = f;
        g.fillRect(0, 0, W, H);
      }
    });
  }
  return {
    retratoCaida,
    // the woman asleep, and on the edge the shadow of a hand with four fingers
    retratoDormida: una('dormida', () => tomar({
                                     salas: ['camara'],
                                     de: [0.98, -1.42, -1.20],
                                     mira: [0.26, -2.40, -1.50],
                                     fov: 46,
                                     luz: 0.62,
                                     dibuja(g) {
                                       g.save();
                                       g.filter = 'blur(7px)';
                                       g.globalAlpha = 0.80;
                                       g.fillStyle = '#0b0a0a';
                                       g.translate(W * 0.84, H * 0.99);
                                       g.rotate(-0.42);
                                       g.beginPath();
                                       g.ellipse(0, -20, 46, 62, 0, 0, 7);
                                       g.fill();
                                       for (const [px, l, a] of [[-34, 92, -0.16], [-11, 108, -0.04], [14, 100, 0.08]]) {
                                         g.save();
                                         g.translate(px, -64);
                                         g.rotate(a);
                                         g.beginPath();
                                         g.roundRect(-10, -l, 20, l + 18, 10);
                                         g.fill();
                                         g.restore();
                                       }
                                       g.save();
                                       g.translate(-48, -14);
                                       g.rotate(-0.95);
                                       g.beginPath();
                                       g.roundRect(-10, -72, 20, 82, 10);
                                       g.fill();
                                       g.restore();
                                       g.restore();
                                     }
                                   })),
    // the picture on her card: her health is how much of it is left
    retratoCarnet: una(
        'carnet',
        () => {
          let q = null;
          return tomar({
            salas: ['mesa'],
            de: [36.29, 1.56, -9.28],
            mira: [36.2, 1.50, -10.3],
            fov: 32,
            luz: 0.22,
            pone() {
              q = conNora('mesa', [36.2, 0, -10.3], 0.10);
            },
            quita: () => q(),
            dibuja(g) {
              g.save();
              g.filter = 'grayscale(1) sepia(0.28) contrast(1.18)';
              g.drawImage(g.canvas, 0, 0);
              g.restore();
            }
          });
        }),
    retratoFamilia: una(
        'familia',
        () => {
          const q = [];
          return tomar({
            salas: ['estudio'],
            de: [10.3, 5.55, -2.72],
            mira: [10.32, 5.32, -5.2],
            fov: 56,
            luz: 0.50,  // her white dress is the nearest thing to the lamp
            pone() {
              q.push(
                  conAdela('estudio', [9.55, 4.2, -5.0], 0.1, [9.6, 4.6, -3.6], 0.0), conRev('estudio', [10.75, 4.2, -5.75], 0));
            },
            quita: () => q.forEach((f) => f())
          });
        }),
    retratoUmbral: una('umbral', () => tomar({
                                   salas: ['jardin', 'vestibulo'],
                                   de: [0.7, 0.9, 13.2],
                                   mira: [0.0, 1.35, 7.4],
                                   fov: 30,
                                   luz: 1.6,
                                   luna: 9,
                                   exp: 0.5,
                                   pone() {
                                     abre(1);
                                     des = conNora('vestibulo', [0, 0, 6.9], 0, [-0.55, 1.72, 7.1]);
                                   },
                                   quita: () => {
                                     des();
                                     abre(0);
                                   }
                                 })),
    retratoTaller:
        una('taller',
            () => {
              const q = [];
              return tomar({
                salas: ['mesa'],
                de: [36.25, 1.35, -8.75],
                mira: [36.2, 1.35, -10.6],
                fov: 52,
                luz: 0.56,
                pone() {
                  x.mundo.estado.luz = 1;
                  q.push(
                      conNora('mesa', [36.2, 0, -10.3], 0), conAdela('mesa', [36.62, 0, -10.72], -0.15, [36.38, 1.36, -10.3], 1),
                      conRev('mesa', [35.35, 0, -11.75], 0.25));
                },
                quita: () => q.forEach((f) => f())
              });
            }),
    // small drawing of each object for the notebook, lit by the same materials
    retrato: (() => {
      const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(24, 1, 0.01, 20),
            rt = new THREE.WebGLRenderTarget(192, 192, {samples: 4}), px = new Uint8Array(192 * 192 * 4);
      for (const k of [CAPA.MOVIL]) {
        c.layers.enable(k);
      }
      return (id) => {
        const g = x.objetos.crear(id), u = g.userData.u, cen = g.userData.caja.getCenter(new THREE.Vector3()),
              r = g.userData.caja.getSize(new THREE.Vector3()).length() / 2;
        g.userData.uSH.value.forEach(
            (q, i) => q.set(0, 0, 0).addScalar(
                i === 0     ? 0.42 :
                    i === 1 ? 0.30 :
                    i === 2 ? 0.20 :
                    i === 3 ? -0.18 :
                              0));
        u.uCapas.value.set(1, 0, 0);
        u.tCubo.value = x.mundo.cuartos.porteria.tCubo.value;
        s.add(g);
        c.position.copy(cen).add(new THREE.Vector3(0.5, 0.55, 1.25).normalize().multiplyScalar(r / Math.sin(0.2) * 0.94));
        c.lookAt(cen);
        c.updateMatrixWorld(true);
        renderer.setRenderTarget(rt);
        renderer.setClearColor(0, 0);
        renderer.clear();
        renderer.render(s, c);
        renderer.readRenderTargetPixels(rt, 0, 0, 192, 192, px);
        renderer.setRenderTarget(null);
        s.remove(g);
        const l = document.createElement('canvas');
        l.width = l.height = 192;
        const k = l.getContext('2d'), im = k.createImageData(192, 192);
        for (let y = 0; y < 192; y++) {
          for (let i = 0; i < 192; i++) {
            const o = ((191 - y) * 192 + i) * 4, d = (y * 192 + i) * 4, cub = px[o + 3] > 8 ? 255 : 0;
            for (let q = 0; q < 3; q++) {
              im.data[d + q] = Math.min(255, Math.pow(px[o + q] / 255, 0.45) * 255);
            }
            im.data[d + 3] = cub ? px[o + 3] : 0;
          }
        }
        k.putImageData(im, 0, 0);
        return l.toDataURL('image/png');
      };
    })(),
  };
}
