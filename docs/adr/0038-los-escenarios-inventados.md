# 0038 — Los escenarios inventados: por piezas, con su paleta, y lo de dentro de verdad

Fecha: 2026-12-19
Estado: aceptado · recoge las decisiones de H284 y H285, la isla Yvyty, que
solo estaban en el código y en `docs/pipeline-terreno.md`, y añade la enmienda
H303, el desierto Yvyku'ity, y la H312, el glaciar Ro'yrupa con su cordillera

## Contexto

El issue #14 pide escenarios que no existen: un desierto, un glaciar, una
cordillera seria y una isla. Durante meses solo hubo dos inventados, el Valle
de la Cordillera y la Llanura del Chaco, hechos con el ruido suelto de
`generarHeightfield` y una paleta de bandas por altitud. Con la isla Yvyty
(tanda 142) se vio que ese camino no llegaba, y las decisiones se fueron
escribiendo en los comentarios de `src/world/isla-inventada.ts` y en la
sección 5 del pipeline de terreno, sin un ADR que las juntara. Este lo es, y
empieza por resumir lo que ya estaba para que la enmienda H303 tenga dónde
apoyarse.

## Lo que ya estaba

- **Por piezas y no por ruido (H284).** El ruido suelto hace lomas y sierras;
  no hace costa, ni cráter, ni barranco. Un paisaje se lee desde el aire por
  unas pocas formas, y esas formas se dibujan a propósito, cada una con su
  función: en la isla, el cono cóncavo, los barrancos en radio, el acantilado
  de barlovento, los conos secundarios y la fajana donde cabe la pista. Todo
  sale de una semilla al arrancar, pesa cero kilobytes y da el mismo mundo en
  cada máquina; una prueba lo comprueba con una huella de cotas.
- **Lo que más cuesta es la paleta (H285).** Lo dice el issue y lo confirmó la
  isla: la primera pasada, vista con la Intel, era una duna beige con la pista
  invisible en final. Lo que no sale de una banda por altitud —la roca en las
  paredes, la lava reciente, la fajana— se pinta con lo que dice el generador
  nudo a nudo, y el sol de mediodía a veinticinco grados sur obliga a bandas
  más oscuras de lo que parecen y a calentar tiñendo, no mezclando con un ocre
  claro.
- **La pista se ve como una de verdad**: firme oscuro (`runway.firme`) dentro
  de su franja de tierra apisonada y clara, que desde el aire es una raya clara
  con otra oscura dentro. Con el pardo de las pistas de juguete sobre una
  ladera parda no se veía a dos kilómetros.
- **Sin indicativo OACI, sin aeródromo y sin radio**: inventarse un indicativo
  es inventarse el de alguien. El número de la pista sí: sale de su rumbo
  verdadero y de los trece grados de declinación oeste de los inventados, que
  viven bajo el cielo de Asunción.
- **Sin aves de otro sitio** (`regionDe`): sin aves es mejor que con las de
  Paraguay en un sitio donde no viven.
- **El mar alrededor y a cero**, dos metros bajo la lámina, como el de
  Copernicus: el borde del mapa no deja un escalón y los cuadros de la orilla
  no caen en picado.
- **Fotos con la tarjeta de verdad**, desde donde se lee el sitio y en final a
  dos y a un kilómetro, de fuera y desde la cabina, con el píxel donde cae cada
  umbral; y el banco de rendimiento con la Intel.

## Enmienda H303: el desierto Yvyku'ity

El segundo de los inventados del #14. Está en `src/world/desierto-inventado.ts`
y en `DESIERTO_YVYKUITY`, en el hangar con los otros tres, con su sello (una
duna de perfil con el viento que llega por la cara tendida) y su pista.

### El nombre

«Yvyku'i» es «arena» en guaraní paraguayo —*yvy*, tierra, y *ku'i*, molida—, y
el sufijo «-ty» forma colectivos de lugar: *avatity*, el maizal; *kapi'ity*, el
pastizal. «Yvyku'ity» es el arenal. Las dos piezas están en el Wikcionario en
inglés, entradas «yvyku'i» y «-ty» (guaraní paraguayo). No se usa «Yvyku'i» a
secas porque es el nombre de una ciudad de verdad, Ybycuí, en Paraguarí.

### Dónde está, y por qué en la costa

Los inventados viven bajo el cielo de Asunción, a veinticinco grados sur. A esa
latitud los desiertos de verdad están en la costa oeste de los continentes —el
Namib, el de Atacama—, y en la costa del Namib el viento que manda es el del
sursudoeste. Así que el desierto es de costa, con el mar al oeste y las dunas
llegando al agua, como en Sandwich Harbour, y el viento de las dunas es el del
200. Por los otros tres lados la tierra también baja al mar, como en todos los
inventados: el mundo es un cuadrado de catorce kilómetros y fuera la cúpula
pinta mar; un borde de tierra cortado a ciento y pico metros se vería como una
losa flotando.

### El relieve, por piezas

