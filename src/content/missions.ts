/**
 * Las misiones del Valle de la Cordillera.
 *
 * Esto es **contenido**, no motor: son datos que describen dónde hay que ir
 * y qué cuenta como haberlo hecho. Vive aquí y no en `src/missions/` porque
 * es la frontera del ADR 0004 —el código es Apache-2.0 y el contenido es de
 * Granja Óga— y porque así puede escribir una misión alguien que no
 * programa.
 *
 * El hilo que las une no es la habilidad, es el servicio: se vuela para
 * llevar algo o para buscar a alguien. Ningún simulador va de ser útil, y
 * ese es el hueco.
 */

import type { Mission, Sitio } from "../missions/types";
import type { Mirador } from "../missions/mirador";

/**
 * El primer vuelo. Despegar, ir hasta el cerro y volver a casa.
 *
 * Radios generosos y aterrizaje sin exigencia de suavidad: lo único que se
 * pide es completar el círculo entero una vez. Es la misión con la que se
 * aprende que un vuelo tiene principio y final.
 */
export const PRIMER_VUELO: Mission = {
  id: "primer-vuelo",
  nameKey: "mission.first.name",
  scenario: "valle-cordillera",
  objectives: [
    { kind: "takeoff" },
    { kind: "reach", x: 3100, z: 4300, radius: 420 },
    { kind: "land" },
  ],
};

/**
 * La vuelta al valle. Tres puntos y de vuelta.
 *
 * El segundo pasa por el cauce del río y pide volar bajo: es la primera vez
 * que el juego enseña a usar un río como carretera, que es como se navegó a
 * la vista durante medio siglo.
 */
export const VUELTA_AL_VALLE: Mission = {
  id: "vuelta-al-valle",
  nameKey: "mission.valley.name",
  scenario: "valle-cordillera",
  objectives: [
    { kind: "takeoff" },
    { kind: "reach", x: 3000, z: 3000, radius: 380 },
    { kind: "reach", x: 500, z: 1750, radius: 420, maxHeight: 260 },
    { kind: "reach", x: -1800, z: 3800, radius: 380 },
    { kind: "land" },
  ],
};

/**
 * El traslado. Ir a la estancia y traerse a alguien al hospital.
 *
 * Aquí sí importa la suavidad, y por un motivo que se entiende sin leerlo:
 * llevas a una persona detrás. Dos metros por segundo de descenso es una
 * toma cuidada — exigente, pero alcanzable en cuanto se aprende a llegar con
 * poco motor.
 */
export const EL_TRASLADO: Mission = {
  id: "el-traslado",
  nameKey: "mission.transfer.name",
  scenario: "valle-cordillera",
  objectives: [
    { kind: "takeoff" },
    { kind: "reach", x: -2600, z: 5300, radius: 320, maxHeight: 320 },
    { kind: "land", gentle: 2 },
  ],
};

/*
 * ## Las misiones de Silvio Pettirossi
 *
 * **Los puntos no están puestos a ojo: están medidos sobre los datos del
 * propio juego.** Es la diferencia entre escribir una misión y adivinarla.
 *
 * - El río sale del relieve de Copernicus que ya viene con el escenario:
 *   `data/terrain/pettirossi.bin`, cogiendo las celdas por debajo de la lámina
 *   de los 56 metros —el mismo número con el que el juego dibuja el agua— y
 *   quedándose con el centro del cauce en cada franja. De ahí sale un río que
 *   baja del norte, tuerce al oeste y se va al sur, que es lo que hace el
 *   Paraguay al pasar por Asunción.
 * - La ciudad sale de la rejilla de densidad de OpenStreetMap,
 *   `data/cities/pettirossi.city.json`: la ventana de tres por tres celdas con
 *   más edificación de las que caben en el mundo.
 * - Y las lomas, del punto más alto del relieve dentro del mapa: 170 metros,
 *   ochenta por encima del aeropuerto. En Asunción no hay más montaña que esa,
 *   y llamarla loma es lo que es.
 *
 * Se pusieron a mano en vez de calcularlas al arrancar por lo mismo de
 * siempre: una misión es contenido, y el contenido se lee y se corrige. Un
 * número medido y anotado se puede discutir; uno calculado en tiempo de
 * ejecución hay que ir a buscarlo al código.
 */

/**
 * Ver el río. La primera de Asunción, y la que enseña lo que hay que mirar.
 *
 * El río Paraguay es lo que se reconoce desde el aire antes que la pista y
 * antes que la ciudad, y por eso el mundo de este escenario se ensanchó hasta
 * los veintidós kilómetros: para que entrara. Esto es ir a verlo y volver —
 * doce kilómetros en total, que para un primer vuelo ya es un viaje.
 */
export const VER_EL_RIO: Mission = {
  id: "ver-el-rio",
  nameKey: "mission.rio.name",
  scenario: "pettirossi",
  objectives: [
    { kind: "takeoff" },
    // El cauce a 5,9 km al oesnoroeste, donde es ancho y no hay forma de no verlo.
    { kind: "reach", x: -4583, z: -3750, radius: 500 },
    { kind: "land" },
  ],
};

/**
 * Seguir el río. Dos tramos del cauce, y bajo.
 *
 * **Aquí había una misión que iba «sobre la ciudad», y estaba mal pensada.**
 * La idea era mandar al punto más edificado del mapa, y al medirlo en serio
 * salió que no existe tal punto: el centro de masas de lo más denso cae a
 * seiscientos metros del aeropuerto. Asunción **rodea** a Silvio Pettirossi,
 * igual que La Laguna rodea a Los Rodeos. Ir a la ciudad desde un aeropuerto
 * que ya está en la ciudad no es ir a ningún lado.
 *
 * Lo que sí es un sitio al que ir es el río, así que esta va de seguirlo: dos
 * puntos del cauce con altura máxima, que obliga a bajar y a llevarlo debajo.
 * Es la lección de navegación de siempre — un río es una carretera que no se
 * borra— y es la que el propio escenario dice que hay que aprender aquí.
 */
export const RIO_ABAJO: Mission = {
  id: "rio-abajo",
  nameKey: "mission.rioabajo.name",
  scenario: "pettirossi",
  objectives: [
    { kind: "takeoff" },
    // Donde el cauce corre al oeste, y luego río arriba hacia el norte.
    { kind: "reach", x: -5500, z: -2250, radius: 450, maxHeight: 300 },
    { kind: "reach", x: -2292, z: -6750, radius: 450, maxHeight: 300 },
    { kind: "land" },
  ],
};

/**
 * A las lomas. La única cuesta que tiene Asunción, y una toma cuidada.
 *
 * Va al sur, al revés que las otras dos, y acaba pidiendo suavidad: dos metros
 * por segundo de descenso. Es la de después, la que se vuela cuando ir al río
 * ya sale solo.
 */
export const A_LAS_LOMAS: Mission = {
  id: "a-las-lomas",
  nameKey: "mission.lomas.name",
  scenario: "pettirossi",
  objectives: [
    { kind: "takeoff" },
    // 9,8 km al sur, y 170 metros: lo más alto que hay dentro del mapa.
    { kind: "reach", x: -1833, z: 9797, radius: 550 },
    { kind: "land", gentle: 2 },
  ],
};

/*
 * ## Las misiones de Tenerife Norte
 *
 * Medidas igual que las de Asunción, sobre `data/terrain/tenerife-norte.bin`,
 * y aquí el relieve cuenta una historia clarísima en cuanto se mira por
 * cuadrantes desde el aeropuerto, con el mundo llegando a nueve kilómetros:
 *
 *   nordeste  ·  984 m a 7,9 km   ·  el macizo de Anaga
 *   suroeste  · 1351 m a 8,4 km   ·  la cumbre, camino del Teide
 *   nornoroeste ·  mar a 7,4 km   ·  la costa del norte
 *   estesureste ·  mar a 8,0 km   ·  la otra costa
 *
 * Eso es Los Rodeos: **una meseta a seiscientos treinta metros con montaña a
 * los dos lados y mar a los otros dos**, y en un cuarto de hora de vuelo se
 * tocan las cuatro cosas. El Teide no entra —está a dieciocho kilómetros y el
 * mundo llega a nueve—, así que no se promete lo que no se puede enseñar.
 */

