# Créditos de Plomada

## Hecho para este juego

Modelos, animaciones, mapa, interfaz, textos, música y efectos de sonido son propios.
Los modelos se esculpen con funciones de distancia en C++ (`herramientas/horno/`) y se guardan en `recursos/modelos.bin`.
La música y los sonidos se sintetizan al cargar (`src/audio/sintesis.worker.js`): no hay grabaciones.

## Texturas

Fotos de Poly Haven, licencia CC0 (dominio público).
Se reducen a 1024 pixeles, se empacan y se tiñen dentro del juego.

| En el juego | Material | Autor | Licencia |
|---|---|---|---|
| pasto | [Leafy Grass](https://polyhaven.com/a/leafy_grass) | Charlotte Baglioni | CC0 |
| tierra | [Excavated Soil Wall](https://polyhaven.com/a/excavated_soil_wall) | Amal Kumar | CC0 |
| suelo | [Forest Ground 04](https://polyhaven.com/a/forest_ground_04) | Rob Tuytel, Rico Cilliers | CC0 |
| arena | [Coast Sand 05](https://polyhaven.com/a/coast_sand_05) | Rob Tuytel, Dario Barresi | CC0 |
| piedra | [Rock Boulder Dry](https://polyhaven.com/a/rock_boulder_dry) | Dimitrios Savva, Rico Cilliers | CC0 |
| pizarra | [Dark Rock](https://polyhaven.com/a/dark_rock) | Amal Kumar | CC0 |
| pino | [Pine Bark](https://polyhaven.com/a/pine_bark) | Dimitrios Savva | CC0 |
| roble | [Bark Willow 02](https://polyhaven.com/a/bark_willow_02) | Charlotte Baglioni | CC0 |
| tablas | [Raw Plank Wall](https://polyhaven.com/a/raw_plank_wall) | Dimitrios Savva | CC0 |
| viejas | [Old Planks 02](https://polyhaven.com/a/old_planks_02) | Rob Tuytel | CC0 |
| viga | [Rough Wood](https://polyhaven.com/a/rough_wood) | Rob Tuytel | CC0 |
| adoquin | [Rock Wall 08](https://polyhaven.com/a/rock_wall_08) | Amal Kumar | CC0 |
| laja | [Castle Wall Slates](https://polyhaven.com/a/castle_wall_slates) | Rob Tuytel | CC0 |
| ladrillo | [Stone Brick Wall 001](https://polyhaven.com/a/stone_brick_wall_001) | Dimitrios Savva, Rico Cilliers | CC0 |
| grava | [River Small Rocks](https://polyhaven.com/a/river_small_rocks) | Rob Tuytel, Rico Cilliers | CC0 |
| nieve | [Snow 02](https://polyhaven.com/a/snow_02) | Rob Tuytel | CC0 |
| paja | [Thatch Roof Angled](https://polyhaven.com/a/thatch_roof_angled) | Rob Tuytel, Dimitrios Savva | CC0 |
| hojarasca | [Forest Leaves 02](https://polyhaven.com/a/forest_leaves_02) | Rob Tuytel | CC0 |
| musgo | [Lichen Rock](https://polyhaven.com/a/lichen_rock) | Rico Cilliers | CC0 |
| cantera | [Rock Face 03](https://polyhaven.com/a/rock_face_03) | Dario Barresi, Rico Cilliers | CC0 |
| cuero | [Brown Leather](https://polyhaven.com/a/brown_leather) | Rob Tuytel | CC0 |
| hierro | [Metal Plate 02](https://polyhaven.com/a/metal_plate_02) | Rob Tuytel | CC0 |
| oxido | [Rusty Metal 02](https://polyhaven.com/a/rusty_metal_02) | Rob Tuytel | CC0 |
| lino | [Rough Linen](https://polyhaven.com/a/rough_linen) | colormass, Rico Cilliers | CC0 |

## Letra

Archivo, de Omnibus-Type, licencia SIL Open Font License 1.1.
El texto completo está en `recursos/letra/OFL.txt`.

## Programas

- three.js r170, licencia MIT. El texto completo está en `lib/three.LICENSE.txt`.
- Emscripten compila el núcleo de C++ a WebAssembly. Su licencia está en `lib/emscripten.LICENSE.txt`.
- musl, la biblioteca de C que Emscripten enlaza dentro del módulo, licencia MIT. El texto está en `lib/musl.COPYRIGHT.txt`.

## Técnicas publicadas en las que se apoya la imagen

- AgX, curva de tono de Troy Sobotka, con el ajuste polinómico de Benjamin Wrensch.
- GTAO, oclusión ambiental de Jorge Jimenez y colaboradores.
- TAA con recorte por varianza de Marco Salvi, y muestreo Catmull-Rom.
- Cielo por dispersión simple de Rayleigh y Mie, según Tomoyuki Nishita y colaboradores.