- **Las dunas, transversales y con su perfil.** La cara de barlovento ocupa el
  84 % de la onda y sube con un paso suave; la de caída, el 16 % que queda, de
  golpe. Separadas 560 m de cresta a cresta y de hasta 38 m, más una ondulación
  grande de 22 m cada 2,4 km (los draas). Las crestas, torcidas con un ruido de
  kilómetro y medio, y partidas: lo alto cambia a lo largo de cada cresta, que
  es como se rompe una hilera en dunas barjanoides cuando no hay arena para
  todas. Medido a lo largo del viento: de 5 a 7° de subida y de 20 a 27° de
  caída. La malla de 36 m no da para los 34° del ángulo de reposo de verdad
  (Bagnold, 1941), y no se finge: lo que se ve desde el aire es la raya de la
  cara de caída, y esa sí sale. Las caras de caída miran al 020, a donde va el
  viento del parte; la prueba lo comprueba contando cuestas: las empinadas
  bajan hacia sotavento, y casi ninguna sube.
- **El reg**, el llano de grava, a sesenta metros y subiendo seis por
  kilómetro hacia el este, con una ondulación de cuatro metros y medio. Ahí va
  la pista.
- **La meseta**, al sudeste, 150 m sobre el reg: un talud tendido al pie y una
  pared de 55 m de ancho encima, de más de cuarenta grados en un tramo de
  malla. El borde se tuerce con un ruido de setecientos metros, que le da
  entrantes y espolones.
- **El uadi** sale de la meseta por un cañón, cruza el reg al este de la pista
  y se mete entre las dunas hasta la hoya. Su lecho va **siempre cuesta
  abajo**: cinco metros bajo el reg de cada sitio y nunca más alto que aguas
  arriba, porque el reg ondula y un cauce que copiara la ondulación subiría a
  trozos. La hoya queda a la cota donde llega el lecho, no a la de su reg: si
  no, el agua subía un metro para entrar en ella. Lo comprueba la prueba.
- **La vlei**, la hoya de arcilla donde muere el uadi, con las dunas cerrándole
  el paso por el norte. Es Sossusvlei: el Tsauchab no llega al mar porque las
  dunas se lo impiden. Queda bajo la final larga de la 21, a tres kilómetros
  del umbral, y es lo que se ve delante antes que la pista.

### La paleta, por lo que es el suelo y no por altitud

En un desierto el color no lo pone la altura, lo pone de qué está hecho el
suelo, así que no se pinta por bandas (las bandas del escenario quedan para la
ficha del hangar y la carta): lo pinta `pintarDesierto` con las piezas de la
misma cuenta que da la cota.

- **La arena enrojece tierra adentro**, de un ocre pálido en la costa
  (`#b39572`) a un albaricoque rojizo al este (`#a25f38`). En el Namib las dunas
  de la costa son pálidas y a cincuenta o noventa kilómetros ya son rojas: la
  arena vieja lleva una película de hematites que la recién llegada de la playa
  no tiene (Walden, White y Drake, *Journal of African Earth Sciences* 22,
  1996; White, Walden y Gurney, *Geomorphology* 86, 2007). Aquí el mismo
  degradado en doce kilómetros: se enseña que cambia y hacia dónde.
- **El seno entre dunas, más gris** (`#857462`): el suelo de debajo asomando.
  Es lo que deja leer las hileras con el sol de mediodía, que en verano a esa
  latitud está casi en la vertical y apenas hace sombra.
- **El reg, pardo oscuro** (`#5a4a3b` a `#7e6a56`): grava con el barniz del
  desierto, la película de óxidos de hierro y manganeso que oscurece la piedra
  con los siglos (Dorn y Oberlander, *Science* 213, 1981). Y encima, lenguas
  de arena clara, más largas a lo largo del viento que de través, como las que
  se ven desde el aire en cualquier reg: en la primera tanda de fotos el reg
  era una manta parda lisa, y en final no había nada que mirar más que la
  pista. Vuelven a decir de dónde sopla. Cortas, de unos ochocientos metros, y
  no en la explanada de alrededor de la pista: en la segunda tanda eran cintas
  de kilómetro y medio, y como el viento de las dunas es el de la pista, en
  final corrían paralelas a ella, claras como su franja, y a dos kilómetros se
  veían cinco pistas en vez de una.
- **La meseta**: la tapa, casi negra de barniz (`#463931`); la pared, en capas
  de arenisca parda y rojiza por la cota; el talud, de derrubios.
- **El uadi y la vlei**, lo más claro del desierto: limo (`#b3a589`) y arcilla
  (`#d0c8b6`).
- **El sol**, como en la isla: aclarando poco y tiñendo, no mezclando con un
  ocre claro. Algo más de contraste que en la isla, para que la cara de caída
  salga más oscura con el poco sol de lado que haya.

### La pista

