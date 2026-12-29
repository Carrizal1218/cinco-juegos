// Every word of the game. The calls and the guard's murmurs are also what herramientas/voces turns into sound.
export const BANDA = [
  { id: 'bombo', nombre: 'Bombo', que: 'el yak de la batería', habilidad: 'Golpear el suelo', ayuda: 'Pesado y fuerte. Cada paso se oye. Puede empujar una puerta cerrada.' },
  { id: 'migas', nombre: 'Migas', que: 'la zarigüeya del teclado', habilidad: 'Hacerse la muerta', ayuda: 'Pequeña. Cabe en los ductos y se detiene al instante. No alcanza las cámaras.' },
  { id: 'lira', nombre: 'Lira', que: 'el ave que canta con voces ajenas', habilidad: 'Imitar una voz', ayuda: 'Es alta y se ve de lejos. Puede imitar voces en otro cuarto para que el guardia mire allá.' },
];
export const POSES = [{ id: 1, nombre: 'Función' }, { id: 2, nombre: 'Apagado' }, { id: 3, nombre: 'Sentado' }, { id: 4, nombre: 'Saludo' }];

export const NOCHE_TEXTO = [
  { titulo: 'Primera ronda', regla: 'Quieto en rojo, camina en verde.', tarea: 'Gira una manivela para abrir la reja del pasillo', placa: 'Se abre con|una manivela', llamada: [
    'Gracias por llamar a la línea nocturna de Cuarto Menguante.', 'Usted es el vigilante temporal. El edificio se desmonta el sábado.', 'Regla uno. Los muñecos no caminan. Si uno camina, reinicie el sistema.', 'Regla dos. No les hable. Aprenden.', 'Buenas noches.'] },
  { titulo: 'Corrientes de aire', regla: 'El guardia ya cierra puertas y rejillas. Tú cabes en los ductos.', tarea: 'Saca los dos fusibles y entra por un ducto', placa: 'Esta noche|usa los ductos', llamada: [
    'Llamada de seguimiento. Usted reportó un grito.', 'Los muñecos no gritan. Tienen la bocina rota desde mil novecientos ochenta y nueve.', 'Cierre puertas y rejillas. La energía es limitada.', 'Si oye rasguños en el techo, es el aire.'] },
  { titulo: 'Voz prestada', regla: 'Las cámaras ya tienen micrófono. Pisa despacio.', tarea: 'Aprende la voz del supervisor y pide que te abran', placa: 'Se abre con|una manivela', llamada: [
    'Activamos los micrófonos de las cámaras.', 'Si escucha una voz conocida, no conteste. La compañía nunca llama dos veces.', 'Sobre el niño del periódico. El caso está cerrado. Nadie lo encerró.'] },
  { titulo: 'Pase de lista', regla: 'El guardia los cuenta cada hora. Si falta uno, sospecha el doble.', tarea: 'Cada uno tiene su palanca. Cambia de muñeco con Tab', placa: 'Se abre con|tres palancas', llamada: [
    'Pase de lista cada hora. Cuente tres.', 'Preguntó usted qué quieren. Terminar su última función. Se quedó a la mitad.', 'Una función a la mitad es un defecto de fábrica. No le dé importancia.'] },
  { titulo: 'Última función', regla: 'Si el guardia te reconoce, manda un pulso eléctrico que te apaga un momento. El sótano está abierto.', tarea: 'Baja al sótano y arranca la planta: abre las rejas', placa: 'Se abre con|la planta vieja', llamada: [
    'Última noche. El camión llega a las seis.', 'Su expediente dice que usted ya estuvo aquí, Nico.', 'Mesa cuatro. Catorce de octubre de mil novecientos ochenta y nueve. Siete años cumplidos.', 'La compañía lamenta lo del techo.'] },
  { titulo: 'Función de gala', regla: 'Todas las reglas. Sin ver su monitor.', tarea: 'Cada uno tiene su tarea. Que nadie falte a la lista', placa: 'Se abre con|tres tareas', llamada: ['Esta línea ya no está en servicio.', 'Si todavía hay alguien ahí, buenas noches.'] },
];

NOCHE_TEXTO.push({ titulo: 'Noche a tu medida', regla: 'Tú pusiste las reglas. Suerte.', tarea: 'Cada uno tiene su tarea', placa: 'Se abre con|las tareas', llamada: ['Línea nocturna de Cuarto Menguante. Esta noche no está en el programa.', 'Alguien cambió las perillas. Buenas noches.'] });
// Three challenges for every night; what they earn is only for show
export const RETOS = ['Que nunca te vea moverte', 'Que la sospecha no pase de 60', 'Llegar antes de las'], LIMITE = [2, 3, 3, 4, 3, 4, 4];
export const EXTRAS = [{ id: 'gorros', pide: 5, nombre: 'Gorros de fiesta', que: 'Los tres salen con gorro.' }, { id: 'luces', pide: 10, nombre: 'Luces de función', que: 'El escenario se queda encendido toda la noche.' }, { id: 'confeti', pide: 15, nombre: 'Confeti en el susto', que: 'Porque la palabra siempre fue «sorpresa».' }];