/**
 * Salir al mar. La primera de Tenerife.
 *
 * Nueve minutos al norte y ya no hay isla debajo. Es la primera vez que el
 * juego pone agua de verdad bajo el avión, y no hace falta explicar nada:
 * cuando se acaba la tierra se entiende solo.
 */
export const SALIR_AL_MAR: Mission = {
  id: "salir-al-mar",
  nameKey: "mission.mar.name",
  scenario: "tenerife-norte",
  objectives: [
    { kind: "takeoff" },
    // La costa del norte, a 7,4 km. Lo primero que hay a nivel del mar.
    { kind: "reach", x: -2337, z: -7010, radius: 600 },
    { kind: "land" },
  ],
};

/**
 * A Anaga. La montaña del nordeste, y la primera subida de verdad.
 *
 * El aeropuerto está a 633 metros y la cumbre de Anaga a 984: hay que subir
 * trescientos cincuenta metros y volver a bajarlos. Es poco en un mapa y es
 * mucho en una avioneta que acaba de despegar.
 */
export const A_ANAGA: Mission = {
  id: "a-anaga",
  nameKey: "mission.anaga.name",
  scenario: "tenerife-norte",
  objectives: [
    { kind: "takeoff" },
    { kind: "reach", x: 5625, z: -5538, radius: 600 },
    { kind: "land" },
  ],
};

/**
 * A la cumbre. Cruzar la isla de costa a cumbre, y volver con cuidado.
 *
 * La larga: primero al mar del este, luego a los 1351 metros del suroeste
 * —setecientos por encima del aeropuerto, y es la dirección en la que sigue
 * subiendo el Teide— y de vuelta a casa con una toma cuidada. Veintinueve
 * kilómetros, que en esta isla es cruzarla.
 */
export const A_LA_CUMBRE: Mission = {
  id: "a-la-cumbre",
  nameKey: "mission.cumbre.name",
  scenario: "tenerife-norte",
  objectives: [
    { kind: "takeoff" },
    { kind: "reach", x: 6750, z: 4370, radius: 600 },
    { kind: "reach", x: -5712, z: 6101, radius: 650 },
    { kind: "land", gentle: 2 },
  ],
};

/*
 * ## La del Super Puma, en Tenerife
 *
 * **Lo que pasó de verdad.** El 12 de julio de 2016 se hundió un tramo de la
 * TF-445, la carretera de Buenavista del Norte a Punta de Teno, en una curva
 * sobre el acantilado, y la gente que estaba en la punta se quedó aislada. Se
 * descartó pasar andando junto al derrumbe y sacarla por mar, que estaba mal.
 * Cuatro helicópteros del batallón de helicópteros de maniobra VI del
 * Ejército de Tierra, de Los Rodeos —dos Super Puma y dos AB-212—, y uno de
 * la Guardia Civil la llevaron al puerto de Garachico: 123 personas y cinco
 * perros (defensa.com; The Local, 13-07-2016). El Diario de Avisos de ese día
 * habla de 174 aisladas: la cifra cambia según la fuente, y aquí se cuenta la
 * de los rescatados. **Ninguna fuente habla de grúa**, así que esta misión no
 * la usa. Ver `docs/misiones/super-puma-en-tenerife.md`.
 *
 * **Los dos sitios están medidos en el relieve del juego**, como las demás:
 * coordenadas de OpenStreetMap llevadas al mundo con la proyección de
 * `huecosDeLaCiudad` (`world/ciudad.ts`) y el origen de GCXO, y el llano
 * buscado con las sondas del juego. Un llano es un círculo de veinte metros
 * con menos de cinco grados de pendiente, seco y sin edificios ni árboles.
 * Para que hubiera uno junto al faro hizo falta el parche de relieve fino de
 * Punta de Teno, `data/terrain/parches/teno.bin`, dibujado a veinte metros:
 * el horizonte, a trescientos metros por muestra, hundía la punta entera en
 * el mar. Medido con `scripts/ver-mision-teno.mjs`, que lo comprueba en cada
 * vuelo.
 */

/**
 * **El llano junto al faro de Teno.** El faro está en 28,34209 N 16,92286 O
 * (OpenStreetMap), en (−56.800, 15.641) del mundo; el llano, a setenta metros
 * al oestesuroeste, hacia la punta: 4,3° de pendiente en el círculo de veinte
 * metros, a 20 m sobre el mar. Es el único de los ciento cincuenta metros
 * alrededor del faro que baja de cinco grados: la punta es lava, y entre
 * muestra y muestra quedan escalones de un metro. Al lado del faro y no
 * encima: el faro es una torre.
 */
export const LLANO_DEL_FARO_DE_TENO: Sitio = { x: -56863.6, z: 15668.9, radius: 20 };

/**
 * **Donde espera la gente en Teno**, entre el llano y el faro: a treinta y
 * seis metros del centro del llano hacia el faro, dieciséis más allá de su
 * borde, y a treinta y tres del faro. Así, se pose donde se pose dentro del
 * llano, el disco del rotor les queda a más de siete metros, y se les ve al
 * llegar.
 */
export const GENTE_EN_TENO = { x: -56830.6, z: 15654.4 };

/**
 * **La explanada del puerto de Garachico**, el aparcamiento de tierra
 * compactada del puerto (OpenStreetMap, vía 888471906): noventa metros de
 * noroeste a sudeste, junto al muelle. Es adonde llevaron a la gente en 2016.
 * Lleva su parche de relieve fino, `data/terrain/parches/garachico.bin`, del
 * MDT05: el horizonte metía el mar, el pueblo y el risco en el mismo cuadro y
 * la dibujaba como una ladera de casi cinco grados. Con él, el sitio va en el
 * extremo noroeste, donde el círculo de veinte metros cabe casi entero en el
 * aparcamiento: 2,0° y a 2,6 m. Es lo que da el LiDAR: la explanada sube un
 * par de grados del muelle hacia el pueblo. Medido con el suelo que se dibuja,
 * que es también el que se pisa.
 */
export const EXPLANADA_DEL_PUERTO_DE_GARACHICO: Sitio = { x: -40561.5, z: 12080.1, radius: 20 };

/**
 * **Teno.** Del helipuerto del Ejército en Los Rodeos a la punta de la isla,
 * a buscar a la gente junto al faro, y al puerto de Garachico.
 *
 * Solo para el Super Puma: posarse junto a un faro no lo hace una avioneta.
 * Las esperas, las de la petición: veinticinco segundos para subir y veinte
 * para bajar, con el rotor girando, que es como se hace cuando hay que irse
 * enseguida. La gente que sube y baja la dibuja `world/gente-de-la-mision.ts`:
 * ver `missions/gente.ts`.
 *
 * Lo que se dice: en los tres peldaños de abajo, la instructora cuenta cada
 * paso con calma; en el de cabina habla la tripulación, corto y operativo, y
 * ella calla. Es la misma regla que la persona de tierra al empujar.
 */