La 21/03: 200° verdaderos y trece de declinación oeste, 213° magnéticos. Mil
doscientos metros por veintitrés en el reg, a sesenta y pico metros, con el
firme oscuro en su franja de tierra apisonada, como la isla. Sin indicativo,
sin aeródromo y sin radio. Mil doscientos y no mil porque con treinta y cinco
grados el avión corre más antes de irse al aire. La final de la 21 llega desde
el 020 por encima de la punta del erg: la prueba mira que de los trescientos
metros a los tres kilómetros del umbral el terreno quede al menos veinticinco
metros por debajo de la senda de tres grados.

### Lo que se enseña, de verdad

- **El viento que formó las dunas es el del parte**: `vientoDominante` sopla del
  200, lo mismo que `vientoDeLasDunas`, y la pista corre de cara a él. Desde el
  aire las dunas son una manga de viento del tamaño del paisaje: la cara tendida
  mira a donde viene, la de caída a donde va. Lo comprueba la prueba.
- **Las térmicas, sin tocar el modelo.** `calorDelSuelo` no distingue arena de
  hierba —solo tierra de agua—, así que lo que el desierto pone es lo que el
  modelo ya lee: treinta y cinco grados en el parte, y el suelo calienta con
  todo a mediodía (uno, contra 0,56 en la isla con sus veinticuatro). Y con el
  rocío a tres grados, el nivel de condensación de Espy queda a cuatro
  kilómetros, por encima de la capa: las térmicas no hacen cúmulo, que es lo
  que pasa en un desierto. Lo que el modelo no hace, y no se ha tocado, es que
  sobre la arena suban más que sobre el reg de al lado.
- **El calor que tiembla en el horizonte**, no: el juego no sabe hacerlo, y no
  entra un efecto nuevo para esto. Lo que sí hay es el horizonte pálido de
  polvo, con el color de la bruma y del cielo bajo del escenario.
- **Sin aves**: las de Paraguay no viven aquí y las de un desierto de costa no
  están escritas.
- **La flora**: solo la acacia de camello (*Vachellia erioloba*), y solo en el
  cauce y las orillas del uadi, como en el del Tsauchab, y en el borde de la
  hoya, que es donde hay agua debajo.
  Desde el aire es una hilera de puntos oscuros que dice por dónde corre el
  agua cuando corre.

### Lo medido

**Las fotos**, con la Intel (`ANGLE (Intel, Mesa Intel(R) Iris(R) Xe Graphics
(RPL-P))`), en 1280 × 800 y en 915 × 412, con `scripts/ver-el-desierto.mjs`:
de lejos desde el sudoeste y desde el nordeste, sobre las dunas a favor del
viento y de través, el escarpe desde el reg, el uadi y la hoya desde arriba, y
la final de la 21 a dos y a un kilómetro, de fuera y desde la cabina. Tres
tandas, y cada una cambió algo:

- La primera: el desierto se leía como desierto —hileras con su cara de caída,
  la arena roja al este y pálida en la costa, la hoya blanca entre dunas como
  Sossusvlei, la meseta con su pared en capas—, pero el reg era una manta parda
  lisa. Entraron las lenguas de arena y las acacias también en el cauce.
- La segunda: las lenguas, largas y paralelas a la final, se leían como cinco
  pistas a dos kilómetros. Se acortaron y se apartaron de la explanada.
- La tercera: en final se ve una pista, clara con el firme oscuro dentro, sobre
  una explanada más oscura. El umbral de la 21 cae en el píxel 149 de alto a
  dos kilómetros y en el 163 a uno, con la cámara de fuera en 1280 × 800; desde
  la cabina, en el 220 y el 231, debajo de la brújula del parabrisas y sin que
  la tape. En 915 × 412, en el 96 y el 97 de fuera y en el 126 y el 125 desde la
  cabina.

**El rendimiento**, `OGA_GPU=1 verificar-rendimiento.mjs` con la Intel y la CPU
estrangulada a ×4, en la misma máquina y la misma tarde que la isla:

| | puesto | aire | crucero | triángulos | arranque |
|---|---|---|---|---|---|
| isla Yvyty | 5,4 ms | 8,7 ms | 5,8 ms | 231 mil | 2,1 s |
| desierto Yvyku'ity | 7,6 ms | 10,7 ms | 8,0 ms | 250 mil | 3,4 s |

Medianas, todas dentro de los 33,3 ms que se exigen a ×4, sin un ✗; la tarjeta,
por debajo de un milisegundo por cuadro a ×4. Cuesta algo más que la isla
porque tiene más tierra que mallar —la isla es media mar, y el mar no se malla—:
diecinueve mil triángulos más. El arranque, 1,3 s más que la isla, no se ha
buscado: guardar las piezas al sacar la cota, para no repetir la cuenta al
pintar, no lo movió de 3,4 s.

**El circuito**, `verificar-circuito.mjs desierto-yvykuity`: por la izquierda
de la 21, que es el lado del reg —por la derecha está el erg—, a 250 m sobre
la pista. Lo peor, 81 m sobre el terreno en la base; los tramos llanos, a 242.
Las cuatro comprobaciones en verde.

