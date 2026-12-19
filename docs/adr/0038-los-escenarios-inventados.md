# 0038 — Los escenarios inventados: por piezas, con su paleta, y lo de dentro de verdad

Fecha: 2026-12-19
Estado: aceptado · recoge las decisiones de H284 y H285, la isla Yvyty, que
solo estaban en el código y en `docs/pipeline-terreno.md`, y añade la enmienda
H303, el desierto Yvyku'ity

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