export const TENO: Mission = {
  id: "teno",
  nameKey: "mission.teno.name",
  scenario: "tenerife-norte",
  aeronave: "super-puma",
  // El sello del faro de Teno, en el cuaderno, al dejar a la gente en Garachico.
  sello: "teno",
  presenta: {
    dibujo: "faro",
    instructora: "mission.teno.presenta",
    corta: "mission.teno.presenta.corta",
    tripulacion: "mission.teno.tripulacion.presenta",
  },
  cierra: {
    dibujo: "gente",
    instructora: "mission.teno.cierre",
    corta: "mission.teno.cierre.corta",
    tripulacion: "mission.teno.tripulacion.cierre",
  },
  objectives: [
    { kind: "takeoff" },
    {
      kind: "reach",
      x: LLANO_DEL_FARO_DE_TENO.x,
      z: LLANO_DEL_FARO_DE_TENO.z,
      radius: 700,
      rotulo: "mision.teno.ir",
      dice: {
        dibujo: "hito-montana-izquierda",
        instructora: "mission.teno.ir",
        corta: "mission.teno.ir.corta",
        tripulacion: "mission.teno.tripulacion.ir",
      },
    },
    {
      kind: "land",
      sitio: LLANO_DEL_FARO_DE_TENO,
      gentle: 2,
      rotulo: "mision.teno.posarse",
      dice: {
        dibujo: "posarse",
        instructora: "mission.teno.posarse",
        corta: "mission.teno.posarse.corta",
        tripulacion: "mission.teno.tripulacion.posarse",
      },
    },
    {
      kind: "wait",
      seconds: 25,
      sitio: LLANO_DEL_FARO_DE_TENO,
      gente: "suben",
      esperan: GENTE_EN_TENO,
      rotulo: "mision.teno.suben",
      dice: {
        dibujo: "gente",
        instructora: "mission.teno.suben",
        corta: "mission.teno.suben.corta",
        tripulacion: "mission.teno.tripulacion.suben",
      },
      aMitad: {
        dibujo: "gente",
        instructora: "mission.teno.porDelante",
        corta: "mission.teno.porDelante.corta",
        tripulacion: "mission.teno.tripulacion.porDelante",
      },
    },
    {
      kind: "takeoff",
      dice: {
        dibujo: "gas-mas-rotor",
        instructora: "mission.teno.despegar",
        corta: "mission.teno.despegar.corta",
        tripulacion: "mission.teno.tripulacion.despegar",
      },
    },
    {
      kind: "land",
      sitio: EXPLANADA_DEL_PUERTO_DE_GARACHICO,
      gentle: 2,
      rotulo: "mision.teno.garachico",
      dice: {
        dibujo: "posarse",
        instructora: "mission.teno.garachico",
        corta: "mission.teno.garachico.corta",
        tripulacion: "mission.teno.tripulacion.garachico",
      },
    },
    {
      kind: "wait",
      seconds: 20,
      sitio: EXPLANADA_DEL_PUERTO_DE_GARACHICO,
      gente: "bajan",
      rotulo: "mision.teno.bajan",
      dice: {
        dibujo: "gente",
        instructora: "mission.teno.bajan",
        corta: "mission.teno.bajan.corta",
        tripulacion: "mission.teno.tripulacion.bajan",
      },
    },
  ],
};

/*
 * ## La creciente, de Asunción a Pilar
 *
 * La octava del issue #29: cuando el río Paraguay sube, el Ñeembucú se queda
 * con los caminos y los puentes bajo el agua —en mayo de 2024 había
 * comunidades enteras aisladas (ABC Color, 3-5-2024), y en otra crecida
 * Guazú Cuá estuvo más de dos meses sin otro acceso que el tractor (Última
 * Hora)—, y la ayuda llega a Pilar, la capital del departamento, que aguanta
 * detrás de su muralla. El avión llega aunque el camino no.
 *
 * **Por qué ésta y desde Asunción.** Es la única de las ocho que es servicio
 * puro y cabe entera en lo que el juego ya tiene: Pilar es un campo del juego
 * y está en el mundo de Silvio Pettirossi, que lo trae como destino. Desde el
 * propio Pilar no se podía: el pueblo aislado sería el de salida, y no hay
 * otra pista en el Ñeembucú donde posarse. Lo que se lleva es lo del issue:
 * comida, agua y una radio, y la radio es la carga frágil.
 *
 * **Los puntos, medidos sobre los datos del juego**, con la proyección de
 * `world/entre-aerodromos.ts` y el origen de SGAS:
 *
 * - El río frente a Alberdi, el pueblo amurallado del Ñeembucú que mira a
 *   Formosa: el punto (58,125 O, 26,202 S) de la línea del río Paraguay de
 *   Natural Earth, la misma que dibuja el plano (`ui/rios.ts`), cae en
 *   (−60.685, 106.952), a 123 km. El río es la carretera que no se borra, y
 *   con el agua alta es lo único que se distingue abajo.
 * - Pilar, el origen de su aeródromo (`data/aerodromes/sgpi.aero.json`),
 *   cae en (−79.896, 182.563), a 199 km, que es la distancia de la ruta. El
 *   círculo de mil metros abarca la pista entera, que mide mil quinientos.
 *
 * Sin `gentle`: aquí la suavidad no la pide la misión, la cuenta la radio.
 * Con una toma dura la misión se cumple igual y la radio llega rota; se ve, y
 * se vuelve a intentar.
 */

/** Pilar, el origen de SGPI, en el mundo de Silvio Pettirossi. */
export const PILAR_DESDE_ASUNCION: Sitio = { x: -79896, z: 182563, radius: 1000 };

/** El río Paraguay frente a Alberdi, en el mundo de Silvio Pettirossi. */
export const RIO_FRENTE_A_ALBERDI = { x: -60685, z: 106952 };

export const LA_CRECIENTE: Mission = {
  id: "la-creciente",
  nameKey: "mission.creciente.name",
  scenario: "pettirossi",
  destino: "pilar",
  carga: "radio",
  presenta: {
    dibujo: "hito-agua-derecha",
    instructora: "mission.creciente.presenta",
    corta: "mission.creciente.presenta.corta",
    tripulacion: "mission.creciente.tripulacion.presenta",
  },
  cierra: {
    dibujo: "pista-de-hoy",
    instructora: "mission.creciente.cierre",
    corta: "mission.creciente.cierre.corta",
    tripulacion: "mission.creciente.tripulacion.cierre",
  },
  objectives: [
    { kind: "takeoff" },
    {
      kind: "reach",
      x: RIO_FRENTE_A_ALBERDI.x,
      z: RIO_FRENTE_A_ALBERDI.z,
      // Generoso: el río se ve desde lejos, y lo que se pide es seguirlo, no clavarlo.
      radius: 3000,
      rotulo: "mision.creciente.rio",
      dice: {
        dibujo: "hito-agua-derecha",
        instructora: "mission.creciente.rio",
        corta: "mission.creciente.rio.corta",
        tripulacion: "mission.creciente.tripulacion.rio",
      },
    },
    {
      kind: "land",
      sitio: PILAR_DESDE_ASUNCION,
      rotulo: "mision.creciente.pilar",
      dice: {
        dibujo: "pista-de-hoy",
        instructora: "mission.creciente.pilar",
        corta: "mission.creciente.pilar.corta",
        tripulacion: "mission.creciente.tripulacion.pilar",
      },
    },
  ],
};

/*
 * ## La niebla, de Asunción a Encarnación, y a Ayolas
 *
 * La quinta del issue #29, «el destino está cerrado: esperar o desviarse», y
 * la regla de la casa hecha misión: **renunciar es ganar**. Aquí no se pide
 * aterrizar en el destino: se pide ir, ver que no se puede y irse al
 * alternativo, y eso es lo que cumple la misión y lo que se felicita.
 *
 * **Por qué Encarnación y no Asunción.** El issue la ponía en el Ypacaraí, al
 * lado de Asunción, pero con lo que el juego tiene no cabe: a Asunción se
 * llega desde campos que solo la traen a ella, y su alternativo sería el
 * propio campo de salida, a doscientos kilómetros o más. Desde Asunción, en
 * cambio, Encarnación tiene un alternativo de verdad a cien kilómetros: el
 * juego elige el campo más cercano al destino —`elAlterno`—, que es Ayolas, y
 * lo monta con el vuelo y lo escribe en el plan antes de despegar. La misión
 * usa ese mismo, para que la flecha, la carta y la voz digan lo mismo.
 *
 * **La niebla es la del río.** La de radiación se forma de noche, cuando el
 * aire húmedo se enfría junto al suelo, y se queda en lo bajo: en el valle
 * del Paraná amanece una manta de cien o doscientos metros encima de la pista,
 * con sol a pocos kilómetros. El parte es el que daría la estación en esa
 * mañana —calma, ciento cincuenta metros de visibilidad, niebla y el cielo
 * invisible a cien pies—, con temperatura y rocío iguales, que es lo que la
 * forma. Por debajo de los mínimos de cualquier avión del juego: ver `MINIMOS`.
 *
 * **Los puntos, medidos sobre los datos del juego** con la proyección de
 * `world/entre-aerodromos.ts` y el origen de SGAS, como «La creciente»:
 *
 * - Encarnación, el centro de su pista: (167.750, 220.927), a 277 km. El
 *   punto se da por alcanzado a ocho kilómetros, ya encima de la manta, que
 *   mide once de radio: se ve antes de llegar y no hace falta meterse dentro.
 * - Ayolas, el centro de su pista (`data/aerodromes/sgay.aero.json`):
 *   (66.311, 236.901), a 103 km de Encarnación río abajo, junto a la represa
 *   de Yacyretá. El círculo de mil doscientos metros abarca la pista entera.
 *
 * Lo de **esperar** —dar vueltas hasta que la niebla se levante— no está: el
 * juego no levanta un banco con el sol, y una espera que no acaba nunca no se
 * puede pedir. Desviarse sí, y es la decisión que más enseña.
 */

