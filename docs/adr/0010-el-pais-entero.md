# 0010 — El país entero

Fecha: 2026-09-27
Estado: aceptado · revisa el ancho del mundo del ADR 0007 · enmienda H321,
Coronel Oviedo y Villarrica · enmienda H324, Bahía Negra · enmienda H326,
Vallemí y Fuerte Olimpo · enmienda H329, el coche del sígame sin sitio ·
enmienda H332, la orilla sin escalones

## Contexto

> «No me deja elegir otro aeropuerto y quiero viajar por todo Paraguay.»

Tenía razón las dos veces. Pedro Juan Caballero y Mariscal Estigarribia eran
campos sin ninguna ruta: en el hangar no aparecía el paso de «¿a dónde vas?».
Y de los cuatro que sí tenían, faltaba la ruta más transitada del país,
Asunción–Ciudad del Este, que se había dejado fuera por el tamaño del mundo.

Cómo es ese mundo (ADR 0007): un cuadrado centrado en la salida, cuyo lado lo
fija el eje más largo hasta un destino más nueve kilómetros para aproximar. El
relieve lejano lleva siempre las mismas muestras; la foto del horizonte baja un
nivel de zoom cuando el lado se duplica; y **cada destino se monta entero** —su
relieve fino, su foto, su aeródromo— al arrancar. Asunción–Ciudad del Este
pide 556 km, y se dio por hecho que pasar de trescientos a quinientos era caro.
No se había medido.

## Lo que se midió

Con `scripts/medir-mundo.mjs`: compilaciones servidas como en producción, un
Chrome con la GPU del portátil (Iris Xe, ANGLE sobre GL), la **CPU estrangulada
cuatro veces desde antes de pedir la página** —la tablet de gama media—, 1280 ×
720, tres cargas de cada variante alternadas y la mediana. Salida en
Pettirossi con el JAZ 20, que cabe en todos los campos y por tanto monta más
vecinos que ningún otro avión.

| | mundo | vecinos | arranque | texturas | mallas | JS¹ | navegador² | cuadro³ |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| Asunción, antes | 462 km | 2 | 5,5 s | 157 MB | 42 MB | 23 + 61 MB | 478 MB | 12,0 · 13,8 · 10,7 ms |
| con Ciudad del Este | 572 km | 3 | 6,0 s | 193 MB | 49 MB | 23 + 73 MB | 493 MB | 11,6 · 13,0 · 10,6 ms |
| el país entero⁴ | 748 km | 5 | 6,4 s | 256 MB | 60 MB | 24 + 91 MB | 517 MB | 11,7 · 12,9 · 11,1 ms |
| Gran Canaria, la vara | 380 km | 4 | 11,9 s | 245 MB | 138 MB | 17 + 166 MB | 687 MB | 16,2 · 17,4 · 11,8 ms |

¹ Montón de JavaScript más los `ArrayBuffer` de fuera del montón.
² Memoria proporcional (PSS) del navegador entero: proceso, GPU y página.
³ Mediana del cuadro en el puesto, sobre el campo a 250 m y en crucero a
2.500 m mirando al vecino más lejano. El p95 queda en 14-16, 27-30 y 13-14 ms
en las tres variantes de Asunción; los triángulos son 1.242.000 en tierra en
las tres, y el crucero pasa de 89 llamadas de dibujo a 91.
⁴ Con el relieve y la foto del horizonte de 748 km sustituidos por unos del
mismo tamaño —mismas muestras, foto de 2.816 píxeles—, que es lo que cuesta;
el dato de verdad, extraído después, tiene la foto de 3.072 (5 MB más).

Gran Canaria está en la tabla porque es **el mundo más gordo que ya se
publica**: cuatro vecinos, el relieve lejano a 1.025 muestras y las fotos del
PNOA. Es la vara con la que se mide qué es caro.

## Lo que dicen los números

1. **El ancho no cuesta cuadro.** El relieve lejano tiene las mismas muestras
   en 462 km que en 748, así que son los mismos triángulos. Lo que cuesta el
   ancho es **resolución**: el relieve pasa de 1,2 a 1,9 km por muestra, y la
   foto del horizonte de 16 a 36 MB al mismo zoom (z9, 277 m por píxel). En
   Guaraní la foto sí baja un nivel —de 138 a 276 m por píxel—, y queda como
   ya estaban Asunción y Encarnación: cinco veces más fina que el relieve que
   viste, que es lo que tiene que cumplir (ver `ortofoto-publica.mjs`).
2. **Lo que cuesta es cada vecino**: unos 30 MB de foto en la tarjeta, 6 de
   mallas, 12 de ArrayBuffer y entre dos y cuatro décimas de arranque con la
   CPU de la tablet. El cuadro no se entera: un vecino lejano son dos
   llamadas de dibujo.
3. **La precisión tampoco es el límite.** A 374 km del origen un `float32`
   tiene pasos de 3 cm. Los mundos vecinos van en su grupo con sus vértices
   en coordenadas propias, three.js compone la matriz de vista en doble
   precisión, y el modelo de vuelo va en `number`, que es doble. Hasta unos
   mil kilómetros (6 cm) no hace falta **origen flotante**, y no se hace.
4. **Todo el país cabe dentro de la vara.** Con cinco vecinos y 748 km,
   Asunción arranca en la mitad que Gran Canaria, con menos de la mitad de
   mallas y 170 MB menos de navegador; solo las texturas quedan un 4 % por
   encima.

## Decisión

1. **El mundo se ensancha lo que pidan las rutas de verdad**, con las mismas
   muestras de relieve lejano: Asunción 748 km, Mariscal Estigarribia 740,
   Ciudad del Este 660, Pedro Juan Caballero 648, Concepción 420.
2. **Se montan como mucho cuatro vecinos a la vez** —los de Gran Canaria—.
   Hasta cuatro, todos, como siempre. Por encima, el destino elegido, su
   alternativo —el mismo que calcula el hangar, que es el que lleva el
   combustible cargado— y los más cercanos a la salida. Ver
   `world/vecinos-del-vuelo.ts`. Con eso el vuelo más gordo de Asunción son
   unos 240 MB de texturas: por debajo de Gran Canaria.
3. **Las rutas son las que el país vuela o ha volado**, y ninguna más:

   | ruta | quién | km |
   |---|---|---:|
   | Asunción ↔ Ciudad del Este | Paranair (CRJ-200) y Sol del Paraguay | 270 |
   | Asunción ↔ Encarnación | Sol del Paraguay | 277 |
   | Asunción ↔ Pedro Juan Caballero | Sol del Paraguay | 336 |
   | Ciudad del Este ↔ Pedro Juan Caballero | Sol del Paraguay | 329 |
   | Asunción ↔ Concepción | Transporte Aéreo Militar (CASA 212) | 200 |
   | Asunción ↔ Mariscal Estigarribia | anunciada en 2024 por el gobernador de Boquerón | 475 |

   Más las que ya había con la granja y entre Encarnación y Ciudad del Este.
   Fuentes: InfoNegocios, «¿Cuáles son los vuelos nacionales de pasajeros en
   Paraguay?» (noviembre de 2019); la ficha de Sol del Paraguay; Agencia IP,
   23 de abril de 2024.

   Y desde el 28 de septiembre de 2026, dos que no son de línea —los dos
   campos no la tienen— pero sí se vuelan:

   | ruta | quién | km |
   |---|---|---:|
   | Asunción ↔ Pilar | vuelos a requerimiento: un bimotor de negocios hizo Posadas–Pilar–Asunción | 199 |
   | Asunción ↔ Ayolas | los aviones de Yacyretá y las autoridades nacionales | 247 |

   Fuentes: ABC Color, «Aeropuerto de Pilar ya opera vuelos internacionales a
   requerimiento», 17 de marzo de 2026; Entidad Binacional Yacyretá,
   Resolución 525 del 29 de abril de 2024, protocolo de uso del aeródromo
   Juan de Ayolas; AIP Paraguay, AD 3.
4. **Concepción entra como campo nuevo**, con los mismos guiones que los
   demás. Ayolas (SGAY) y Pilar (SGPI) quedan extraídos del aeródromo y nada
   más: ver el plan.

## Lo que no se hace, y por qué

- **Origen flotante.** No hace falta hasta el millar de kilómetros (punto 3).
- **Montar todos los vecinos.** Cabría —cinco vecinos quedan dentro de la
  vara—, pero es pagar treinta megas de tarjeta por cada campo al que ese
  vuelo no va. El tope cuesta poco y se quita solo con el paso 2.
- **Centrar el mundo en el punto medio de la ruta.** Partiría el lado por dos,
  pero exige un relieve lejano y una foto del horizonte por ruta y no por
  campo: quince pares de ficheros en vez de siete, para ahorrar resolución que
  el paso 3 da más barata.

## El plan, por pasos

1. **Hecho aquí**: el ancho, el tope de vecinos, las rutas de la tabla,
   Concepción, y el país dibujado en el hangar con las rutas de cada avión.
2. **Vecinos por tramos.** Bajar al arrancar los bytes de todos los campos de
   la ruta —son dos megas cada uno y la red se sigue pidiendo solo al
   principio, como quería el ADR 0007— pero **subir a la tarjeta** solo los
   que estén a menos de unos 120 km, y soltar los que queden a más de 180.
   Quita el tope. Revisa del ADR 0007 la frase «el mundo de un vuelo se decide
   antes de arrancar y no cambia»: el dato no cambia; cambia lo que está en la
   tarjeta. Antes de hacerlo hay que medir el tirón de montar un vecino en
   pleno vuelo con la CPU de la tablet, y trocearlo si se ve.
3. **Más muestras de relieve lejano donde el relieve tiene forma.** A 748 km
   la muestra mide 1,9 km, y la sierra de Amambay o la cordillera de los Altos
   lo notan; el Chaco no. Volver a 1,2 km pide unas 625 muestras por lado y
   2,6 veces los triángulos del anillo: se mide antes, contra la vara.
