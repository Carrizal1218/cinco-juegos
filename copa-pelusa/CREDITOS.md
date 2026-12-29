# Créditos

## Hecho para este juego

Modelos, karts, pilotos, objetos, pistas, texturas, luz, música, casi todos los sonidos, letras del título y textos se escribieron con código.
No se usó ningún modelo 3D descargado ni programa de modelado.

## De otras personas

| Qué | Dónde se usa | Origen | Licencia |
| --- | --- | --- | --- |
| Three.js r170 | Dibujo en el navegador (`lib/three.module.min.js`) | threejs.org | MIT, en `licencias/three-MIT.txt` |
| Unbounded | Títulos y números | The Unbounded Project Authors | SIL Open Font 1.1, en `licencias/unbounded-OFL.txt` |
| Manrope | Textos | The Manrope Project Authors | SIL Open Font 1.1, en `licencias/manrope-OFL.txt` |
| Impact Sounds y Casino Audio | Base de algunos golpes de juguete, mezclada con sonidos propios (`recursos/sonidos.mp3`) | Kenney, kenney.nl | CC0 |
| `laminate_floor_02`, `oak_wood_planks`, `plywood`, `wood_table_001` | Fotos de madera dentro de las texturas del juego (`recursos/capas`) | Poly Haven, polyhaven.com | CC0 |
| `playground_sand` | Foto de arena dentro de la textura del arenero | Poly Haven, polyhaven.com | CC0 |

Para aligerar los juguetes se usa `meshoptimizer` (Arseny Kapoulkine, licencia MIT) al construir; no viaja con el juego.
El módulo `src/nucleo.wasm` se compila de `cpp/` con Emscripten (licencia MIT), que agrega una parte pequeña de su biblioteca estándar.

## Referencias

Las fotos que se miraron para modelar están en `referencias/`, con su dirección y licencia en `referencias/FUENTES.md`.
Ninguna forma parte del juego: esa carpeta no se copia al publicar.
