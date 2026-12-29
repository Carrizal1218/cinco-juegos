// Everything the game says and carries: objects, documents, missions and hints. No logic lives here.
export const VERSION = 1, HUECOS = 8;
export const COSAS = {
  rollo: {
    nombre: 'Rollo Harrow',
    texto: 'Doce fotos más. Se carga con R, o X en el control.',
    pila: 4,
    modelo: 'rollo'
  },
  fijador: {
    nombre: 'Fijador',
    texto: 'Un frasco ámbar. No debería beberse. A Nora le quita el temblor.',
    pila: 2,
    modelo: 'fijador',
    usar: 'curar'
  },
  llave_fuelle: {nombre: 'Llave del ala oeste', texto: 'Latón. La etiqueta dice «portería».', modelo: 'llave_fuelle'},
  llave_biblioteca: {
    nombre: 'Llave de la biblioteca',
    texto: 'Plata oscurecida. Alguien la escondió entre los platos.',
    modelo: 'llave_biblioteca'
  },
  llave_estudio: {nombre: 'Llave del estudio', texto: 'Estaba en la caja fuerte de Adela.', modelo: 'llave_estudio'},
  llave_obturador: {nombre: 'Llave de la bodega', texto: 'Hierro. Todavía gotea fijador.', modelo: 'llave_obturador'},
  fusible_a: {nombre: 'Fusible de 30 A', texto: 'Porcelana y cobre. La casa tiene lugar para dos.', modelo: 'fusible'},
  fusible_b: {nombre: 'Fusible tiznado', texto: 'Huele a pan quemado. Todavía sirve.', modelo: 'fusible'},
  manecillas:
      {nombre: 'Manecillas de reloj', texto: 'Dos agujas de hierro, dobladas por una mano con prisa.', modelo: 'minutero'},
  placa_1: {nombre: 'Placa de Silas', texto: 'Negativo sobre vidrio: el fundador, sin cara.', modelo: 'placa_1'},
  placa_2: {nombre: 'Placa de la niña', texto: 'Negativo sobre vidrio: una niña de ocho años.', modelo: 'placa_2'},
  placa_3:
      {nombre: 'Placa de Adela', texto: 'Negativo sobre vidrio: una mujer que esconde la mano izquierda.', modelo: 'placa_3'},
  papel: {nombre: 'Papel expuesto', texto: 'Tres placas, una sola imagen. Sigue en blanco: hay que revelarla.', modelo: 'foto'},
};
// letra: 'mano' (Adela), 'nora', 'edmund', 'maquina', 'imprenta', 'infantil'
export const DOCUMENTOS = {
  foto_carta: {
    titulo: 'La foto del sobre',
    donde: 'Llegó por correo',
    letra: 'mano',
    texto: [
      'En el anverso: una mujer dormida en una habitación sin ventanas. Tiene mi cara. En el borde se asoma la sombra de la mano que sostenía la cámara. Tiene cuatro dedos.',
      'En el reverso: «Casa Harrow. Trae la tuya, si todavía revelas. Y perdóname por mirarte de lejos.»'
    ]
  },
  nota_anonima: {
    titulo: 'Nota sin firma',
    donde: 'Portería',
    letra: 'mano',
    texto: [
      'Una linterna los llama. Un golpe de luz los detiene, porque por un instante vuelven a ser fotografías.',
      'La película ve lo que tú no. Retrata las paredes antes de preguntarles.',
      'No corras si oyes que alguien respira. Él oye mejor que todos.'
    ]
  },
  libro_portero: {
    titulo: 'Libro del portero',
    donde: 'Portería',
    letra: 'maquina',
    texto: [
      '14 de noviembre de 1961. Entran cuatro invitados de la Sociedad Fotográfica. Abrigos: cuatro. Sombreros: tres.',
      '23:10. Bajan al sótano de uno en uno, para el retrato. El señor pide que nadie los interrumpa.',
      '02:00. Abrigos: cuatro. Sombreros: tres. No ha salido nadie. Mi turno es el siguiente.',
      'La clave de mi casillero la guardo donde solo la ve la película. W. Crane.'
    ]
  },
  placa_fundador: {
    titulo: 'Placa del fundador',
    donde: 'Vestíbulo',
    letra: 'imprenta',
    texto: ['SILAS HARROW, 1868-1934. Fundó Harrow e Hijo, placa y película.', '«Lo que se fija, no se pierde.»']
  },
  programa_cena: {
    titulo: 'Programa de la cena',
    donde: 'Comedor',
    letra: 'imprenta',
    texto: [
      'Sociedad Fotográfica. Cena del 14 de noviembre de 1961. Cuatro invitados y un anfitrión. Cada silla lleva el emblema de quien la ocupa: el ave, el ciervo, el pez y la rosa.',
      'Al terminar, una fotografía que durará para siempre. El anfitrión tocará la campanilla de cada invitado cuando llegue su turno.',
      'A lápiz: «El orden está en los respaldos. Solo se ve en la foto.»'
    ]
  },
  nota_cocinera: {
    titulo: 'Nota de la cocinera',
    donde: 'Cocina',
    letra: 'edmund',
    texto: [
      'Señora Adela: quité un fusible y lo metí al horno, donde ningún Harrow ha mirado jamás. Sin luz no hay sótano, y sin sótano no hay retratos.',
      'El otro lo guardó el señor en el aparador, con llave de campanas, como todo lo suyo.',
      'La vitrina y el cerrojo de arriba son eléctricos. Si vuelve la luz, se abren. Piénselo bien antes de encenderla.'
    ]
  },
  catalogo: {
    titulo: 'Catálogo 1958: Emulsión 9',
    donde: 'Biblioteca',
    letra: 'imprenta',
    texto: [
      'EMULSIÓN 9. Ve lo que la luz no alcanza a mostrar. Doce cuadros por rollo. No la exponga al sol.',
      'Advertencia del fabricante: no retrate a una persona dormida. No retrate dos veces a la misma persona. No conserve el negativo cerca de la cama.',
      'Al margen, a lápiz: «Papá paró el reloj a la hora en que nació la firma. Le quité las manecillas. Que la película se acuerde por mí.»'
    ]
  },
  carta_edmund: {
    titulo: 'Carta que no se envió',
    donde: 'Biblioteca',
    letra: 'edmund',
    texto: [
      'Adela: la fiebre de Eleanor no cedía. El médico dijo que esta noche. Yo dije que no.',
      'Una imagen no se enfría. Una imagen no se apaga. La fijé a las once y diez, y desde entonces respira una vez por hora.',
      'Voy a aprender a despertarla. Necesito practicar con otras personas.'
    ]
  },
  diario_agnes: {
    titulo: 'Diario de Agnes',
    donde: 'Cuarto de Eleanor',
    letra: 'mano',
    texto: [
      'La niña dice que si se duerme, el señor le tomará otra foto. Le canto hasta que se duerme. Después la odio por haberse dormido.',
      'Hoy me tocó a mí. El señor dijo que la luz no alcanzó, que salí demasiado clara. Me miré las manos y vi la alfombra.',
      'Sigo haciendo mi ronda. Nadie me contesta el saludo. Yo los oigo a todos.'
    ]
  },
  dibujo: {
    titulo: 'Dibujo de Eleanor',
    donde: 'Cuarto de Eleanor',
    letra: 'infantil',
    texto: [
      'Tres figuras de la mano: una muy alta con la cabeza tapada, una con cuatro dedos y una niña.',
      'Hay otra niña igual, dibujada con lápiz blanco. Casi no se ve. Abajo dice: «yo cuando no estoy».'
    ]
  },
  hojas_contacto: {
    titulo: 'Veintiocho hojas de contacto',
    donde: 'Cuarto de Adela',
    letra: 'mano',
    texto: [
      'Soy yo. En el orfanato de Santa Brígida, a los nueve años. En la puerta de la escuela. En mi primer trabajo. Siempre de lejos, siempre desde detrás de un árbol o de un coche.',
      'En el sobre de cada año hay una sola línea: «Sigue creciendo.»',
      'En la última, de octubre: «Ya no me queda tiempo. Vuelvo a la casa para romperlo.»'
    ]
  },
  cuaderno1: {
    titulo: 'Cuaderno de Edmund, 1',
    donde: 'Estudio',
    letra: 'edmund',
    texto: [
      'Un fijado no es un muerto. Es un negativo. Mientras el negativo exista, su copia puede caminar, crecer y sangrar.',
      'La luz que se mueve los llama. La luz quieta los calma. El golpe de luz los detiene.',
      'Para abrir la bodega hacen falta las tres placas de la familia, juntas, en una sola toma. Lo hice así para que solo pueda bajar quien nos quiera a los tres.'
    ]
  },
  instrucciones: {
    titulo: 'Instrucciones de revelado',
    donde: 'Cuarto oscuro',
    letra: 'mano',
    texto: [
      'Tres cubetas, tres baños. El primero la llama, el segundo la detiene, el tercero la conserva. En otro orden, el papel se queda negro.',
      'Edmund cambió las etiquetas para que yo no pudiera hacerlo sola. Escribí el orden en la pared, con plata.',
      'Del tercer baño, esta noche, salió una niña llorando. Dios me perdone, me la llevé.'
    ]
  },
  cuaderno2: {
    titulo: 'Cuaderno de Edmund, 2',
    donde: 'Bodega',
    letra: 'edmund',
    texto: [
      'Faltan una hoja de papel y una hora en el reloj del cuarto oscuro. Adela imprimió algo la noche del catorce. No quiere decirme qué.',
      'La copia no lo sabrá. Notará que el fijador la alivia. Notará que los espejos la olvidan.',
      'Si la copia vuelve, el negativo despertará para mirarla. Llevo años dejando la puerta abierta.'
    ]
  },
  album_adela: {
    titulo: 'Lo que Adela tenía en la bodega',
    donde: 'Bodega',
    letra: 'mano',
    texto: [
      'Una manta, una vela, un pan. Dormí aquí tres noches, debajo de la escalera, para juntar valor.',
      'Usé once cuadros en la casa, por si ella viene. Que vea por dónde. El doce lo usé en mi hija.',
      'No pude romperlo. ¿Quién puede?'
    ]
  },
  lista_expuestos: {
    titulo: 'Lista de expuestos',
    donde: 'Laboratorio',
    letra: 'maquina',
    texto: [
      '1. E. Harrow, niña. 14 nov 1959. Exposición perfecta. No despierta.',
      '2 a 5. Sociedad Fotográfica. 14 nov 1961. Movidos. Caminan.', '6. A. Pell, niñera. Subexpuesta. Se oye.',
      '7. W. Crane, portero. Movido.', '8. E. Harrow, yo. Bajo el paño. No quise verme la cara.',
      'Añadido a mano, con otra letra: «1 bis. Nora. Copia única. Sin defectos.»'
    ]
  },
  cuaderno3: {
    titulo: 'Cuaderno de Edmund, 3',
    donde: 'Laboratorio',
    letra: 'edmund',
    texto: [
      'La Cámara reconoce una sola mano: la de mi hija. Los químicos deben correr por las dos válvulas para que la placa despierte.',
      'Hacen ruido. Que hagan ruido. Así sabré quién baja.'
    ]
  },
  carta_adela: {
    titulo: 'Última carta de Adela',
    donde: 'Cámara del negativo',
    letra: 'mano',
    texto: [
      'Nora: la mujer que duerme es Eleanor, mi hija. Tú también. Te imprimí de ella la noche en que Edmund la fijó, y saliste llorando de la cubeta. No supe qué eras. Supe que tenías frío.',
      'Si abres los postigos, el sol velará el negativo. Ella despertará y tú te borrarás, y con ustedes, todos los que siguen caminando arriba.',
      'Si te llevas la placa, seguirás siendo tú, y ella seguirá dormida. No hay una tercera salida. La busqué veintiocho años.',
      'Las dos son mi hija. Yo no pude elegir. Por eso te mandé la foto. Perdóname también por eso.'
    ]
  },
};
// what to do now: the first one whose flag is missing
export const OBJETIVOS = [
  {hasta: 'camara', texto: 'Hay luz en la portería. Entra.', sala: 'porteria'},
  {
    hasta: 'codigo_visto',
    texto: 'El portero escondió su clave en la pared: solo sale en las fotos. Fotografíala.',
    corto: 'Fotografía la pared de la portería',
    sala: 'porteria'
  },
  {hasta: 'casillero', texto: 'Abre el casillero 7 con la clave de la foto.', sala: 'porteria'},
  {
    hasta: 'pasillo_abierto',
    texto: 'Usa la llave en la puerta del ala oeste, al otro lado del vestíbulo.',
    corto: 'Abre la puerta del ala oeste',
    sala: 'vestibulo'
  },
  {
    hasta: 'fusible_a',
    texto: 'En el comedor hay un aparador con cuatro campanillas. El orden está en los respaldos de las sillas.',
    corto: 'Toca las campanillas del comedor',
    sala: 'comedor'
  },
  {
    hasta: 'fusible_b',
    texto: 'Falta otro fusible. La cocinera escondió uno en la cocina.',
    corto: 'Busca el otro fusible en la cocina',
    sala: 'cocina'
  },
  {hasta: 'luz', texto: 'Pon los dos fusibles en la caja de la cocina.', sala: 'cocina'},
  {
    hasta: 'placa_1',
    texto:
        'La vitrina de la cocina se abrió: adentro está la llave de la biblioteca. Tres placas de la familia abren la bodega. La primera está en el reloj.',
    corto: 'Placa 1: el reloj de la biblioteca',
    sala: 'biblioteca'
  },
  {
    hasta: 'placa_2',
    texto: 'La segunda placa está arriba, en el cuarto de Eleanor. En la casa de muñecas.',
    corto: 'Placa 2: el cuarto de Eleanor',
    sala: 'nina'
  },
  {
    hasta: 'placa_3',
    texto: 'La tercera está en la caja fuerte de Adela. Ordena los cuatro retratos.',
    corto: 'Placa 3: el cuarto de Adela',
    sala: 'adela'
  },
  {hasta: 'papel', texto: 'Lleva las tres placas a la cámara grande del estudio.', sala: 'estudio'},
  {
    hasta: 'revelado',
    texto: 'Revela el papel en las tres cubetas del cuarto oscuro. El orden está escrito con plata.',
    corto: 'Revela el papel en el cuarto oscuro',
    sala: 'oscuro'
  },
  {
    hasta: 'bodega_abierta',
    texto: 'Escapa por la galería y baja a la cocina. La llave abre la bodega.',
    corto: 'Llega a la puerta de la bodega, en la cocina',
    sala: 'cocina'
  },
  {
    hasta: 'valvula_0',
    texto: 'Abre las dos válvulas del laboratorio. Van a oírte.',
    corto: 'Abre las dos válvulas del laboratorio',
    sala: 'laboratorio'
  },
  {hasta: 'valvula_1', texto: 'Falta una válvula.', sala: 'laboratorio'},
  {hasta: 'camara_abierta', texto: 'Pon la mano en la placa de la puerta.', sala: 'laboratorio'},
  {hasta: 'carta_leida', texto: 'Lee la carta de Adela.', sala: 'camara'},
  {
    hasta: 'final',
    texto: 'Decide. La palanca abre los postigos. La placa se puede llevar.',
    corto: 'Decide: la palanca o la placa',
    sala: 'camara'
  },
];
// things lying around the house. `si`: flag needed for them to be there
export const SUELTOS = [
  {id: 's1', cosa: 'rollo', cuarto: 'porteria', ancla: 'cosa_porteria'},
  {id: 's2', cosa: 'fijador', cuarto: 'vestibulo', ancla: 'cosa_vestibulo'},
  {id: 's3', cosa: 'rollo', cuarto: 'pasillo', ancla: 'cosa_pasillo_1'},
  {id: 's4', cosa: 'fijador', cuarto: 'pasillo', ancla: 'cosa_pasillo_2'},
  {id: 's5', cosa: 'rollo', cuarto: 'comedor', ancla: 'cosa_comedor'},
  {id: 's6', cosa: 'rollo', cuarto: 'cocina', ancla: 'cosa_cocina_1'},
  {id: 's7', cosa: 'fijador', cuarto: 'cocina', ancla: 'cosa_cocina_2'},
  {id: 's8', cosa: 'fijador', cuarto: 'biblioteca', ancla: 'cosa_biblio_1'},
  {id: 's9', cosa: 'manecillas', cuarto: 'biblioteca', ancla: 'cosa_biblio_2', aviso: 'Manecillas de reloj'},
  {id: 's10', cosa: 'rollo', cuarto: 'vestibulo', ancla: 'cosa_galeria'},
  {id: 's11', cosa: 'rollo', cuarto: 'pasillo_alto', ancla: 'cosa_alto'},
  {id: 's12', cosa: 'fijador', cuarto: 'nina', ancla: 'cosa_nina'},
  {id: 's13', cosa: 'fijador', cuarto: 'adela', ancla: 'cosa_adela'},
  {id: 's14', cosa: 'rollo', cuarto: 'estudio', ancla: 'cosa_estudio'},
  {id: 's15', cosa: 'fijador', cuarto: 'estudio', ancla: 'cosa_estudio_2'},
  {id: 's16', cosa: 'rollo', cuarto: 'oscuro', ancla: 'cosa_oscuro'},
  {id: 's17', cosa: 'rollo', cuarto: 'bodega', ancla: 'cosa_bodega_1'},
  {id: 's18', cosa: 'fijador', cuarto: 'bodega', ancla: 'cosa_bodega_2'},
  {id: 's19', cosa: 'rollo', cuarto: 'laboratorio', ancla: 'cosa_lab_1'},
  {id: 's20', cosa: 'fijador', cuarto: 'laboratorio', ancla: 'cosa_lab_2'},
  {id: 's21', cosa: 'rollo', cuarto: 'vestibulo', ancla: 'cosa_baul_v'},
  {id: 's22', cosa: 'rollo', cuarto: 'cocina', ancla: 'cosa_cocina_3'},
  {id: 's23', cosa: 'fijador', cuarto: 'camara', ancla: 'cosa_camara'},
];
// where Adela shows up in the pictures, pointing at something useful. Only on film
export const ADELAS = [
  {
    id: 'a1',
    cuarto: 'porteria',
    p: [7.0, 0, 3.0],
    mira: [6.35, 1.85, 3.35],
    hasta: 'casillero',
    pie: 'Hay alguien detrás. Señala la pared.'
  },
  {
    id: 'a2',
    cuarto: 'vestibulo',
    p: [-5.1, 0, 3.2],
    mira: [-6.2, 1.2, 4.3],
    hasta: 'pasillo_abierto',
    pie: 'Otra vez ella. Señala la puerta del oeste.'
  },
  {
    id: 'a3',
    cuarto: 'comedor',
    p: [-8.4, 0, -4.6],
    mira: [-6.4, 1, -4.75],
    hasta: 'fusible_a',
    pie: 'Señala las campanillas. Le falta un dedo.'
  },
  {id: 'a4', cuarto: 'cocina', p: [-14.6, 0, -2.0], mira: [-15.75, 0.5, -2.5], hasta: 'fusible_b', pie: 'Señala el horno.'},
  {id: 'a5', cuarto: 'biblioteca', p: [13.2, 0, -3.5], mira: [14, 1.7, -2.5], hasta: 'placa_1', pie: 'Señala el reloj.'},
  {
    id: 'a6',
    cuarto: 'nina',
    p: [-14.9, 4.2, 1.2],
    mira: [-15.6, 5, 0.6],
    hasta: 'placa_2',
    pie: 'Señala la casa de muñecas. Está llorando.'
  },
  {id: 'a7', cuarto: 'adela', p: [-7.4, 4.2, 1.4], mira: [-6.4, 5.9, -0.6], hasta: 'placa_3', pie: 'Señala los retratos.'},
  {
    id: 'a8',
    cuarto: 'oscuro',
    p: [9.6, 4.2, 5.9],
    mira: [10.6, 5.4, 4.7],
    hasta: 'revelado',
    pie: 'Señala la pared, encima de las cubetas.'
  },
  {
    id: 'a9',
    cuarto: 'laboratorio',
    p: [-5.0, -3.2, -0.4],
    mira: [-3.5, -1.9, -2.95],
    hasta: 'camara_abierta',
    pie: 'Tiene la mano abierta. Cuatro dedos.'
  },
];
export const MARCAS = [
  {
    id: 'codigo',
    cuarto: 'porteria',
    p: [6.31, 1.85, 3.35],
    bandera: 'codigo_visto',
    pie: 'Hay números en la pared: 5114.',
    r: 0.7
  },
  {
    id: 'respaldos',
    cuarto: 'comedor',
    p: [-9.85, 1.35, -2.5],
    bandera: 'respaldos_vistos',
    pie: 'Números de plata en los respaldos.',
    r: 1.7,
    lejos: 6
  },
  {
    id: 'hora',
    cuarto: 'biblioteca',
    p: [14.0, 1.76, -2.5],
    bandera: 'hora_vista',
    pie: 'En la foto, el reloj tiene manecillas: 9:20.',
    r: 0.4
  },
  {
    id: 'anios',
    cuarto: 'adela',
    p: [-6.32, 5.92, -0.58],
    bandera: 'anios_vistos',
    pie: 'Cada retrato tiene un año escrito.',
    r: 1.6
  },
  {
    id: 'banos',
    cuarto: 'oscuro',
    p: [10.76, 5.44, 4.7],
    bandera: 'banos_vistos',
    pie: 'El orden de los baños: III, I, II, de izquierda a derecha.',
    r: 1.3
  },
  {
    id: 'huellas',
    cuarto: 'pasillo',
    p: [-13, 0.1, 4.4],
    bandera: 'huellas_vistas',
    pie: 'Huellas de una mujer y de una niña. Van hacia la salida.',
    r: 3
  },
  {id: 'perdoname', cuarto: 'camara', p: [-3.05, -1.7, 0.6], bandera: 'perdon_visto', pie: '«Perdóname.»', r: 1},
];
// One lesson at a time, on screen until it is obeyed. `insiste`: what it says when it takes long, clearer each time
export const CONSEJOS = {
  andar: {
    raton: '<b>W</b> <b>A</b> <b>S</b> <b>D</b> Camina hacia la marca',
    mando: '<b>Palanca izquierda</b> Camina hacia la marca',
    insiste: {
      raton: ['Gira con el <b>ratón</b> y mantén <b>W</b> para avanzar hacia la marca'],
      mando: ['Empuja la <b>palanca izquierda</b> hacia arriba para avanzar']
    }
  },
  mirar: {raton: 'Mueve el <b>ratón</b> para mirar alrededor', mando: 'Mira alrededor con la <b>palanca derecha</b>'},
  flash: {
    raton: '<b>Clic izquierdo</b> Dispara el flash: alguien te sigue y a oscuras no la ves',
    mando: '<b>RT</b> Dispara el flash: alguien te sigue y a oscuras no la ves',
    insiste: {
      raton: [
        '<b>Clic izquierdo</b> Dispara hacia donde miras: ella solo aparece con el flash',
        '<b>Clic izquierdo</b> Dispara: el flash te la muestra y la detiene'
      ],
      mando: ['<b>RT</b> Dispara hacia donde miras: ella solo aparece con el flash', '<b>RT</b> Dispara: el flash te la muestra y la detiene']
    }
  },
  otra: {
    raton: '<b>Clic izquierdo</b> Otra foto: solo la ves con el flash',
    mando: '<b>RT</b> Otra foto: solo la ves con el flash'
  },
  apuntar: {
    raton: 'Mantén <b>clic derecho</b> para apuntar la cámara',
    mando: 'Mantén <b>LT</b> para apuntar la cámara'
  },
  retratar: {
    raton: '<b>Clic izquierdo</b> Fotografía la pared marcada',
    mando: '<b>RT</b> Fotografía la pared marcada',
    insiste: {
      raton: ['Mantén <b>clic derecho</b>, pon la marca al centro y haz <b>clic izquierdo</b>'],
      mando: ['Mantén <b>LT</b>, pon la marca al centro y pulsa <b>RT</b>']
    }
  },
  album: {
    raton: '<b>Tab</b> Mira tus fotos, tus cosas y el mapa',
    mando: '<b>Y</b> Mira tus fotos, tus cosas y el mapa'
  },
  velado: {
    raton: '<b>Clic izquierdo</b> Es un velado: el flash lo detiene unos segundos',
    mando: '<b>RT</b> Es un velado: el flash lo detiene unos segundos',
    insiste: {
      raton: ['<b>Clic izquierdo</b> Míralo de frente y dispara antes de que te toque'],
      mando: ['<b>RT</b> Míralo de frente y dispara antes de que te toque']
    }
  },
  devolver: {
    raton: 'Aléjate, o céntralo con <b>clic derecho</b> y vuelve a disparar: así regresa al papel',
    mando: 'Aléjate, o céntralo con <b>LT</b> y vuelve a disparar: así regresa al papel'
  },
  agnes: {
    raton: '<b>Clic izquierdo</b> Alguien tararea y no se ve: solo aparece con el flash',
    mando: '<b>RT</b> Alguien tararea y no se ve: solo aparece con el flash'
  },
  rollo: {
    raton: '<b>R</b> Te quedaste sin fotos: pon un rollo nuevo',
    mando: '<b>X</b> Te quedaste sin fotos: pon un rollo nuevo'
  },
  curar: {
    raton: '<b>Tab</b> Estás herida: bebe el fijador que llevas en tus cosas',
    mando: '<b>Y</b> Estás herida: bebe el fijador que llevas en tus cosas'
  },
  correr: {
    raton: 'Corre con <b>Shift</b>: el flash solo lo detiene un momento',
    mando: 'Corre con <b>B</b>: el flash solo lo detiene un momento'
  }
};
// why she fell, and what to do differently the next time. One line each
export const CAUSAS = {
  velado: ['Te alcanzó un velado.', 'Dispárale el flash cuando se acerque: se queda quieto unos segundos y te da tiempo de alejarte.'],
  agnes: ['Te alcanzó Agnes: a simple vista no se ve.', 'Si la oyes tararear, dispara el flash hacia el sonido. Solo así aparece y se detiene.'],
  revelador: ['Te alcanzó el Revelador, el hombre del delantal.', 'El flash solo lo frena un momento: úsalo para correr con Shift y cruzar la siguiente puerta.'],
  sin_rollo: ['Te quedaste sin fotos: sin fotos no hay flash.', 'Cada disparo gasta una. Guarda las últimas para defenderte y recoge los rollos que veas.'],
  sin_cargar: ['Te quedaste sin fotos con un rollo en la bolsa.', 'Pulsa R para cambiar el rollo antes de que se acerquen.']
};
// what she says in front of the wall by the west door, by how many pictures of her hang there
export const MARCO = [
  'Un marco vacío. En la plaquita dice: Nora.', 'Soy yo. No recuerdo haber posado.', 'Otra más. Cada vez salgo más clara.',
  'Tres retratos míos. Alguien está haciendo sitio en la pared.', 'Si me fija una vez más, no sé cuál de todas va a despertar.',
  'Ya no quedan marcos.'
];
export const FRASES_MUERTE = ['Expuesta.', 'Una fotografía más en la pared.', 'Lo que se fija, no se pierde.'];
// Colour of each place, as a print would lean: [lift r g b, gain r g b, gamma r g b]. Small numbers: the light of each room is already different, this only separates shadows from lights
export const TONOS = {
  base: [0.000, 0.002, 0.006, 1.00, 1.00, 0.99, 1.00, 1.00, 0.99],
  vestibulo: [0.000, 0.003, 0.010, 1.03, 1.00, 0.95, 1.01, 1.00, 0.97],
  porteria: [0.002, 0.002, 0.004, 1.05, 1.00, 0.92, 1.00, 1.00, 1.01],
  pasillo: [0.000, 0.004, 0.009, 0.98, 1.00, 1.01, 1.02, 1.00, 0.97],
  comedor: [0.003, 0.001, 0.004, 1.06, 0.99, 0.90, 1.00, 1.01, 1.02],
  cocina: [0.000, 0.004, 0.005, 1.00, 1.02, 0.96, 1.02, 0.99, 0.99],
  biblioteca: [0.001, 0.003, 0.002, 1.04, 1.01, 0.91, 1.01, 0.99, 1.02],
  pasillo_alto: [0.000, 0.002, 0.011, 0.98, 0.99, 1.03, 1.02, 1.01, 0.96],
  nina: [0.003, 0.001, 0.008, 1.02, 0.98, 1.00, 1.00, 1.01, 0.97],
  adela: [0.004, 0.001, 0.005, 1.04, 0.98, 0.95, 0.99, 1.01, 0.99],
  estudio: [0.000, 0.002, 0.007, 1.01, 1.00, 0.97, 1.01, 1.00, 0.98],
  oscuro: [0.002, 0.000, 0.001, 1.00, 0.96, 0.94, 1.00, 1.02, 1.02],
  bodega: [0.000, 0.005, 0.005, 0.97, 1.02, 0.97, 1.03, 0.98, 1.00],
  laboratorio: [0.000, 0.005, 0.007, 0.96, 1.02, 0.99, 1.03, 0.98, 0.98],
  camara: [0.002, 0.002, 0.003, 1.02, 1.00, 0.97, 1.00, 1.00, 1.00],
};
// what Nora mutters when she has been going round in circles; each objective has two, from vague to plain
export const PISTAS = {
  camara: ['Hay una luz encendida. Alguien dejó abierta la portería.', 'La cámara está sobre el escritorio de la portería.'],
  codigo_visto: [
    'La cámara ve lo que yo no. Tengo que fotografiar las paredes.',
    'Junto a la puerta de la portería la pared está desgastada. Ahí apuntaría yo.'
  ],
  casillero: ['Cuatro números en la foto, cuatro ruedas en el casillero.', 'La foto está en el cuaderno: 5114. Casillero 7.'],
  pasillo_abierto: [
    'La etiqueta de la llave dice «portería». Es la puerta del ala oeste.',
    'Cruzando el vestíbulo, del lado contrario a la portería.'
  ],
  fusible_a: [
    'Las sillas del comedor tienen algo escrito que no veo.',
    'Retrato los respaldos y toco las campanillas en el orden de los números.'
  ],
  fusible_b: ['Donde ningún Harrow ha mirado jamás. La cocinera lo dejó escrito.', 'En el horno. Está en el horno de la cocina.'],
  luz: ['Tengo dos fusibles. En la cocina hay una caja en la pared.', 'La caja de fusibles está en la cocina.'],
  placa_1: [
    'Con la luz se abrió la vitrina de la cocina. Ahí está la llave de la biblioteca.',
    'El reloj quiere sus manecillas: están en la biblioteca. La hora sale en la foto del reloj.'
  ],
  placa_2: ['El cuarto de Eleanor está arriba, al fondo.', 'La casa de muñecas se abre. Con una vez no basta.'],
  placa_3: [
    'Los cuatro retratos llevan un año escrito, y no se ve a simple vista.',
    'Retrato los cuadros y los ordeno del año más viejo al más nuevo.'
  ],
  papel: ['Las tres placas van juntas, en una sola toma.', 'La cámara grande está en el estudio, arriba.'],
  revelado: [
    'Tres cubetas en el cuarto oscuro. El orden está en la pared, escrito con plata.',
    'Retrato la pared encima de las cubetas y sigo ese orden.'
  ],
  bodega_abierta: ['La bodega se abre desde la cocina.', 'Bajo por la galería, cruzo el comedor y llego a la cocina.'],
  valvula_0: ['Hay dos válvulas grandes en el laboratorio.', 'Mantengo la mano en la válvula hasta que ceda. Va a hacer ruido.'],
  valvula_1: ['Falta la otra.', 'La segunda válvula está del otro lado del laboratorio.'],
  camara_abierta: ['Esa placa tiene forma de mano.', 'Es la puerta del fondo. Pongo la mano.'],
};
