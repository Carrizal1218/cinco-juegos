# Créditos

Todo lo que se ve y se oye en Surco está hecho con código para este juego.

- **Modelos y texturas**: geometría y materiales generados por código en `src/`. No hay modelos, escaneos ni imágenes descargadas.
- **Tipografía Surco**: dibujada por código con `herramientas/fuente.mjs`, en dos pesos.
- **Canciones**: «Primer surco», «Contrapelo», «Vals de la aguja» y «Grasa fina», escritas nota por nota y sintetizadas con `cpp/musica/`.
- **Efectos de sonido**: sintetizados al abrir el juego en `src/sonidos.js`, afinados al tono de cada canción.
- **Análisis de audio, generador de niveles y jugador automático**: C++ propio en `cpp/`, compilado a WebAssembly.

## De terceros

| Qué | Para qué | Licencia |
| --- | --- | --- |
| [Three.js](https://threejs.org) r170 | Dibujo en WebGL2 | MIT, en `licencias/three.txt` |
| [Emscripten](https://emscripten.org) | Compilar el C++; su código de arranque va en `lib/surco.mjs` | MIT, en `licencias/emscripten.txt` |

Las fotos que se usaron para estudiar proporciones y materiales no forman parte del juego ni de este repositorio.