/** El centro de la pista de Encarnación, en el mundo de Silvio Pettirossi. */
export const ENCARNACION_DESDE_ASUNCION = { x: 167750, z: 220927 };

/** El centro de la pista de Ayolas, en el mundo de Silvio Pettirossi. */
export const AYOLAS_DESDE_ASUNCION: Sitio = { x: 66311, z: 236901, radius: 1200 };

/** El parte de Encarnación tapada: calma, 150 m, niebla y el cielo invisible a cien pies. */
export const NIEBLA_EN_ENCARNACION = "METAR SGEN 151000Z 00000KT 0150 FG VV001 12/12 Q1021";

export const LA_NIEBLA: Mission = {
  id: "la-niebla",
  nameKey: "mission.niebla.name",
  scenario: "pettirossi",
  destino: "encarnacion",
  alterno: "ayolas",
  niebla: { metar: NIEBLA_EN_ENCARNACION, radio: 11000, techo: 150 },
  presenta: {
    dibujo: "decidido-antes",
    instructora: "mission.niebla.presenta",
    corta: "mission.niebla.presenta.corta",
    tripulacion: "mission.niebla.tripulacion.presenta",
  },
  cierra: {
    // La senda que baja y se vuelve a ir: hay dos finales buenos, y éste es uno.
    dibujo: "frustrada",
    instructora: "mission.niebla.cierre",
    corta: "mission.niebla.cierre.corta",
    tripulacion: "mission.niebla.tripulacion.cierre",
  },
  objectives: [
    { kind: "takeoff" },
    {
      kind: "reach",
      x: ENCARNACION_DESDE_ASUNCION.x,
      z: ENCARNACION_DESDE_ASUNCION.z,
      radius: 8000,
      rotulo: "mision.niebla.encarnacion",
      dice: {
        dibujo: "pista-de-hoy",
        instructora: "mission.niebla.encarnacion",
        corta: "mission.niebla.encarnacion.corta",
        tripulacion: "mission.niebla.tripulacion.encarnacion",
      },
    },
    {
      kind: "land",
      sitio: AYOLAS_DESDE_ASUNCION,
      enElAlterno: true,
      rotulo: "mision.niebla.ayolas",
      dice: {
        dibujo: "decidido-antes",
        instructora: "mission.niebla.ayolas",
        corta: "mission.niebla.ayolas.corta",
        tripulacion: "mission.niebla.tripulacion.ayolas",
      },
    },
  ],
};

/*
 * ## El traslado, de Concepción a Asunción
 *
 * La primera del issue #29, con la geografía de verdad: llevar a una persona
 * al hospital, con la urgencia y la mano suave tirando para lados opuestos,
 * que es el dilema de un piloto sanitario. Lo sanitario entra por la vía de
 * la urgencia y del traslado, como dice la nota de criterio del issue.
 *
 * **Por qué de Concepción a Asunción.** El issue la ponía de una estancia del
 * Chaco al hospital de Concepción, y el juego no tiene pistas de estancia ni
 * otro campo que lleve a Concepción más que Asunción. Pero el traslado de
 * verdad que más se vuela en Paraguay es el del interior a la capital, donde
 * están los hospitales de referencia del país, y Concepción es la puerta del
 * Chaco: lo que viene del otro lado del río llega a ella. Así que se vuela de
 * Concepción a Silvio Pettirossi, que es donde aterriza el avión sanitario y
 * espera la ambulancia; el hospital está en la ciudad, no en la pista.
 *
 * **La urgencia es el camino recto**: la línea de Concepción a Asunción
 * apenas se aparta del río Paraguay, que va a la izquierda casi todo el
 * camino y se cruza a quince kilómetros de la pista. El punto es ese cruce,
 * (−57,524 O, 25,109 S) de la línea del río de Natural Earth que dibuja el
 * plano, que cae en (−9.828, 185.406) en el mundo de Concepción: no obliga a
 * desviarse, y es donde se prepara la toma. **La mano suave es la toma**: la
 * instructora la pide al cruzar el río, y el juego ya cuenta cómo se tocó. Sin
 * `gentle`: con una persona atrás nadie despega otra vez para repetir una
 * toma, y la misión no castiga; se ve, se oye y se vuelve a intentar.
 *
 * **Sin la carga frágil.** Sus tres estados —entera, golpeada, rota— son los
 * de una cosa, y una persona no llega rota: dibujarlo sería falso y, para
 * quien tiene cuatro años, cruel. La suavidad la cuentan la toma y la voz.
 *
 * Asunción, el centro de su pista: (−9.327, 199.956), a 200 km. El círculo de
 * mil novecientos metros abarca sus tres mil trescientos de pista.
 */

/** El centro de la pista de Silvio Pettirossi, en el mundo de Concepción. */
export const ASUNCION_DESDE_CONCEPCION: Sitio = { x: -9327, z: 199956, radius: 1900 };

/** El río Paraguay donde lo cruza la línea recta, a quince kilómetros de la pista. */
export const RIO_ANTES_DE_ASUNCION = { x: -9828, z: 185406 };

export const TRASLADO_A_ASUNCION: Mission = {
  id: "traslado-a-asuncion",
  nameKey: "mission.traslado.name",
  scenario: "concepcion",
  destino: "pettirossi",
  presenta: {
    dibujo: "gente",
    instructora: "mission.traslado.presenta",
    corta: "mission.traslado.presenta.corta",
    tripulacion: "mission.traslado.tripulacion.presenta",
  },
  cierra: {
    dibujo: "pista-de-hoy",
    instructora: "mission.traslado.cierre",
    corta: "mission.traslado.cierre.corta",
    tripulacion: "mission.traslado.tripulacion.cierre",
  },
  objectives: [
    { kind: "takeoff" },
    {
      kind: "reach",
      x: RIO_ANTES_DE_ASUNCION.x,
      z: RIO_ANTES_DE_ASUNCION.z,
      // Generoso: lo que se pide es ir derecho, no clavar un punto del río.
      radius: 4000,
      rotulo: "mision.traslado.rio",
      dice: {
        dibujo: "hito-agua-izquierda",
        instructora: "mission.traslado.rio",
        corta: "mission.traslado.rio.corta",
        tripulacion: "mission.traslado.tripulacion.rio",
      },
    },
    {
      kind: "land",
      sitio: ASUNCION_DESDE_CONCEPCION,
      rotulo: "mision.traslado.asuncion",
      dice: {
        dibujo: "pista-de-hoy",
        instructora: "mission.traslado.asuncion",
        corta: "mission.traslado.asuncion.corta",
        tripulacion: "mission.traslado.tripulacion.asuncion",
      },
    },
  ],
};