4. **Los campos que faltan**: Ayolas (asfalto de 1.850 m, pero OpenStreetMap
   no le mapea plataforma), Pilar (1.500 m de hormigón, sin cotas de umbral en
   OurAirports), y el norte del transporte militar —Vallemí, Fuerte Olimpo,
   Bahía Negra—, que es la ruta que sigue a Concepción.

   **Ayolas y Pilar, hechos el 28 de septiembre de 2026**, con el AIP de la
   DINAC para lo que faltaba. De Ayolas, la plataforma: el AD 3 le da 90 × 70
   m y el lazo de calles de OpenStreetMap encierra 70 × 50, que con media
   calle por fuera son los 90 × 70. De Pilar, los umbrales: el AD 2.8 publica
   una pista de **1.200** m entre dos umbrales con su cota —54,41 y 57,77 m—,
   y los 1.500 m de hormigón que dibuja OpenStreetMap siguen al sur del umbral
   02 sin ser pista. Y un dato del AIP que no se usa: la cota de Ayolas del
   AD 3, 68 m, que Copernicus y SRTM ponen siete metros más arriba en la
   pista misma, mientras las mismas dos fuentes casan al metro con las cotas
   del AIP en Pilar y Encarnación. Va la medida. Ayolas es además el primer
   campo público sin nadie en la radio: ver `Aerodrome.sinTorre`.

   Mundos de 500 km (Ayolas, 25 veces) y 400 km (Pilar, 20), dentro de lo
   medido aquí; y Asunción ya no se ensancha, porque los dos caen dentro de
   sus 748 km.

## Enmienda H321 (21-12-2026): Coronel Oviedo y Villarrica