**Las pruebas**, sin navegador: `desierto-inventado.test.ts` (quince) y los
sesenta y ocho ficheros de pruebas de lo que se tocó, por `grep -rl`, sin
cambiar un umbral. La
de la vegetación pedía más de quinientos árboles en cada escenario y el
desierto plantaba 378, todos en las orillas del uadi: con las acacias también
en el cauce, como en el del Tsauchab, pasa.

### Lo que no hace

- **El calor que tiembla en el horizonte.** No hay con qué, y no entra un
  efecto nuevo para esto.
- **Que las térmicas suban más sobre la arena que sobre el reg.** El modelo no
  sabe de suelos, solo de tierra y agua, y no se ha tocado.
- **Otra cosa que mar más allá de los catorce kilómetros.** Como todos los
  inventados: desde lejos el desierto es una isla.
- **El banco del vuelo entero y el de la toma**, que no vuelan un mundo sin
  aeródromo; le pasa igual a la isla, al Valle y al Chaco.

## Enmienda H312: el glaciar Ro'yrupa y su cordillera

El tercero de los inventados del #14, y van juntos el glaciar y la cordillera
seria: un glaciar de valle no existe sin la cordillera que lo alimenta. Está
en `src/world/glaciar-inventado.ts` y en `GLACIAR_ROYRUPA`, en el hangar con
los otros cuatro, con su sello (un horn con la lengua entre sus morrenas, las
ojivas y el frente en el lago) y su pista. Esta es la primera parte: el
escenario en pie y volable, sin voces, misiones ni aves.

### Dónde vive, y por qué no bajo el cielo de Asunción

Los inventados viven bajo el cielo de Asunción, a veinticinco grados sur, y el
desierto se pudo resolver ahí: a esa latitud hay desiertos de costa. **Un
glaciar de valle no.** A veinticinco grados sur los Andes están en la diagonal
árida, y en los Andes secos ni siquiera vale el concepto de línea de nieve:
solo el «glaciation level», la cota de las cumbres más bajas que guardan nieve
todo el año (Lliboutry, *Glaciers of Chile and Argentina*, USGS Professional
Paper 1386-I, 1998, p. I122). A 24°42' S ese nivel está hacia los 6.100 m: el
Llullaillaco, de 6.739, guarda un campo de hielo pequeño entre los 5.600 y los
6.500 m, y el Socompa, de 6.050, ninguno; a 27° S, hacia los 6.200 (la misma
obra, p. I127). Hielo en las cumbres de seis mil, y ninguna lengua que baje a
un valle. Ponerle un glaciar de valle a ese cielo enseñaría un sitio que no
existe en ninguna parte del mundo.

Así que **va donde los glaciares de valle llegan al mar**: a 54,6° S y 69,5° O,
bajo el cielo de la cordillera Darwin, en Tierra del Fuego. Es una cordillera
entre canales —el Beagle al sur, el Almirantazgo al norte— con más de dos mil
kilómetros cuadrados de hielo y lenguas que bajan a cero metros (Lliboutry,
pp. I172 y I192; Reynhout y otros, *Quaternary Research*, 2021). Lo que en el
desierto hubo que justificar, que la tierra baje al mar por los cuatro lados,
aquí es lo que hay: una cordillera que sale del agua.

Con el sitio va lo que el sitio trae, y no solo el dibujo:

- **El sol.** `Scenario` gana un campo, `cielo`, y `sitioDelCielo` lo lee antes
  que el de Asunción: el sol de mediodía, a cincuenta y ocho grados en
  diciembre y a doce en junio, los días largos del verano austral y la noche
  del sitio. Los otros inventados siguen bajo el de Asunción.
- **La declinación**: 12,34° este en diciembre de 2026 (WMM2025, calculadora
  de la NOAA, para −54,6 y −69,5). Este se resta: `magneticVariation: -12`.
- **El viento**: los oestes, que en el canal Beagle soplan todo el año y se
  refuerzan de noviembre a marzo (Giesecke y otros, *Frontiers in Marine
  Science* 8, 2021). En el parte, del 250 a catorce nudos: la media de
  Ushuaia es del 248 a trece (Windfinder, observaciones de 2010 a 2026; no hay
  una cifra oficial a mano, y se dice). El valle lo encauza, y el viento que
  baja del hielo va al mismo sitio.
- **El frío de verano**: diez grados con el rocío a cinco. La normal de enero
  en Ushuaia Aero es de 9,6 °C (Agencia Meteorológica de Japón, estación
  87938).

### Las alturas

- **La cordillera**: horns de 2.050 a 2.300 m y aristas de 1.550 a 1.900. La
  cordillera Darwin culmina en el monte Shipton, de 2.469 m (Lliboutry,
  p. I172; otras fuentes dan 2.580), con el monte Darwin, de 2.438 (Shipton,
  *American Alpine Journal*, 2003). Seria por lo que sube desde el agua, no
  por los metros sobre el mar: del sandur al horn hay más de dos mil.