/*
 * ## Sangre para Concepción: el traslado con reloj
 *
 * La versión avanzada del traslado del issue #29: un transporte urgente en el
 * que **la urgencia y la mano suave tiran para lados opuestos**, que es el
 * dilema de un piloto sanitario. Lo que se lleva es sangre, en una nevera,
 * del banco de sangre de la capital al hospital de Concepción, donde alguien
 * la necesita. Lo sanitario entra por la urgencia y el traslado, como pide la
 * nota de criterio del issue.
 *
 * **Por qué sangre y no un órgano.** Las dos son las del issue, pero la sangre
 * se cuenta sin miedo a quien tiene cuatro años —se dona, se guarda en frío y
 * se lleva a quien la necesita— y su camino de verdad es éste: del banco de la
 * capital a los hospitales del interior. Un órgano viaja al revés, del
 * donante al centro de trasplante, que en el Paraguay está en Asunción.
 *
 * **Por qué de Asunción a Concepción.** Es la misma línea que el traslado de
 * H279, en el sentido de la sangre: doscientos kilómetros casi por el
 * meridiano, con campos que ya están en el juego. Silvio Pettirossi trae
 * Concepción como destino, y el juego le pone de alternativo Pedro Juan
 * Caballero, a 185 km —el más cercano de los que se montan con ella, ver
 * `elAlterno`—.
 *
 * **La urgencia se gana como se gana de verdad**, y la misión lo enseña en
 * ese orden:
 *
 * - **La prioridad del control.** El plan de vuelo lleva en la casilla 18
 *   `STS/HOSP`, «vuelo sanitario declarado por las autoridades médicas»
 *   (OACI, Doc 4444, PANS-ATM, apéndice 2; `MEDEVAC` es para una evacuación
 *   con vida en riesgo, y aquí no va nadie a bordo). Con eso el control sabe
 *   que es sanitario y puede darle prioridad; no la garantiza, y por eso la
 *   voz dice «sabe que vamos con apuro» y no «nos deja pasar». La radio del
 *   juego todavía no la da: la cuenta la instructora. Ver el ADR 0037.
 * - **La ruta directa**: no hay puntos por el camino, solo la flecha a
 *   Concepción.
 * - **No perder tiempo en tierra**: el frío corre desde que empieza la
 *   misión, en tierra igual que en el aire.
 *
 * **El reloj es el frío de la nevera**, y no empuja a nadie a lo inseguro:
 * sale cargado para el plan entero, como el combustible —ver `tiempoDelPlan`
 * y `missions/nevera.ts`—, así que una frustrada y un desvío al alternativo
 * caben dentro. En la avioneta son tres horas largas para un vuelo de una;
 * lo que no cabe es una hora parado.
 *
 * **La mano suave cuenta como en «La creciente»**: la nevera es una cosa, y se
 * golpea y se raja como la radio. Lo de dentro no se dibuja nunca. Sin
 * `gentle`: la misión no castiga.
 *
 * Concepción, el centro de su pista en el mundo de Silvio Pettirossi:
 * (9.334, −199.974), a 200 km. El círculo de mil cien metros abarca sus mil
 * ochocientos sesenta y dos de pista.
 */

/** El centro de la pista de Concepción, en el mundo de Silvio Pettirossi. */
export const CONCEPCION_DESDE_ASUNCION: Sitio = { x: 9334, z: -199974, radius: 1100 };

export const SANGRE_A_CONCEPCION: Mission = {
  id: "sangre-a-concepcion",
  nameKey: "mission.sangre.name",
  scenario: "pettirossi",
  destino: "concepcion",
  carga: "nevera",
  presenta: {
    dibujo: "salida",
    instructora: "mission.sangre.presenta",
    corta: "mission.sangre.presenta.corta",
    tripulacion: "mission.sangre.tripulacion.presenta",
  },
  cierra: {
    dibujo: "pista-de-hoy",
    instructora: "mission.sangre.cierre",
    corta: "mission.sangre.cierre.corta",
    tripulacion: "mission.sangre.tripulacion.cierre",
  },
  objectives: [
    { kind: "takeoff" },
    {
      kind: "land",
      sitio: CONCEPCION_DESDE_ASUNCION,
      rotulo: "mision.sangre.concepcion",
      dice: {
        dibujo: "pista-de-hoy",
        instructora: "mission.sangre.concepcion",
        corta: "mission.sangre.concepcion.corta",
        tripulacion: "mission.sangre.tripulacion.concepcion",
      },
    },
  ],
};

/*
 * ## El Chaco a estima: de Mariscal Estigarribia a Concepción
 *
 * La cuarta del issue #29, «sin referencias: solo rumbo y cronómetro», y la
 * estima de «Rumbo y reloj» (ADR 0031, enmienda H26n) llevada de un pueblo a
 * setenta kilómetros a un vuelo de verdad: **trescientos sesenta kilómetros
 * de Chaco con un rumbo y un reloj**, hasta que el río Paraguay dice dónde se
 * está.
 *
 * **Por qué a Concepción y no a Bahía Negra.** El issue la ponía de Mariscal
 * Estigarribia a Bahía Negra, y Bahía Negra no es un campo del juego. Lo que
 * hace la misión es cruzar el Chaco sin nada que reconocer y acabar en el río,
 * y eso lo cumple Concepción igual: Bahía Negra está a unos 325 km al nordeste,
 * en la orilla del Paraguay; Concepción, a **362 km a 115° verdaderos**, en la
 * otra orilla del mismo río, que la recta cruza a dos kilómetros y medio de
 * la pista. Es un campo del juego desde el que vuela el transporte militar al
 * norte (ver `CONCEPCION` en `world/scenarios.ts`).
 *
 * **Lo que se ve por el camino**, medido sobre los datos del juego: la recta
 * pasa a 4,3 km de Filadelfia a los 69 km —la colonia que la ortofoto pinta
 * en cuadrícula, sin modelo ni ciudad— y después, doscientos ochenta
 * kilómetros de espinal y palmar sin un río, una loma ni una carretera que
 * lleve: la ruta de Pozo Colorado a Concepción corre setenta kilómetros al
 * sur de la recta y solo se le junta al llegar. El relieve no ayuda: el lejano
 * del Chaco es una mesa. **El río Paraguay es lo primero de verdad.**
 *
 * **Sin GPS a la vista mientras dura**: el plano no pinta el avión, la tarjeta
 * de casa va sin aguja ni distancia y no hay señal del objetivo, como en el
 * ejercicio. El cronómetro lleva el plan —el rumbo corregido por el viento que
 * sopla, con la misma cuenta, y el tiempo— y la brújula, la marca en ese
 * rumbo. El reloj arranca al despegar, encima del campo, el único punto que
 * se sabe dónde está. Al ver el río —a tres kilómetros de su orilla— se dice
 * dónde quedó Concepción mirada desde el morro, con el dibujo de la estima, y
 * el plano vuelve a saber dónde está el avión. Ver `missions/a-estima.ts`.
 *
 * **El río es la línea de Natural Earth que dibuja el plano** (`ui/rios.ts`),
 * del 22,9 al 23,9 sur, llevada al mundo de Estigarribia con la proyección de
 * `world/entre-aerodromos.ts`: ciento quince kilómetros de orilla, que con el
 * viento del sitio sin corregir —veinticuatro kilómetros de deriva con la
 * avioneta— se cruza igual. Lo comprueba `el-chaco-a-estima.test.ts`.
 *
 * **Los aviones, por su alcance y su sitio**: los de esferas, que son los de
 * la estima, que caben en los 1.862 m de Concepción y llevan el plan entero
 * en el depósito —el tramo, los 200 km del alternativo a Asunción, la
 * maniobra y la reserva—: el JAZ 20 y el JAZ 40. El JAZ 25 no: el plan le pide
 * más de lo que le cabe. Los demás no caben en Concepción.
 *
 * Se cumple aterrizando en Concepción, también tras una frustrada: el reloj
 * no se vuelve a poner por irse al aire. Sin `gentle`: lo que se aprende es a
 * llegar.
 */

/** El centro de la pista de Concepción, en el mundo de Mariscal Estigarribia. */
export const CONCEPCION_DESDE_ESTIGARRIBIA: Sitio = { x: 327602, z: 155145, radius: 1100 };

/**
 * **El río Paraguay frente a Concepción**, en el mundo de Mariscal
 * Estigarribia: los vértices de la línea de Natural Earth del plano entre el
 * 22,9 y el 23,9 sur, de norte a sur.
 */
export const RIO_PARAGUAY_DESDE_ESTIGARRIBIA: readonly { readonly x: number; readonly z: number }[] = [
  { x: 287768, z: 95572 },
  { x: 287860, z: 96684 },
  { x: 292641, z: 101688 },
  { x: 293133, z: 104023 },
  { x: 290832, z: 108360 },
  { x: 296958, z: 112140 },
  { x: 298568, z: 115476 },
  { x: 306151, z: 117033 },
  { x: 306959, z: 118367 },
  { x: 307618, z: 124372 },
  { x: 315775, z: 129709 },
  { x: 322368, z: 137048 },
  { x: 322132, z: 140050 },
  { x: 319830, z: 144276 },
  { x: 320725, z: 146944 },
  { x: 324882, z: 151503 },
  { x: 326046, z: 157730 },
  { x: 324141, z: 163290 },
  { x: 324993, z: 169851 },
  { x: 327503, z: 174743 },
  { x: 330338, z: 177857 },
  { x: 337670, z: 181971 },
  { x: 342731, z: 187419 },
  { x: 342195, z: 189532 },
  { x: 339924, z: 191089 },
  { x: 342142, z: 194202 },
  { x: 341031, z: 201875 },
  { x: 336681, z: 206323 },
  { x: 335529, z: 208658 },
  { x: 336031, z: 209547 },
  { x: 339712, z: 209881 },
];

