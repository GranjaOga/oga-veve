# 0037 — Las misiones de servicio: la carga frágil y el reloj que no empuja

Fecha: 2026-12-19
Estado: aceptado · recoge las decisiones de H278 y H279, que solo estaban en
el código, y añade la enmienda H291, el traslado con reloj, y la H317, «El
Chaco a estima»

## Contexto

El issue #29 pide «el avión del pueblo»: misiones en las que se vuela para ser
útil y no para ser hábil, con la geografía paraguaya de protagonista. Hasta la
tanda 140 sus decisiones se fueron escribiendo en los comentarios de
`src/content/missions.ts` y `src/missions/`, sin un ADR que las juntara. Este
lo es, y empieza por resumir lo que ya estaba, para que la enmienda H291 tenga
dónde apoyarse.

## Lo que ya estaba

- **La carga frágil (H278).** Lo que se lleva tiene un estado que se ve
  dibujado: entera, golpeada o rota. Lo deciden la toma (`touchdownSinkRate`:
  suave hasta 1 m/s, golpe por encima de 2, rota por encima de 3,05, los diez
  pies por segundo de la CS-25.473) y los tirones (`loadFactor`: medio g de
  apartamiento, el de la turbulencia moderada). No castiga: la misión se cumple
  igual. Ver `missions/carga.ts`.
- **«La creciente», de Asunción a Pilar (H278)**, con la radio como carga
  frágil.
- **«La niebla», de Asunción a Encarnación y a Ayolas (H279)**: el destino
  cerrado y el desvío al alternativo, que es lo que cumple la misión.
- **El traslado, de Concepción a Asunción (H279)**: una persona al hospital,
  sin carga frágil —una persona no llega «rota»— y sin `gentle`.

Las tres misiones de servicio hablan igual: la instructora en los tres
peldaños de abajo y la voz de tierra paraguaya en el de cabina, con la
tarjeta dibujada en los cuatro. Ver `decirDeLaMision` en `game.ts`.

## Enmienda H291: el traslado con reloj

La versión avanzada del traslado del issue: un transporte urgente en el que la
urgencia y la mano suave tiran para lados opuestos, que es el dilema de un
piloto sanitario. Es `SANGRE_A_CONCEPCION`, «Sangre para Concepción».

### Qué se lleva, y por dónde

**Sangre, en una nevera, del banco de la capital al hospital de Concepción.**
El issue daba a elegir entre sangre y un órgano. La sangre se cuenta sin miedo
a quien tiene cuatro años —se dona, se guarda en frío y se lleva a quien la
necesita— y su camino de verdad es ése: de la capital a los hospitales del
interior. Un órgano viaja al revés, del donante al centro de trasplante, y su
carga frágil acabaría en un dibujo que no se puede enseñar.

**La ruta es la del traslado de H279, en el sentido de la sangre**: Silvio
Pettirossi a Concepción, doscientos kilómetros casi por el meridiano. Los dos
campos ya están en el juego, Asunción trae Concepción como destino y el juego
le pone de alternativo **Pedro Juan Caballero, a 185 km** (`elAlterno`, entre
los campos que se montan con ese vuelo: Yvytu Rape, Concepción, Pedro Juan y
Pilar). Caben el JAZ 20, el JAZ 25 y el JAZ 40; los demás no caben en los
1.862 m de Concepción y la misión no se les ofrece.

### La urgencia se gana como se gana de verdad

No volando a lo loco. Con tres cosas, que la misión dice en este orden:

1. **La prioridad del control.** Un vuelo sanitario lo dice en la casilla 18
   del plan de vuelo: `STS/HOSP`, «for a medical flight declared by medical
   authorities», o `STS/MEDEVAC`, «for a life critical medical emergency
   evacuation» (OACI, Doc 4444, PANS-ATM, apéndice 2). Aquí va **HOSP**: lo
   declara el sistema de salud y no va nadie a bordo con la vida en riesgo.
   El indicador **pide** trato especial y no lo garantiza: la OACI no fija
   cuánta prioridad da cada uno, y donde está escrito —la orden de control de
   la FAA, JO 7110.65, párrafo 2-1-4— la da a quien se identifica por radio
   como `MEDEVAC`, y a HOSP cuando lo pide de viva voz. Por eso la instructora
   dice que «la torre sabe que vamos con apuro», y no que nos deja pasar
   primero; y la voz de cabina, «HOSP en el plan». No se encontró a tiempo la
   publicación de la DINAC que lo concrete para el Paraguay; el plan de vuelo
   paraguayo es el de la OACI.
