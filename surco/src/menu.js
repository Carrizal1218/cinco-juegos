// Every screen that is not the level. Plain elements over the picture; all of it works with keys, mouse and pad.
import { LOGO } from './logo.js';
import { PROPIAS } from './propias.js';
import { nombreTono } from './caracter.js';
import { CARAS, COLORES, ESTELAS, dibujarCara } from './jugador.js';
import { MUNDOS } from './mundos.js';
import { falta, notasDe, proximo } from './premios.js';
import { FIJAS, nombreTecla } from './entrada.js';
import { hacerCodigo, leerCodigo } from './compartir.js';
import { dibujarDoblez } from './doblez.js';

export const DIFICULTADES = ['Fácil', 'Normal', 'Difícil', 'Muy difícil', 'Extremo'];
const DICE = [
  'Para empezar: pocos saltos y un aro que marca cada uno.',
  'Más saltos y todas las formas. Sin aros.',
  'Obstáculos seguidos: hay que conocer la canción.',
  'Casi cada golpe de la canción es un salto.',
  'Todo a la vez, sin descanso.',
];
export function h(que, at = {}, ...hijos) {
  const [t, ...cl] = que.split('.'),
    e = document.createElement(t || 'div');
  if (cl.length) {
    e.className = cl.join(' ');
  }
  for (const [k, v] of Object.entries(at)) {
    if (v === null || v === undefined || v === false) {
      continue;
    }
    if (k.startsWith('on')) {
      e.addEventListener(k.slice(2), v);
    } else if (k === 'html') {
      e.innerHTML = v;
    } else if (k === 'estilo') {
      for (const [p, q] of Object.entries(v)) {
        e.style.setProperty(p, q);
      }
    } else {
      e.setAttribute(k, v === true ? '' : v);
    }
  }
  for (const x of hijos.flat()) {
    if (x !== null && x !== undefined && x !== false) {
      e.append(x);
    }
  }
  return e;
}
const tiempo = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`,
  pct = (v) => `${Math.floor(v * 100)} %`;
// the wave of a song in a few bars, with the color of each section
export function dibujarOnda(
  l,
  { onda, secciones, mundo, parte = 1, mejor = 0, dpr = Math.min(2, devicePixelRatio || 1), apagada = 0.3 },
) {
  const w = l.clientWidth || l.width,
    a = l.clientHeight || l.height;
  if (l.width !== Math.round(w * dpr)) {
    l.width = Math.round(w * dpr);
    l.height = Math.round(a * dpr);
  }
  const c = l.getContext('2d'),
    n = onda.length,
    p = l.width / n,
    m = MUNDOS.find((q) => q.id === mundo) ?? MUNDOS[0];
  c.clearRect(0, 0, l.width, l.height);
  for (let i = 0; i < n; i++) {
    const alto = Math.max(0.06, onda[i] / 100) * l.height * 0.92,
      k = (i + 0.5) / n;
    c.globalAlpha = k <= parte ? 1 : apagada;
    c.fillStyle = `#${m.secciones[secciones[i]].acento.getHexString()}`;
    c.fillRect(i * p + p * 0.14, (l.height - alto) / 2, Math.max(1, p * 0.72), alto);
  }
  c.globalAlpha = 1;
  if (mejor > 0 && mejor < 1) {
    c.fillStyle = '#fff';
    c.fillRect(mejor * l.width - dpr, 0, 2 * dpr, l.height);
  }
}
export function crearMenu({ raiz, guardado, sonidos, hace }) {
  const d = guardado.d;
  const extra = {};
  let pila = [],
    capa = null;
  const act = () => pila[pila.length - 1];
  const boton = (t, f, { cls = '', nota = null, sonido = 'elige', ...o } = {}) =>
    h(
      `button.b${cls ? `.${cls}` : ''}`,
      {
        type: 'button',
        ...o,
        onclick: () => {
          if (sonido) {
            sonidos.toca(sonido);
          }
          f();
        },
      },
      h('span', {}, t),
      nota ? h('small', {}, nota) : null,
    );
  const titulo = (t, sub = null) => h('header.titulo', {}, h('h2', {}, t), sub ? h('p', {}, sub) : null),
    atras = (t = 'Volver') =>
      boton(
        t,
        () => {
          api.atras();
        },
        { cls: 'atras', sonido: 'vuelve' },
      );
  const mas = h('i.mas', { 'aria-hidden': 'true' }),
    asoma = () => {
      mas.classList.toggle('ve', !!capa && capa.scrollHeight - capa.clientHeight - capa.scrollTop > 12);
    },
    vigila = new ResizeObserver(asoma);
  function pon(nodo, { clase = '', foco = true } = {}) {
    const n = h(`section.pantalla${clase ? `.${clase}` : ''}`, {}, nodo);
    capa?.remove();
    capa = n;
    raiz.append(n);
    for (const c of n.querySelectorAll('canvas[data-onda]')) {
      dibujarOnda(c, JSON.parse(c.dataset.onda));
    }
    // a screen cut by the edge of a short window has to say that it goes on
    vigila.disconnect();
    vigila.observe(n);
    for (const c of n.children) {
      vigila.observe(c);
    }
    n.addEventListener('scroll', asoma, { passive: true });
    n.after(mas);
    if (foco) {
      (n.querySelector('[data-foco]') ?? n.querySelector('button, input, [tabindex]'))?.focus({ preventScroll: true });
    }
    return n;
  }
  const onda = (s, cl = '') =>
    h(`canvas.onda${cl}`, {
      'data-onda': JSON.stringify({ onda: s.onda, secciones: s.secciones, mundo: s.mundo }),
      'aria-hidden': 'true',
    });
  // five grey bars say nothing to whoever has not played the song yet: they come out with the first record
  const barras = (id) =>
    h(
      'span.marcas',
      { 'aria-label': 'Récord en cada dificultad' },
      (DIFICULTADES.some((_, k) => guardado.marca(id, k)) ? DIFICULTADES : []).map((n, k) => {
        const m = guardado.marca(id, k);
        return h(`i${m?.mejor >= 1 ? '.llena' : ''}`, {
          title: `${n}: ${m ? pct(m.mejor) : 'sin jugar'}`,
          estilo: { '--v': m?.mejor ?? 0 },
        });
      }),
    );
  const fila = (s, propia) =>
    h(
      'button.cancion',
      {
        type: 'button',
        'data-id': s.id,
        onclick: () => {
          sonidos.toca('elige');
          hace.elegir(s, propia);
        },
      },
      h('span.nombre', {}, s.nombre, h('small', {}, propia ? `${s.estilo} · ${tiempo(s.dura)}` : `Tuya · ${tiempo(s.dura)}`)),
      onda(s),
      barras(s.huella ?? s.id),
    );
  const campo = (t, control, nota = null) => h('div.campo', {}, h('label', {}, t, nota ? h('small', {}, nota) : null), control);
  const barra = (v, f, { min = 0, max = 100, paso = 5, dice = (x) => `${x}`, nombre } = {}) => {
    const o = h('output', {}, dice(v)),
      i = h('input', {
        type: 'range',
        min,
        max,
        step: paso,
        value: v,
        'aria-label': nombre,
        oninput: () => {
          o.textContent = dice(+i.value);
          f(+i.value);
          sonidos.toca('valor', { alto: ((+i.value - min) / (max - min)) * 12 });
        },
      });
    return h('span.barra', {}, i, o);
  };
  const opciones = (lista, v, f, nombre, { cierra = null, pide = null } = {}) => {
    const g = h('span.opciones', { role: 'radiogroup', 'aria-label': nombre });
    for (const [id, t, est] of lista) {
      const n = pide?.(id) ?? 0;
      g.append(
        h(
          'button',
          {
            type: 'button',
            role: 'radio',
            'aria-disabled': n ? 'true' : null,
            'data-pide': n || null,
            'aria-checked': String(id === v),
            estilo: est ?? {},
            onclick: (e) => {
              if (cierra?.(id)) {
                return;
              }
              for (const q of g.children) {
                q.setAttribute('aria-checked', String(q === e.currentTarget));
              }
              sonidos.toca('valor');
              f(id);
            },
          },
          t,
        ),
      );
    }
    return g;
  };
  const codigoCampo = (caja) => {
    const sal = h('p.nota', { 'aria-live': 'polite' }),
      i = h('input', {
        type: 'text',
        placeholder: 'XXXXX-XXXXX-XXXXX-XXXXX',
        'aria-label': 'Código de resultado',
        spellcheck: 'false',
        autocomplete: 'off',
        onfocus: () => {
          i.select();
        },
        onpaste: (e) => {
          const t = e.clipboardData?.getData('text');
          if (t) {
            e.preventDefault();
            i.value = t.trim();
            i.dispatchEvent(new Event('input'));
          }
        },
        onkeydown: (e) => {
          // typing it by hand: nothing is said until it is confirmed
          if (e.key === 'Enter' && !leerCodigo(i.value)) {
            const faltan = 20 - i.value.replace(/[^0-9a-z]/gi, '').length;
            sal.textContent =
              faltan > 0
                ? `Faltan ${faltan} ${faltan === 1 ? 'letra' : 'letras'}: el código tiene 20.`
                : 'Ese código no es válido. Revisa que esté completo.';
            sonidos.toca('vuelve');
          }
        },
        oninput: () => {
          const c = leerCodigo(i.value),
            limpio = i.value.replace(/[^0-9a-z]/gi, '').length;
          sal.replaceChildren();
          if (!c) {
            sal.textContent = limpio >= 20 ? 'Ese código no es válido. Revisa que esté completo.' : '';
            return;
          }
          sonidos.toca('punto');
          const s = hace.buscarCancion(c.id);
          sal.append(
            h(
              'b',
              {},
              `${pct(c.parte)} en ${DIFICULTADES[c.dificultad]}, ${c.intentos} ${c.intentos === 1 ? 'intento' : 'intentos'}.`,
            ),
            ' ',
            s ? `Es «${s.nombre}».` : 'No tengo esa canción aquí: suelta el mismo archivo para jugar el mismo nivel.',
          );
          if (s) {
            sal.append(
              h('br'),
              boton(
                'Superar ese resultado',
                () => {
                  hace.jugar(s, { dificultad: c.dificultad, rival: c });
                },
                { cls: 'fuerte' },
              ),
            );
          }
        },
      });
    caja.append(i, sal);
  };

  const P = {
    inicio: () => {
      const u = d.ultima && hace.buscarCancion(d.ultima.id),
        hecho = (k) => guardado.marca(u.huella ?? u.id, k)?.mejor ?? 0;
      // to go on is to go on to what is missing: a finished difficulty gives way to the next one
      let toca = d.ultima?.dificultad ?? 0;
      while (u && toca < DIFICULTADES.length - 1 && hecho(toca) >= 1) {
        toca++;
      }
      const nuevo = !d.ajustes.avisado,
        doblez = h('canvas.doblez', { 'aria-hidden': 'true' });
      const n = pon(
        [
          h(
            'div.columna',
            {},
            h('div.marca', { html: LOGO }),
            h('p.lema', {}, 'Cada canción se vuelve una pista. Salta a su ritmo y llega hasta el final.'),
            h(
              'div.entrada',
              {},
              u
                ? h(
                    'button.jugar',
                    {
                      type: 'button',
                      'data-foco': true,
                      onclick: () => {
                        sonidos.toca('elige');
                        d.dificultad = toca;
                        hace.jugar(u, { dificultad: toca });
                      },
                    },
                    h('b', {}, 'Seguir'),
                    h('span', {}, u.nombre),
                    h('span', {}, `${DIFICULTADES[toca]} · ${hecho(toca) ? pct(hecho(toca)) : 'sin jugar'}`),
                  )
                : h(
                    'button.jugar',
                    {
                      type: 'button',
                      'data-foco': true,
                      onclick: () => {
                        sonidos.toca('elige');
                        hace.jugar({ ...PROPIAS[0], propia: true }, { dificultad: 0 });
                      },
                    },
                    h('b', {}, 'Jugar'),
                    h('span', {}, 'Te enseño en la primera canción'),
                  ),
              h(
                'button.soltar',
                {
                  type: 'button',
                  onclick: () => {
                    sonidos.toca('elige');
                    hace.archivo();
                  },
                },
                doblez,
                h('b', {}, 'Usar mi canción'),
                h('span', {}, 'Su onda se dobla y se vuelve tu pista'),
                h('small', {}, 'MP3, M4A, WAV, OGG o FLAC', h('br'), 'No sale de tu equipo'),
              ),
            ),
            nuevo
              ? h(
                  'div.luces',
                  {},
                  h('p', {}, h('b', {}, 'Luces que parpadean. '), 'Si eres sensible a eso, elige suaves.'),
                  opciones(
                    [
                      [true, 'Completas'],
                      [false, 'Suaves'],
                    ],
                    d.ajustes.destellos,
                    (v) => {
                      d.ajustes.destellos = v;
                      guardado.guardar();
                      hace.ajustes();
                    },
                    'Luces que parpadean',
                  ),
                )
              : null,
            h('h3', {}, u ? 'Todas las canciones' : 'O elige otra canción'),
            h(
              'div.lista',
              {},
              (extra.tuyas ?? []).map((s) => fila(s, false)),
              PROPIAS.map((s) => fila(s, true)),
            ),
            h(
              'nav.pie',
              {},
              boton('Personalizar', () => api.ir('traje')),
              boton('Opciones', () => api.ir('opciones')),
              boton('Controles', () => api.ir('controles')),
              boton('Tengo un código', () => api.ir('codigo')),
              boton('Créditos', () => api.ir('creditos')),
            ),
          ),
        ],
        { clase: 'inicio' },
      );
      dibujarDoblez(doblez);
      return n;
    },
    cancion: ({ s, propia }) => {
      let dif = d.dificultad,
        mundo = 'auto';
      const info = h('p.info'),
        ve = () => {
          const m = guardado.marca(s.huella ?? s.id, dif);
          info.replaceChildren(
            m ? `Tu récord: ${pct(m.mejor)} · ${m.intentos} ${m.intentos === 1 ? 'intento' : 'intentos'}` : DICE[dif],
          );
        };
      const mira = () => {
        hace.muestra(s, { dificultad: dif, mundo });
      };
      ve();
      mira();
      return pon(
        [
          h(
            'div.panel',
            {},
            titulo(
              s.nombre,
              `${propia ? s.estilo : 'Tuya'} · ${tiempo(s.dura)}${s.bpm ? ` · ${s.bpm} pulsos por minuto${s.variable ? ', cambiantes' : ''} · ${nombreTono(s.tono, s.mayor)}` : ''}`,
            ),
            onda(s, '.grande'),
            h(
              'div.campo.alto',
              {},
              h('label', {}, 'Dificultad'),
              opciones(
                DIFICULTADES.map((n, k) => [k, n]),
                dif,
                (k) => {
                  dif = d.dificultad = k;
                  guardado.guardar();
                  ve();
                  mira();
                },
                'Dificultad',
              ),
            ),
            info,
            // worlds only change how it looks: whoever has not played yet does not need one more thing to choose
            d.ultima
              ? h(
                  'div.campo.alto',
                  {},
                  h('label', {}, 'Mundo (solo cambia la vista)'),
                  opciones(
                    [
                      ['auto', 'El de la canción'],
                      ...MUNDOS.map((m) => [m.id, m.nombre, { '--c': `#${m.secciones[2].acento.getHexString()}` }]),
                    ],
                    mundo,
                    (m) => {
                      mundo = m;
                      mira();
                    },
                    'Mundo',
                  ),
                )
              : null,
            h(
              'div.botones',
              {},
              boton(
                'Jugar',
                () => {
                  hace.jugar(s, { dificultad: dif, mundo });
                },
                { cls: 'fuerte', 'data-foco': true },
              ),
              boton(
                'Practicar',
                () => {
                  hace.jugar(s, { dificultad: dif, mundo, practica: true });
                },
                { nota: 'si chocas, regresas a un punto cercano' },
              ),
              !propia
                ? boton(
                    'Quitar',
                    () => {
                      hace.quitar(s);
                    },
                    { cls: 'suave' },
                  )
                : null,
              atras(),
            ),
          ),
        ],
        { clase: 'lado ficha' },
      );
    },
    traje: () => {
      const t = d.traje,
        tengo = notasDe(d.marcas),
        cambia = (k, v) => {
          t[k] = v;
          guardado.guardar();
          hace.vestir();
        },
        nota = h('p.nota.llevas', { 'aria-live': 'polite' }),
        dice = (n = 0) => {
          nota.replaceChildren(
            h('i.oro', { 'aria-hidden': 'true' }),
            n
              ? `Pide ${n} ${n === 1 ? 'nota' : 'notas'} de oro más. Hay tres escondidas en cada canción y dificultad.`
              : tengo
                ? `Llevas ${tengo} ${tengo === 1 ? 'nota' : 'notas'} de oro.${proximo(tengo) ? ` Con ${proximo(tengo)} más se abre otra cosa.` : ' Ya tienes todo.'}`
                : 'Junta notas de oro en las canciones para abrir caras y estelas.',
          );
        },
        cerrado = (que, id) => {
          const n = falta(que, id, tengo);
          if (n) {
            sonidos.toca('borra');
            dice(n);
          } else {
            dice();
          }
          return n > 0;
        };
      dice();
      const caras = h(
        'div.caras',
        { role: 'radiogroup', 'aria-label': 'Cara' },
        CARAS.map((c) => {
          const l = dibujarCara(c.id, 96),
            n = falta('cara', c.id, tengo);
          return h(
            'button',
            {
              type: 'button',
              role: 'radio',
              'aria-disabled': n ? 'true' : null,
              'data-pide': n || null,
              'aria-checked': String(c.id === t.cara),
              title: c.nombre,
              'aria-label': n ? `${c.nombre}, cerrada: pide ${n} notas de oro más` : c.nombre,
              onclick: (e) => {
                if (cerrado('cara', c.id)) {
                  return;
                }
                for (const q of caras.children) {
                  q.setAttribute('aria-checked', String(q === e.currentTarget));
                }
                sonidos.toca('valor');
                cambia('cara', c.id);
              },
            },
            l,
          );
        }),
      );
      const tonos = (k, n) => {
        const g = h(
          'div.tonos',
          { role: 'radiogroup', 'aria-label': n },
          COLORES.map((c, i) =>
            h('button', {
              type: 'button',
              role: 'radio',
              'aria-label': `${n} ${i + 1}`,
              'aria-checked': String(c === t[k]),
              estilo: { '--c': c },
              onclick: (e) => {
                for (const q of g.children) {
                  q.setAttribute('aria-checked', String(q === e.currentTarget));
                }
                sonidos.toca('valor', { alto: i });
                cambia(k, c);
              },
            }),
          ),
        );
        return g;
      };
      return pon(
        [
          h(
            'div.panel',
            {},
            titulo('Personalizar'),
            h('div.campo.alto', {}, h('label', {}, 'Cara'), caras),
            h('div.campo.alto', {}, h('label', {}, 'Cuerpo'), tonos('uno', 'Cuerpo')),
            h('div.campo.alto', {}, h('label', {}, 'Luz'), tonos('dos', 'Luz')),
            h(
              'div.campo.alto',
              {},
              h('label', {}, 'Estela'),
              opciones(ESTELAS, t.estela, (v) => cambia('estela', v), 'Estela', {
                pide: (id) => falta('estela', id, tengo),
                cierra: (id) => cerrado('estela', id),
              }),
            ),
            nota,
            h('div.botones', {}, atras('Listo')),
          ),
        ],
        { clase: 'lado traje' },
      );
    },
    opciones: () => {
      const a = d.ajustes,
        pone = (k, v) => {
          a[k] = v;
          guardado.guardar();
          hace.ajustes();
        };
      return pon(
        [
          h(
            'div.panel',
            {},
            titulo('Opciones'),
            h('h3', {}, 'Sonido'),
            campo(
              'Música',
              barra(Math.round(a.musica * 100), (v) => pone('musica', v / 100), {
                dice: (x) => `${x} %`,
                nombre: 'Volumen de la música',
              }),
            ),
            campo(
              'Efectos',
              barra(Math.round(a.efectos * 100), (v) => pone('efectos', v / 100), {
                dice: (x) => `${x} %`,
                nombre: 'Volumen de los efectos',
              }),
            ),
            campo(
              'Sincronía',
              h(
                'span.barra',
                {},
                boton('Calibrar', () => hace.calibrar(), { cls: 'chico' }),
                h('output', {}, `${a.desfase > 0 ? '+' : ''}${Math.round(a.desfase * 1000)} ms`),
              ),
              'si el golpe suena a destiempo',
            ),
            h('h3', {}, 'Imagen'),
            campo(
              'Calidad',
              opciones(
                [
                  ['auto', 'Automática'],
                  ['baja', 'Baja'],
                  ['media', 'Media'],
                  ['alta', 'Alta'],
                ],
                a.calidad,
                (v) => pone('calidad', v),
                'Calidad',
              ),
            ),
            campo(
              'Sacudidas',
              barra(Math.round(a.sacude * 100), (v) => pone('sacude', v / 100), {
                dice: (x) => `${x} %`,
                nombre: 'Sacudidas de la cámara y del mando',
              }),
              'cámara y mando',
            ),
            campo(
              'Cámara viva',
              barra(Math.round(a.respira * 100), (v) => pone('respira', v / 100), {
                dice: (x) => `${x} %`,
                nombre: 'Movimiento de la cámara',
              }),
              'respira con los graves',
            ),
            campo(
              'Destellos',
              opciones(
                [
                  [true, 'Completos'],
                  [false, 'Suaves'],
                ],
                a.destellos,
                (v) => pone('destellos', v),
                'Destellos',
              ),
            ),
            h('h3', {}, 'Ayuda'),
            campo(
              'Avisos y guías',
              opciones(
                [
                  [true, 'Sí'],
                  [false, 'No'],
                ],
                a.guias,
                (v) => {
                  if (v) {
                    d.visto = d.visto.giro ? { giro: 1 } : {};
                  }
                  pone('guias', v);
                },
                'Avisos y guías',
              ),
              'al encenderlos empiezan de nuevo',
            ),
            campo(
              'Progreso',
              boton('Borrar récords', () => api.ir('borrar'), { cls: 'chico' }),
            ),
            h(
              'div.botones',
              {},
              boton('Controles', () => api.ir('controles')),
              atras(),
            ),
          ),
        ],
        { clase: 'lado' },
      );
    },
    borrar: () =>
      pon(
        [
          h(
            'div.caja.centro',
            {},
            h('h2', {}, '¿Borrar todos tus récords?'),
            h(
              'p',
              {},
              'Se pierden los porcentajes, los intentos y tu traje. Tus canciones y opciones se quedan. No se puede deshacer.',
            ),
            h(
              'div.botones',
              {},
              boton('Conservarlos', () => api.atras(), { cls: 'fuerte', 'data-foco': true, sonido: 'vuelve' }),
              boton('Borrar', () => {
                guardado.borrarTodo();
                hace.vestir();
                api.atras();
              }),
            ),
          ),
        ],
        { clase: 'velo' },
      ),
    controles: () => {
      const a = d.ajustes,
        tecla = (que, k) => {
          const c = () => (k === null ? a[que] : a[que][k]),
            b = h(
              'button.tecla',
              {
                type: 'button',
                onclick: () => {
                  b.textContent = 'Pulsa…';
                  b.classList.add('oye');
                  hace.capturar((v) => {
                    b.classList.remove('oye');
                    const usadas = [...a.teclas, a.punto, a.borra, ...FIJAS].filter((q) => q !== c());
                    if (v && usadas.includes(v)) {
                      // two actions on one key leave one of them out of reach
                      b.textContent = 'Ya se usa';
                      sonidos.toca('vuelve');
                      setTimeout(() => {
                        b.textContent = nombreTecla(c());
                      }, 900);
                      return;
                    }
                    if (v) {
                      if (k === null) {
                        a[que] = v;
                      } else {
                        a[que][k] = v;
                      }
                      guardado.guardar();
                      sonidos.toca('elige');
                    }
                    b.textContent = nombreTecla(c());
                  });
                },
              },
              nombreTecla(c()),
            );
          return b;
        };
      return pon(
        [
          h(
            'div.panel',
            {},
            titulo('Controles', 'Todo el juego es un solo botón. Pulsa una tecla de la lista para cambiarla.'),
            h(
              'table.controles',
              {},
              h(
                'tbody',
                {},
                h(
                  'tr',
                  {},
                  h('th', {}, 'Saltar, subir, tensar'),
                  h('td', {}, tecla('teclas', 0), tecla('teclas', 1), tecla('teclas', 2), h('span', {}, 'clic, botón A')),
                ),
                h(
                  'tr',
                  {},
                  h('th', {}, 'Pausa'),
                  h('td', {}, h('kbd', {}, 'Esc'), h('kbd', {}, 'P'), h('span', {}, 'botón Menú')),
                ),
                h('tr', {}, h('th', {}, 'Empezar de nuevo'), h('td', {}, h('kbd', {}, 'R'), h('span', {}, 'botón Vista'))),
                h('tr', {}, h('th', {}, 'Práctica: guardar punto'), h('td', {}, tecla('punto', null), h('span', {}, 'botón X'))),
                h('tr', {}, h('th', {}, 'Práctica: quitar punto'), h('td', {}, tecla('borra', null), h('span', {}, 'botón Y'))),
              ),
            ),
            h(
              'p.regla',
              {},
              h('i.borde', { 'aria-hidden': 'true' }),
              'El borde blanco rompe; el color del mundo se puede tocar.',
            ),
            h(
              'ul.modos',
              {},
              [
                ['Cubo', 'salta; si mantienes, sigue saltando'],
                ['Nave', 'sube mientras mantienes'],
                ['Bola', 'cambia entre piso y techo'],
                ['Onda', 'sube en diagonal mientras mantienes'],
                ['De cabeza', 'igual que el cubo, en el techo'],
                ['Cuerda', 'mantén para tensarla y suelta para salir disparado'],
              ].map(([n, t]) => h('li', {}, h('b', {}, n), t)),
            ),
            h('div.botones', {}, atras()),
          ),
        ],
        { clase: 'lado' },
      );
    },
    codigo: () => {
      const c = h('div.campo.alto.codigo');
      codigoCampo(c);
      return pon(
        [
          h(
            'div.panel',
            {},
            titulo('Tengo un código', 'Pega el resultado de otra persona. El código dice qué canción fue, sin llevarla dentro.'),
            c,
            h('div.botones', {}, atras()),
          ),
        ],
        { clase: 'lado' },
      );
    },
    creditos: () =>
      pon(
        [
          h(
            'div.panel',
            {},
            titulo('Créditos'),
            h(
              'dl.creditos',
              {},
              ...[
                ['Juego, modelos, texturas, tipografía y efectos', 'Hechos con código para Surco'],
                [
                  'Canciones',
                  '«Primer\u00a0surco», «Contrapelo», «Vals\u00a0de\u00a0la\u00a0aguja» y «Grasa\u00a0fina», compuestas y sintetizadas con código para Surco',
                ],
                ['Análisis y jugador automático', 'C++ propio, compilado a WebAssembly con Emscripten'],
                ['Dibujo', 'Three.js, licencia MIT'],
              ].flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]),
            ),
            h('p.nota', {}, 'Las canciones que sueltas se quedan en este navegador. No hay servidor, cuentas ni estadísticas.'),
            h('div.botones', {}, atras()),
          ),
        ],
        { clase: 'lado' },
      ),
    pausa: ({ nombre, dificultad, parte, practica, onda: o, ahora }) =>
      pon(
        [
          h(
            'div.panel',
            {},
            titulo('Pausa', `${nombre} · ${DIFICULTADES[dificultad]} · ${pct(parte)}`),
            o ? h('canvas.onda.grande', { 'data-onda': JSON.stringify({ ...o, parte }) }) : null,
            ahora
              ? h(
                  'div.meta',
                  {},
                  h('p', {}, `Llega al final de la canción: te falta ${pct(1 - parte)}.`),
                  h(
                    'p',
                    {},
                    h('b', {}, `${ahora.nombre}: `),
                    ahora.hace[0].toLowerCase(),
                    h('kbd', {}, ahora.tecla),
                    `${ahora.hace[1]}.`,
                  ),
                )
              : null,
            h(
              'div.botones.pila',
              {},
              boton('Seguir', () => hace.seguir(), { cls: 'fuerte', 'data-foco': true }),
              boton('Empezar de nuevo', () => hace.reiniciar()),
              boton(practica ? 'Salir de la práctica' : 'Practicar', () => hace.practicar(!practica), {
                nota: practica ? 'desde el principio, de verdad' : 'si chocas, regresas a un punto cercano',
              }),
              boton('Opciones', () => api.ir('opciones')),
              boton('Elegir otra canción', () => hace.salir(), { sonido: 'vuelve' }),
            ),
          ),
        ],
        { clase: 'lado' },
      ),
    final: (r) => {
      const cod = hacerCodigo(r),
        copia = boton(
          'Copiar código',
          async () => {
            try {
              await navigator.clipboard.writeText(cod);
              copia.firstChild.textContent = 'Copiado';
            } catch (e) {
              console.warn('No se pudo copiar:', e.message);
              getSelection().selectAllChildren(txt);
              copia.firstChild.textContent = 'Selecciónalo y cópialo';
            }
          },
          { cls: 'chico', sonido: 'valor' },
        ),
        txt = h('code', {}, cod),
        sig = r.dificultad < 4 && !r.practica;
      return pon(
        [
          h(
            'div.panel',
            {},
            h(
              'p.sobre',
              {},
              r.practica
                ? 'Práctica terminada'
                : r.rival
                  ? r.intentos <= r.rival.intentos
                    ? 'Superaste ese resultado'
                    : 'Canción completa'
                  : r.primera
                    ? 'Canción completa'
                    : 'Otra vez completa',
            ),
            h('h2.enorme', {}, r.nombre),
            h('canvas.onda.grande', { 'data-onda': JSON.stringify(r.onda) }),
            h(
              'ul.cifras',
              {},
              h('li', {}, h('b', {}, String(r.intentos)), r.intentos === 1 ? 'intento' : 'intentos'),
              h('li', {}, h('b', {}, String(r.saltos)), 'saltos'),
              h('li', {}, h('b', {}, `${r.precision} ms`), 'de error medio'),
              h('li', {}, h('b', {}, `${[0, 1, 2].filter((k) => r.oro & (1 << k)).length} de 3`), 'notas de oro'),
            ),
            r.premios?.length
              ? h(
                  'p.premio',
                  {},
                  h('i.oro', { 'aria-hidden': 'true' }),
                  `Se ${r.premios.length === 1 ? 'abrió' : 'abrieron'}: ${r.premios.map((q) => `${q.que === 'cara' ? 'cara' : 'estela'} ${q.nombre}`).join(', ')}. `,
                  boton('Probar', () => api.ir('traje'), { cls: 'chico' }),
                )
              : null,
            h(
              'p.nota',
              {},
              r.practica
                ? 'Ya la conoces entera. Ahora de corrido.'
                : `${DIFICULTADES[r.dificultad]} · el código cuenta tu resultado sin llevar la canción:`,
            ),
            r.practica ? null : h('p.codigo', {}, txt, copia),
            h(
              'div.botones',
              {},
              r.practica
                ? boton('Jugar de verdad', () => hace.practicar(false), { cls: 'fuerte', 'data-foco': true })
                : sig
                  ? boton(`Subir a ${DIFICULTADES[r.dificultad + 1]}`, () => hace.subir(), { cls: 'fuerte', 'data-foco': true })
                  : boton('Otra vez', () => hace.reiniciar(), { cls: 'fuerte', 'data-foco': true }),
              r.practica ? null : boton('Ver repetición', () => hace.repetir()),
              sig ? boton('Otra vez', () => hace.reiniciar()) : null,
              boton('Otra canción', () => hace.salir(), { sonido: 'vuelve' }),
            ),
          ),
        ],
        { clase: 'lado final' },
      );
    },
    calibra: () => {
      const n = h('b.cuenta', {}, '0 ms'),
        q = h('p.nota', {}, 'Pulsa 8 veces, justo cuando oigas el golpe'),
        aro = h(
          'button.pulso',
          {
            type: 'button',
            'data-foco': true,
            'aria-label': 'Pulsa al ritmo',
            onpointerdown: (e) => {
              hace.golpeCalibra(e.timeStamp);
            },
          },
          h('i'),
        );
      extra.cal = { n, q, aro };
      return pon(
        [
          h(
            'div.panel',
            {},
            titulo('Calibrar', 'Cierra los ojos y pulsa con cada golpe: con la barra, el ratón o el mando.'),
            aro,
            h('div.medida', {}, n, q),
            h(
              'div.botones',
              {},
              boton('Guardar', () => hace.guardaCalibra(), { cls: 'fuerte' }),
              boton('Dejar en cero', () => hace.ceroCalibra()),
              atras('Cancelar'),
            ),
          ),
        ],
        { clase: 'lado' },
      );
    },
    apagado: () =>
      pon(
        [
          h(
            'div.caja.centro',
            {},
            h('h2', {}, 'Se apagó la imagen'),
            h('p', {}, 'El navegador necesitó la memoria de video. Tu progreso está guardado.'),
            h(
              'div.botones',
              {},
              boton('Volver a cargar', () => location.reload(), { cls: 'fuerte', 'data-foco': true }),
            ),
          ),
        ],
        { clase: 'velo' },
      ),
    error: ({ texto }) =>
      pon(
        [
          h(
            'div.caja.centro',
            {},
            h('h2', {}, 'No se pudo con esa canción'),
            h('p', {}, texto),
            h(
              'div.botones',
              {},
              boton(
                'Elegir otra',
                () => {
                  hace.salir();
                  hace.archivo();
                },
                { cls: 'fuerte', 'data-foco': true },
              ),
              boton('Volver', () => hace.salir(), { sonido: 'vuelve' }),
            ),
          ),
        ],
        { clase: 'velo' },
      ),
  };
  const api = {
    extra,
    get abierta() {
      return act()?.n ?? null;
    },
    ir(n, datos = {}) {
      pila.push({ n, datos });
      P[n](datos);
      hace.pantalla?.(n);
    },
    solo(n, datos = {}) {
      pila = [];
      api.ir(n, datos);
    },
    cerrar() {
      pila = [];
      capa?.remove();
      capa = null;
      asoma();
      hace.pantalla?.(null);
    },
    refrescar() {
      const a = act();
      if (a) {
        P[a.n](a.datos);
      }
    },
    atras() {
      const a = act();
      if (!a) {
        return;
      }
      if (a.n === 'pausa') {
        hace.seguir();
        return;
      }
      if (a.n === 'final' || a.n === 'error') {
        hace.salir();
        return;
      }
      if (pila.length > 1) {
        pila.pop();
        const b = act();
        P[b.n](b.datos);
        hace.pantalla?.(b.n, a.n);
      }
    },
    // moves the focus to the closest thing in that direction
    navega(dir) {
      if (!capa) {
        return;
      }
      const f = [...capa.querySelectorAll('button, input')].filter((e) => !e.disabled && e.offsetParent !== null),
        a = capa.contains(document.activeElement) ? document.activeElement : null;
      if (dir === 'atras') {
        sonidos.toca('vuelve');
        api.atras();
        return;
      }
      if (dir === 'elige') {
        a?.click();
        return;
      }
      if (!a) {
        f[0]?.focus();
        return;
      }
      if (a.type === 'range' && (dir === 'izquierda' || dir === 'derecha')) {
        a.value = +a.value + (dir === 'derecha' ? 1 : -1) * +a.step;
        a.dispatchEvent(new Event('input'));
        return;
      }
      const r = a.getBoundingClientRect(),
        cx = r.x + r.width / 2,
        cy = r.y + r.height / 2,
        v = { arriba: [0, -1], abajo: [0, 1], izquierda: [-1, 0], derecha: [1, 0] }[dir];
      let m = null,
        d0 = 1e9;
      for (const e of f) {
        if (e === a) {
          continue;
        }
        const q = e.getBoundingClientRect(),
          dx = v[0] ? q.x + q.width / 2 - cx : Math.max(q.x - r.right, r.x - q.right, 0) * 1,
          dy = v[1] ? q.y + q.height / 2 - cy : Math.max(q.y - r.bottom, r.y - q.bottom, 0),
          va = dx * v[0] + dy * v[1];
        if (va < 4) {
          continue;
        }
        const l = va + 2.4 * Math.abs(v[0] ? dy : dx) + (v[1] ? 0.02 * Math.abs(q.x - r.x) : 0);
        if (l < d0) {
          d0 = l;
          m = e;
        }
      }
      if (m) {
        m.focus();
        m.scrollIntoView({ block: 'nearest' });
        sonidos.toca('mueve');
      }
    },
  };
  return api;
}
// what is seen while playing: the song as a progress bar, and one plate for everything that has to be read
export function crearHud(raiz, hace, ajustes, entrada) {
  const o = h('canvas.avance'),
    p = h('b.parte', {}, '0 %'),
    it = h('b.intento', {}, 'Intento 1'),
    pa = h('button.pausar', { type: 'button', 'aria-label': 'Pausa', onclick: () => hace.pausa() }, h('i'), h('i')),
    men = h('p.mensaje', { 'aria-live': 'polite' }),
    pr = h(
      'div.practica',
      { hidden: true },
      h('button', { type: 'button', onclick: () => hace.punto() }, h('kbd'), 'Guardar punto'),
      h('button', { type: 'button', onclick: () => hace.borra() }, h('kbd'), 'Quitar punto'),
    ),
    of = h(
      'div.practica.ofrece',
      { hidden: true },
      h('button', { type: 'button', onclick: () => hace.practicaAqui() }, h('kbd', {}, 'Intro'), 'Practicar desde aquí'),
    ),
    en = h('div.placa', { 'aria-live': 'assertive', hidden: true }),
    g = h('div.hud', { hidden: true }, h('div.arriba', {}, it, o, p), pa, men, en, pr, of);
  raiz.append(g);
  let antes = -1,
    reloj = 0,
    relojPlaca = 0,
    leccion = false,
    datos = null;
  for (const b of [pa, ...pr.children, ...of.children]) {
    b.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    b.tabIndex = -1;
  }
  const placa = (cl, ...hijos) => {
    clearTimeout(relojPlaca);
    en.hidden = false;
    en.className = `placa ${cl}`;
    en.replaceChildren(...hijos.filter(Boolean));
  };
  return {
    ver(si, practica = false) {
      g.hidden = !si;
      pr.hidden = !practica;
      if (practica) {
        of.hidden = true;
      }
      if (!si) {
        // a word about the run has nothing to say once the run is over
        clearTimeout(reloj);
        men.classList.remove('ve');
        if (!leccion) {
          en.hidden = true;
        }
      }
      if (practica) {
        const { aparato } = entrada(),
          k = aparato === 'mando' ? ['X', 'Y'] : [nombreTecla(ajustes.punto), nombreTecla(ajustes.borra)];
        [...pr.querySelectorAll('kbd')].forEach((q, i) => {
          q.textContent = k[i];
        });
      }
    },
    intento(t) {
      it.textContent = t;
    },
    // What to press: it stays until it is done. `ahora`: the song is waiting for it
    ensena(d) {
      if (!d) {
        if (leccion) {
          leccion = false;
          en.hidden = true;
        }
        return;
      }
      leccion = true;
      men.classList.remove('ve');
      placa(
        d.ahora ? 'ahora' : 'previa',
        d.titulo ? h('b.forma', {}, d.titulo) : null,
        h('p.linea', {}, h('span', {}, d.frase[0]), h('kbd', {}, d.tecla), h('span', {}, d.frase[1])),
        d.extra ? h('small', {}, d.extra) : null,
        d.ahora ? h('small.tarda', {}, 'La canción te espera') : null,
      );
    },
    // what just happened, in the same place; a lesson is never covered by it
    avisa({ sobre = null, titulo, consejo }, segundos, cl = '') {
      if (leccion) {
        return;
      }
      placa(`dicho ${cl}`, sobre ? h('small', {}, sobre) : null, h('b.forma', {}, titulo), h('p.linea', {}, consejo));
      relojPlaca = setTimeout(() => {
        if (!leccion) {
          en.hidden = true;
        }
      }, segundos * 1000);
    },
    ofrece(si) {
      of.hidden = !si;
      if (si) {
        of.querySelector('kbd').textContent = entrada().aparato === 'mando' ? 'X' : 'Intro';
      }
    },
    teclas(z, x) {
      pr.children[0].firstChild.textContent = z;
      pr.children[1].firstChild.textContent = x;
    },
    datos(d) {
      datos = d;
      antes = -1;
    },
    mover(v) {
      const k = Math.floor(v * 100),
        q = Math.floor(v * 400);
      if (q !== antes && datos) {
        antes = q;
        dibujarOnda(o, { ...datos, parte: v, dpr: Math.min(2, devicePixelRatio || 1) });
        p.textContent = `${k} %`;
      }
    },
    dice(t, s = 1.6, cl = '') {
      if (leccion && en.classList.contains('ahora')) {
        return;
      }
      men.className = `mensaje ve ${cl}`;
      men.textContent = t;
      clearTimeout(reloj);
      reloj = setTimeout(() => {
        men.classList.remove('ve');
      }, s * 1000);
    },
  };
}