export const EL_CHACO_A_ESTIMA: Mission = {
  id: "el-chaco-a-estima",
  nameKey: "mission.chaco.name",
  scenario: "estigarribia",
  destino: "concepcion",
  aeronaves: ["jaz-20", "jaz-40"],
  aEstima: {
    referencia: RIO_PARAGUAY_DESDE_ESTIGARRIBIA,
    // A tres kilómetros de la orilla el río está debajo y delante: no se confunde con nada.
    alVerla: 3000,
    dice: {
      // El de siempre es Concepción delante; el juego pone el de dónde quedó de verdad.
      dibujo: "estima-delante",
      instructora: "mission.chaco.rio",
      corta: "mission.chaco.rio.corta",
      tripulacion: "mission.chaco.tripulacion.rio",
    },
  },
  presenta: {
    dibujo: "estima-rumbo",
    instructora: "mission.chaco.presenta",
    corta: "mission.chaco.presenta.corta",
    tripulacion: "mission.chaco.tripulacion.presenta",
  },
  cierra: {
    dibujo: "pista-de-hoy",
    instructora: "mission.chaco.cierre",
    corta: "mission.chaco.cierre.corta",
    tripulacion: "mission.chaco.tripulacion.cierre",
  },
  objectives: [
    { kind: "takeoff" },
    {
      kind: "land",
      sitio: CONCEPCION_DESDE_ESTIGARRIBIA,
      rotulo: "mision.chaco.concepcion",
      dice: {
        dibujo: "estima-rumbo",
        instructora: "mission.chaco.rumbo",
        corta: "mission.chaco.rumbo.corta",
        tripulacion: "mission.chaco.tripulacion.rumbo",
      },
    },
  ],
};

/*
 * ## Cruzar la cumbre: de Los Rodeos a Tenerife Sur con el alisio (H320)
 *
 * La séptima del issue #29, «Cruzar la cordillera: elegir altura y lado, onda
 * contra rotor». En el Paraguay no hay una cordillera que levante onda y
 * salto de verdad; en Canarias sí, y es donde el juego ya los tiene medidos
 * (ADR 0011, H253 a H262): la onda por encima, la inversión del alisio que
 * atrapa la capa de abajo y el salto de esa capa a sotavento de los pasos que
 * cruza en crítico. Así que se cruza Tenerife: de Los Rodeos a Tenerife Sur,
 * cincuenta y cuatro kilómetros al 205° verdadero, la primera ruta del juego,
 * «por encima de la cumbre o por la costa».
 *
 * **El día** es uno de alisio de diciembre: del 030 a diecisiete nudos, la
 * inversión de los sondeos de Güímar del mes (base a 1379 m, 235 m de grosor,
 * 5,5 K; `inversionDelDia`) y la capa húmeda del parte de la H262. Diecisiete
 * nudos están dentro de los quince a veinte que pide la onda en la cumbre
 * (FAA-H-8083-13B, p. 9-21) y por debajo de los veinte de la H262: un alisio
 * fuerte, no uno de temporal. Y con él, en Los Rodeos el viento llega de
 * través a la 12/30: diecisiete nudos, lo que demostró el JAZ 40 y lo que no
 * demostró el JAZ 20, que se queda en quince. Por eso no se le ofrece.
 *
 * **Los tres caminos**, que el juego distingue por lo que hace el aire y no
 * por una regla (ver `missions/cruzar.ts`):
 *
 * - **Por arriba**, a 6500 pies, el nivel visual hacia el sur: sobre el techo
 *   de la inversión (1613 m) y con margen sobre lo más alto de la recta. Ahí
 *   solo queda la onda, que sube y baja liso.
 * - **Por el lado**, por la costa este y sobre el mar: setenta kilómetros en
 *   vez de cincuenta y cuatro, y sin salto, que el de la capa se queda en las
 *   faldas.
 * - **Bajo por sotavento**, pegado a la ladera por debajo de la inversión: es
 *   donde la capa del alisio cruza los pasos de la Dorsal y vuelve con su
 *   salto, en el valle de Güímar y en las faldas de encima de Granadilla.
 *
 * **La raya** cruza la isla de mar a mar por la mitad de la recta, de
 * través: del noroeste, al norte de Teno, al estesureste, sobre el mar frente
 * a Fasnia. Cualquier camino de un campo al otro la cruza. Lo comprueba
 * `cruzar-la-cumbre.test.ts`.
 *
 * Tenerife Sur, el centro de su pista en el mundo de Los Rodeos:
 * (−22.599, 48.737). El círculo de 1700 m abarca sus 3195 m de pista.
 */

/** El centro de la pista de Tenerife Sur, en el mundo de Los Rodeos. */
export const TENERIFE_SUR_DESDE_LOS_RODEOS: Sitio = { x: -22599, z: 48737, radius: 1700 };

/**
 * **La raya**, en el mundo de Los Rodeos: de mar a mar, de través a la recta
 * por su mitad.
 */
export const RAYA_DE_LA_CUMBRE: readonly [{ readonly x: number; readonly z: number }, { readonly x: number; readonly z: number }] = [
  { x: -61200, z: 1200 },
  { x: 15900, z: 37000 },
];

/** **El día de la misión**: alisio de diciembre, del 030 a diecisiete nudos, con su capa húmeda. */
export const ALISIO_DE_DICIEMBRE = "METAR GCXO 201200Z 03017KT 9999 FEW020 SCT025 15/10 Q1018";

export const CRUZAR_LA_CUMBRE: Mission = {
  id: "cruzar-la-cumbre",
  nameKey: "mission.cruzar.name",
  scenario: "tenerife-norte",
  destino: "tenerife-sur",
  dia: ALISIO_DE_DICIEMBRE,
  aeronaves: ["jaz-40", "jaz-50"],
  cruce: {
    raya: RAYA_DE_LA_CUMBRE,
    arriba: {
      dibujo: "cumbre-por-arriba",
      instructora: "mission.cruzar.arriba",
      corta: "mission.cruzar.arriba.corta",
      tripulacion: "mission.cruzar.tripulacion.arriba",
    },
    lado: {
      dibujo: "cumbre-por-el-lado",
      instructora: "mission.cruzar.lado",
      corta: "mission.cruzar.lado.corta",
      tripulacion: "mission.cruzar.tripulacion.lado",
    },
    meneo: {
      dibujo: "cumbre-meneo",
      instructora: "mission.cruzar.meneo",
      corta: "mission.cruzar.meneo.corta",
      tripulacion: "mission.cruzar.tripulacion.meneo",
    },
    salio: {
      dibujo: "cumbre-salir",
      instructora: "mission.cruzar.salio",
      corta: "mission.cruzar.salio.corta",
      tripulacion: "mission.cruzar.tripulacion.salio",
    },
  },
  presenta: {
    dibujo: "cumbre-tres-caminos",
    instructora: "mission.cruzar.presenta",
    corta: "mission.cruzar.presenta.corta",
    tripulacion: "mission.cruzar.tripulacion.presenta",
  },
  cierra: {
    dibujo: "pista-de-hoy",
    instructora: "mission.cruzar.cierre",
    corta: "mission.cruzar.cierre.corta",
    tripulacion: "mission.cruzar.tripulacion.cierre",
  },
  objectives: [
    { kind: "takeoff" },
    { kind: "land", sitio: TENERIFE_SUR_DESDE_LOS_RODEOS, rotulo: "mision.cruzar.sur" },
  ],
};