2. **La ruta directa.** No hay puntos por el camino: despegar y aterrizar en
   Concepción, con la flecha derecha a ella.
3. **No perder tiempo en tierra.** El frío corre desde que empieza la misión,
   en tierra igual que en el aire.

**Pendiente: la prioridad en la radio del juego.** El plan de vuelo del juego
no lleva la casilla 18, el indicativo no añade nada y la torre no ordena a
nadie por la prioridad sanitaria (ver el ADR 0029, «quién va primero»). Hoy la
cuenta la instructora; que la dé la radio es trabajo aparte.

### El reloj es el frío de la nevera, y se carga como el combustible

La nevera sale con **frío para el plan entero**, con la misma cuenta que el
combustible (`cargaParaElPlan`): el tramo al destino y el del alternativo a su
crucero, la maniobra de media hora y los cuarenta y cinco minutos de reserva
(OACI, Anexo 6, parte I, 4.3.6.3). Es `tiempoDelPlan` en
`flight/combustible.ts`. Los servicios de sangre cargan la nevera para el
tiempo de transporte previsto con su margen; aquí ese margen se planea como se
planea el del combustible, que es lo que el juego ya enseña.

Así **una frustrada y un desvío caben dentro**, porque para eso se planean:

| Avión | Frío al salir | El vuelo derecho | Con una frustrada y el desvío a Pedro Juan |
|---|---|---|---|
| JAZ 20 | 182 min | ~71 min, quedan 2 copos | ~132 min, queda 1 copo y 50 min |
| JAZ 25 | 192 min | ~76 min, quedan 2 copos | ~142 min, queda 1 copo y 50 min |
| JAZ 40 | 141 min | ~49 min, quedan 2 copos | ~91 min, queda 1 copo y 50 min |

Los cincuenta minutos de la última columna no son casualidad: son la maniobra
y la reserva menos el rodaje y la frustrada. Lo que no cabe es quedarse dos
horas parado o dar vueltas sin ir a ninguna parte, que es justo lo que se
quiere enseñar. Las cifras las comprueba `missions/nevera.test.ts`.

**Y una frustrada se felicita como en todas** (`vuelo.frustrada`: «¡Bien
hecho! Te fuiste al aire»), sin nada de la nevera encima: el reloj no dice
nada al irse al aire, porque no hay nada que decir.

**Quedarse sin frío no castiga.** La misión se cumple igual; la instructora lo
cuenta una vez y en calma —esa sangre vuelve al banco y sale otra— y se vuelve
a intentar.

### Cómo se ve y se oye en cada peldaño

El reloj sigue la escalera (`flight/escalera.ts`): el dibujo en los cuatro y
los números donde se abren las cifras.

| Peldaño | Se ve | Se oye |
|---|---|---|
| Guyrami (dibujo) | La nevera junto a los puntos del progreso, con **tres copos azul hielo** que se van de a uno, cada tercio del frío; el que se fue queda como un punto apagado en su sitio. La flecha a Concepción. Las tarjetas, solo dibujo. | La instructora: la presentación, el «derecho a Concepción» al despegar y el cierre; y una vez por vuelo, la toma suave, el golpe, la nevera rajada y el frío que se acaba. |
| Tukã (palabra) | Lo mismo, y una palabra en la tarjeta: «¡A Concepción!», «Concepción», «¡Llegó!». | Igual. |
| Taguato (cifra) | Lo mismo con la frase entera en la tarjeta, y **los minutos de frío** al lado de la nevera: «2 h 41», «38 min». Sin segundos y en el color del dibujo. | Igual. |
| Taguato Ruvicha (cabina) | Lo mismo, con los minutos; lo de la voz de tierra, escrito en la tira de la radio. | La voz de tierra por el interfono, con su registro: «Vuelo sanitario a Concepción, HOSP en el plan». Nadie explica la nevera: se ve. |

Nada de rojo, de parpadeo, de música ni de sacudida cuando se va un copo: el
frío se va despacio, como se va de verdad. La sacudida es del golpe, como con
la radio.

### La mano suave, como en «La creciente»

