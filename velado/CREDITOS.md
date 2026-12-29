# Créditos y licencias de VELADO

Todo lo que se ve y se oye se hizo para este juego, salvo lo que aparece aquí.

## Código de terceros

| Qué | Licencia | Dónde |
|---|---|---|
| three.js r170 | MIT | `lib/three.module.min.js`, texto en `licencias/three.js-MIT.txt` |

## Rostros, manos y movimiento (Microsoft Rocketbox, MIT)

Las cabezas y las manos de los personajes parten de ocho avatares de Microsoft Rocketbox.
Texto de la licencia en `licencias/Rocketbox-MIT.txt`.
La ropa, el calzado, las piernas, los guantes, el pelo suelto, las telas que se mueven y los objetos son propios.

| Personaje | Presta rostro y manos | Qué se le hizo |
|---|---|---|
| Nora | `recogida` | Pecas, ojos verdes, pelo castaño, gesto sereno, parpadeo, mirada y seis expresiones |
| Eleanor | `recogida`, la misma piel de Nora | Ojos cerrados, cabellera extendida sobre la almohada |
| Adela | `rubia`, con la piel arrugada de `canoso` | Envejecida a 62 años, canas largas, sin meñique izquierdo |
| Walter y los demás invitados de esmoquin | `canoso` | Media cara borrada |
| El invitado con máscara de pez | `calvo` | Ojos borrados, boca abierta |
| El invitado con máscara de ciervo | `mezclilla` | Boca borrada |
| La invitada con máscara de ave | `rizada` | Media cara borrada, guantes largos |
| Rosa | `melena` | Boca y nariz borradas, guantes largos |
| Agnes, la enfermera | `melena` | Piel lavada, ojeras y mejillas hundidas |
| El Revelador | `calvo`, solo las manos | Guantes de hule |
| Óleos y fotos de la casa: el padre | `canoso` | Pintado al óleo por `taller/pintor.js` |
| Óleos y fotos de la casa: el abuelo | `calvo` | Envejecido, cejas blancas |
| Óleos y fotos de la casa: Adela joven | `rubia` | La misma cara de Adela, sin envejecer |
| Óleos y fotos de la casa: Eleanor niña | `recogida` | La misma cara de Nora con mejillas, nariz y mentón de niña |
| Óleos y fotos de la casa: Agnes en vida | `melena` | Cofia y uniforme propios |

El movimiento de caminar, correr y reposo viene de las capturas del mismo proyecto y está en `recursos/movimiento/`.
El proceso está en `taller/personas.mjs` (forma), `taller/pieles.mjs` (piel) y `taller/reparto.mjs` (quién es quién).
El avatar `afro` está permitido, pero no se usó.

## Fotografías de superficies (Poly Haven, CC0)

Sirvieron de base y se repintaron, igualaron o mezclaron en `cpp/horno/texturas.cpp`.

`brown_leather`, `castle_brick_07`, `damaged_concrete_floor`, `damaged_plaster`, `dark_wood`, `green_metal_rust`, `herringbone_parquet`, `long_white_tiles`, `metal_plate_02`, `old_stone_wall`, `old_wood_floor`, `quatrefoil_jacquard_fabric`, `rosewood_veneer1`, `rough_linen`, `rusty_metal_02`, `square_tiles`, `velour_velvet`, `white_plaster_02`, `wood_peeling_paint_weathered`, `wood_table_worn`.

El resto de las superficies (damasco, rayas, mármoles, alfombra, libros, papeles, lana, piel, pelo, retratos, letreros y dibujos de plata) se calcula sin ninguna fotografía.

## Sonido

| Qué | Licencia | Uso |
|---|---|---|
| Impact Sounds y Casino Audio, de Kenney | CC0 | Golpes y roces que se mezclan dentro de algunos efectos. Las grabaciones sueltas están en `taller/crudos/`. Textos en `licencias/` |

La música, los ambientes, las voces de las criaturas y los demás efectos se sintetizan en `taller/dsp.mjs`, `taller/musica.mjs` y `taller/sonidos.mjs`.

## Referencias

Las fotografías que se miraron para modelar están en `referencias/`, con su origen en `referencias/FUENTES.md`.
No se usan dentro del juego.