/*
 * ## La yerba al mercado, de Coronel Oviedo a Villarrica
 *
 * La segunda del issue #29: «Coronel Oviedo a Villarrica, con el Ybytyruzú de
 * pared a la izquierda». Ver la enmienda H323 del ADR 0037, que cuenta lo
 * medido; aquí, lo que hace falta para leer los números.
 *
 * **Lo que se enseña es navegar mirando afuera.** Veinticinco kilómetros entre
 * dos campos de interior sin radioayudas: lo que hace un piloto de verdad es
 * volar con referencias del terreno, «navigation by reference to landmarks or
 * checkpoints» (*Pilot's Handbook of Aeronautical Knowledge*, FAA-H-8083-25C,
 * cap. 16, «Pilotage»). La referencia que corre a lo largo de este camino es
 * la sierra, y lo que se lee de ella es dónde queda respecto del morro. Ver
 * `missions/pilotaje.ts`.
 *
 * **La sierra no queda de pared a la izquierda en el camino recto: queda
 * adelante a la izquierda.** Medido en el parche de relieve
 * (`data/terrain/parches/ybytyruzu.bin`, Copernicus a 30 m), lo que pasa de
 * cuatrocientos metros empieza a la latitud de Villarrica y sigue veinte
 * kilómetros al sur: un frente de norte a sur a unos quince kilómetros al
 * este de Villarrica, con la cresta oeste de 566 a 693 m y, detrás, al
 * sudeste, el macizo del Tres Kandú, 829 m en el relieve. Así que al salir
 * la cresta se ve a 37° a la izquierda del morro —entre las diez y las once—,
 * a veintinueve kilómetros, y va girando hacia la izquierda: a los dieciséis
 * kilómetros pasa de 65° y, sobre Villarrica, queda a 77°, a diecisiete. Nunca
 * llega a ir al costado por el camino: llega a las nueve al llegar. No se ha
 * movido nada: la misión enseña lo que se ve, que es lo que se aprende a leer.
 *
 * **Los puntos, en el mundo de Coronel Oviedo** (`dondeCae`, con la latitud
 * media):
 *
 * - Villarrica, el centro de su pista: (−3.887; 24.908), a 25,2 km al 189°
 *   verdadero. La pista mide 969 m; el círculo de seiscientos la abarca.
 * - La cresta de la sierra, de norte a sur: su punta norte, 566 m, a la
 *   latitud de Villarrica; la cresta oeste, 632, 693 y 628 m; y el Tres
 *   Kandú, 829 m, donde el relieve lo pone, a un kilómetro de su nodo de
 *   OpenStreetMap (ADR 0010, H321).
 *
 * **El día**: uno normal de diciembre en el Guairá, caluroso y con el viento
 * del nordeste de casi todo el año. La DINAC da para Villarrica 33 °C de
 * máxima media en diciembre, 22 de mínima y un 68,6 % de humedad (es.wikipedia,
 * «Villarrica (Paraguay)», clima, con fuente DINAC 2017); al mediodía, 32 y
 * el rocío a 21, unas nubes de buen tiempo a tres mil quinientos pies y ocho
 * nudos del 030, el viento de los dos escenarios. Ni Coronel Oviedo ni
 * Villarrica dan partes: éste es el día en el formato de uno.
 *
 * **La yerba**: cien paquetes de medio kilo, cincuenta kilos, amarrados en la
 * bodega 1 del 172, que admite 120 lb, 54 kg (POH del 172R, p. 2-7). Pesa
 * como pesa una carga en la hoja y mueve el centro como cualquier bulto de
 * esa bodega. No se rompe: no es carga frágil, y nada se dibuja roto.
 *
 * **Los aviones**: a Villarrica van la avioneta y el biplano (H321). El
 * biplano es el fumigador, de una plaza y con la tolva para el producto: no
 * lleva bultos, y no tiene hoja de carga en la que ponerlos. Queda el JAZ 20.
 */

/** El centro de la pista de Villarrica, en el mundo de Coronel Oviedo. */
export const VILLARRICA_DESDE_CORONEL_OVIEDO: Sitio = { x: -3887, z: 24908, radius: 600 };

/**
 * **La cresta del Ybytyruzú**, de norte a sur, en el mundo de Coronel Oviedo:
 * lo más alto de cada tajada de dos kilómetros del parche, la cresta oeste y
 * el Tres Kandú. Ver arriba.
 */
export const SIERRA_DEL_YBYTYRUZU: readonly { readonly x: number; readonly z: number }[] = [
  { x: 13656, z: 25977 },
  { x: 11550, z: 30837 },
  { x: 13592, z: 33717 },
  { x: 12718, z: 38997 },
  { x: 24765, z: 42867 },
];

/** Un mediodía de diciembre en el Guairá: ver arriba. */
export const DICIEMBRE_EN_EL_GUAIRA = "METAR SGOV 211500Z 03008KT 9999 SCT035 32/21 Q1010";

/** La yerba, kg: cien paquetes de medio kilo. */
export const YERBA_EN_LA_BODEGA = 50;

export const LA_YERBA_AL_MERCADO: Mission = {
  id: "la-yerba-al-mercado",
  nameKey: "mission.yerba.name",
  scenario: "coronel-oviedo",
  destino: "villarrica",
  dia: DICIEMBRE_EN_EL_GUAIRA,
  aeronaves: ["jaz-20"],
  bodega: YERBA_EN_LA_BODEGA,
  pilotaje: {
    sierra: SIERRA_DEL_YBYTYRUZU,
    adelante: {
      dibujo: "hito-montana-izquierda",
      instructora: "mission.yerba.adelante",
      corta: "mission.yerba.adelante.corta",
      tripulacion: "mission.yerba.tripulacion.adelante",
    },
    izquierda: {
      dibujo: "hito-montana-izquierda",
      instructora: "mission.yerba.izquierda",
      corta: "mission.yerba.izquierda.corta",
      tripulacion: "mission.yerba.tripulacion.izquierda",
    },
    delante: {
      dibujo: "hito-ciudad-derecha",
      instructora: "mission.yerba.delante",
      corta: "mission.yerba.delante.corta",
      tripulacion: "mission.yerba.tripulacion.delante",
    },
  },
  presenta: {
    dibujo: "yerba-camino",
    instructora: "mission.yerba.presenta",
    corta: "mission.yerba.presenta.corta",
    tripulacion: "mission.yerba.tripulacion.presenta",
  },
  cierra: {
    dibujo: "pista-de-hoy",
    instructora: "mission.yerba.cierre",
    corta: "mission.yerba.cierre.corta",
    tripulacion: "mission.yerba.tripulacion.cierre",
  },
  objectives: [
    { kind: "takeoff" },
    { kind: "land", sitio: VILLARRICA_DESDE_CORONEL_OVIEDO, rotulo: "mision.yerba.villarrica" },
  ],
};

/*
 * ## Las misiones de mirador: los gigantes de agua y las misiones jesuíticas
 *
 * Dos del issue #29 que no tenían servicio, hechas con la mitad que pedía el
 * #87: **ir a un sitio, mirarlo desde donde se entiende y llevarse la foto al
 * álbum**. La foto se gana poniéndose donde se ve —la altura, la distancia y
 * el lado desde los que se lee lo que se enseña—, no tocando un botón; ver
 * `missions/mirador.ts`. Y lo que cuenta la instructora con la foto en la
 * tarjeta es **lo que se ve y por qué es así**, nada más.
 *
 * **Los sitios son los que ya tienen modelo**, y el punto de cada uno es
 * exactamente donde se dibuja: su origen en `data/sitios/sitios.json` llevado
 * al mundo de la misión con `enSuMarco` —el marco del suelo que lo dibuja,
 * ver `dondeSeDibuja`—, con el origen del aeródromo de casa. Su cota es la de
 * la ficha, que es la del modelo. Lo comprueba `miradores.test.ts`.
 *
 * ### Gigantes de agua, desde Guaraní
 *
 * El issue la ponía de Ciudad del Este a los Saltos del Monday «con Itaipú
 * visible a cincuenta kilómetros»; desde Guaraní, que está en Minga Guazú, los
 * dos caen a una vuelta corta: Itaipú a 25,8 km al estenordeste y el Monday a
 * 23,9 km al estesureste, a diecisiete el uno del otro.
 *
 * - **Itaipú**, (25.271,5; −5.430,7) en el mundo de Guaraní, a 225 m: la
 *   cresta de la presa principal (OSM, vía 32236291). **Se mira desde el
 *   río**, aguas abajo, que es al sur —el puente de la Amistad, catorce
 *   kilómetros al sur, está aguas abajo (es.wikipedia, «Represa de Itaipú»)—,
 *   y **más alto que la cresta**: solo desde ahí se ve a la vez el lago
 *   detrás de la pared y el río al pie. Lo que se enseña es eso: el salto,
 *   «la diferencia entre el nivel del embalse y el del río al pie de la
 *   presa», 118 metros de proyecto (en.wikipedia, «Itaipu Dam»), 120 de caída
 *   bruta (es.wikipedia). En el juego, el lago está a 220 y el río a unos 105
 *   (ADR 0022). Entre 1,5 y 7 km, de 100 a 1.500 m sobre la cresta y desde
 *   el sur, sesenta grados a cada lado.
 * - **Los Saltos del Monday**, (20.800; 11.738,4), a 150 m: el salto (OSM,
 *   nodo 4218536799). Unos cuarenta metros de alto y ciento veinte de ancho,
 *   tres caídas principales, «sobre la negra piedra basáltica» (es.wikipedia,
 *   «Cataratas del Monday»). **Se miran desde el cañón**, del lado adonde cae
 *   el agua: medido en el parche de relieve `data/terrain/parches/itaipu.bin`,
 *   el río llega desde el oeste a unos 160-190 m y, pasado el salto, el cañón
 *   sale hacia el este a 117-130 durante seiscientos metros y luego tuerce al
 *   sur. Desde aguas arriba solo se ve un río que se acaba; desde el este se
 *   ve la cara por la que cae. Por qué cae así lo cuenta National Geographic
 *   Education («Waterfall»): el agua corre sobre roca dura, cae por su borde y
 *   abajo va cavando el pozo. Entre 300 m y 3 km, de 230 a 900 m sobre el
 *   salto —la meseta de alrededor está a 200-240— y desde el este, setenta
 *   grados a cada lado.
 *
 * ### Las misiones jesuíticas, desde Encarnación
 *
 * Trinidad, que tiene modelo; Jesús no, así que no entra.
 *
 * - **Trinidad**, (13.405,8; −10.623,2) en el mundo de Encarnación, a 17 km
 *   al nordeste: el origen del modelo (OSM, vía 129913306), la iglesia mayor.
 *   A 159 m: la loma de verdad, con el parche fino de Trinidad (ADR 0022). Se
 *   mira **desde arriba** y cerca: así se lee el trazado que tenían todas las
 *   reducciones, una gran plaza cuadrada con la iglesia, el cementerio y la
 *   escuela en un lado y casas en los otros tres, y calles con soportales
 *   «para no mojarse durante la época de lluvias», según las recomendaciones
 *   españolas para pueblos nuevos (es.wikipedia, «Misiones jesuíticas
 *   guaraníes», organización espacial). A menos de 1.200 m en planta y de 150
 *   a 1.000 m sobre las ruinas, por cualquier lado, y dándole la vuelta: tan
 *   cerca y tan arriba, de frente lo tapa el capó, y se mira por la ventanilla.
 *
 * Las dos acaban volviendo a casa. Sin `gentle`: lo que se pide es la foto.
 */