La nevera es una cosa, y es la carga frágil (`QueSeLleva = "nevera"`), con los
umbrales de siempre: golpeada, ladeada y con la tapa abollada; rota, rajada de
arriba abajo; y con la toma suave, brilla. Lo de dentro no se dibuja nunca. El
frente lleva una gota, la del cartel de donar sangre, y no una cruz: la cruz
roja es un emblema protegido, no un dibujo. Sin `gentle`: la misión no castiga.

### Las frases

Nueve, sin grabar, al final del guion y sin renumerar
(`scripts/frases-para-grabar.mjs`, `DE_LA_SANGRE` y `DE_LA_NEVERA`): seis de la
misión —la instructora y la voz de tierra— y tres de la nevera, que esperan su
toma en `ESPERAN_SU_TOMA` de `audio/por-grabar.test.ts`. El golpe es el de
siempre, `vuelo.carga.golpe`, que ya valía para cualquier carga.

### Lo medido en el vuelo entero

`OGA_MISION=sangre-a-concepcion node scripts/verificar-vuelo-entero.mjs
pettirossi taguato 12 jaz-20 concepcion`, en el puerto 5693. El banco despega
de verdad y pasa a la final de Concepción, así que el trayecto no se vuela y
el frío apenas se mueve:

- 76 de 76 comprobaciones, 6 sin medir. La misión, 2 de 2 y cumplida: la
  presentación a los 0 s, «derecho a Concepción» a los 186,5 s, ya en el
  aire, y el cierre a los 556,6 s, en tierra.
- **La nevera, con 182 minutos de frío**, los del JAZ 20 con Pedro Juan de
  alternativo: Concepción estaba montada y el plan salió entero.
- Hubo **una frustrada** por toma larga, felicitada (`vuelo.frustrada`, y el
  galón de la frustrada), y la misión se cumplió en la segunda.
- La toma, firme a 1,43 m/s: entre la suave y el golpe, así que la nevera
  llegó entera y sin celebrarlo, como tenía que ser.
- En el HUD, al acabar: entera, los tres copos y **«2 h 52»**, que es lo que
  queda de 182 minutos con 9,3 minutos de misión. El reloj se paró al
  entregar: rodando hasta el puesto ya no bajó.
- **Y destapó un fallo**: la nevera se cargaba cuando Concepción se terminaba
  de montar, con el avión ya rodando, y el tiempo en tierra de antes no
  contaba. Se arregló descontándolo al cargarla (`neveraDesde` en
  `game.ts`).

Y otra vez, ya con el arreglo y en Guyrami, el peldaño sin cifras: 79 de 79
comprobaciones, 7 sin medir, y la misión cumplida, otra vez tras una frustrada
por toma larga. Esta vez Concepción estaba montada desde el principio y la
nevera se cargó a los 0 s, con sus 182 minutos. Se llevó **un golpe en el
aire** a los 382 s —un tirón de medio g, con baches en el parte del día y la
frustrada por medio— y llegó golpeada; la toma, firme a 1,14 m/s. En el HUD,
**los tres copos y ningún número**, que es lo que pide el peldaño.

### Lo que no hace

- **Aterrizar en el alternativo no cumple la misión**, como en las demás de
  servicio salvo «La niebla». La nevera tiene frío para ese desvío, y el
  desvío se felicita, pero la misión se queda abierta. Que la sangre siga por
  carretera desde Pedro Juan sería una misión con dos finales, y no entra aquí.
- **El banco del vuelo entero no vuela el trayecto**: sube y pasa a la final
  del destino, así que el frío apenas se mueve en él. El reloj se comprueba
  sin navegador.

## Enmienda H317 (20-12-2026): «El Chaco a estima»

La cuarta del issue #29: «Mariscal Estigarribia a Bahía Negra, sin
referencias: solo rumbo y cronómetro». Es la estima de «Rumbo y reloj» (ADR
0031, enmienda H26n) llevada de un pueblo a setenta kilómetros a un vuelo de
verdad entre dos campos, y se cumple como las demás de servicio: aterrizando.
Es `EL_CHACO_A_ESTIMA` en `content/missions.ts`, con la lógica en
`missions/a-estima.ts`.

### La ruta: a Concepción, porque Bahía Negra no es un campo del juego

Lo que pide la misión es cruzar el Chaco sin nada que reconocer y acabar en
el río. Medido sobre los datos del juego, con la proyección de
`world/entre-aerodromos.ts` y los orígenes de los aeródromos:

| De Mariscal Estigarribia a | Distancia | Rumbo verdadero | Acaba en |
| --- | --- | --- | --- |
| Bahía Negra (el del issue) | ~325 km | ~052° | la orilla del río Paraguay |
| **Concepción** | **362 km** | **115°** | **la otra orilla del mismo río** |
| Asunción (la ruta que ya había) | 475 km | ~138° | la capital, con el río y la ciudad |

**Concepción** cumple lo mismo que Bahía Negra: la misma clase de distancia y
el mismo río al final, que la recta cruza **a dos kilómetros y medio de la
pista**. Asunción no: es más larga y llega a una ciudad de dos millones con
radioayudas, no a una orilla. Así que Estigarribia trae ahora dos destinos,
Asunción y Concepción (`ESTIGARRIBIA.destino`), y la nueva ruta cabe en el
mundo que ya tenía: 740 km, con el eje de Concepción a 328. El alternativo
que el juego pone para Concepción entre los campos de esa ruta es Asunción, a
200 km. Bahía Negra queda para cuando sea un escenario.

Lo que arrastra la ruta nueva:

- **Su pasillo de ortofoto**: la ruta entra en `RUTAS_DE_PARAGUAY`
  (`world/cobertura-de-teselas.ts`) y sus teselas están bajadas —182 de z12
  y 404 de z13, 6,5 MB de Sentinel-2—, como las de las demás rutas.
- **El alternativo de Asunción, desde Estigarribia**: era el propio campo de
  salida, a 475 km por el Chaco, porque no había otro entre los campos de la
  ruta; ahora es Concepción, a 200. Con él el JAZ 40 ya lleva el plan de
  Estigarribia a Asunción en el depósito (253 de sus 280 kg); de Asunción a
  Estigarribia sigue sin llegar con la reserva, porque el alternativo de
  Estigarribia es Concepción, a 361 (289 kg). Lo dice `hoja-de-carga.test.ts`.

**Lo que se ve, o no, por el camino**:

- A los 69 km la recta pasa a **4,3 km de Filadelfia**, la colonia que la
  ortofoto pinta en cuadrícula. No tiene modelo ni ciudad: es la misma que el
  ejercicio de la estima usa de destino.
- Después, **doscientos ochenta kilómetros de espinal y palmar** sin un río,
  una loma ni una carretera que lleve. La Transchaco va al sureste por Pozo
  Colorado, y la ruta de Pozo Colorado a Concepción corre setenta kilómetros
  al sur de la recta y solo se junta con ella al llegar. El relieve lejano
  del Chaco es una mesa.
- Y **el río Paraguay**, que es lo primero que se reconoce. El juego lo tiene
  como la línea de Natural Earth que dibuja el plano (`ui/rios.ts`), y la
  misión lleva sus vértices del 22,9 al 23,9 sur llevados al mundo de
  Estigarribia: ciento quince kilómetros de orilla. Como el río corre de
  norte a sur y se llega desde el oeste, se cruza aunque el viento aparte
  veinte kilómetros.

### Lo que se esconde, lo que se ve y cuándo se cumple

- **En tierra**, con la misión puesta: el cronómetro con el plan entero —el
  rumbo corregido por el viento que sopla y el tiempo, con la misma cuenta del
  ejercicio, `colocacionDeLaEstima`— y el disco lleno y quieto. La verdadera
  del plan es la de la tabla a la altura de crucero del plan de vuelo, que es
  a la que se cruza.
- **Sin GPS a la vista mientras dura la estima**: el plano no pinta el avión
  ni su estela, la tarjeta de casa va sin aguja ni distancia
  (`casa--sin-gps`) y **no hay señal del objetivo** —ni la columna en el
  mundo ni la aguja—: `sitioDeLaMision` da nada. Lo que sí hay es **la marca
  de la brújula en el rumbo del plan** (`aDondeVoy`), lejos, como el norte de
  «La brújula baila»: es lo que un piloto pone en el direccional.
- **El reloj arranca al despegar**, encima del campo, que es el único punto
  que se sabe dónde está; la instructora lo dice entonces.