Los dos campos de «La yerba al mercado» (#29), la misión que va de uno a otro
con la cordillera del Ybytyruzú de pared a la izquierda. Ninguno de los dos
estaba en el juego, y los dos entran con la receta de Ayolas y Pilar: el
extractor de siempre, lo que falta del AIP de la DINAC (el paquete de la AMDT
AIRAC 02/2026, leído el 21 de diciembre) y del relieve medido, y lo puesto a
mano marcado «manual» con su fuente.

### De dónde sale cada dato

| | Coronel Oviedo (SGOV) | Villarrica (SGVR) |
|---|---|---|
| ficha | OurAirports `PY-0002`, con SGOV en `icao_code` | ninguna: ni OurAirports ni el AD 2 o el AD 3 |
| indicador | el de OurAirports y el AIP | el del GEN 2.4 del AIP, «Villarrica SGVR» |
| perímetro y pista | OpenStreetMap, way 163424971 y 671699030 | OpenStreetMap, way 260087554 y 167429786 |
| pista | 03/21, asfalto, 30 m de ancho (AD 3) y 1.600 de largo (medido) | 17/35 por su rumbo, tierra, 969 m |
| umbrales | las puntas del eje de OSM | las puntas del eje de OSM |
| cota | Copernicus: 152 m en el 03 y 142 en el 21 | Copernicus: 133 m en el 17 y 140 en el 35 |
| radio | sin dependencia ATS; «FX 122.6 MHZ» | nada publicado |
| a mano | dos puestos en la plataforma | plataforma, dos puestos, calle y espera |

Lo que costó en el extractor, y queda en él para la próxima vez:

- **OurAirports guarda a Coronel Oviedo como `PY-0002`.** El extractor
  buscaba el campo solo por `ident` y no lo encontraba; ahora busca también
  por `icao_code` y `gps_code`. Y sin fila de pista en OurAirports los
  umbrales salían `null`: ahora son las puntas del eje de OpenStreetMap, sin
  cota hasta casarla.
- **Villarrica no está en OurAirports**, y su perímetro de OpenStreetMap no
  lleva `icao`. Va en `FICHAS_A_MANO`: el perímetro se pide por su
  identificador y el origen es su centro. El indicativo no se inventa: es el
  indicador de lugar del GEN 2.4.
- **La pista de Villarrica no trae `ref`.** El número se saca de su rumbo como
  se pinta uno de verdad: 152,8° verdaderos con los 15,6° W del modelo
  magnético mundial (WMM2025) dan 168°, la 17. Con cualquier declinación
  entre doce y veintidós grados sale el mismo. Y el escenario lleva esa
  declinación, dieciséis, para que el HDG y el número digan lo mismo.
- **El ancho de Coronel Oviedo**, que no trae ni OSM ni OurAirports, sale del
  AD 3 («1500X30»), en una tabla nueva, `ANCHOS`.
- **Y el largo, el medido, no el del AD 3.** OpenStreetMap dibuja 1.601 m
  entre las dos puntas y el AIP publica 1.500 sin las coordenadas de los
  umbrales. La foto de Sentinel-2 lo decide: a lo largo del eje, a 8,6 m por
  píxel, las marcas blancas de umbral están en las dos puntas de OSM, y los
  pares de la zona de toma, a unos 150 y 300 m de cada una, que es lo que
  lleva una pista de 1.600 m. Ninguna marca cae a cien metros de una punta.
  Así que manda lo medido, como la cota de Ayolas, y `umbrales-publicados.ts`
  lleva 1.600 de TORA y LDA con su porqué. Para la flota no cambia nada: con
  1.500 caben los mismos tres aviones.
- **Las cotas, del relieve.** Ninguna fuente publica las de los umbrales. La
  de Coronel Oviedo cae diez metros en la pista; OurAirports da 148 m de
  campo, que casa con la mediana bajo el eje (147), y el AD 3 dice «**141» en
  la columna de pies, que en pies serían 43 m y solo casa en metros y con la
  punta baja. El campo va a la cota del punto más alto de la pista, que es
  la definición de la OACI. Van en `COTAS_MEDIDAS`, con su porqué.

### Lo que no tiene fuente

- **El ancho de Villarrica.** Ni OpenStreetMap ni ninguna otra fuente lo da,
  y la foto de Sentinel-2, a diez metros por píxel, no lo resuelve. Van 18 m,
  el mínimo del Anexo 14 para la pista más pequeña, como la de la granja.
- **La plataforma de Villarrica.** OpenStreetMap no mapea nada dentro del
  perímetro más que la pista. El perímetro tiene un saliente al este de la
  mitad de la pista, y ahí llega el «Acceso al Aeropuerto» (way 258567929):
  ahí van una explanada de tierra de 60 × 43 m, dos puestos, la calle hasta el
  eje y la espera a 30 m de él (Anexo 14, tabla 3-2, pista visual de clave 1
  o 2). Es el sitio donde se aparca en un campo así; el dibujo, no.
- **Los puestos de Coronel Oviedo.** OpenStreetMap le da plataforma y no
  puestos; van dos, a lo largo del eje de la plataforma, como en Concepción.
- **Qué es la frecuencia de Coronel Oviedo.** El AD 3 dice «FX 122.6 MHZ» y
  nada más. Donde hay AFIS lo escribe —«Servicio AFIS FX 122.5 MHz»—, así que
  no lo es, y el campo va sin torre, como Ayolas. La frecuencia sale tal cual
  en la ficha de la carta.

### El mundo

Los dos con el mapa fino de veinte kilómetros; el lejano, trece veces en
Coronel Oviedo y doce en Villarrica, 260 y 240 km: de Coronel Oviedo a
Asunción hay 116 km con el eje de 112, y de Villarrica 121 con el de 108, y
con una vez menos ninguno de los dos llega con sitio para la aproximación. Es menos de lo medido arriba en todo —poco más de la mitad
de ancho que el mundo de Asunción de antes, y dos vecinos—, así que no se vuelve a medir. Y
la cordillera, que queda fuera de los dos mapas finos y que el horizonte, a
677 m por muestra, deja en una loma, va en **un parche de relieve fino**
(ADR 0022): 22 × 30 km a 30 m, de 130 a 829 m —el Tres Kandú, 842 en la
ficha de Wikipedia, sale a poco más de un kilómetro de su nodo de OSM—. Pesa 1,4 MB, lo
que el del Ypacaraí y medio más, y se dibuja en cualquier mundo que lo cubra,
cada vez más basto con la distancia (`LEJANIA`).

Sin lámina en el mapa fino: no hay río. Por debajo de cualquier cota salen
charcos sueltos en los bañados de los arroyos del borde, nunca una cinta. La
del mundo es la del río Paraguay, a los 56 m de Asunción, en el borde oeste
del horizonte; con cien, que dejaba el mapa fino igual de seco, se inundaba
un tercio del horizonte.

### Los aviones y las rutas

Por la regla de `cabe.ts` y sin tocar ninguna ficha: a Coronel Oviedo, la
avioneta, el biplano y el bimotor; el bimotor de ala alta, el turbohélice
regional y el reactor no, por los bomberos —el AD 3 no
le da servicio—, y los dos de fuselaje ancho, por la pista. A Villarrica, la
avioneta y el biplano: el bimotor pide 1.070 m en tierra y hay 969, y el de
ala alta, que es de pistas de tierra, tampoco va, por los bomberos, como no
va a Ayolas ni a Pilar.

Y una pista de tierra sin etiquetar —`surface=unpaved`, como la de
Villarrica— contaba como dura en esa regla: `esDura` no conocía `unpaved` ni
`compacted`, que `materialDe` sí. Ahora las dos preguntan lo mismo, y
`campoDe` pregunta a `esDura` en vez de llevar su propia lista.

Y lo mismo se veía: la pista de tierra salía del gris del asfalto, con su
número y sus barras de umbral pintados encima, y desde la final a tres
kilómetros no se distinguía del campo. Ahora la pista blanda que no es de
hierba es de tierra colorada, sus calles y su plataforma de tierra pisada, y
lleva balizas en los bordes en vez de pintura, como la de hierba: el Anexo 14
las pide en una pista sin pavimentar que no se distingue del terreno de
alrededor.

Las rutas, ninguna de línea, porque en ninguno de los dos campos la hay: la de
la misión, Coronel Oviedo–Villarrica, 25 km casi al sur; y las dos con
Asunción, que es adonde va la aviación general del centro del país. Las tres,
con avioneta.

### Lo comprobado

- Sin navegador: `coronel-oviedo-y-villarrica.test.ts`, las pistas, sus
  cotas contra el relieve, los aviones que van y las rutas; y las de todos los
  campos —cota de pista, circuito sobre el terreno, rodaje por el asfalto,
  puestos de salida, distancias publicadas, sellos, voces— con los dos dentro.
- La rejilla del pavimento, horneada y comprobada byte a byte en el navegador.
- Con la tarjeta de verdad (ANGLE sobre la Iris Xe): los dos campos desde la
  final a tres kilómetros y desde el tramo base, con `scripts/ver-coronel-oviedo-y-villarrica.mjs`.
  La pista de Villarrica, de frente a tres kilómetros, apenas se ve: son
  dieciocho metros de tierra vistos de punta. Desde el tramo base se lee la
  raya colorada con sus balizas.
- Y el vuelo entero del banco de Coronel Oviedo a Villarrica con la avioneta
  (`verificar-vuelo-entero.mjs coronel-oviedo guyrami 3 jaz-20 villarrica`,
  con la GPU), dos veces: 78 de 78 las dos. Las dos veces la primera final
  quedaba larga para 969 m y el piloto del banco se fue al aire; a la segunda
  tocó a 235 y 247 m del umbral, en la zona de toma, a 0,0 m del eje y a 0,88 y
  0,95 m/s, y rodó y aparcó en el puesto de Villarrica.

### La vuelta recalculada en Coronel Oviedo, por la 03

La única calle sale de la pista en ángulo recto a 911 m del umbral, y la
prueba de rodaje para el avión a 881, a ocho metros por segundo. Frenando
como frena el plan (`FRENADA_PARA_SALIR`) hasta el paso de viraje, hacen
falta unos cuarenta metros, así que esa boca no se toma por delante: el plan
pasa, da media vuelta en la pista y vuelve a ella, que es lo de verdad. La
prueba recalculaba la raya desde cada punto de esa vuelta **con los mismos
ocho metros por segundo**, también al volver de la media vuelta, y a esa
velocidad una media vuelta de seis metros de radio es una ge de lado: no se
puede ir así. Con esa velocidad, volviendo hacia la boca tampoco se tomaba,
y la raya daba otra media vuelta setenta metros más atrás
(`rodar-por-el-asfalto.test.ts`, comprobación d). El juego no lo hacía:
recalcula con la velocidad que lleva el avión.

`PlanDeVuelo.recalcularDesde` admite ahora la velocidad del avión en ese
punto, y la prueba, después de la media vuelta, recalcula a paso de viraje,
que es lo más que se lleva saliendo de ella. Los veintidós campos, en verde.

Y las teselas de las tres rutas nuevas, en `RUTAS_DE_PARAGUAY` y bajadas con
`ortofoto-a-teselas.mjs --fuente s2`: 1.316 que faltaban (41 a z12, 313 a z13
y 962 a z14, 13 MB), sin un fallo.

## Enmienda H324 (22-12-2026): Bahía Negra

El último campo del norte (#14, #29), el final de la línea del transporte
aéreo militar —Asunción, Concepción, Vallemí, Fuerte Olimpo, Bahía Negra— y
el destino que el issue ponía a «El Chaco a estima». Entra con la receta de
Coronel Oviedo y Villarrica: el extractor de siempre, lo que falta del AIP de
la DINAC (el paquete de la AMDT AIRAC 02/2026, leído el 21 de diciembre) y del
relieve medido, y lo puesto a mano marcado «manual» con su fuente. Vallemí y
Fuerte Olimpo siguen en «próximamente».

### De dónde sale cada dato

| | Bahía Negra (SGBN) |
|---|---|
| ficha | OurAirports `41566`, «Bahía Negra Airport», 277 ft, sin fila de pista |
| perímetro y pista | OpenStreetMap, way 575361774 (`icao=SGBN`) y 166121950 (`surface=unpaved`, sin `ref`) |
| pista | 02/20, 45 m de ancho y suelo compactado cubierto de césped (AD 3); 960 m de largo (OSM) |
| umbrales | las puntas del eje de OSM |
| cota | Copernicus: 82 m en el 02 y 81 en el 20 |
| radio | nada publicado: ni dependencia ATS ni frecuencia; la supervisa la base naval |
| a mano | plataforma, dos puestos, calle y espera |

Lo que se decidió, y queda en el extractor para la próxima vez:

- **El número, el publicado.** OpenStreetMap no le pone `ref` a la pista y
  OurAirports no tiene su fila. Por el rumbo, como Villarrica, saldría la 21:
  192° verdaderos con los 16,8° W del WMM2025 en diciembre de 2026. Pero el
  AD 3 la publica como 02/20, y un número publicado no se rehace: es el de
  cuando el norte magnético estaba más al este, como el 03 de Coronel Oviedo.
  Va en una tabla nueva del extractor, `PISTAS_DEL_AIP`, con el ancho y el
  firme, y el escenario lleva ocho grados de declinación, los que hacen que
  el HDG en final y el número digan lo mismo.
- **El firme, el del AIP**: «suelo compactado (cubierto de césped)». El
  `unpaved` de OpenStreetMap no dice de qué, y desde el aire lo que se ve es
  el pasto: la pista va como la de la granja, de hierba con balizas.
- **El largo, el dibujado.** El AD 3 dice «1000X45» y OpenStreetMap dibuja
  960 m entre las dos puntas, sin coordenadas de umbral en el AIP para saber
  dónde sobran los cuarenta. Se dibuja y se despacha lo medido, que es lo más
  corto: `umbrales-publicados.ts` lleva 960 de TORA y LDA. Para la flota no
  cambia nada: con mil caben los mismos dos aviones.
- **La cota, la del relieve.** La pista es llana —de 81,2 a 82,1 m en todo el
  eje—. OurAirports da 277 ft (84 m) y el AD 3 «*45 FT», que no casa con el
  suelo ni en pies (14 m) ni en metros, con el río a 79. El campo va a la del
  punto más alto, 82 m, en `COTAS_MEDIDAS`.

### Lo que no tiene fuente

- **La plataforma, los puestos, la calle y la espera.** OpenStreetMap no
  mapea nada dentro del perímetro más que la pista. El perímetro tiene un
  saliente al este de la punta norte, y ahí llegan dos calles del pueblo, la
  Silvio Pettirossi (way 166123371) y la Capitán de Fragata Remigio Cabral
  (way 166123362). Ahí van una explanada de tierra de 60 × 19 m, de 33 a 52 m
  del eje; la calle, de su punta sur al eje, a 28 m de la punta de la pista;
  los dos puestos en su mitad norte; y la espera a 30 m del eje (Anexo 14,
  tabla 3-2, pista visual de clave 1 o 2). Es el sitio donde se aparca en un
  campo así; el dibujo, no. Por la 02 se remonta la pista entera para
  despegar, y aterrizando por la 20 se da la vuelta en la pista: los dos
  casos, listados en `rodar-por-el-asfalto.test.ts`. Los puestos van lejos
  de la calle por el coche del sígame: ver lo comprobado.
- **Dónde acaba la pista de verdad**, si en los 960 de OpenStreetMap o en los
  mil del AIP. Ver arriba.

### El mundo

El mapa fino de veinte kilómetros va de 76 a 95 m: es el Pantanal, lo más
llano del juego. **La lámina, a 79 m**, medida como la de Concepción: por
debajo de 79 sale una cinta continua de norte a sur, el río Paraguay, a 340 m
al este de la pista; con 78 se corta en siete charcos, y con 81 se inunda una
octava parte del mapa. La pista queda a dos metros del agua, así que se
declara la orilla, `orilla: 2`, con su motivo: la cota es la medida, no un
dato malo que se tapa.

El lejano, treinta y siete veces, 740 km: de Bahía Negra a Concepción hay
365 km con el eje de 357, casi todo norte-sur, y a Mariscal Estigarribia 326
con el de 256. Concepción pasa de veintiuna a treinta y siete veces por lo
mismo, con su relieve lejano y su foto del horizonte rehechos a esa medida, y
Mariscal Estigarribia, que ya medía 740, llega a Bahía Negra con el eje de 253
sin cambiar nada. Los dos mundos quedan en lo medido arriba: 748 km.

Las tres fotos de Sentinel-2, con la exposición casada (el horizonte, 0,884 ·
la de en medio, 1,000), y la de horizonte de Concepción, 0,943. La ciudad, la
de OpenStreetMap. Y el río Paraguay de lo que se señala por la ventanilla
llega ya hasta Bahía Negra, con los puntos de Natural Earth del mismo río que
dibuja el plano; y lo destacado se pone en el mundo si **algún** punto suyo
cae a menos de cuatrocientos kilómetros, no solo el primero: el del río estaba
en Asunción, a 561 km de Bahía Negra, y el río pasa a trescientos metros de
su pista.

**La boca del río Negro**, la de las tres fronteras, sale de los tres datos.
En la foto de Sentinel-2, a 7,8 km al norte de la pista, el agua negra del río
Negro entra en la parda del Paraguay; la lámina de 79 m lo dibuja como una
cinta de una o dos muestras que baja del borde norte del mapa fino y se junta
con el río; y OpenStreetMap trae el hito tripartito, «Hito XI Confluencia de
los Ríos Negro u Otuquis y Paraguay» (node 5207201457, una pirámide de
hormigón de 1994), y el punto triple de las fronteras (node 313788446). Entra
en lo que se señala por la ventanilla, `rio-negro`, en el hito, con su frase
para la comandante y para la instructora: sin grabar, como las del campo.

### Los aviones y las rutas

Por la regla de `cabe.ts` y sin tocar ninguna ficha: la avioneta (pide 670 m
en hierba) y el biplano (605). El bimotor pide 1.070 y el turbohélice regional
1.421, más de lo que hay; el de ala alta, que es de pistas de tierra, no va por
los bomberos —el AD 3 no le da servicio—, como no va a Villarrica ni a Ayolas;
y los reactores y los de fuselaje ancho, por la pista. Una pista de tierra de
menos de un kilómetro no es para el reactor.

Las rutas: **Bahía Negra–Concepción**, en los dos sentidos, que es la línea
militar río abajo; y **Mariscal Estigarribia–Bahía Negra**, cruzando el Chaco,
para que la tanda siguiente lleve «El Chaco a estima» adonde la ponía el
issue. Las dos en el plan de teselas de Paraguay, y las teselas bajadas.

### Lo comprobado

- Sin navegador: `bahia-negra.test.ts` —la pista con su número, su ancho, su
  firme y su largo; las cotas contra el relieve; la orilla; sin torre ni
  bomberos; los aviones que van; las rutas y que caben en los dos mundos; las
  teselas; que ya no es «próximamente»; y el río Paraguay y la boca del río
  Negro en lo que se señala—, y las de todos los campos con él dentro: cota de
  pista, circuito sobre el terreno con el relieve lejano, terreno, rodaje por
  el asfalto, salidas a un puesto, puesto de salida, radio, radioayudas,
  sellos, voces, vecinos y lo destacado.
- La rejilla del pavimento, horneada y comprobada byte a byte en el
  navegador, la de Bahía Negra y las de Concepción y Mariscal Estigarribia.
- Con la tarjeta de verdad (ANGLE sobre la Iris Xe), desde la final a tres
  kilómetros y desde el tramo base, por las dos cabeceras, con
  `scripts/ver-bahia-negra.mjs`. El río se lee siempre, con el pueblo en la
  orilla. La pista de pasto, de frente desde el sur, apenas se distingue del
  campo; desde el norte, con el pueblo detrás, se lee la franja clara; y desde
  el tramo base, la fila de balizas. Desde el tramo base de la 20, que cae
  encima del río, la orilla de la lámina sale en escalones donde corta el
  relieve de cincuenta metros por muestra.
- Y el vuelo entero del banco de Concepción a Bahía Negra con la avioneta
  (`verificar-vuelo-entero.mjs concepcion guyrami 3 jaz-20 bahia-negra`, con
  la GPU), tres veces. El banco salta el crucero a la final de allí; las tres
  veces la primera final quedó larga para 960 m y se fue al aire, y a la
  segunda tocó por la 02 a 225, 222 y 224 m del umbral, en la zona de toma
  (de 96 a 295 m), a 0,0 m del eje y a 1,12, 1,12 y 1,17 m/s, con la final
  estabilizada a mil pies; rodó hasta la punta norte, salió por la calle y
  aparcó en su puesto. El campo queda en el cuaderno y el panel del final
  ofrece seguir a Mariscal Estigarribia.

  Las dos primeras, 77 de 79, y las dos que fallaban, del coche del sígame:
  el avión le pasaba a tres metros al dejar la pista y en el tramo siguiente
  seguía apartado. Era la plataforma de la primera versión, con la calle a
  ocho metros de la punta y los puestos a siete y a veintitrés metros de la
  calle: el coche va treinta metros por delante del avión y se para treinta
  antes del puesto (`ADELANTO` y `NO_LLEGA` en `sigueme.ts`), y con 27 a 43 m
  de ruta entre la pista y el puesto se quedaba esperando en la boca de la
  calle, en la raya. Con la calle en la punta sur de la explanada y los
  puestos en la norte hay de 58 a 72 m de ruta, y la tercera, 79 de 79: el
  coche guía, no se le pasa a menos de dieciséis metros y vuelve a guiar en
  el tramo siguiente. La rejilla del pavimento, horneada otra vez y
  comprobada.

## Enmienda H326 (22-12-2026): Vallemí y Fuerte Olimpo

Los dos campos que quedaban entre Concepción y Bahía Negra, y con ellos la
línea del transporte aéreo militar entera —Asunción, Concepción, Vallemí,
Fuerte Olimpo, Bahía Negra— y el plan de este ADR acabado: ya no queda nada
en «próximamente». Entran con la receta de Bahía Negra: el extractor de
siempre, lo que falta del AIP de la DINAC (el mismo paquete de la AMDT AIRAC
02/2026) y del relieve medido, y lo puesto a mano marcado «manual» con su
fuente.

### De dónde sale cada dato

| | Vallemí (SGVM) | Fuerte Olimpo (SGOL) |
|---|---|---|
| ficha | OurAirports `41567` (VMI, con SGVM en `gps_code`), con fila de pista y sus dos puntas | OurAirports `41565`, con fila de pista y sin puntas |
| AD 3 | AD 3.1-4, 07 APR 2026: «1200X20», «RIGIDO (HORMIGONADO)», RWY «NS» | AD 3.1-2, 08 AUG 2024: «1200X40», «CESPED», RWY «NS» |
| perímetro y pista | OpenStreetMap, way 168397546 y 574867001 (`concrete`, sin `ref`) | OpenStreetMap, way 549581604 y 286345320 (`concrete`, `ref=05/23`) |
| pista | 17/35 (OurAirports), hormigón, 20 m (AD 3), 1.193 m de punta a punta de OurAirports | 05/23, hormigón, 23,8 m (OurAirports), 972 m (OSM) |
| umbrales | las puntas de OurAirports | las puntas del eje de OSM |
| cota | Copernicus: 81 m en los dos | Copernicus: 81 m en el 05 y 80 en el 23 |
| radio | AFIS, 122.5 MHz, de día (observaciones del AD 3) | nada publicado; la supervisa la Fuerza Aérea |
| a mano | dos puestos en la plataforma de OSM | dos puestos en la plataforma de OSM |

Lo que se decidió, y queda en el extractor para la próxima vez:

- **El número de Vallemí, el de OurAirports.** El AD 3 no lo da —«NS»— y
  OpenStreetMap tampoco. Por el rumbo, 158,8° verdaderos con los 16,4° W del
  WMM2025, sale 175°: en la raya entre la 17 y la 18. OurAirports la tiene
  como 17/35, con las dos puntas, y es lo que casa con cualquier declinación
  de los últimos decenios, cuando el norte magnético estaba más al este, como
  el 20 de Bahía Negra. El escenario lleva once grados, los que hacen que el
  HDG en final y el número digan lo mismo.
- **El ancho de Vallemí, el del AD 3**, 20 m, que manda sobre los 60 ft
  (18,3 m) de OurAirports, como las cotas oficiales mandan sobre las suyas;
  la foto, a nueve metros por píxel, no distingue los dos. En
  `PISTAS_DEL_AIP`, que ahora manda sobre OurAirports también en el ancho.
- **El largo de Vallemí, el de OurAirports.** OpenStreetMap dibuja 1.160 m y
  OurAirports pone las puntas diecisiete metros más allá por cada lado: 1.193
  m, que casa con los 1.200 del AD 3 (Wikipedia en castellano da 1.205). La
  pista va de punta a punta de OurAirports, marcada «manual» para que la
  próxima extracción no la vuelva a acortar, y `umbrales-publicados.ts`
  despacha 1.193.
- **El firme de Fuerte Olimpo, el hormigón**, y no el césped del AD 3.
  OpenStreetMap y OurAirports la dan de hormigón, Wikipedia dice que se
  pavimentó en 2016, y en la foto de Sentinel-2 se lee la franja clara con un
  ensanche de viraje en cada punta, justo entre las dos puntas de
  OpenStreetMap y de unos veinticinco metros de ancho, no de cuarenta. Los
  1.200 × 40 de césped del AD 3 son la pista de antes, y la página es de
  2024: una lista que no se ha puesto al día. Se dibuja y se despacha lo que
  se ve, 972 m.
- **Las cotas, del relieve**, en `COTAS_MEDIDAS`. Las dos pistas son llanas:
  de 80,9 a 81,2 m la de Vallemí y de 80,0 a 81,0 la de Fuerte Olimpo.
  OurAirports da 85 y 82 m de campo; el AD 3, «*44FT» en Vallemí, que no casa
  en ninguna unidad, como el «*45 FT» de Bahía Negra, y «**280» ft (85 m) en
  Fuerte Olimpo.
- **El AFIS de Vallemí, el que dice el AD 3**: «Servicio AFIS FX 122.5 MHz.»
  en sus observaciones. El de Coronel Oviedo no se dio por AFIS porque no lo
  decía; este sí lo dice. Sin indicativo publicado.

### Lo que no tiene fuente

- **Los puestos.** OpenStreetMap da a los dos campos plataforma y calle, y
  ningún puesto: van dos en cada plataforma, marcados «manual». En Vallemí,
  uno en la mitad norte de la plataforma, la ancha, y otro en la sur; en
  Fuerte Olimpo, a un lado y otro del eje que sale de la calle. Las dos
  calles miden más de cien metros, así que el coche del sígame tiene sitio
  delante del avión entre la pista y el puesto.
- **Dónde acaba de verdad el hormigón de Vallemí**, si en los 1.160 m de
  OpenStreetMap o en los 1.193 de OurAirports. Ver arriba.

### El mundo

**Vallemí**: el mapa fino va de 69 a 248 m, el río y los cerros de caliza de
la cementera. **La lámina, a 71 m**, medida como la de Concepción: por debajo
de 71 sale una cinta continua de norte a sur, el río Paraguay, a 1,3 km al
oeste de la pista; con 70 se corta en cinco charcos, y con 75 entran los
bañados. La pista queda diez metros por encima: `orilla: 8`, como Concepción.

**Fuerte Olimpo**: de 72 a 217 m, el río, el bañado del Chaco y los cerros
Tres Hermanos. **La lámina, a 73 m**: la cinta del río, a 1,2 km al este de
la pista, que es donde está el pueblo; con 72 no sale nada. La pista queda a
siete metros: `orilla: 6`. Las cuatro láminas del norte bajan como baja el
río: Bahía Negra 79, Fuerte Olimpo 73, Vallemí 71, Concepción 67.

El relieve de repuesto de los dos, de 200 m, con el agua en la misma
proporción que Concepción y Bahía Negra (`vegetation.test.ts`, la lección de
`90b6b04a`).

El lejano: Vallemí, dieciséis veces, 320 km —Concepción está a 152 km con el
eje de 143, norte-sur—; Fuerte Olimpo, catorce, 280 km —Vallemí, a 124 con el
eje de 124—. Con una vez menos, ninguno de los dos llega con sitio para la
aproximación. Concepción y Bahía Negra, de 740 km, ya llegan. Todo dentro de
lo medido arriba.

Las tres fotos de Sentinel-2 de cada uno, con la exposición casada (el
horizonte de Fuerte Olimpo, 0,952; lo demás, 1). Las ciudades, las de
OpenStreetMap. Y lo que se señala por la ventanilla, de OpenStreetMap: **el
fuerte**, el way 1084281477 (`historic=castle`, «Fuerte Olimpo»), a kilómetro
y medio al nordeste de la pista, con los cerros Tres Hermanos detrás (node
2128671698, 221 m); y **la cementera**, la Industria Nacional del Cemento (way
168398255 y relation 18890080), a un par de kilómetros al sudoeste de la de
Vallemí. El río Paraguay ya se señalaba hasta Bahía Negra.

### Los aviones y las rutas

Por la regla de `cabe.ts` y sin tocar ninguna ficha: a los dos, la avioneta,
el biplano y el bimotor (pide 949 m, y Fuerte Olimpo tiene 972). El de ala
alta no, por los bomberos —el AD 3 no les da servicio—; el turbohélice
regional pide 1.203 m, y a Vallemí le faltan diez; y los reactores, por la
pista.

Las rutas: la línea del norte, **tramo a tramo y en los dos sentidos**,
Concepción ↔ Vallemí ↔ Fuerte Olimpo ↔ Bahía Negra, que es como la vuela el
transporte militar. Las tres, en avioneta; el tramo de Bahía Negra, no en
bimotor, que allí no cabe. No se añaden los saltos de un campo al de más allá
—Concepción–Fuerte Olimpo, Vallemí–Bahía Negra—: pasarían por encima de un
campo de la línea, y Concepción–Bahía Negra ya está. Las tres, en el plan de
teselas de Paraguay, y bajadas: 1.672 teselas (58 a z12, 395 a z13 y 1.219 a
z14, 12 MB), sin un fallo.

### Lo comprobado

- Sin navegador: `vallemi-y-fuerte-olimpo.test.ts` —las pistas con su
  número, ancho, firme y largo; las cotas contra el relieve; la orilla y las
  cuatro láminas en orden; el AFIS de Vallemí y nadie en Fuerte Olimpo; sin
  bomberos; los aviones; las rutas y que caben, con el ancho justo; las
  teselas; «próximamente» vacío; y el fuerte y la cementera en lo que se
  señala—, y las de todos los campos con ellos dentro. Hasta que se graben
  sus frases, `destino-dicho.test.ts` y `guion-grabado.test.ts` piden la
  toma de cada una, como pasó con Bahía Negra.
- Y una de «El Chaco a estima» (ADR 0037, H325) que decía que Mariscal
  Estigarribia es el campo del juego más cercano a Bahía Negra: ya no lo es,
  Fuerte Olimpo está a 95 km. El alternativo de la misión no cambia, porque
  se elige entre los campos que se montan en ese vuelo, y Fuerte Olimpo no
  es destino de Estigarribia; la prueba dice ahora eso. Planear Fuerte
  Olimpo de alternativo, que es lo que haría quien vuela de verdad, cambia
  el combustible del plan y los aviones que se ofrecen a la misión: es de la
  misión, no de este campo, y no se toca aquí.
- La rejilla del pavimento, horneada y comprobada byte a byte en el
  navegador, la de los dos y las de Concepción y Bahía Negra, que cambian de
  destinos.
- Con la tarjeta de verdad (ANGLE sobre la Iris Xe), desde la final a tres
  kilómetros y desde el tramo base, por las dos cabeceras de cada uno, con
  `scripts/ver-vallemi-y-fuerte-olimpo.mjs`. En Vallemí, la franja gris del
  hormigón junto al pueblo, el río al oeste y, al sur, las canteras claras
  de la cementera; la final de la 17 cruza la curva del río, y el suelo bajo
  el punto de los tres kilómetros es el agua. En Fuerte Olimpo, los cerros
  Tres Hermanos junto al pueblo y el río detrás; la final de la 23 llega por
  encima del río con los cerros delante a la izquierda. Las dos pistas se
  leen mejor desde el tramo base que de frente: son veinte y veinticuatro
  metros de hormigón vistos de punta. La orilla de la lámina sale en
  escalones donde corta el relieve de cincuenta metros por muestra, como en
  Bahía Negra.
- Y dos vuelos enteros del banco en avioneta, con la GPU:
  `verificar-vuelo-entero.mjs concepcion guyrami 3 jaz-20 vallemi`, **82 de
  82**: la primera final quedó larga y se fue al aire, y a la segunda tocó
  por la 35 a 247 m del umbral, en la zona de toma (de 119 a 295 m), a 0,0 m
  del eje y a 1,11 m/s, con la final estabilizada a mil pies; el AFIS le dio
  la pista libre en final, sin permisos ni lámpara, y rodó y aparcó en su
  puesto, con el coche del sígame guiando y a dieciséis metros como mucho.
  Y `verificar-vuelo-entero.mjs fuerte-olimpo guyrami 3 jaz-20 bahia-negra`,
  **78 de 78**: salió de Fuerte Olimpo remontando la pista, y en Bahía Negra
  tocó a la primera a 222 m del umbral, en la zona de toma (de 96 a 295 m),
  a 0,0 m del eje y a 1,16 m/s, y aparcó en su puesto. Los dos campos quedan
  en el cuaderno y el panel del final ofrece la vuelta.

## Enmienda H329 (22-12-2026): el coche del sígame, sin sitio para ir delante

El vuelo entero de Vallemí a Fuerte Olimpo daba 78 de 79: al volver a
arrancar en Fuerte Olimpo, el coche del sígame estaba apartado. No era el de
la llegada, que el tramo nuevo reinicia (`empezarOtroTramo` en `game.ts`):
era el del tramo nuevo, que se apartaba él solo. Va treinta metros por
delante del avión y se para treinta antes del final de la raya (`ADELANTO` y
`NO_LLEGA` en `sigueme.ts`), y de los dos puestos de Fuerte Olimpo a su doble
raya hay 54 m: salía con el final de la raya ya encima y a los 2,2 s estaba a
un lado, sin haber guiado un metro. Lo que dice H326, que las calles miden
más de cien metros, vale para la llegada; a la salida, la doble raya deducida
está a noventa metros del eje, a catorce de la plataforma.

Era la segunda mitad de lo de Bahía Negra en H324, y no era cosa de la
plataforma de un campo. Medido con el plan de cada campo y la avioneta,
desde cada puesto y por cada cabecera: de 1.526 salidas, quince tienen menos
de sesenta metros de raya, y en las quince el coche acababa apartado.
Fuerte Olimpo desde sus dos puestos; Bahía Negra desde el 2 (49 m), Vallemí
desde el 1 (53), Ayolas desde el 1 (53 y 55) y El Hierro desde tres (de 47 a
60). Bahía Negra pasaba el banco porque la plataforma de H324 dejó su puesto
de salida a 63 m; quien aparcara en el 2 lo habría visto igual.

Se arregla en el coche, para todos los campos: con el avión saliendo de su
puesto, si el coche no tiene sitio para ir delante, no sale, como no sale la
bici de ida; nadie envía un sígame a cruzar cincuenta metros de una
plataforma que se ve entera desde el puesto. Las quince salidas se quedan sin
coche; 1.501 lo sacan como antes, y las diez que faltan ya no lo sacaban:
ocho de 28 m en Pilar y Villarrica, que no llegan ni a los treinta del
adelanto, y dos de un puesto de Barajas sin ruta.

**Solo de ida.** Con la regla también a la vuelta, en Bahía Negra el coche
dejó de salir a recibir al avión al dejar la pista («no llegó a salir», donde
antes se apartaba a veintitrés metros de él), porque de la calle al puesto
tampoco hay sesenta metros. A la vuelta llega con el puesto ya cerca y se
aparta a la vista, que es lo que hace uno de verdad al dejarte en tu sitio;
lo que no tenía sentido era plantarse delante de un avión parado e irse
antes de que arrancara. Uno que ya estaba fuera se aparta al final de su
raya, como antes.

La plataforma de Bahía Negra de H324 se queda como está: arregló también el
avión que pasaba a tres metros del coche al dejar la pista, que es la
llegada y otra cosa. Y el banco distingue ahora un coche que falta de uno
sin sitio: lo segundo es «no se midió», con los metros de raya que hay, y lo
primero, rojo.

Comprobado sin navegador con `sigueme.test.ts` —la salida sin sitio no
saca el coche ni lo cuenta apartado, la vuelta sí lo saca, uno que ya estaba
fuera no se esconde y el tramo siguiente no hereda el de la llegada; sin el
arreglo, dos de ellas caen— y con las pruebas de tráfico, sígame, rodaje y
puestos que recorren todos los escenarios. Con la GPU, el vuelo entero de
Vallemí a Fuerte Olimpo con la avioneta, **78 de 78** con cinco sin medir:
el coche guía en Vallemí, sale a recibir al avión en Fuerte Olimpo y, al
volver a arrancar allí, «no se midió: de aquí a la doble raya hay 53 m». Y
el de Fuerte Olimpo a Bahía Negra, **78 de 78**: en Bahía Negra el coche
sale al dejar la pista como antes —a 25 m como mucho, nunca a menos de 23—
y en el tramo siguiente guía, desde el puesto de 63 m.

## Enmienda H330 (22-12-2026): la espera deducida, a la distancia de su pista

Cuando OpenStreetMap no trae los puntos de espera de un campo, el extractor
los deduce donde cada calle llega a la pista, y los ponía **a noventa metros
del eje, siempre**: la distancia de las dos primeras pistas del juego,
grandes y con ILS. En un campo pequeño está mal, y por eso Ayolas, Pilar,
Villarrica, Coronel Oviedo y Bahía Negra acabaron con la suya puesta a mano.
Vallemí y Fuerte Olimpo se quedaron con la deducida, y en Fuerte Olimpo la
doble raya caía a catorce metros de la plataforma: de los puestos a la raya
había 54 m y el coche del sígame no tenía sitio para ir delante (H329). El
arreglo del coche vale para cualquier campo; la raya corta era un síntoma.

### La regla

La de la OACI, **Anexo 14, volumen I, tabla 3-2**, «distancia mínima del eje
de la pista a un apartadero de espera, punto de espera de la pista o punto
de espera en la vía de vehículos», leída en la novena edición (julio de 2022)
con la enmienda 18 (27 de noviembre de 2025):

| tipo de pista | clave 1 | clave 2 | clave 3 | clave 4 |
|---|---|---|---|---|
| visual | 30 m | 40 m | 55 m | 75 m |
| de aproximación que no es de precisión | 40 m | 40 m | 75 m | 75 m |
| de precisión, categoría I | 60 m | 60 m | 90 m | 90 m |
| de precisión, categorías II y III | — | — | 90 m | 90 m |

Ojo con lo que se venía diciendo: **treinta metros es la clave 1, no «la 1 o
la 2»**. La 2 pide cuarenta, y la 3 visual cincuenta y cinco, no setenta y
cinco.

- **La clave, por el largo de la pista** (tabla 1-1: menos de 800 m, de 800 a
  1.200, de 1.200 a 1.800, y más). Es una aproximación, y así lo dice el
  comentario: la tabla clasifica aviones por su longitud de campo de
  referencia, y la clave de un campo es la del avión más exigente que lo
  usa, que no está en ninguna de las dos fuentes; el largo de la pista sí.
- **El tipo, por lo publicado de cada cabecera**, que ya está transcrito del
  AIP en `sendas-publicadas.ts`: con ILS o luces de aproximación de
  precisión, de precisión; con una senda publicada sin ILS —una RNP con guía
  vertical barométrica, como las de Pedro Juan Caballero—, de no precisión;
  sin nada, visual. Y lo mismo si el umbral del propio `.aero.json` trae
  luces de precisión. Una pista es de precisión aunque lo sea por una sola
  cabecera: la doble raya protege la pista, no una dirección.
- La distancia es **la mínima** de la tabla. Las notas que dejan acercarla
  (espera más baja que el umbral) o piden alejarla (las zonas críticas del
  ILS) no se aplican: la primera es opcional, y la segunda depende de dónde
  estén las antenas, que solo dice el plano de cada campo.
- Lo de antes se queda: si la calle no llega a esa distancia, la raya va
  donde acaba, y las deducidas siguen marcadas `derivado`.

La regla va en `scripts/esperas-deducidas.mjs`, que usa el extractor, y
`scripts/rehacer-esperas.mjs` la aplica a un `.aero.json` ya extraído con
**el mismo código**. Con noventa metros fijos, ese código reproduce las
esperas guardadas de los nueve campos deducidos, letra a letra; Vallemí sale
a 1,7 m, porque la suya se dedujo sobre la pista de OpenStreetMap y el campo
dibuja la de OurAirports (H326). `esperas-deducidas.test.mjs` prueba la tabla
en sus filas y sus claves, la deducción sobre una pista de laboratorio, y que
deducir otra vez cada campo da lo que hay en su fichero.

### Los campos

| campo | pista | tipo | antes | ahora |
|---|---|---|---|---|
| Fuerte Olimpo | 05/23, 972 m, clave 2 | visual | 90 m | **40 m** |
| Vallemí | 17/35, 1.193 m, clave 2 | visual | 92 m | **40 m** |
| Pedro Juan Caballero | 03/21, 1.799 m, clave 3 | no precisión (RNP Z) | 90 m | **75 m** |
| Concepción | 03/21, 1.843 m, clave 4 | visual | 90 m | **75 m** |
| Concepción | la de tierra sin número, 1.271 m, clave 3 | visual | 90 m | **55 m** |
| Asunción | 02/20, ILS a la 20 | precisión | 90 m y donde acaba la calle | igual |
| Guaraní | 05/23, ILS a la 23 | precisión | donde acaba la calle | igual |
| Encarnación | 02/20, ILS a la 20 | precisión | donde acaba la calle | igual |
| Mariscal Estigarribia | 01/19, ILS a la 01 | precisión | donde acaba la calle | igual |
| Cuatro Vientos | 09/27, 1.612 m, clave 3 | ¿visual? | 90 m | **se deja** |

Pedro Juan Caballero da 75 por los dos lados: su eje mide 1.799 m, clave 3,
y es de no precisión; con los 1.800 de su AIP sería clave 4, y también 75.

**Cuatro Vientos se deja a noventa.** Con la regla saldría a 55 m en la
asfaltada y a 40 en la de tierra paralela, como pista visual. Pero tiene NDB
propio (CVT, en su AD 2.19), y sin su lista de cartas no se sabe si es
visual (55) o de no precisión (75): las dos dicen que noventa no es, y
ninguna se puede escoger sin el dato. Y la deducción no está hecha para dos
pistas paralelas con calles cortas entre las dos: con la raya a 55 m, la de
la L-1 cae a menos de cuarenta metros de la de la calle de al lado y se
juntan en una. Una extracción nueva de Cuatro Vientos la pondría a 55 y 40;
eso queda dicho en su prueba.

**Los puestos a mano no se tocan.** Ayolas (1.855 m) está a 75, lo de su
tabla; Coronel Oviedo (1.601 m) a 75, más de los 55 mínimos. Villarrica (969
m) y Bahía Negra (960 m) están a 30, que con la clave por el largo es la 2 y
pide 40, y con la del avión que va de verdad —la avioneta y el biplano, de
clave 1— vale 30. Pilar (1.507 m) está a 29.

**Y la extracción de verdad da lo mismo.** Vallemí y Fuerte Olimpo se
volvieron a extraer con Overpass en una copia aparte, sin tocar el fichero
del repositorio. Fuerte Olimpo dio la misma doble raya que la regla aplicada
al fichero. Vallemí la dio a 1,7 m, a 40 m de la pista de OpenStreetMap y
no de la dibujada: el extractor deducía dentro de `construir`, antes de
juntar la pista puesta a mano. Ahora deduce después, sobre las pistas y las
calles que escribe, y extraída otra vez Vallemí da la misma raya que el
fichero. Lo demás que cambia al extraer es el orden de dos claves y cómo se
escribe un número («-130» por «-130.0»), nada que el juego lea distinto.

### Lo comprobado

- Sin navegador: `esperas-deducidas.test.mjs`, y las pruebas que recorren
  todos los escenarios —tráfico, sígame, rodaje, puestos, plan de tierra,
  pintura y pavimento—, en tres tandas: 19 ficheros y 330 pruebas, 18 y
  448, y 23 y 455. La única que cayó fue
  `puesto-de-salida-de-cada-campo.test.ts`, que guarda al centímetro el
  puesto de salida y la doble raya de cada campo con cada avión y por cada
  cabecera: es la que tiene que caer si cambia la salida a propósito. Se
  rehízo con `OGA_REHACER_SALIDAS=1` y el cambio es el que se quería: de
  sus 528 casos cambian los 88 de los cuatro campos tocados, y en todos la
  doble raya; el puesto, solo en cuatro de Concepción. En Vallemí, Fuerte
  Olimpo y Pedro Juan Caballero, la raya de siempre en su sitio nuevo. En
  Concepción, por la 03, la de la 03/21 a 75 m; y por la 21, todos los
  aviones salen ahora de la de la pista de tierra, a 55 m de ella, antes de
  cruzarla —la calle de la plataforma la cruza antes de llegar a la
  asfaltada—, que es la que ya elegía el plan por la 21 para el JAZ 50, el
  JAZ 60 y el JAZ 90 desde otro puesto: está más cerca del puesto y deja
  casi la misma pista por delante. El plan de salida lleva una sola doble
  raya, la que elige.
- La rejilla del pavimento de los cuatro campos, horneada otra vez y
  comprobada byte a byte en el navegador: sale igual que la que había. La
  rejilla es el asfalto dibujado sobre el relieve aplanado, y la doble raya
  es pintura encima; no tenía por qué cambiar, y no cambia.
- Con la tarjeta de verdad (ANGLE sobre la Iris Xe), la lección de rodaje de
  cada campo con fotos, hasta la doble raya: en Vallemí, 130 m de raya del
  puesto a la espera, y en Fuerte Olimpo, 104 m, donde H329 midió 54. En
  las fotos, la avioneta parada en la doble raya con la pista delante.
- Y los dos vuelos enteros del banco en avioneta, con la GPU.
  `verificar-vuelo-entero.mjs vallemi guyrami 3 jaz-20 fuerte-olimpo`,
  **79 de 79** con cuatro sin medir: el coche del sígame guía al salir de
  Vallemí; la primera final quedó larga y se fue al aire, y a la segunda tocó
  por la 05 de Fuerte Olimpo a 249 m del umbral, en la zona de toma (de 97 a
  295 m), a 0,0 m del eje y a 1,13 m/s; y **al volver a arrancar allí, el
  coche del sígame guía**, «en marcha, delante», donde en H329 se quedaba sin
  salir con 53 m de raya. Y `verificar-vuelo-entero.mjs fuerte-olimpo guyrami
  3 jaz-20 bahia-negra`, **78 de 78** con cinco sin medir: sale de Fuerte
  Olimpo con el coche delante —a 30 m como mucho, nunca a menos de 22—, toca
  a la primera en Bahía Negra a 224 m del umbral, a 0,0 m del eje y a 1,16
  m/s, aparca, y en el tramo siguiente el coche vuelve a guiar.

## Enmienda H332 (22-12-2026): la orilla sin escalones

Desde el aire, a la altura del circuito, el borde de la lámina salía en
escalones: dientes rectos del tamaño de un cuadro del relieve, que no son
ninguna orilla. Se vio en Bahía Negra, Vallemí y Fuerte Olimpo (lo comprobado
de H324 y H326), y por la misma causa estaba en todos los campos con lámina.

### Lo medido

La orilla que se ve es la raya en la que la lámina, un plano a la cota del
río, corta la malla del mapa fino: en cada triángulo, donde la cota repartida
entre sus tres nudos pasa por la del agua. El relieve de Copernicus viene en
**metros enteros** y a **52,1 m por muestra**, y el llano del río es lo más
llano del juego. Las aristas de la malla que cruzan el agua, por la cota de
sus dos nudos sobre la lámina:

| Campo | Aristas de orilla | La más común | Las siguientes |
| --- | --- | --- | --- |
| Bahía Negra | 7.600 | 1 \| 0: 41 % | 1 \| −1: 23 %; 2 \| −1: 11 %; 2 \| 0: 10 % |
| Vallemí | 4.448 | 3 \| −1: 31 % | 3 \| 0: 25 %; 2 \| −1: 15 %; 1 \| −1: 15 % |
| Fuerte Olimpo | 3.764 | 3 \| −1: 32 % | 3 \| 0: 20 %; 1 \| −1: 17 %; 2 \| −1: 17 % |
| Pilar | 18.319 | 1 \| 0: 49 % | 3 \| 0: 12 %; 2 \| 0: 10 %; 1 \| −1: 10 % |
| Concepción | 7.802 | 1 \| 0: 55 % | 2 \| 0: 19 %; 3 \| 0: 15 % |

En una arista de un metro sobre la lámina a justo su cota, el corte cae **en
el propio nudo**; de uno arriba a uno abajo, en la mitad; de tres arriba a uno
abajo, a un cuarto del nudo de agua. La orilla solo puede pasar por nudos y
medios de arista, y copia la escalera de la rejilla: **dientes de 52 m**. Con
el campo de visión de la cámara (62° de alto) en una pantalla de 720 píxeles,
un diente de 52 m de través mide 31 píxeles a un kilómetro, 10 a tres y 3 a
diez: desde el tramo base, con el río a uno o tres kilómetros, se ve entero.
Y los escalones alargan la raya: 183 km de orilla en el mapa fino de Bahía
Negra, 108 en Vallemí, 98 en Fuerte Olimpo, 471 en Pilar y 191 en Concepción.

### Lo que se descartó

- **Que el agua funda su borde con la profundidad**, leída del relieve con
  filtro en el sombreador. El sombreador del agua solo puede **quitar** agua,
  nunca ponerla: el diente es malla un metro por encima de la lámina, y el
  fondo de profundidad corta la lámina en su borde se pinte como se pinte.
  Para que no quedara un borde duro, la lámina tendría que llegar a cero en
  toda la raya de la malla, o sea retirarse un cuadro entero de cada orilla, y
  el 40 % de los nudos de agua lindan con tierra: las cintas de una o dos
  muestras —el brazo del río Negro— desaparecerían. Y la profundidad no está
  en el dato: el relieve mide la superficie del río, no su fondo; con el río a
  78 y 79 m y la lámina a 79, el río entero estaría a menos de un metro y la
  lámina se quedaría medio transparente de orilla a orilla.
- **Engañar al fondo de profundidad** —subir solo la profundidad de la
  lámina, `polygonOffset` o `gl_FragDepth`—. Subirla entierra los barcos y los
  flotadores lo mismo que sube, y escribir la profundidad, como `discard`,
  quita a la tarjeta el descarte previo, que en el mar de Gran Canaria costó
  casi dos milisegundos (ver `GLSL_DE_LAS_ORILLAS` en `world/sky.ts`).
- **Alisar el mapa de alturas.** Cambiaría lo que se pisa y dónde hay agua
  para el avión, y eso no se toca.

### Decisión

**Se alisa la malla que se dibuja, y solo en la franja de la orilla**
(`world/orilla-alisada.ts`). Se saca un campo suave de «tierra o agua» —la
cota sobre la lámina recortada a ±1 m, con lo que está justo a su cota a medio
metro de agua, y pasada dos veces por un filtro binomial de tres por tres— y
cada nudo de la franja (tierra y agua a menos de dos nudos) se dibuja a la
cota que pone su corte donde lo pone ese campo:

- la tierra baja —hasta un metro sobre la lámina— y el agua que el campo da
  por tierra, a la cota del campo: como mucho un metro sobre la lámina;
- el agua que el campo da por agua, a la del campo por la escala de la tierra
  que tiene al lado: junto a una barranca de tres metros, que no se toca, el
  nudo de agua se hunde —hasta cuatro metros bajo la lámina— para que el corte
  de la arista caiga donde lo pone el campo, y no pegado a él. Más hondo, el
  cuadro de la orilla caería en picado y se vería a través del agua cercana,
  como la falda de dientes de la isla inventada (`docs/pipeline-terreno.md`);
- el agua de una cinta de una muestra —tierra a los dos lados y agua por
  delante y por detrás— no se seca nunca: el filtro se come lo que mide un
  nudo de ancho, y un brazo de río a trozos se ve más que un escalón;
- la tierra de más de un metro, nunca. Las pistas van como poco a dos metros
  del agua (`orilla`), así que ningún nudo de pavimento cambia de cota.

**Lo que se pisa no cambia**: el mapa de alturas, del que salen
`sampleHeight`, `esAgua` y el avión que flota, sigue siendo el medido. El
sombreador del agua no se toca: su mapa de orillas se lee de la malla
(`mapasDeOrillas`), así que sigue a la orilla nueva solo. Y lo que no se malla
por quedar entero bajo el agua se decide con la cota dibujada.

**Y la lámina de un río tapa entera** (`opacidadDelAguaDeCasa`). Cerca de la
cámara la lámina dejaba ver un 14 % de lo que hay debajo, que en el mar es el
fondo junto a la costa. En un río no hay fondo que ver —el Paraná y el
Paraguay son pardos y el río Negro, negro—, y lo que se veía era otra
escalera: bajo el agua solo se mallan los cuadros con una esquina en tierra
(`cuadroBajoElAgua`), así que a lo largo de cada orilla salía, a través del
agua, una banda oscura de un cuadro de ancho con el borde en escalones,
contra el resto del río sin mallar. Con la orilla ya alisada, era lo que
quedaba de los dientes en las capturas de Bahía Negra y Fuerte Olimpo. El mar
de Canarias sigue como estaba. Cuesta lo mismo: es el mismo dibujo con otro
número.

| Campo | Orilla | Agua dibujada | Nudos dibujados a otra cota | Agua medida dibujada en seco | Tierra dibujada bajo el agua |
| --- | --- | --- | --- | --- | --- |
| Bahía Negra | 183 → 130 km (−29 %) | 17,87 → 18,03 km² (+0,9 %) | 10.835 de 148.225 | 53 | 38 |
| Vallemí | 108 → 86 km (−20 %) | 13,42 → 13,50 km² (+0,6 %) | 3.771 | 76 | 15 |
| Fuerte Olimpo | 98 → 82 km (−17 %) | 10,78 → 10,96 km² (+1,7 %) | 3.860 | 50 | 13 |
| Pilar | 471 → 270 km (−43 %) | 45,76 → 47,09 km² (+2,9 %) | 20.368 | 87 | 409 |
| Concepción | 191 → 122 km (−36 %) | 18,24 → 18,79 km² (+3,0 %) | 9.666 | 12 | 35 |

El agua dibujada crece un poco porque en las barrancas el corte pasa del
nudo de agua a media arista. La tierra que cambia de cota lo hace como mucho
1,66 m (Fuerte Olimpo y Pilar); el agua que se seca en el dibujo son los
entrantes de un nudo, a menos de un metro sobre la lámina.

### Lo que se pierde

- La raya sigue siendo de triángulos, con tramos de hasta 52 m, pero ya no
  copia la rejilla: dobla poco a poco, como dobla la orilla.
- Los charcos de un nudo sueltos en el llano y las rayas de agua de medio
  cuadro que dejaban las aristas de 1 | 0 en diagonal ya no se dibujan: eran
  el mismo escalón. Siguen en la foto y, para el avión, siguen siendo agua.
- Lo que se apoya con la cota del mapa justo en la orilla —un árbol, una casa
  del borde— puede quedar hasta 1,7 m por encima o por debajo del suelo
  dibujado. Solo en la franja, de uno o dos nudos.
- Al cargar, el alisado cuesta unos doce milisegundos por mapa fino en el
  portátil; en la tarjeta, nada: los mismos triángulos y el mismo sombreador.

### Lo comprobado

- Sin navegador: `orilla-alisada.test.ts` —una orilla inventada en diagonal,
  de metros enteros, cuya raya pasa de un 15 % más larga que la recta a menos
  de un 3 %; una orilla recta a lo largo de la rejilla, que no se mueve; y los
  cinco campos de río, con la orilla un 15 % más corta como poco, el agua
  dibujada a menos de un 8 % de la de antes, la tierra de más de un metro sin
  tocar y la baja a menos de 1,75 m; en el juego, la malla de Bahía Negra
  apartada del suelo que se pisa solo en nudos a un metro de la lámina; y la
  lámina de Bahía Negra y Pilar entera, y la de Tenerife Norte como
  estaba—, y las 25 pruebas que construyen el terreno o miran el agua: 703
  pruebas.
  Cayeron tres de `terrain.test.ts` que miraban la malla como si fuera el
  mapa, y se cambiaron por lo que querían decir: «ningún nudo de mar sale del
  agua sin pavimento» deja pasar lo que la orilla sube hasta un metro, que el
  recinto de un aeródromo va como poco a dos; «el borde fundido» compara el
  mapa de alturas y no la malla, porque un nudo fundido cambia el dibujo de
  los de orilla de dos o tres nudos más adentro; y «el mar abierto» se cumple
  al decidir con la cota dibujada lo que no se malla.
- Con la tarjeta de verdad (ANGLE sobre la Iris Xe), la final a tres
  kilómetros y el tramo base a mil pies de los cinco campos, a las once y
  desde el mismo sitio, con `scripts/ver-orillas-del-rio.mjs`: la 20 de Bahía
  Negra, la 17 de Vallemí, la 23 de Fuerte Olimpo, la 02 de Pilar y la 03 de
  Concepción. Antes, desde el tramo base de Bahía Negra, la orilla de la
  izquierda en dientes, una banda oscura en escalones a través del agua a lo
  largo de ella y rayas de agua de medio cuadro por el llano; desde la final de
  Fuerte Olimpo, la orilla de delante en escalones con su banda; en Vallemí,
  las dos orillas; en Concepción, bandas en escalones alrededor de la isla.
  Con la orilla alisada sola, la raya de tierra ya doblaba suave pero la banda
  oscura seguía en escalones: de ahí la lámina entera en los ríos. Con las
  dos, la orilla es una raya que dobla poco a poco, sin banda, y las rayas del
  llano no están. En Pilar el río queda a más de dos kilómetros de los dos
  sitios y se ve igual; se ven más pequeños dos charcos junto a la pista.
- **El rendimiento**, con `verificar-rendimiento.mjs bahia-negra pilar
  tenerife-norte` y la tarjeta, contra una copia fija de antes en la misma
  máquina. La media de las medianas de los cinco sitios, en milisegundos por
  cuadro, con el tiempo de la tarjeta entre paréntesis:

  | Peldaño | Campo | Antes | Ahora |
  | --- | --- | --- | --- |
  | ×1 | Bahía Negra | 2,3 (1,99) | 2,3 (1,99) |
  | ×1 | Pilar | 2,8 (2,89) | 2,7 (2,51) |
  | ×1 | Tenerife Norte | 2,8 (2,68) | 3,5 (4,96) |
  | ×4, tablet de gama media | Bahía Negra | 10,0 (3,21) | 9,9 (3,03) |
  | ×4, tablet de gama media | Pilar | 11,3 (3,29) | 11,2 (3,16) |
  | ×4, tablet de gama media | Tenerife Norte | 12,8 y 13,3 (4,07 y 3,57) | 13,1 y 14,5 (3,30 y 3,08) |
  | ×6 | Bahía Negra | 15,6 (3,86) | 14,9 (4,04) |
  | ×6 | Pilar | 17,3 (3,94) | 17,2 (3,62) |
  | ×6 | Tenerife Norte | 17,8 (3,71) | 20,2 (4,49) |

  Los mismos triángulos en las dos, a un millar como mucho (690 mil en Bahía
  Negra, 665 en Pilar, 797 en Tenerife Norte), y todo dentro de lo que se
  exige a la tablet (mediana ≤ 33,3 ms). Lo que se mueve es ruido de la
  máquina, que estaba compartida con otro banco y con un navegador abierto
  sobre la misma tarjeta: dos tiradas iguales de antes dieron en Pilar 10,5 y
  11,3 ms a ×4. Tenerife Norte salió peor en la tirada de ahora a los tres
  peldaños, la última de la tanda; repetido a ×4 alternando antes y ahora dos
  veces seguidas, subió en cada tirada sin importar cuál fuera —12,8, 13,1,
  13,3 y 14,5—, con la tarjeta por debajo en las dos de ahora. A ×1 y ×6 no se
  repitió. Y no hay por dónde: en Tenerife Norte el mar sigue con la opacidad
  de siempre, el alisado corre una vez al cargar, y los vecinos se montan
  también al cargar; en vuelo se dibuja lo mismo que antes.

## Enmienda H334 (22-12-2026): el coche que el peldaño no trae

El vuelo entero de Tenerife Norte a La Gomera con el JAZ 60 daba siempre el
mismo rojo, con el código de hoy y con el de antes: «y el coche del sígame
vuelve a guiar — no ha salido, con 90 m de raya». Con 90 m el coche cabe:
va treinta por delante y se para treinta antes del final, así que no era lo
de H329.

### Lo medido

El banco iba en **Taguató**, y en Taguató el coche no sale nunca: el plano de
rodaje es la lección (`Tier.sigueme`, falso en Taguató y en Taguató ruvichá).
El propio registro lo decía: en las 74 muestras del vuelo la columna del
coche está vacía, también al salir de Tenerife Norte, y «y no se le
atropella» daba «no llegó a salir». No faltaba un coche: ese peldaño no lo
trae. El «volvió: el coche seguía apartado a once metros…» que acompaña al
rojo es el nombre del fallo que la comprobación vigila, no lo que pasó.

Antes de H329 la comprobación solo miraba que el coche no estuviera apartado,
y en Taguató daba «en marcha, delante» por un coche que no había salido. H329
le pidió además que estuviera fuera, que es lo correcto donde hay coche, y en
Taguató el verde falso pasó a rojo falso. El banco sabía qué peldaños traen
coche en cuatro comprobaciones, por el nombre del peldaño, y en las demás no
lo miraba: esta, «y no se le atropella» y las dos de la bici de la granja.

Y para saber si pasaba algo de verdad al encadenar tramos, medido sin
navegador con el plan de cada campo, desde cada puesto, por cada cabecera y
con los ocho aviones: el coche de una llegada, apartado al final de su raya;
el tramo nuevo desde ese puesto (`otroTramoDesde`, que es lo que hace
`empezarOtroTramo`), con su `reiniciar`; y lo que ve el banco a los dos
segundos y medio de la llave, comparado con la primera salida desde el mismo
puesto. De 10.858 salidas, el tramo encadenado da lo mismo que el primero en
todas; solo cambian los metros guiados en Tenerife Norte, donde la raya desde
donde para el avión es otra que desde el puesto. En **La Gomera con el JAZ
60** el coche sale delante desde sus cinco puestos y por las dos cabeceras,
con 93 a 183 m de raya, y guía de 47 a 138 m.

Las únicas en las que el coche «faltaba» eran catorce: las de **28 m de
Pilar** (desde su puesto) **y Villarrica** (desde los dos), con el JAZ 20, el
JAZ 25 y, en Pilar, el JAZ 40. Que no salga está bien —no llegan ni a los
treinta del adelanto—, pero esa salida del coche estaba antes que la regla de
H329 y no decía que era por falta de sitio: un vuelo con coche que volviera a
arrancar allí habría dado el mismo rojo.

### Decisión

- **El banco pregunta al juego**: `siguemeEnEstePeldano` en las sondas, que
  es `Tier.sigueme` y nada más, y lo miran todas las comprobaciones del sígame
  y de la bici. Donde el peldaño no trae a nadie, «no se midió», con el
  porqué; en la granja, sin bastones se sigue pidiendo. El nombre del peldaño
  queda solo para un juego de antes que no conteste.
- **El coche dice «sin sitio» también con menos de treinta metros de raya**,
  al salir del puesto y sin haber salido, como con la regla de H329. Lo demás
  del coche no cambia: de las 10.858 salidas, las catorce de Pilar y
  Villarrica pasan de «falta» a «sin sitio» y las otras dan lo mismo.

### Lo comprobado

- **Sin navegador**, la medida de los 10.858 tramos encadenados antes y
  después: las mismas cifras salida por salida, salvo las catorce de 28 m,
  que pasan de «falta» a «sin sitio». Y en `sigueme.test.ts`, tres pruebas
  del caso: en La Gomera con el JAZ 60, desde cada puesto y por cada
  cabecera, el coche de la llegada se va y el del tramo nuevo sale delante;
  con 28 m no sale y dice que es por sitio, y de vuelta no lo dice; y sin
  coche en el peldaño no hay ni uno apartado ni uno sin sitio, que eso solo
  lo sabe el peldaño. Con las pruebas de tráfico, sígame, rodaje y puestos
  que recorren todos los escenarios: 37 ficheros, 779 pruebas, todas bien.
- **Con la GPU**, el mismo vuelo de Tenerife Norte a La Gomera con el JAZ 60
  en Taguató: **81 de 81**, con seis sin medir. Comparado con la tirada de
  antes, cambian dos líneas y ninguna más: «y no se le atropella» y «y el
  coche del sígame vuelve a guiar» pasan a «no se midió: en taguato no sale
  nadie a guiarte en tierra». Y el mismo vuelo en **Guyrami**, donde el coche
  sí sale: **86 de 86**, con cinco sin medir, y al volver a arrancar en La
  Gomera, «en marcha, delante». Y el de Vallemí a Fuerte Olimpo con la
  avioneta en Guyrami, que no empeora: **79 de 79**, con cuatro sin medir. Al
  volver a arrancar en Fuerte Olimpo, donde H329 decía «no se midió: hay
  53 m», ahora el coche guía; no es por esto, sino por H330, que dejó allí la
  doble raya a 40 m del eje en vez de a 90, y la medida sin navegador ya da
  más de sesenta metros desde sus dos puestos.

## Consecuencias

- Desde cualquier campo paraguayo con aeródromo extraído se puede ir a otro,
  y desde Asunción a todos.
- El relieve lejano es más grueso en los mundos anchos. Donde se mira de
  cerca —el aeródromo y los 54 km de la foto de en medio— no cambia nada.
- Cada mundo tiene una sola lámina de agua, a la cota de su río: volando de
  Mariscal Estigarribia a Asunción, el río Paraguay es agua dentro del mapa
  fino de Asunción y foto fuera de él. Ya pasaba entre Asunción y Encarnación.
- Un campo que el tope deja fuera no está en el mundo de ese vuelo: desde
  Asunción con destino a Encarnación, Mariscal Estigarribia no se monta. Está
  a 475 km en la otra dirección.

## Referencias

- ADR 0007 — volar a otro aeropuerto: el mundo cuadrado y los vecinos.
- ADR 0006 — el mundo de verdad: de dónde sale el relieve.
- `scripts/medir-mundo.mjs` — el banco con el que se midió.