/** La cresta de Itaipú, en el mundo de Guaraní. */
export const ITAIPU_DESDE_GUARANI = { x: 25271.5, z: -5430.7, cota: 225 };

/** El salto del Monday, en el mundo de Guaraní. */
export const MONDAY_DESDE_GUARANI = { x: 20800, z: 11738.4, cota: 150 };

/** La iglesia mayor de Trinidad, en el mundo de Encarnación. */
export const TRINIDAD_DESDE_ENCARNACION = { x: 13405.8, z: -10623.2, cota: 159 };

export const MIRADOR_DE_ITAIPU: Mirador = {
  ...ITAIPU_DESDE_GUARANI,
  cerca: 1500,
  lejos: 7000,
  bajo: 100,
  alto: 1500,
  lado: { rumbo: 180, abre: 60 },
  foto: "itaipu",
};

export const MIRADOR_DEL_MONDAY: Mirador = {
  ...MONDAY_DESDE_GUARANI,
  cerca: 300,
  lejos: 3000,
  // El salto está en un cañón, por debajo de la meseta, que va de 200 a 240:
  // 230 sobre el salto son unos 150 sobre la meseta, quinientos pies. Más bajo
  // salta el aviso de terreno, como saltó en el banco a ochenta sobre el salto.
  bajo: 230,
  alto: 900,
  lado: { rumbo: 90, abre: 70 },
  foto: "monday",
};

export const MIRADOR_DE_TRINIDAD: Mirador = {
  ...TRINIDAD_DESDE_ENCARNACION,
  cerca: 0,
  lejos: 1200,
  bajo: 150,
  alto: 1000,
  foto: "trinidad",
};

export const GIGANTES_DE_AGUA: Mission = {
  id: "gigantes-de-agua",
  nameKey: "mission.gigantes.name",
  scenario: "guarani",
  presenta: {
    dibujo: "foto-itaipu",
    instructora: "mission.gigantes.presenta",
    corta: "mission.gigantes.presenta.corta",
    tripulacion: "mission.gigantes.tripulacion.presenta",
  },
  cierra: {
    dibujo: "foto-monday",
    instructora: "mission.gigantes.cierre",
    corta: "mission.gigantes.cierre.corta",
    tripulacion: "mission.gigantes.tripulacion.cierre",
  },
  objectives: [
    { kind: "takeoff" },
    {
      kind: "mirar",
      mirador: MIRADOR_DE_ITAIPU,
      rotulo: "mision.gigantes.itaipu",
      // Al despegar, sin voz —ya lo dijo al empezar—: la foto que se busca, en la tarjeta.
      dice: { dibujo: "foto-itaipu" },
      alSacarla: {
        dibujo: "foto-itaipu",
        instructora: "explica.foto.itaipu.texto",
        corta: "explica.foto.itaipu.corta",
      },
    },
    {
      kind: "mirar",
      mirador: MIRADOR_DEL_MONDAY,
      rotulo: "mision.gigantes.monday",
      dice: {
        dibujo: "foto-monday",
        instructora: "mission.gigantes.monday",
        corta: "mission.gigantes.monday.corta",
        tripulacion: "mission.gigantes.tripulacion.monday",
      },
      alSacarla: {
        dibujo: "foto-monday",
        instructora: "explica.foto.monday.texto",
        corta: "explica.foto.monday.corta",
      },
    },
    { kind: "land" },
  ],
};

export const MISIONES_JESUITICAS: Mission = {
  id: "misiones-jesuiticas",
  nameKey: "mission.jesuiticas.name",
  scenario: "encarnacion",
  presenta: {
    dibujo: "foto-trinidad",
    instructora: "mission.jesuiticas.presenta",
    corta: "mission.jesuiticas.presenta.corta",
    tripulacion: "mission.jesuiticas.tripulacion.presenta",
  },
  cierra: {
    dibujo: "foto-trinidad",
    instructora: "mission.jesuiticas.cierre",
    corta: "mission.jesuiticas.cierre.corta",
    tripulacion: "mission.jesuiticas.tripulacion.cierre",
  },
  objectives: [
    { kind: "takeoff" },
    {
      kind: "mirar",
      mirador: MIRADOR_DE_TRINIDAD,
      rotulo: "mision.jesuiticas.trinidad",
      dice: { dibujo: "foto-trinidad" },
      alSacarla: {
        dibujo: "foto-trinidad",
        instructora: "explica.foto.trinidad.texto",
        corta: "explica.foto.trinidad.corta",
      },
    },
    { kind: "land" },
  ],
};

export const MISSIONS: readonly Mission[] = [
  PRIMER_VUELO,
  VUELTA_AL_VALLE,
  EL_TRASLADO,
  VER_EL_RIO,
  RIO_ABAJO,
  A_LAS_LOMAS,
  LA_CRECIENTE,
  LA_NIEBLA,
  TRASLADO_A_ASUNCION,
  SANGRE_A_CONCEPCION,
  EL_CHACO_A_ESTIMA,
  GIGANTES_DE_AGUA,
  MISIONES_JESUITICAS,
  SALIR_AL_MAR,
  A_ANAGA,
  A_LA_CUMBRE,
  TENO,
  CRUZAR_LA_CUMBRE,
  LA_YERBA_AL_MERCADO,
];

/**
 * Las misiones de un escenario que se pueden volar con esta aeronave: las que
 * no piden ninguna y las que piden esta. Sin aeronave, solo las primeras: el
 * hangar no ofrece la de Teno a una avioneta. Y las que dicen con qué aviones
 * se vuelan, solo con ésos: «El Chaco a estima» no se ofrece a quien no llega.
 */
export function missionsFor(scenarioId: string, aeronave?: string): readonly Mission[] {
  return MISSIONS.filter(
    (mission) =>
      mission.scenario === scenarioId &&
      (mission.aeronave === undefined || mission.aeronave === aeronave) &&
      (mission.aeronaves === undefined || (aeronave !== undefined && mission.aeronaves.includes(aeronave))),
  );
}