- **Al llegar a tres kilómetros del río**, la instructora dice que es el río
  Paraguay, lo primero que se reconoce, y la tarjeta enseña **dónde quedó
  Concepción** mirada desde el morro, con los dibujos de la estima —delante,
  a un lado, detrás o debajo— y, desde Taguató, lo lejos escrito delante
  («A 5,4 km»). Ahí se acaba la estima: el plano vuelve a saber dónde está el
  avión, vuelven la aguja y la señal, y el cronómetro se recoge.
- **Si el río no sale**, porque se voló para otro lado, el GPS vuelve a los
  diez minutos de llegar el reloj a cero (`DE_GRACIA`): perderse no deja a
  nadie sin carta para siempre.
- **Se cumple aterrizando en Concepción**, también tras una frustrada: el
  reloj no se vuelve a poner por irse al aire, y la misión espera el
  aterrizaje como en las demás. Sin `gentle`.

**Se vuela en los cuatro peldaños**, como las otras de servicio, y el
cronómetro sigue la escalera: **por debajo de Taguató, el disco solo**
(`cronometro--sin-cifras`), que se lee sin leer, y el rumbo lo lleva la marca
de la brújula; desde Taguató, el rumbo y los minutos. El reloj escribe la hora
delante desde la hora («1:39:07»), que con la avioneta es hora y media.

### Los aviones, por su alcance y su sitio

Los que caben en los 1.862 m de Concepción son el JAZ 20, el JAZ 25 y el JAZ
40, que además son los de esferas, los de la estima. De ellos, **el JAZ 25 no
lleva el plan en el depósito**: el tramo, los 200 km del alternativo, la
maniobra y la reserva le piden más de lo que le cabe
(`combustibleDelPlan` contra `loQueCabe`). No se le ofrece: la misión dice sus
aviones (`Mission.aeronaves`), y `missionsFor` y la dirección (`?mision=`) lo
respetan. Con el viento del sitio, del 010 a ocho nudos:

| Avión | HDG | Corrección | Tiempo | Sin corregir, se aparta |
| --- | --- | --- | --- | --- |
| JAZ 20 | 124 | −3,8° | 99 min | 23,6 km |
| JAZ 40 | 125 | −2,3° | 62 min | 14,6 km |

(Con la crucero de la ficha; en el juego, con la de la tabla a la altura del
plan.)

### Las frases

Ocho, grabadas y al final del guion sin renumerar (`DEL_CHACO_A_ESTIMA` en
`scripts/frases-para-grabar.mjs`): cuatro de la instructora —la presentación,
el rumbo al despegar, el río y el cierre— y cuatro de la voz de tierra para el
peldaño de cabina. En castellano paraguayo y en inglés; el guaraní, como las
demás. Las de tierra que salían por encima de sus dieciséis caracteres por
segundo se apartaron y se regrabaron más despacio, con los mismos ajustes de
la voz.

### Lo que se prueba sin navegador

- `content/el-chaco-a-estima.test.ts`: que la misión se ofrece en
  Estigarribia y acaba aterrizando en Concepción, que Estigarribia trae como
  destino y se monta con el vuelo; los 362 km a 115° dentro del mundo; el
  círculo de aterrizaje que abarca la pista; que el río de la misión son
  vértices de la línea del plano (a menos de 2 m) y que la recta lo ve a
  menos de ocho kilómetros de la pista, con el campo a menos de tres de la
  orilla; que los aviones son los que caben y llevan el plan (el JAZ 20 y el
  JAZ 40, y el JAZ 25 no, ni sin avión); que el plan corrige a la izquierda
  con el viento del 010. Y **volado con un piloto de cinemática**: con el
  rumbo del cronómetro, en tierra no corre nada y el GPS está escondido; al
  despegar arranca el reloj; llega al río con Concepción delante y apartado
  de la recta menos que el medio grado del redondeo (2,8 km la avioneta), con
  el reloj a menos de tres minutos de cero, y el GPS vuelve. Con el morro en
  la recta sin corregir, el viento lo aparta más de ocho kilómetros y
  Concepción queda a la izquierda, del otro lado del viento. Volando al
  revés, el GPS vuelve a los diez minutos del cero sin río. Y cumplida la
  misión, todo vuelve.
- `ui/cronometro.test.ts`: el reloj con la hora delante desde la hora.
- Las dos fallan sin el cambio: la primera no encuentra
  `missions/a-estima`, y la segunda escribe «60:00».