- **La línea de equilibrio, a 750 m.** En la cordillera Darwin va de 650 a
  1.100 m y sube hacia el este, que es más seco (Reynhout y otros, 2021, con
  Strelin e Iturraspe, 2007, y Bown y otros, 2014); en el monte Sarmiento
  estaba a 600 m en 1956 (Lliboutry, p. I172), y en el Martial Este, junto a
  Ushuaia, a 1.130 de media entre 1960 y 2006 (Buttstädt y otros, *Advances
  in Geosciences* 22, 2009). Este está en el lado húmedo, el del oeste.
- **La lengua**: de 1.080 m en la cuenca de neviza a una cascada de seracs
  sobre un escalón del lecho, de 700 a 420 m (de 620 a 390 hasta la H313), y el frente a cuarenta metros
  sobre el lago, a 3,3 km de la cabecera. Abombada abajo y cóncava arriba,
  donde la cuenca sube hacia las paredes.
- **El lago, a 44 m**, la cota del portillo de la morrena por donde se vacía,
  y el sandur, que empieza a 42 y baja hasta el fiordo.
- **La línea de nieve en la roca no es una**: la cara que no ve el sol la
  guarda unos doscientos metros más abajo y la que le da de lleno, más
  arriba. En la cordillera Darwin los glaciares con cuenca orientada al sur y
  al oeste están estables y los del este y el norte retroceden (Holmlund y
  Fuenzalida, *Journal of Glaciology* 41, 1995; leído solo el resumen). Por lo
  mismo, los dos circos colgados de la pared norte, que miran al sur, guardan
  su hielo, y el de la pared sur, que mira al norte, está pelado.
- **El bosque de lenga hasta los seiscientos metros** (Barrera y otros,
  *Journal of Vegetation Science* 11, 2000, que lo dan entre 600 y 700;
  Menounos y otros, *Quaternary Science Reviews* 77, 2013, 600), y por encima
  la estepa de altura hasta la roca.

### El nombre

