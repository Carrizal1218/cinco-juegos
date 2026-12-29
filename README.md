# Cinco juegos

Cinco juegos para el navegador de una computadora, hechos con Opus 5.6 para el canal [Carrizal JS](https://www.youtube.com/@Carrizal-JS).
Cada uno parte de un juego famoso y le cambia la idea.
Son proyectos de fans, sin relación con los dueños de esos juegos, y no usan sus archivos, personajes, música ni nombres.

| Juego | Inspirado en | La idea | Jugar |
|---|---|---|---|
| Surco | Geometry Dash | El nivel sale de la canción que le pongas | https://carrizal1218.github.io/cinco-juegos/surco/ |
| Quieto | Five Nights at Freddy's | Tú eres el muñeco | https://carrizal1218.github.io/cinco-juegos/quieto/ |
| Velado | Resident Evil | Tu única arma es una cámara de fotos | https://carrizal1218.github.io/cinco-juegos/velado/ |
| Copa Pelusa | Mario Kart | Los karts miden cuatro centímetros | https://carrizal1218.github.io/cinco-juegos/copa-pelusa/ |
| Plomada | Minecraft | Todo pesa y todo se cae | https://carrizal1218.github.io/cinco-juegos/plomada/ |

## Qué necesita

Una computadora con teclado y ratón, y una versión reciente de su navegador.
Cada juego enseña sus controles al empezar.

## Cómo ejecutarlo en tu equipo

Los archivos de este repositorio son los juegos: no hay nada que compilar.
Hace falta un servidor de archivos, porque el navegador no carga módulos con doble clic.

```bash
python3 -m http.server 8080
```

Abre `http://localhost:8080`.

## Créditos

Hechos con [three.js](https://threejs.org) y C++ compilado a WebAssembly.
Las fotos de materiales, las letras y los rostros de terceros, con su licencia, están en el `CREDITOS.md` de cada carpeta y en el menú Créditos de cada juego.