- Y la ruta nueva en lo que ya había: `world/destinos.test.ts`,
  `world/cobertura-de-teselas.test.ts`, `flight/hoja-de-carga.test.ts` y las
  demás que recorren las rutas, en verde.

### Lo medido en el juego

`scripts/ver-el-chaco-a-estima.mjs`, en el puerto 5693, con la Intel por
ANGLE (`OGA_GPU=1`), el JAZ 40 en Taguató y el reloj por dieciséis. El banco
mira lo escondido en tierra, coloca el avión encima del campo a la altura
del plan con el morro en el rumbo, pone el automático y deja correr el reloj
hasta el río; después lo posa en la pista de Concepción, parado.

El plan que sale en el juego: **HDG 125**, 113,0° verdaderos para un curso de
115,3° (corrección −2,4° con el 010 a ocho nudos), 362,5 km, **64,1 min** a
181 nudos de la tabla, que es la verdadera de crucero a los 5.182 m del plan
de vuelo de ese tramo. El viento del modelo, el del plan: ocho nudos hacia el
200.

| Tirada | Verdadera media | A los 64 min (cero) | Lo más apartado de la recta | El río |
| --- | --- | --- | --- | --- |
| Con el rumbo del plan y el gas sosteniendo la del plan (a fondo) | 168 kt | sin río todavía | **2,1 km** | a los **68,6 min**, con Concepción **delante a 5,1 km**; 12 de 12 |
| Con el rumbo del plan y tres cuartos de gas | 146 kt | sin río | 4,3 km | no salió: a los 74,1 min, el GPS de vuelta sin verlo |
| **Sin corregir**, el morro en la recta, tres cuartos de gas | 146 kt | sin río | **17,9 km**, al sur | no salió |

Lo que dice:

- **Lo que se esconde, escondido**: en tierra y volando, la tarjeta de casa
  sin aguja ni distancia (`casa--sin-gps`), sin señal del objetivo y la marca
  de la brújula en el rumbo del plan (113,0° verdaderos); el cronómetro con
  «HDG 125° · 1:04:04 · Concepción» y el disco lleno, y a mitad, medio disco
  y «32:01». Al ver el río, la tarjeta de casa vuelve con «SGCO · 4,8 km», el
  cronómetro se recoge y la tarjeta enseña el dibujo de Concepción delante
  con «A 5,1 km» escrito delante de la frase. Las capturas lo enseñan.
- **Lo que se separa de la recta**: sin corregir, el viento lo apartó 17,9 km
  en 74 minutos, que es su costado —7,97 nudos— por el tiempo: 18,2 km. Con
  el rumbo del plan, 2,1 km en 362: el medio grado del redondeo y lo que se
  fue el giróscopo, que el juego hace precesar (H26r): en las tiradas de tres
  cuartos de gas la tarjeta pidió ponerlo en hora («3° apart»), y el
  automático, que vuela por él, se llevó el error.
- **Si llega**: llega, y con el río a la vista ya se sabe dónde se está. Y
  posado en Concepción la misión se cumple y la instructora dice el cierre.
  En las tres tiradas, sin errores en la página.
- **Y una cosa que no es de la misión, pero que la misión destapa**: la
  verdadera de la tabla a 5.182 m (181 nudos) es más de lo que el JAZ 40 da
  ahí ni a fondo (168). Así el reloj llegó a cero 4,5 minutos antes que el
  río. Con la avioneta y a mil quinientos pies, la tabla y el vuelo casaban
  (H26n). Es `velocidadDeCrucero` en altura, no la estima; con la del vuelo,
  el plan habría salido en 69 minutos.

Y **el vuelo entero, aterrizando de verdad**:
`OGA_MISION=el-chaco-a-estima node scripts/verificar-vuelo-entero.mjs
estigarribia taguato 12 jaz-40 concepcion`, en el mismo puerto y la misma
tarjeta. El banco arranca, rueda, hace el back-taxi de Estigarribia, despega
y pasa a la final de Concepción, así que el tramo no se vuela: lo de arriba
es lo que lo mide. Al despegar, el plan (HDG 125, 64,1 min) y «ya corre el
reloj»; al cruzar a la final, el río; **una frustrada por toma larga**, y la
misión **cumplida, 2 de 2**, en la segunda, con una toma firme a 1,31 m/s y
el cierre de la instructora. 76 de 77 comprobaciones: la que falla es el
tráfico de Concepción, que la torre no tenía a nadie, y no es de la misión.