«Ro'yrupa» es como llama al glaciar la Vikipetã, la Wikipedia en guaraní
(artículo «Ro'yrupa»: «Ro'yrupa (glaciar) ha'e peteĩ…»). Es *ro'y*, frío
(Wikcionario, entrada «ro'y», guaraní paraguayo), y *-rupa*, la forma de
*tupa*, cama (Wikcionario, «tupa»), cuando va detrás de otra palabra, como
*tape*, camino, en Yvytu Rape: el lecho del frío. Es la palabra de lo que es,
como «Yvyty» es el cerro e «Yvyku'ity» el arenal. No sale ningún sitio con ese
nombre en una búsqueda web ni en OpenStreetMap en Paraguay, que es una
comprobación limitada. No se usó «ro'ysã», que se había dado por «hielo»: en
el Wikcionario solo sale como traducción de *cool*, fresco.

### El relieve, por piezas

El ruido suelto hace sierras redondas. Lo que se lee desde el aire de un
glaciar de valle son siete formas, y se dibujan a propósito:

- **Las aristas**, líneas de cresta con su cota en cada punto y flancos de
  cuarenta y tantos grados, torcidas con un ruido de kilómetro para que no
  sean tejados.
- **Los horns**: una pirámide de tres caras planas con tres aristas entre
  ellas, levantada trescientos metros o más sobre las aristas que llegan a
  ella. Si no se levanta, se lee como un bulto de la cresta: con las aristas
  a la altura del horn, la prueba encontró una dirección en la que la cumbre
  solo caía cincuenta y nueve metros en trescientos.
- **Los circos**: una butaca de fondo casi llano y pared que sube novecientos
  metros, abierta hacia su boca, recortada en la montaña. Los de la pared
  norte, con su hielo.
- **El valle en U**: un fondo llano de 760 m de ancho bajo la lengua y de
  cuatro kilómetros y medio junto a la pista, con paredes que suben 1.100 m en
  1.150 m de través, cerrado por detrás del circo de cabecera —si no, el valle
  seguía recto y cortaba la arista— y torcido con un ruido de dos kilómetros:
  a tramos rectos, desde arriba la lengua y el lago se leían como
  rectángulos. Y el hombro, la repisa entre la pared y la arista, más alto
  hacia la cabecera: a la primera, el hielo de arriba se derramaba por encima
  y acababa en un cantil.
- **La lengua**: el hielo llena el valle hasta donde su superficie corta la
  pared, que es como sale su borde, y no sale del valle. Arriba, una cuenca
  que sube hacia las paredes: plana, en la primera tanda de fotos se leía como
  un lago helado. Abajo, abombada, de un kilómetro de ancho, con el frente
  abombado en el centro, que es lo que más corre, y mellado.
- **Las morrenas**: las laterales, a la cota que tuvo el hielo en su máximo,
  de ochenta a ciento quince metros por encima del hielo de hoy —el glaciar ha
  adelgazado—, y la frontal, un arco que abomba aguas abajo, de treinta y dos
  metros, con un portillo por donde sale el río. Entre las laterales y el
  hielo, el suelo recién descubierto.
- **El lago y el sandur**: la cubeta, excavada treinta metros bajo la lámina
  entre el frente y la morrena, y la llanura de grava, que baja siempre, con
  el río trenzado por el lado norte, hasta el fiordo, que es el mismo valle
  inundado. **El agua no sube**: el primer lago compartía la lámina del mar, a
  dos metros, y el sandur empezaba a cuarenta, así que el río subía cuarenta
  metros para salir por el portillo. Ahora el lago es una lámina propia
  (`lagoDelGlaciar`, con la `Laguna` de `lagunas.ts`) a la cota del portillo,
  y su orilla sale del relieve generado.

Todo sale de la semilla y pesa cero kilobytes. `glaciar-inventado.test.ts`
(veintiuna pruebas) comprueba la huella de cotas, el mar alrededor, que los
horns tienen caras de pared, que el hielo baja siempre y acaba en el lago, que
las morrenas laterales quedan más de treinta metros por encima del hielo, que
la frontal cierra el lago con su portillo a ras de la lámina, que el lago
está a su cota y se dibuja, que el valle tiene fondo llano y
paredes de más de treinta grados, que el sandur baja al fiordo, que la lenga
no crece por encima de su límite ni en el hielo, y la final despejada.

### La paleta, por lo que es el suelo

Por altitud solo va lo que va por altitud —el bosque, su límite, la nieve—, y
aun eso se tuerce con el sitio; lo demás lo pinta `pintarGlaciar` con las
piezas de la misma cuenta que da la cota:

- **La nieve y la neviza no son blancas** (`#c9d0d6` y `#c4ccd3`): al sol de
  mediodía un blanco puro quema la foto y no deja leer la forma, y la nieve de
  verano lleva polvo. A la sombra, más azul.
- **El hielo desnudo** por debajo de la línea de equilibrio, gris azulado
  (`#8399a3`), sucio hacia los bordes y el frente (`#6b6c6a`); en la
  cascada, los bloques más claros (`#a9b8bf`) y la grieta de cada fila azul
  oscura (`#2e5266`); con las ojivas debajo de ella, un arco claro y uno
  oscuro por año, curvados aguas abajo; y dos morrenas centrales, rayas de
  piedra a lo largo. Hasta la H313, la cascada era azul a manchas
  (`#5d8ba3`) y las ojivas se curvaban al revés.
- **La roca, gris oscura** (`#4a4a4d` a `#67645f`), de esquistos y granitos,
  y no la caliza clara de los demás escenarios. Sin nieve en las paredes de
  más de cincuenta grados.
- **Las morrenas, gris parduzco claro** (`#938a7c`), y el suelo que el hielo
  acaba de dejar (`#8b877e`), sin un árbol: la línea de recorte con el bosque
  de fuera dice desde lejos hasta dónde llegó el hielo.
- **El sandur**, grava gris (`#8d8b85`) con los brazos del río más oscuros.
- **El bosque de lenga**, verde oscuro (`#2f3f27`), y los árboles plantados con
  la misma cuenta (`bosqueEn`); la estepa de altura, parda y oliva; y en la
  vega, la pradera húmeda (`#5c6342`) con bosquetes y manchas de turbal pardo
  (`#6b5640`). En la primera tanda el turbal cubría la vega entera, y desde el
  aire el valle salía naranja.
- **El sol**, como en la isla y el desierto, tiñendo y no mezclando, con algo
  más de contraste: a cincuenta y cinco grados el sol de mediodía ya no está
  en la vertical y una ladera a la sombra se lee como tal.

### La pista, y qué aviones van

**La 25/07**, en el sandur, a veintinueve metros y a tres kilómetros del
lago: 260° verdaderos y 12° este,
248° magnéticos. Mil cien por treinta, con el firme oscuro en su franja clara,
sin indicativo, sin aeródromo y sin radio. Va donde la pondría cualquiera: es
lo único llano en kilómetros, lo único que no se inunda, y corre a lo largo
del valle y de cara al viento. Una de verdad en un sitio así es la de Laguna
San Rafael (SCRF), de 900 por 18 m a seis metros, junto al glaciar San Rafael
(OurAirports; no se ha visto en el AIP).

**La densidad no quita a nadie.** A treinta metros y diez grados el aire es un
1,4 % más denso que el del día de tablas —una altitud de densidad de unos
ciento diez metros bajo el mar—, y el avión despega algo mejor que en las
tablas. Lo que decide es el largo, y lo decide `cabeEn` como en todos: caben
el JAZ 20 (pide 606 m), el JAZ 25 (538), el JAZ 40 (949) y el JAZ 50, el Twin
Otter (661), que es el avión de las pistas cortas de montaña; no caben el JAZ
60 (1.203), el JAZ 90 (1.207), el JAZ 110 (1.836) ni el JAZ 120 (1.876). Con
1.200 m el JAZ 60 se quedaba fuera por tres metros, que se habría leído como
un capricho del juego; con 1.100 queda fuera por cien. Lo prueba la prueba.

Lo que pide esta pista no es potencia sino montaña: paredes de mil metros a
dos kilómetros y medio de la pista y horns de dos mil trescientos a ocho. Una cordillera alta, con el campo a dos o tres mil metros, habría
enseñado la densidad, pero no habría sido un glaciar de valle que se ve desde
la pista: los de la cordillera Darwin bajan al mar.

### Lo medido

**Las fotos**, con la Intel (`ANGLE (Intel, Mesa Intel(R) Iris(R) Xe Graphics
(RPL-P))`), en 1280 × 800 y en 915 × 412, con `scripts/ver-el-glaciar.mjs`:
valle arriba desde el fiordo, la lengua de lado, el circo y el horn, el lago
y las morrenas, la cordillera de lejos desde el sudeste, y la final de la 25 a
dos y a un kilómetro, de fuera y desde la cabina. Dos tandas:

- **La primera** ya se leía como un glaciar de valle desde el lago: la lengua
  bajando con sus ojivas y sus morrenas centrales, las laterales claras a los
  dos lados hasta la frontal, el lago, el sandur trenzado y la pista. Pero la
  cuenca de arriba era una mesa blanca con un cantil en sierra por un lado; la
  lengua, una lámina ancha y plana de bordes rectos; el turbal pintaba la vega
  de naranja; los brazos del río salían a cuadros; y desde el sitio de la
  lengua de lado, a 1.500 m, la arista sur tapaba la vista.
- **La segunda**, con la cuenca en cuenco, la lengua de un kilómetro, el
  valle torcido, el lago a su cota, la vega verde con bosquetes, los brazos
  del río más anchos y la lengua de lado mirada desde 2.300 m: valle arriba
  se lee el fiordo, el sandur con la pista, la morrena, el lago, la lengua
  gris con sus rayas y la cuenca blanca subiendo hasta los horns; desde el
  lago, el frente entrando en el agua entre las dos morrenas y el portillo
  por donde sale el río al sandur. La nieve no llega al blanco: en la foto
  del circo, lo más claro es (242, 241, 236) y no hay un píxel por encima de
  250; la nieve al sol, hacia (205, 205, 197). En final se ve una pista,
  clara con el firme oscuro dentro: el umbral de la 25 cae en el píxel 149
  de alto a dos kilómetros y en el 159 a uno, con la cámara de fuera en
  1280 × 800; desde la cabina, en el 235 y el 223, debajo de la brújula del
  parabrisas y sin que la tape. En 915 × 412, en el 93 y el 97 de fuera y en
  el 119 y el 110 desde la cabina.

**El circuito**, `verificar-circuito.mjs glaciar-royrupa`, con el JAZ 20:
la primera vez, con la pista a dos kilómetros del lago, el terreno subió el
circuito a **496 m** sobre la pista para librar las paredes —el valle se
estrechaba junto a la morrena, justo donde se vira después del despegue—.
Con la pista a tres kilómetros del lago y el valle abierto aguas abajo de la
morrena, a **250 m**, los de costumbre, por la izquierda de la 25: lo peor,
134 m sobre el terreno en la base, y los tramos llanos a 241. Las cuatro
comprobaciones en verde.

**El rendimiento**, `OGA_GPU=1 OGA_APRIETES=4 verificar-rendimiento.mjs` con
la Intel y la CPU estrangulada a ×4, con el desierto en la misma tirada:

| | puesto | aire | crucero | triángulos | tarjeta | arranque |
|---|---|---|---|---|---|---|
| desierto Yvyku'ity | 5,2 ms | 8,7 ms | 5,4 ms | 250 mil | 1,4 a 1,9 ms | 1,7 s |
| glaciar Ro'yrupa | 5,2 ms | 8,8 ms | 5,2 ms | 360 mil | 1,7 a 2,3 ms | 2,9 s |

Medianas a ×4, todas dentro de los 33,3 ms, sin un ✗. Ciento diez mil
triángulos más que el desierto, porque tiene más tierra que mallar y menos
mar alrededor, y la tarjeta tarda unas décimas más por cuadro; el tiempo de
cuadro, el mismo. El arranque, 1,2 s más: la cordillera, sus piezas y la
orilla del lago se cuentan al cargar.

**Las pruebas**, sin navegador: `glaciar-inventado.test.ts` (veintiuna) y
veintisiete ficheros de lo que toca un escenario nuevo —el terreno, la
vegetación, las aves, el hangar, los sellos, `cabe`, el cielo de cada
hemisferio, el circuito sobre el terreno, el desierto, la isla, las lagunas,
la carta, el transpondedor, el rumbo de noche y los demás de la lista—, 653
pruebas, sin cambiar un umbral. No el vitest entero.

**La segunda pasada de la cascada y la cuenca, y lo que cuenta la instructora (H313).** Desde el fiordo, la cascada era una pared lisa y clara con rayas azules verticales, el muro de una presa, y la cuenca, en la foto de la lengua de lado, una sábana blanca. En una cascada de hielo el lecho da un escalón, el hielo se acelera y se estira, y se parte en grietas **transversales al flujo**, con bloques de seracs entre ellas; al pie, la compresión las cierra y salen las ojivas, un arco claro y uno oscuro por año, **convexos aguas abajo** porque el centro corre más (Nye, *Journal of Glaciology* 2(12), 1952, para el dibujo de las grietas transversales y de borde; Nye, 1958, para las ojivas de onda y su espaciado de un año; Benn y Evans, *Glaciers and Glaciation*, 2.ª ed., 2010, de memoria y sin la página a mano). Así que la cascada baja de 700 a 420 m en medio kilómetro y no de 620 a 390 en trescientos —veintinueve grados de media y no treinta y siete, con el labio y el pie redondeados—, en filas de ciento diez metros que caen veintiocho de golpe en su grieta, convexas aguas abajo y desfasadas a lo ancho hasta media fila cada noventa metros —con la mitad, en una vista de prueba desde el fiordo, las filas se leían todavía como los escalones de un aliviadero—; los bloques, más claros que el hielo de la lengua, y la grieta de cada fila, azul oscura, en la cara que cae. Las rayas verticales eran un ruido redondo estirado por la cuesta: medido nudo a nudo, el color cambiaba más de lado que a lo largo (0,38 veces), y ahora cambia 1,7 veces más a lo largo. Las ojivas se curvaban al revés, con los bordes por delante: ahora el centro va delante, con una onda de cinco metros y el espaciado menguando de 180 a 110 m aguas abajo. Y la cuenca lleva dos nunataks, alargados en el sentido del hielo y de contorno mellado, que asoman unos setenta metros, a distinta altura de la cuenca —redondos y de techo llano, desde arriba eran dos botones, y a la misma altura, desde el fiordo, dos ojos encima de la cascada—, lomas de catorce metros en cuatrocientos, las grietas de través donde se estira hacia la cascada y las de borde a cuarenta y cinco grados apuntando aguas arriba, solo en una franja junto a la orilla de la lengua: en la cuenca, que se abre el doble que el fondo, rayaban la nieve entera. Y lo que es de la lengua —cascada, ojivas, grietas— se pinta solo en la lengua: el hielo del circo colgado de la pared norte cae a los mismos metros de eje que la cascada, y en la foto del circo salía con sus filas. La huella de cotas del meridiano no cambia; la de la cascada, nueva, sí lo guarda. La instructora cuenta el glaciar cuando se ve delante —la neviza de la cuenca y el hielo desnudo de abajo a la vista, a menos de diez kilómetros— y, ya contado, las morrenas desde arriba y a menos de cuatro, una vez por vuelo cada una y en voz las dos primeras veces del perfil (`world/lo-que-cuenta-el-glaciar.ts`); no con la regla de la ventanilla, que calla a la avioneta a menos de ocho kilómetros del campo, y el glaciar está a cinco del suyo: aquí lo que guarda el circuito es la altura, seiscientos metros sobre el campo. Y sin fase: un inventado no tiene aeródromo, así que no tiene plan de vuelo y la fase llega vacía siempre, en tierra y en el aire; con «en vuelo» a secas no se contaba nunca, y lo dijo el banco con la tarjeta de verdad —a 1.071 m sobre el campo, con hueco, nadie hablando y el glaciar a la vista, la fase en blanco—. Las fotos, con la Intel, son las mismas vistas que las de la segunda tanda, en 1280 × 800 y en 915 × 412, más las dos tarjetas saliendo en el peldaño del dibujo: la del glaciar valle arriba desde la boca del fiordo, a 1.071 m sobre el campo, y la de las morrenas desde encima de la lengua, las dos en voz. Desde el fiordo la cascada ya es un campo de bloques, gris azulado con sus grietas oscuras, y no la pared lisa; y `verificar-voces`, 130 de 130.

### Lo que no hace

- **Que el hielo se mueva**, que se desprendan témpanos del frente o que se
  vean las grietas una a una: la malla es de treinta y seis metros, y las
  grietas son color; las filas de seracs de la cascada, de ciento diez metros,
  son lo más fino que la malla dibuja en relieve.
- **Las cascadas de los valles colgados**, ni el agua del río trenzado: el
  agua del juego es una lámina, y el río es grava más oscura.
- **El viento que baja del hielo** como viento propio: el modelo de viento no
  sabe de glaciares, y no se ha tocado; lo que hay es el del parte, que va al
  mismo sitio.
- **Las nubes de los oestes**: el cielo fueguino está cubierto casi siempre, y
  el parte de siempre del escenario no trae capa.
- **Aves**: el cóndor de las aristas y el cauquén de la vega no están
  escritos.
- **Otra cosa que mar más allá de los catorce kilómetros**, como todos los
  inventados.