export const PISTA_TEXTO = [['Se movió algo', 'Te vio moverte'], ['Falta alguien', 'No estabas donde te dejó'], ['Eso no estaba ahí', 'Apareciste en un lugar nuevo'], ['Cambió de pose', 'Cambiaste de pose'], ['La cámara no ve', 'Encontró una cámara tapada'], ['Oyó algo', 'Te oyó'], ['Es un cartón', 'Descubrió el cartón'], ['Está en la puerta', 'Te vio en la puerta'], ['Tembló', 'Se te salió el tic']];
export const MURMURA = {
  0: ['¿Eso se movió?', 'No. No, no, no.', 'Lo vi. Lo vi moverse.'], 1: ['¿Dónde está?', 'Ahí había uno.', 'Falta uno. Falta uno.'], 2: ['Tú no estabas ahí.', '¿Quién te puso ahí?', 'Eso no estaba así.'], 3: ['¿No tenías los brazos de otra forma?', 'Cambió algo.'],
  4: ['¿Quién tapó la cámara?', 'No veo nada.'], 5: ['Otra vez ese ruido.', 'Eso ya lo oí.'], 6: ['Es de cartón. ¿Quién lo movió?'], 7: ['Está afuera. Está afuera.', '¡Cierra, cierra!'], 8: ['Parpadeó.', '¿Tembló?'], 20: ['Café. Necesito café.', 'Seis horas. Solo seis horas.', 'Son muñecos, Nico. Son muñecos.', '¿Qué hora es?'],
};

// What you find on the walls. `dibujo`: the picture that arte/recuerdos.js draws
export const RECUERDOS = {
  r1: { titulo: 'Dibujo con crayón', texto: 'Tres monstruos rodean una mesa. Abajo dice: «Nico, 7 años».' },
  r2: { titulo: 'Recorte de periódico, 1989', texto: '«Niño pasa tres horas encerrado con muñecos de pizzería.»' },
  r3: { titulo: 'Nota de la cocina', texto: 'Pastel de la mesa 4. Vela del 7. Pagado. Nadie lo recogió.' },
  r4: { titulo: 'Ficha del taller', texto: 'Bombo: hombro derecho vencido. Causa: cargó 400 kilos durante tres horas. No reparar.' },
  r5: { titulo: 'Foto instantánea', texto: 'Un niño sobre los hombros de Bombo. Los tres muñecos lo miran a él, no a la cámara.' },
  r6: { titulo: 'Programa de cumpleaños', texto: '1. Canción. 2. Regalo. 3. ¡Sorpresa! El paso 3 no tiene palomita.' },
  r7: { titulo: 'Otro dibujo de Nico', texto: 'La misma mesa. Los monstruos tienen los brazos arriba. Encima de ellos hay un techo.' },
  r8: { titulo: 'Recorte de periódico, 1989', texto: '«Se cae el techo en una fiesta infantil. Un solo niño adentro, sin un rasguño.»' },
  r9: { titulo: 'Cinta de seguridad', texto: 'Voz de niño: «Quietos. Si no se mueven, no se cae».' },
  r10: { titulo: 'Orden de desmontaje', texto: 'Sábado, 6:00. Tres unidades. Testigo: el vigilante, N. Rivas.' },
};
export const ENTRE = [
  { titulo: 'Reporte de incidente 1', texto: 'El vigilante dice que el yak le gritó una palabra. No entendió cuál. Pide otra silla.' },
  { titulo: 'Reporte de incidente 2', texto: 'La zarigüeya salió de la rejilla. El vigilante insiste en que era la misma palabra.' },
  { titulo: 'Reporte de incidente 3', texto: 'La puerta la abrió él. Dice que se lo pidió su supervisor. El supervisor no trabaja de noche desde 1991.' },
  { titulo: 'Reporte de incidente 4', texto: 'El vigilante preguntó por la mesa 4. No quiso renunciar. Dice que la palabra empieza con ese.' },
];
export const FINALES = {
  a: { titulo: 'Función cancelada', lineas: ['Nico salió corriendo y no volteó.', 'A las seis llegó el camión.', 'El paso 3 del programa sigue sin palomita.', 'Algo quedó esperando en el sótano.'] },
  b: { titulo: 'Cuarto creciente', lineas: ['Primero la canción. Después el regalo.', 'Y al final, con la bocina ya compuesta, la palabra de cada noche:', '¡Sorpresa!', 'El camión se fue vacío.'] },
};
export const CREDITOS = ['Juego hecho con Three.js y C++ en WebAssembly.', 'Modelos, luz, música, voces y efectos: hechos con código para este juego.', 'Fotos de materiales: ambientCG, licencia CC0.', 'Tipografía: Share Tech Mono, licencia OFL.', 'Los lugares y personajes son inventados.'];