### Lo que no hace

- **Bahía Negra**, mientras no sea un campo del juego.
- **La velocidad sobre el suelo del tablero** («GS»), que seguía a la vista
  mientras duraba la estima: escondida desde la H319, ver abajo.

### H319 (20-12-2026): la tabla, la GS y el tráfico de Concepción

- **La tabla no prometía de más: el banco volaba con el tren fuera.**
  `controles().tren` es la posición, no la orden; la palanca seguía abajo
  desde el suelo y el tren volvía a salir. Con las patas fuera el modelo da a
  fondo 168 nudos a 17.000 ft, los del banco; limpio, 192, y con el gas de la
  tabla, sus 182. Medida contra el modelo en toda la flota y en cada nivel
  que puede elegir el plan, hasta el techo de su ficha, la tabla cuadra a
  menos de un 1 % (`gas-que-toca.test.ts`; ver la H39a del ADR 0031), y los
  cruceros salen de sus manuales: el JAZ 40, 189 nudos al 75 % (*Plane &
  Pilot*, sin altura; la hoja de especificaciones de Piper del Seneca II, que
  solo se ha podido leer a medias, pone ese 75 % a su altura óptima, 20.000
  ft), y el modelo a su techo de 18.000, 183. Sin cambio en la tabla, ni en
  el modelo, ni en la altura del plan: un bimotor con turbo, que da toda su
  potencia hasta 12.000 ft, cruza a 17.000 con oxígeno, como el de verdad.
  El banco pide el tren (`pedirTren`), ya en el aire, y mira que va dentro
  todo el camino. Volado otra vez con el JAZ 40, en el 5693 y con
  la Intel: **19 de 19**, 181 nudos de media con 0,88 de gas —el de la
  tabla—, el tren dentro y la GS y el trayecto escondidos en las 848
  muestras sin GPS, y **el río a los 63,4 minutos de un plan de 64,1**, con
  Concepción delante a 5,6 km y a 0,86 km de la recta. El banco pide que
  salga a minuto y medio del reloj como mucho: el río queda unos cinco
  kilómetros y medio antes del campo, un minuto a esa velocidad, y el medio
  grado del redondeo y lo que se va el giróscopo ponen el resto.
- **Sin GPS, ni la GS ni lo que la delata**: el cuadro no escribe la
  velocidad sobre el suelo ni enseña la barra de rodar, ni el viento ni las
  millas de la pantalla de navegación (`loQueDaElGps`), y la tarjeta de casa
  esconde la barra del trayecto con su avioncito y calla las millas y los
  minutos que quedan. Vale para las tres que esconden el GPS: esta, «Rumbo y
  reloj» y el GPS de panel sin señal. Vuelve con el GPS.
- **El tráfico de Concepción no era de la ruta nueva.** Sondeado en el mundo
  de Estigarribia, la frecuencia de Concepción se monta al cambiar de campo,
  con sus dos aviones, y en cuanto puede hablar dibuja a los suyos; desde
  Asunción, la misión de la sangre lo oía y lo veía el 19-12 con el JAZ 20
  (219 muestras). Lo que callaba era la llegada: con el avión cruzado a la
  final de diez kilómetros la frecuencia calla en tu final (`CALLADAS`), el
  que sale se retiene por ti y el que llega puede esperar detrás de tu
  llegada (`noCabeTodavia`), y eso puede durar hasta aparcar. El banco solo
  daba por no medido lo que crecía la retención más larga, y en la H317 no
  creció: no se sabe si porque la retención fue en tierra, donde no corre, o
  porque los dos esperaban sin que nadie los retuviera. Ahora apunta, muestra
  a muestra, los dos de la frecuencia y quién los retiene, y una frecuencia
  montada y callada por tu llegada se da por no medida, como la retención;
  sigue siendo fallo la que no es la de allí o no tiene a quien le tocara
  hablar. Volado otra vez, el vuelo entero de Estigarribia a Concepción con
  la misión, en el 5693 y con la Intel: **76 de 76**, seis sin medir, la
  misión cumplida en la segunda tras una frustrada por toma larga (firme a
  1,25 m/s), y el tráfico de allí, sin medir por la retención de siempre: la
  torre tuvo al que salía 200 s esperando por ti y nadie más habló.

