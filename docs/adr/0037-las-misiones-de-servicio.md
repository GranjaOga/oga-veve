# 0037 — Las misiones de servicio: la carga frágil y el reloj que no empuja

Fecha: 2026-12-19
Estado: aceptado · recoge las decisiones de H278 y H279, que solo estaban en
el código, y añade la enmienda H291, el traslado con reloj, la H317, «El
Chaco a estima», la H320, «Cruzar la cumbre», la H323, «La yerba al
mercado», la H325, «El Chaco a estima» hasta Bahía Negra, y la H327, Fuerte
Olimpo de alternativo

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

### La ruta: a Concepción, mientras Bahía Negra no fue un campo del juego

*Desde la H325 la misión va a Bahía Negra, que lo es desde la H324 del ADR
0010: ver abajo. Lo de aquí queda como se decidió entonces.*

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

- **Bahía Negra**, mientras no fuera un campo del juego: hecho en la H325.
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

## Enmienda H320 (20-12-2026): «Cruzar la cumbre»

La séptima del issue #29: «Cruzar la cordillera — elegir altura y lado, onda
contra rotor». Es `CRUZAR_LA_CUMBRE` en `content/missions.ts`, con la lógica
en `missions/cruzar.ts`, y se cumple como las demás de servicio: aterrizando.

### La ruta: de Los Rodeos a Tenerife Sur, porque el Paraguay no tiene la montaña

En el Paraguay no se ha medido que los cerros levanten onda ni salto en el
relieve del juego, y allí no hay inversión del alisio que atrape la capa de
abajo (ADR 0011, H256: la onda es la de una capa). En Canarias sí, y
es donde la física del juego ya los da, medidos a sotavento de Tenerife con el
alisio y su inversión (ADR 0011, H253 a H262). De los campos del juego, el par
que cruza una isla alta es el de la primera ruta del juego, **de Los Rodeos a
Tenerife Sur**, «por encima de la cumbre o por la costa»: 53,7 km al 205°
verdadero, de 633 m a 64 m. Tenerife Sur es destino de Los Rodeos y se monta
con el vuelo.

Medido sobre el relieve del juego (`data/terrain`, con `relieveDe`, y la
cuenta de `flight/ondas.ts` en Node con la rejilla centrada a mitad de la
recta), con el día de abajo:

| Camino | Por dónde | Largo | Altura | Lo que da el aire (Node) |
| --- | --- | --- | --- | --- |
| **Por arriba** | la recta | 53,7 km | 6500 ft (1981 m) | ni salto ni rotor; la onda, de −0,86 a +0,37 m/s |
| **Por el lado** | sale por Santa Cruz a 1000 m y baja por la costa este, sobre el mar a 3–8 km de la orilla | 70,7 km | 1500 ft (457 m) sobre el mar | sobre el mar, ni salto ni rotor; al salir por Santa Cruz, 0,1 m/s |
| **Bajo por sotavento** | la recta, a mil pies del suelo | 53,7 km | de 650 a 1500 m | el salto, 0,44 m/s en el valle de Güímar (km 13) y de 0,43 a 1,18 en las faldas de encima de Granadilla (km 34 a 36) |

La recta no pasa por el Teide: va por la falda este de la Dorsal, y lo más
alto que cruza son 1202 m, a los 23 km. Por eso **la capa del alisio cruza
esos pasos en crítico** —por debajo de lo que la capa rodea, 1589 m con este
viento, y por encima de lo que la hace saltar, 306 m— y vuelve con su salto
pegada a la ladera de abajo del viento: es el sitio y el lado que el *Aviation
Weather Handbook* da para el rotor, «near or below ridge level on the
downwind side of the mountain» (FAA-H-8083-28, 16.2.5). Por encima del techo
de la inversión el salto es cero (H262: entero hasta la base, a cero en el
techo) y queda la onda de una capa, que en la recta sube y baja menos de un
metro por segundo. Sobre el mar,
lejos de la ladera, no hay salto: el de la capa se queda en las faldas.

**Las cartas.** Los puntos de notificación visual de Los Rodeos y de Tenerife
Sur (la carta VFR de Canarias de ENAIRE y la AD 2.22 de cada campo) **no están
en el repositorio**, y no se han metido: los caminos se dan por la geografía,
la costa y la cumbre, y no por esos puntos. Lo que sí está y se usa es lo que
el AIP de los dos campos dice del alisio, citado ya en la H262 del ADR 0011:
en Los Rodeos, turbulencia y cortante en la corta final de la 30 con vientos
del norte de más de doce nudos (AD 2.23, 23.3), y en Tenerife Sur, cortante
orográfica en la final de la 07 con el alisio (AD 2.23, 23.2).

### El día: alisio de diciembre, del 030 a diecisiete nudos

`ALISIO_DE_DICIEMBRE`, `METAR GCXO 201200Z 03017KT 9999 FEW020 SCT025 15/10
Q1018`, que la misión trae (`Mission.dia`) y que `tiempoPedido` pone antes del
parte de hoy: lo que se enseña depende del viento, y el de hoy podría ser la
calma. Lo pedido a mano en la dirección (`?metar=`, `?viento=`) va por delante de
él.

- **El viento.** Diecisiete nudos del nordeste, dentro de los quince a veinte
  que pide la onda en la cumbre, «at least 15 to 20 knots at mountaintop
  level» (*Glider Flying Handbook*, FAA-H-8083-13B, p. 9-21), y por debajo de
  los veinte con los que la H262 midió el salto: un alisio fuerte, no uno de
  temporal. El juego tiene un solo viento para todas las alturas, así que es
  también el de la cumbre.
- **La inversión**, la de los sondeos de Güímar del mes (`inversionDelDia`):
  base a 1379 m, 235 m de grosor y 5,5 K de salto; su techo, a 1613 m
  (5300 ft). La capa de abajo sale con `F` = 0,55: salta desde 306 m y llega
  a 1589.
- **La capa húmeda** del parte de la H262, la del mar de nubes.
- **Lo que pesa en los aviones**: en Los Rodeos el alisio llega de través a
  la 12/30, 17 nudos; en Tenerife Sur, 10,5 sobre la 07. Ver abajo.

Con veinte nudos el salto de la recta llegaba a 1,4 m/s y salía también al
dejar Los Rodeos por Santa Cruz (0,9 a 1,1 a 450 m); con quince, a 0,7. Con
diecisiete, de 0,4 a 1,2, y la salida por Santa Cruz a mil metros, 0,1.

### Lo que hace la misión, y lo que no

- **En tierra**, la presentación con la tarjeta de los tres caminos
  (`cumbre-tres-caminos`): la isla desde arriba, el alisio entrando por el
  nordeste y los dos campos, con los tres caminos que se distinguen por el
  trazo y no por el color —el de arriba, una onda lisa; el del lado, una curva
  por el mar; el de abajo, en zigzag—. Se dibuja en los cuatro peldaños. La
  elección se hace en tierra mirándola, como en un briefing: la tarjeta no
  tiene botones ni el plan cambia con ella. Lo que el juego distingue es lo
  que se hace volando.
- **La raya** (`RAYA_DE_LA_CUMBRE`) cruza la isla de mar a mar, de través a
  la recta por su mitad: del noroeste, al norte de Teno, al estesureste, sobre
  el mar frente a Fasnia, por encima del Teide. Cualquier camino de un campo al
  otro la cruza. Al cruzarla hacia Tenerife Sur se mira **por dónde**: sobre
  el mar es **por el lado**; con mil pies sobre lo más alto del suelo y del
  techo de la inversión, **por arriba**; y si no, **bajo**. Los mil pies
  (`MARGEN`) son los del SERA sobre lo poblado (SERA.5005 f) y el margen que
  se lleva sobre una cresta; no se ha leído una cifra del vuelo en montaña
  que valga para todos los aviones. Por arriba y por el lado se felicitan con
  su dibujo (`cumbre-por-arriba`, `cumbre-por-el-lado`); bajo no se dice:
  lo cuenta el aire. Volverse hacia casa no es cruzar, y el mismo camino
  otra vez no se vuelve a decir.
- **El meneo** es lo que sacuden en el avión el salto de la capa de abajo y
  el rotor, el σ_w del modelo que mueve el aire (`Game.saltoAhora` y
  `rotorAhora`), no otro número. Cuando pasa de lo ligero de `nivelDe`
  (0,4 m/s) durante dos segundos, la instructora cuenta qué es y qué se hace,
  con el dibujo del remolino en la falda de abajo del viento
  (`cumbre-meneo`): «Tranquilo: apretá el cinturón y salí hacia el mar, o
  subí por encima de la capa». Una vez por vuelo.
- **Salir.** Tras el meneo, si el avión hace lo que se hace —sube por encima
  de la capa o se aparta sobre el mar— y el aire se calma cinco segundos, se
  felicita (`cumbre-salir`): «Apartarse o volverse también es ganar». Si el
  meneo se acaba solo porque cambió la ladera, no se felicita nada.
- **Se cumple aterrizando en Tenerife Sur** por cualquier camino, también
  tras una frustrada. Sin `gentle`, sin carga frágil, y nada castiga: el meneo
  es la consecuencia, y se ve y se siente.

En el peldaño de cabina lo dice la voz de tierra de Canarias, con su registro corto
(«Turbulencia a sotavento, debajo de la inversión. Nos apartamos de la
ladera.»). En Tukã, la palabra de la tarjeta.

### Los aviones, por su techo, su viento de través y su sitio

Los que caben en las dos pistas son todos. Lo que decide es el día: con el
alisio de través a la 12/30 de Los Rodeos, 17 nudos, **el JAZ 20 queda por
encima de sus quince demostrados** (Cessna 172R) y no se le ofrece, por la
misma regla que la final con viento cruzado (`CRUZADO_DEMOSTRADO`). El JAZ 25,
el fumigador, no tiene techo leído en una fuente y no se puede decir que llega
por arriba. Quedan **el JAZ 40** (17 demostrados, techo de 25.000 ft) y **el
JAZ 50** (25 y 25.000), los dos sin presurizar, que vuelan a la altura de la
capa del alisio y del salto. Los de cabina presurizada cruzan las islas por
encima de todo, en aerovía, y los tres caminos no son los suyos. La prueba
mira que los de la lista salen y llegan con ese viento de través y tienen
techo por encima de los 6500 ft.

### Las frases

Doce, grabadas y al final del guion sin renumerar (`DE_CRUZAR_LA_CUMBRE` en
`scripts/frases-para-grabar.mjs`): seis de la instructora —la presentación,
por arriba, por el lado, el meneo, salir y el cierre—, de 15,6 a 17,5
caracteres por segundo, y seis de la voz de tierra para el peldaño de cabina,
**la de Canarias**, como en Teno: es Tenerife. Con su velocidad de siempre
salían a 16-21 caracteres por segundo, por encima de sus 13 a 16; se
apartaron y se regrabaron más despacio (0,75), con los ajustes que tiene
guardados la voz, y quedaron de 13,3 a 15,8. Las de la instructora, a 0,9,
cayeron dentro a la primera. En castellano paraguayo y en inglés; el
guaraní, como las demás.

### Lo que se prueba sin navegador

`content/cruzar-la-cumbre.test.ts`:

- la misión está en la lista, se ofrece en Los Rodeos al JAZ 40 y al JAZ 50 y
  no al JAZ 20, al JAZ 25 ni sin avión; acaba aterrizando en Tenerife Sur, que
  se monta con el vuelo, y el círculo de 1700 m abarca los 3195 m de pista;
  la recta, 53,7 km al 205°;
- la raya: sus dos puntas sobre el mar, un campo a cada lado y más de dos mil
  metros de isla debajo;
- el día: del 030 a 17 kt, la inversión de diciembre con su techo a 1613 m,
  la capa con `F` = 0,55 y pasos que la hacen saltar; los aviones de la lista
  salen y llegan con ese viento de través y llegan por arriba con su techo,
  y el JAZ 20 no;
- **el aire, con la física que ya hay** (la cuenta de `ondas.ts` sobre el
  relieve del juego): por arriba, a 6500 ft, ni salto ni rotor en toda la
  recta; por la costa, sobre el mar a 1500 ft, tampoco; bajo, a mil pies del
  suelo por la recta, el salto pasa de lo ligero;
- **la misión, volada con un piloto de cinemática**: en tierra no pasa nada;
  por arriba cruza por arriba sin meneo; por la costa, por el lado; bajo, el
  meneo se explica una vez y la raya se cruza bajo sin decirlo; subiendo por
  encima de la capa tras el meneo se felicita la salida, y si el meneo se
  acaba solo, no; volverse hacia casa no cuenta y el mismo camino no se
  repite; cumplida, nada.

Fallan sin el cambio: no encuentran `CRUZAR_LA_CUMBRE` ni `missions/cruzar`.

### Lo medido en el juego

`scripts/ver-cruzar-la-cumbre.mjs`, en el puerto 5693, con la Intel por
ANGLE (`OGA_GPU=1`), el JAZ 40 en Taguató, el reloj por cuatro y la misión
puesta. Cada camino, en su página: el avión se coloca al principio de cada
tramo, a su altura y con el morro en su rumbo, con el automático, el tren
dentro y el gas que sostiene. El día de la misión llega en las tres: del 030
a 17,0 kt, `N` = 0,0102 s⁻¹ y la inversión a 1379 m con 235 m de grosor.
Por tramos de dos kilómetros, lo que sacuden el salto y el rotor (σ_w), el
meneo entero del aire (σ, el de `cuantoSeMueve`: la mecánica del relieve, el
camino, la térmica y lo demás, con el salto y el rotor dentro), lo que suben
la onda y la ladera, y las ges.

| Camino | Volado | Salto (σ_w) | Rotor | Meneo entero (σ) | La onda | Las ges | Lo que dijo la misión |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Por arriba**, a 6500 ft | 45,7 km, 491 muestras | **0** en toda la recta | 0 | 0 en 21 de 23 tramos; 0,70 y 0,40 al pasar la loma de 1202 m, a 767 m de ella | de −0,84 a +0,43 m/s | de 0,73 a 1,12 | cruzó la raya por arriba (1979 m sobre 948 m de suelo) y felicitó |
| **Por el lado**, sobre el mar a 1500 ft | 57,5 km, 663 | **0** sobre el mar; 0,10 al salir por Santa Cruz | 0 | 0,31 sobre el mar; de 0,77 a 1,53 al salir por encima de Santa Cruz | de −0,17 a +0,22 | de 0,77 a 1,24 casi siempre; de 0,44 a 1,48 en los últimos doce kilómetros | cruzó por el lado (456 m, sobre el mar) y felicitó |
| **Bajo**, a mil pies de la ladera | 43,7 km, 511 | **de 0,28 a 0,60** en el valle de Güímar (km 8 a 14) y **de 1,15 a 1,29** en las faldas de encima de Granadilla (km 30 a 34); 42 muestras por encima de lo ligero | 0 | **de 1,39 a 1,89** en todos los tramos | de −1,09 a +0,43 | **de 0,17 a 1,58**; 0,17 al pasar la loma, con la ladera subiendo 2,6 m/s y la onda bajando 1,0 | explicó el meneo a los 127 s (0,49 m/s), cruzó bajo (1261 m sobre 893) sin decirlo y, al subir a 6500 ft, felicitó la salida |

Los kilómetros, desde donde empieza cada camino: la recta, a 2,7 km de Los
Rodeos (el valle de Güímar queda así de 10,7 a 16,7 km del campo, y las
faldas de Granadilla, de 32,7 a 36,7). Dos tiradas, iguales en el aire; la
tabla es la segunda, con las ges ya sin los arranques de cada tramo. **15 de
15** comprobaciones en las dos y ningún error en las páginas.

Lo que dice:

- **El aire distingue los tres caminos con la física que ya había, sin
  números puestos a mano.** Por arriba, ni salto ni meneo salvo al pasar la
  loma; por el lado, sobre el mar, un meneo de 0,31 que no es del salto; y
  bajo, el meneo moderado de punta a punta (de 1,38 a 1,89, por encima del
  1,15 de `nivelDe`) con el salto encima en dos sitios.
- **Lo que menea bajo no es solo el salto.** A 330–500 m de la ladera, con 17
  nudos, la mecánica del relieve ya sacude moderado en todo el camino; el
  salto se suma donde la capa salta (H262: no se suman, sacude el más fuerte
  de los dos). La instructora habla del salto y no de la mecánica: el meneo de
  la misión cuenta solo lo que sacuden el salto y el rotor, y saltó al pasar
  de 0,4. Con lo que se dice —«salí hacia el mar, o subí por encima de la
  capa»— se sale de los dos.
- **Por el lado no es liso del todo**: al salir de Los Rodeos por encima de
  Santa Cruz, a mil metros y a 500–850 m del suelo, la mecánica de la ciudad y
  de las faldas de Anaga sacude de 0,77 a 1,34, aunque el salto se quede en
  0,10. Es lo que da el juego, y el camino del lado sigue siendo el tranquilo
  en cuanto se está sobre el mar.
- **Rotor, ninguno** en los tres, como en la H255 a la H262: con este día y
  este relieve, lo que sacude a sotavento de Tenerife es el salto de la capa
  de abajo. La misión lo dice así: no nombra el rotor.
- **Las ges**, sin los diez primeros segundos de cada tramo, que son el
  automático recogiendo el avión recién colocado (en la primera tirada, con
  ellos, bajo daba de 0,33 a 1,74 y por el lado de 0,52 a 1,59): por arriba,
  de 0,73 a 1,12; por el lado, de 0,77 a 1,24 casi todo el camino; bajo, de
  0,17 a 1,58. Bajo los tramos son de dos kilómetros, diecisiete segundos de
  vuelo después de quitar los diez, y algo del arranque puede quedar dentro.
- **El día llega**: el alisio del 030 a 17,0 kt y la inversión de diciembre
  en las tres páginas, sin parte a mano.

Y **el vuelo entero, aterrizando de verdad**:
`OGA_MISION=cruzar-la-cumbre node scripts/verificar-vuelo-entero.mjs
tenerife-norte taguato 12 jaz-40 tenerife-sur`, en el mismo puerto y la misma
tarjeta, sin parte a mano: el viento del vuelo es el de la misión, del 030 a
17 kt, con 15 °C. El banco arranca, rueda, despega de Los Rodeos con ese
viento de través y pasa a la final de Tenerife Sur, así que los caminos no
los vuela: lo de arriba es lo que los mide. **75 de 75** comprobaciones y seis
sin medir, las de siempre de un vuelo sin historia ni frustrada y las dos de
la aguja, que con una misión lleva a su objetivo. La presentación al
empezar, una toma suave a 0,24 m/s, 366 m pasado el umbral de la 07, y la
misión **cumplida, 2 de 2**, con el cierre de la instructora a los 564 s.

El vuelo entero destapó una cosa: **al saltar a la final, el banco cruzaba la
raya**, y la misión lo daba por cruzada bajo (a 594 m, sobre 34 m de suelo).
No se decía, porque bajo no se dice, pero por encima del mar habría
felicitado por la costa a quien no la había volado. Ahora, entre dos pasos,
más de dos kilómetros (`SALTO`) es aparecer en otro sitio y no cuenta como
cruzar: ni a ×16 se anda tanto en un fotograma. Lo prueba
`cruzar-la-cumbre.test.ts`, que falla sin el cambio. Volado otra vez con el
arreglo: **75 de 75**, las mismas seis sin medir, la misión **cumplida, 2 de
2**, con la presentación y el cierre de la instructora y ningún cruce
apuntado al saltar a la final; esta vez la toma fue firme, a 1,58 m/s, con un
bote de 0,3 s, 307 m pasado el umbral.

### Lo que no hace

- **La tarjeta no tiene botones**: la elección se hace en tierra mirando el
  dibujo de los tres caminos, como en un briefing, y el plan de vuelo no
  cambia con ella. El juego reconoce el camino por lo que hace el avión y lo
  que le hace el aire, no por lo que se tocó.
- **Los puntos de notificación visual** de Los Rodeos y Tenerife Sur, que no
  están en el repositorio.
- **El rotor**: con la física del juego no sale en Canarias (H255 a H262); lo
  que sacude es el salto de la capa de abajo, y la misión no nombra el rotor.
- **La mecánica del relieve no tiene frase de la misión**: menea bajo y al
  salir por encima de Santa Cruz, y la instructora solo habla del salto.
  Lo que dice que se haga saca de los dos.
- **El JAZ 20** con este día: diecisiete nudos de través en Los Rodeos pasan
  de sus quince demostrados.

## Enmienda H323 (21-12-2026): «La yerba al mercado»

La segunda del issue #29: «Coronel Oviedo a Villarrica, con el Ybytyruzú de
pared a la izquierda». Los dos campos entraron con la H321 del ADR 0010, con
el parche de relieve de la cordillera. Es `LA_YERBA_AL_MERCADO` en
`content/missions.ts`, con la lógica en `missions/pilotaje.ts`, y se cumple
como las demás de servicio: aterrizando.

### Lo que se enseña: navegar mirando afuera

Veinticinco kilómetros entre dos campos de interior, sin radioayudas ni
torre en ninguno de los dos. Lo que hace un piloto de verdad en un tramo así
es lo que el *Pilot's Handbook of Aeronautical Knowledge* llama *pilotage*:
«navigation by reference to landmarks or checkpoints» (FAA-H-8083-25C,
cap. 16, «Navigation», apartado «Pilotage»). Las referencias buenas son las
que se ven de lejos y no se confunden —una sierra, una carretera, un pueblo—,
y lo que se lee de ellas es **dónde quedan respecto del morro**, que en la
cabina se dice con el reloj: «a las once», «a las nueve». Una referencia que
corre a lo largo del camino, como esta sierra, sirve para el tramo entero:
mientras siga donde tiene que estar, se va bien; si se corre hacia el
morro, uno se está yendo hacia ella.

### La ruta y la sierra, medidas

Medido sobre los datos del juego: los orígenes de los dos campos con
`dondeCae`, el relieve fino del parche (`data/terrain/parches/ybytyruzu.bin`,
Copernicus a 30 m) y las vías de OpenStreetMap de `data/cities/`.

- **La recta**: 25,2 km al 189° verdadero, de 152 m a 140; Villarrica, el
  centro de su pista, en (−3.887; 24.908) del mundo de Coronel Oviedo.
- **La sierra**: lo que pasa de cuatrocientos metros empieza a la latitud de
  Villarrica y sigue veinte kilómetros al sur. Su cara oeste es un frente de
  norte a sur a unos quince kilómetros al este de Villarrica; su cresta oeste,
  de 566 a 693 m; y detrás, al sudeste, el macizo del **Tres Kandú, 829 m**
  en el relieve (842 en la ficha de Wikipedia; ADR 0010, H321). Entre la
  recta y la sierra, nada de cuatrocientos metros en los diez kilómetros del
  lado este: llano.
- **La carretera**: la ruta de Coronel Oviedo a Villarrica, una troncal en
  OpenStreetMap, corre al oeste de la recta, a cinco kilómetros al salir y a
  cuatro y medio a mitad; entra en Villarrica por el nornoroeste.

Y lo que sale, que **no es lo que decía el issue**: por la recta, la sierra
no va de pared a la izquierda. **Va adelante a la izquierda**, y se va
corriendo hacia el costado mientras se avanza. La cresta más cercana, desde
el morro, con el avión en la recta:

| Por la recta | La cresta, desde el morro | A cuánto | El cuadro de la misión |
| --- | --- | --- | --- |
| al salir de Coronel Oviedo | 37° a la izquierda | 29,3 km | adelante a la izquierda |
| km 5 | 43° | 25,5 km | adelante a la izquierda |
| km 10 | 52° | 22,1 km | adelante a la izquierda |
| km 15 | 64° | 19,5 km | adelante a la izquierda |
| km 16 | 67° | 19,1 km | a la izquierda |
| km 20 | 75° | 17,8 km | a la izquierda |
| sobre Villarrica | 77° | 16,6 km | (a cinco kilómetros del campo ya no se dice nada: se busca la pista) |

Así que la pared a la izquierda llega **al llegar**, no por el camino: la
sierra empieza donde acaba la ruta. Se resuelve con lo que hay, sin mover la
sierra: la misión enseña a leer la sierra donde se ve —a las once al salir,
a las nueve al llegar—, que es lo que hace un piloto con una referencia que
no va pegada al camino. Y lo que se ve **por encima del horizonte** es poco:
desde mil quinientos pies sobre el campo, con la caída del horizonte y la de
la curvatura, la cresta asoma medio grado al salir y, al llegar, de medio
grado en la punta norte a casi uno en el Tres Kandú, a lo largo de unos
cuarenta grados del lado izquierdo. Una línea larga y baja, no una pared.

### El día: un mediodía de diciembre en el Guairá

`DICIEMBRE_EN_EL_GUAIRA`, `METAR SGOV 211500Z 03008KT 9999 SCT035 32/21
Q1010`, que la misión trae (`Mission.dia`) como «Cruzar la cumbre». La DINAC
da para Villarrica, en diciembre, 33 °C de máxima media, 22 de mínima y un
68,6 % de humedad (es.wikipedia, «Villarrica (Paraguay)», tabla del clima,
con fuente «Dirección Nacional de Aeronáutica Civil 2017»). Al mediodía, 32
con el rocío a 21; nubes de buen tiempo a tres mil quinientos pies; y el
viento del nordeste de casi todo el año, del 030 a ocho nudos, el de los dos
escenarios (`vientoDominante`). Ni Coronel Oviedo ni Villarrica dan partes:
esto es un día normal escrito en el formato de uno, con el indicador del
campo de salida, que es donde se lee.

### La yerba, y lo que pesa

**Cien paquetes de medio kilo, cincuenta kilos**, amarrados en la bodega 1
del 172, que admite 120 lb, 54 kg (POH del 172R, p. 2-7; ver `centrado.ts`).
Es `Mission.bodega`, y el juego la pone **como pone sus maletas el ejercicio
de la carga suelta**: en la primera bodega de la hoja del avión que tiene
hoja de centrado, amarrada, y solo si la hoja no lleva ya nada en las
bodegas (`conLaBodegaDeLaMision` en `game.ts`). Pesa y corre el centro como
cualquier bulto de esa bodega, con la cuenta de siempre. Las otras misiones
llevan una radio o una nevera, que son carga frágil y no se pesan; la yerba
es lo contrario: pesa y no se rompe. No es carga frágil, y nada se dibuja
roto.

Lo que sale, con la gente de su ficha —quien pilota y una persona al lado— y
el combustible del plan (32,6 kg: el tramo, la vuelta a Coronel Oviedo de
alternativo, la maniobra y la reserva):

| | Sin la yerba | Con la yerba |
| --- | --- | --- |
| Sin combustible | 911 kg | 961 kg (la ficha dice 964) |
| Al soltar frenos | 944 kg (2.080 lb) | 994 kg (2.191 lb), de 2.450 que admite |
| El centro | estación 39,2 | estación 42,0, dentro de 37,4–47,3 |

Con la yerba, el 172 pesa casi lo que su ficha, que ya contaba unos kilos
más que la gente: lo que se vuela no cambia de carácter, se corre un poco el
centro hacia la cola, como con cualquier bulto atrás.

### Lo que hace la misión, y lo que no

- **En tierra**, la presentación con su tarjeta (`yerba-camino`), en los
  cuatro peldaños: el camino como se vuela, con el morro hacia arriba —el
  campo de salida abajo, el de llegada arriba, la raya del camino con la
  avioneta— y la sierra a la izquierda, más alta hacia delante. Con el morro
  arriba, la izquierda del dibujo es la de quien vuela.
- **En vuelo, tres cuadros**, por lo que se ve y no por una regla
  (`cuadroDe`): la marcación de la cresta más cercana desde el morro y la del
  destino.
  - **Adelante a la izquierda**: la sierra entre 20° y 65° a la izquierda, a
    menos de 30 km, y Villarrica delante (±40°). Es el camino bueno visto
    desde la cabina; se dice qué es esa sierra y dónde llevarla.
  - **A la izquierda**: la sierra entre 65° y 115°, Villarrica todavía por
    delante (±60°). Es lo que se ve al llegar; se dice que se está llegando y
    que se busque la pista de tierra, antes del pueblo.
  - **Delante**: la sierra a menos de 15° del morro y a menos de 12 km, y
    Villarrica a la derecha, a más de 40°. Es irse hacia la sierra, y se
    cuenta cómo se vuelve, con calma: girar despacito hasta tenerla otra vez
    adelante a la izquierda. Nada castiga.
  - Cada cuadro tiene que durar tres segundos **con el morro quieto**, a
    menos de un grado por segundo de giro: un viraje normal gira tres y barre
    los treinta grados de «delante» en diez segundos, y pasar la sierra por
    delante al virar no es irse hacia ella. Cada uno se dice una vez por
    vuelo, y a menos de cinco kilómetros de Villarrica ya no se dice nada.
- **Se cumple aterrizando en Villarrica**, en el círculo de 600 m que abarca
  los 969 de pista, también tras una frustrada: la pista es de tierra y
  corta, y una frustrada se felicita como en todas (`vuelo.frustrada`). Sin
  `gentle`.

| Peldaño | Se ve | Se oye |
| --- | --- | --- |
| Guyrami | La tarjeta del camino al empezar; en vuelo, el monte a la izquierda (`hito-montana-izquierda`) o el pueblo a la derecha (`hito-ciudad-derecha`), y la pista al llegar. Solo dibujo. | La instructora: la presentación, cada cuadro una vez y el cierre. |
| Tukã | Lo mismo, con una palabra: «A Villarrica», «La sierra», «¡Llegando!», «A la derecha», «¡Llegamos!». | Igual. |
| Taguato | Lo mismo con la frase entera en la tarjeta. | Igual. |
| Taguato Ruvicha | Lo mismo; lo de la voz de tierra, escrito en la tira de la radio. | La voz de tierra paraguaya, con el reloj de cabina: «Ybytyruzú a las once. Rumbo a Villarrica.» |

### Los aviones

A Villarrica van la avioneta y el biplano (`cabe.ts`, H321). El biplano es
el fumigador: una plaza y la tolva para el producto, sin sitio para bultos y
sin hoja de carga en la que ponerlos. **Queda el JAZ 20**, que es el avión
que llevaría la yerba (`Mission.aeronaves`).

### Las frases

Diez, grabadas y al final del guion sin renumerar (`DE_LA_YERBA` en
`scripts/frases-para-grabar.mjs`, detrás de los campos que entraron después,
que ya tenían su número; y la misión fuera del bucle general de las de
misión, como las demás de servicio): cinco de la instructora —la
presentación, los tres cuadros y el cierre— y cinco de la voz de tierra para
el peldaño de cabina. En castellano paraguayo y en inglés; el guaraní, como
las demás. Las de la instructora, de 15,1 a 17,9 caracteres por segundo, y
las de tierra, de 13,2 a 15,3. Con la velocidad de las otras de servicio
(0,9), el cuadro de «a la izquierda» y el de «delante» salían a 18,3 y 18,7,
por encima de los 18 de la instructora: se apartaron y se regrabaron más
despacio (0,8), con los mismos ajustes de la voz, y quedaron a 16,6 y 15,2.
La voz de tierra, a 0,85, cayó dentro a la primera. Ninguna nombra lo que no
se ve (`lo-que-se-nombra.test.ts`): la sierra, el pueblo y la pista están
fuera, en el paisaje.

### Lo que se prueba sin navegador

`content/la-yerba-al-mercado.test.ts`:

- la misión está en la lista y se ofrece en Coronel Oviedo al JAZ 20, y no al
  biplano ni sin avión, aunque los dos quepan en las dos pistas; acaba
  aterrizando en Villarrica, que se monta con el vuelo, y el círculo abarca
  los dos umbrales; la recta, 25,2 km al 189°;
- la cresta, sobre el relieve del parche, de más de 560 m, con el Tres Kandú
  lo más alto, y llano entre la recta y la sierra;
- **por la recta, la sierra adelante a la izquierda al salir —de 20° a 65°, a
  más de 25 km— y a la izquierda al final, a menos de 20**, nunca delante, y
  girando siempre hacia la izquierda;
- el día, del 030 a 8 kt y 32 °C, el viento de los dos escenarios;
- la yerba en la bodega 1, bajo su rótulo; el 172 con ella pesa sin
  combustible casi su ficha, sale por debajo de su peso máximo y con el
  centro dentro;
- **volada con un piloto de cinemática**: por la recta, «adelante» y
  «a la izquierda», y nada más; yéndose a la punta norte de la sierra,
  «delante», y volviendo hacia Villarrica, «a la izquierda»; un viraje que
  barre la sierra por delante no dice «delante»; en tierra, nada; cada
  cuadro una vez; cumplida, nada;
- las frases, en castellano paraguayo y en inglés, con su dibujo.

Fallan sin el cambio: no encuentran `missions/pilotaje`. Y lo que mira todas
las misiones, todas las frases y todos los dibujos, en verde: 41 ficheros y
934 pruebas, entre ellas `audio/por-grabar.test.ts`, `flight/puntos-ciegos.test.ts`,
`flight/lo-que-se-nombra.test.ts`, `ui/dibujos.test.ts`, las de `content/`,
`missions/` e `i18n/`, la hoja de carga y el centrado, y las de los dos campos.

### Lo medido en el juego

`scripts/ver-la-yerba-al-mercado.mjs`, en el puerto 5696, con la Intel por
ANGLE (`OGA_GPU=1`), el JAZ 20 en Taguató, la misión puesta y el reloj por
cuatro: las frases duran lo que duran. El banco mira en tierra la tarjeta y
lo que pesa el 172; coloca el avión encima de Coronel Oviedo a mil
quinientos pies sobre el campo (603 m), con el morro en la recta y el
automático, y lo deja volar hasta cinco kilómetros de Villarrica, apuntando
kilómetro a kilómetro dónde ve la sierra desde el morro; después lo posa en
la pista de Villarrica, parado.

**Por la recta, 9 de 9**, sin errores en la página:

- En tierra, la tarjeta del camino (`yerba-camino`) con la presentación de la
  instructora, y el avión con la yerba: **961,0 kg sin combustible**, 994 al
  soltar frenos con sus 33 kg del plan, y el centro 7,1 cm más atrás que el
  de su ficha.
- El día llega: el viento del 030 a ocho nudos, con el morro en el rumbo de
  la recta, aparta el avión hacia el oeste —el automático lleva el rumbo, no
  la derrota—: medio kilómetro en veinte, 0,50 km como mucho.
- La sierra, desde el morro, como en la cuenta de Node: a 29,2 km y 37° al
  salir; a 22,3 km y 53° en el km 10; a 19,8 km y 65° en el km 15; a
  18,3 km y 75° en el km 20.
- **Los cuadros**: «adelante» al salir (29,2 km, −37°, Villarrica a 0°) y «a
  la izquierda» en el km 15,4 (19,7 km, −66°, Villarrica a −3°), y nada más;
  los dos los dijo la instructora.
- Posado en Villarrica, la misión se cumple y la instructora dice el cierre.

**Yéndose a la sierra, 8 de 8**, en Guyrami (`OGA_DESVIO=1`): ocho
kilómetros por la recta y de ahí derecho a la punta norte de la sierra
hasta nueve kilómetros de ella, y luego a Villarrica.

- «Adelante» al salir, como por la recta. Al girar hacia la sierra (km 8 a
  9) no se dijo nada: el morro se movía. Con el morro quieto en ella,
  **«delante» a 11,9 km de la sierra**, justo por el morro, con Villarrica a
  91° a la derecha y el avión a casi nueve kilómetros de la recta. Y girando
  hacia Villarrica, **«a la izquierda»**, con la sierra a 7,8 km y 111° y
  Villarrica a 14°. Lo dijo todo la instructora, y la misión se cerró al
  posarse.
- En Guyrami, la tarjeta de la presentación, solo el dibujo.

**Lo que se ve desde la cabina** (capturas de la vista de cabina, con la
Intel): al salir, a la izquierda del montante, una línea larga, baja y azulada
con cuatro o cinco lomas sobre el horizonte, desvaída por la calima: es la
sierra a 29 km, y se distingue. Delante, el llano verde y rojizo con sus
caminos de tierra. Y en el km 15,4, al decirse «a la izquierda», girando la
cabeza a la izquierda desde la cabina: la sierra entera de lado a lado del
horizonte, larga y baja detrás del llano y del monte del arroyo, con el
montante del ala a la izquierda.

**Por la recta en el peldaño de cabina, 9 de 9**, en Taguató Ruvicha: los
mismos dos cuadros, en el mismo sitio (29,2 km y −37°; 19,6 km y −66°), y
todo lo dijo la voz de tierra, escrito en la tira de la radio: «Ybytyruzú a
las nueve. Villarrica adelante.» La tarjeta de la presentación, en tierra,
con su dibujo y la tira de la radio con la frase.

Y **`verificar-voces`, 130 de 130**: el pack y su manifiesto dicen lo mismo,
con las diez piezas nuevas en disco y en el manifiesto de cada voz.

Y **el vuelo entero, aterrizando de verdad**:
`OGA_MISION=la-yerba-al-mercado node scripts/verificar-vuelo-entero.mjs
coronel-oviedo guyrami 3 jaz-20 villarrica`, en el mismo puerto y con la
misma orden de la tarjeta gráfica (el banco no escribe cuál le tocó), con el
día de la misión. El banco arranca, rueda, despega de la 03 y pasa a la final
de Villarrica, así que el camino no lo vuela y los cuadros de la sierra no
salen: los mide el banco de arriba. **77 de 77** comprobaciones y seis sin
medir —las de siempre en un vuelo sin historia ni torre, y las dos de la
aguja, que con una misión lleva a su objetivo—. La primera final quedó
larga para 969 m y el piloto del banco **se fue al aire**, felicitado
(`vuelo.frustrada`, y el galón de la frustrada); en la segunda tocó a 258 m
del umbral, en la zona de toma, a 0,0 m del eje y a 1,01 m/s, pesando 0,99 t
con la yerba. La misión, **cumplida, 2 de 2**, con la presentación y el
cierre de la instructora.


### Lo que no hace

- **La sierra de pared a la izquierda por el camino**, porque no lo está: la
  misión la enseña donde se ve.
- **La carretera** no tiene frase: corre a cinco kilómetros a la derecha de
  la recta y se ve en la foto, pero la referencia que enseña la misión es la
  sierra, que se reconoce desde el despegue.
- **El hangar no enseña la yerba** en la hoja de carga: se pone en vuelo,
  como las maletas del ejercicio de la carga suelta. Pesa en el vuelo y en
  las cuentas que lo preguntan (`avionConPeso`), no en la barra del hangar.

## Enmienda H325 (22-12-2026): «El Chaco a estima», hasta Bahía Negra

La H317 llevó la misión a Concepción porque Bahía Negra no era un campo del
juego. Desde la H324 del ADR 0010 lo es, con las rutas de Concepción y de
Mariscal Estigarribia, así que la misión va adonde la ponía el issue: **de
Mariscal Estigarribia a Bahía Negra, solo con rumbo y cronómetro**. Lo de la
H317 que no es la ruta —lo que se esconde, el cronómetro, el reloj que
arranca al despegar, el GPS que vuelve a los diez minutos del cero— sigue
igual. La ruta de Estigarribia a Concepción también: es el alternativo de
Asunción desde Estigarribia.

### La ruta, medida contra el escenario

Del centro de la pista de Estigarribia al de la de Bahía Negra, con la
proyección de `world/entre-aerodromos.ts` y los campos que monta el vuelo
(`camposDeLaRuta`): **324,6 km a 051,5° verdaderos**. Bahía Negra cae en el
mundo de Estigarribia en (254222, −201908), con el eje de 254 de los 370 km
del medio mundo. El círculo de aterrizaje, de 700 m, abarca los dos umbrales
de los 960 m de pasto.

Con el viento del sitio, del 010 a ocho nudos, y la crucero de la ficha de la
avioneta, el plan es **HDG 061**: 049° verdaderos para un curso de 051,5°
(corrección −2,6°, redondeada al grado) con los doce grados de declinación,
y **95,2 min** a 110,5 nudos sobre el suelo. En el juego, con la verdadera de la tabla a la altura
del plan de vuelo: ver lo medido abajo.

### Lo que se ve por el camino, y lo primero de verdad

Medido sobre los datos del juego, como se midió para Concepción:

- **El relieve**, el fino de Estigarribia y el lejano de los dos campos: una
  mesa que baja de 166 m en Estigarribia a 91 m a veinticinco kilómetros del
  río, sin que en diez kilómetros a cada lado de la recta se mueva ni quince
  metros (lo más, 14,3 m a 4 km de la salida, dentro del relieve fino).
- **Lo que se señala por la ventanilla**: nada hasta el río. El primer
  destacado es la boca del río Negro, a 6,5 km de la recta al final.
- **La foto**: picadas rectas y potreros de estancia, todos iguales y sin
  nombre, como en todo el Chaco; la captura de mitad de camino lo enseña.
- **Un camino**: en los últimos once kilómetros, el de tierra que entra en
  Bahía Negra desde el sudoeste corre a uno o dos kilómetros a la izquierda de
  la recta (las vías de OpenStreetMap del pueblo). No tiene frase: un camino
  de tierra en el Chaco no dice cuál es.
- **El río Paraguay**, lo primero de verdad. Corre de norte a sur por delante
  del pueblo, a 340 m de la pista. Es la línea de Natural Earth que dibuja el
  plano (`ui/rios.ts`), entre el 19,9 y el 21,0 sur. Volando el plan, se ve
  a dos o tres kilómetros de la pista, con Bahía Negra delante o ya debajo.

### Con el viento sin corregir, hacia un lado y hacia el otro

Volado con un piloto de cinemática, la avioneta con la crucero de su ficha y
el viento del sitio, y la misma deriva hacia el otro lado (lo mismo de cara,
el costado al revés):

| Cómo se vuela | Lo primero | Dónde, desde la pista | Bahía Negra | Al verlo |
| --- | --- | --- | --- | --- |
| Con el rumbo del plan | el Paraguay | 2,1 km al oeste, 2,2 al sur | delante, a 3,0 km | 94,3 min de 95,2 |
| Sin corregir: el viento la lleva al sudeste, 15,3 km | el Paraguay | 15,2 km al sur, 5,4 al este | a la izquierda, a 16,2 km | 93,5 min |
| La misma deriva al noroeste, 16,1 km | **el río Negro** | 19,4 km al norte, 1,4 al oeste | a la derecha, a 19,5 km | 98,3 min |

Al sur del pueblo el Paraguay corre casi de través a la recta: se cruza igual
aunque el viento aparte el triple (44,5 km). **Al norte, no**: el Paraguay
corre al nordeste, casi paralelo a la recta, y la avioneta apartada al
noroeste vuela a su lado sin acercarse a menos de 10,9 km. Lo que cruza es el
**río Negro**, que baja del norte y le entra al Paraguay por el oeste siete
kilómetros y medio río arriba de la pista. En sus últimos kilómetros, menos de
cuarenta, es la frontera entre el Paraguay y Bolivia, desde el laudo arbitral
del 10 de octubre de 1938 que siguió al tratado de paz de julio; en la boca,
el hito XI de las tres fronteras. Del otro lado ya es Bolivia.

Así que la misión lo cuenta: la estima de una misión admite **otras
referencias** (`AEstima.otras`, en `missions/a-estima.ts`) y la primera que se
ve cierra la estima, con lo suyo. El río Negro se da por visto a dos
kilómetros, no a tres: tiene cuarenta o cincuenta metros de ancho. La
instructora dice que es el río Negro, la frontera con Bolivia, que se fueron a
la izquierda del camino y que Bahía Negra está río abajo, donde se junta con
el Paraguay; el dibujo de la estima enseña dónde quedó.

**El río Negro del juego** no está en Natural Earth. Sale de lo que el juego
tiene: hasta 9,9 km al norte de la pista, el centro de la cinta de la lámina
de 79 m del relieve fino; de ahí a los 21 km, el agua negra de la foto de
Sentinel-2 del juego (`bahia-negra-medio.jpg`), con cada vértice dentro del
cauce que dibuja OpenStreetMap (`data/cities/bahia-negra.city.json`); y hasta
los 26,5 km, solo de la foto, donde el cauce sigue entre el monte. Con eso
se cruza aunque la deriva hacia el norte sea un cuarto mayor (20,2 km). Más
allá el río sigue, pero fuera de la foto del juego, y lo que no se tiene no
se pinta: con media vez más de deriva no sale ningún río y el GPS vuelve a los
diez minutos del cero.

### Los aviones, por su alcance y su sitio

*Desde la H327 el alternativo es Fuerte Olimpo, a 95 km, y la misión la vuelan
la avioneta y el biplano: ver abajo. Lo de aquí queda como se decidió
entonces.*

Caben en Bahía Negra la avioneta y el biplano (ADR 0010, H324). El plan del
juego lleva cuatro partidas: el tramo, el del destino a su **alternativo**, la
maniobra y la reserva. El alternativo que pone el juego es **la vuelta,
Estigarribia, a 324,6 km**: es el campo del juego más cercano a Bahía Negra
(después, Pedro Juan Caballero a 361 y Concepción a 365). De verdad hay
pistas más cerca, como Fuerte Olimpo, río abajo, pero el juego la tiene en
«próximamente», y un campo que no está en el mundo no es un sitio al que se
pueda ir (`flight/alterno.ts`).

| Avión | El plan del juego | Le cabe | Un vuelo visual de día, según la norma |
| --- | --- | --- | --- |
| JAZ 20 | 95,9 kg | 144 kg | 44,1 kg |
| JAZ 25 | **274,1 kg** | 218 kg | 126,1 kg |

**La norma para un vuelo visual pide menos que el plan.** El LAR 91 del
Sistema Regional de Cooperación para la Vigilancia de la Seguridad
Operacional (OACI, primera edición, 16-06-2008), que es el reglamento modelo
de la región, solo pide aeródromo de alternativa de destino para un vuelo
por instrumentos (91.600 b 1), y a un avión en vuelo visual de día, combustible
para llegar al aeródromo previsto y treinta minutos más a altitud normal de
crucero (91.610 a 1; de noche, cuarenta y cinco). Lo mismo dicen la RAAC
91.151 argentina y la 14 CFR 91.151 de la FAA. El texto del DINAC R 91
paraguayo no se ha podido leer. Con la norma, al biplano le bastarían 126
kg; con el plan del juego le faltan 56. **No se cambia el plan**: es el mismo
para todos los vuelos y todas las rutas (ver la cabecera de
`flight/combustible.ts`), y la misión no se lo salta. Así que va **solo el
JAZ 20**, que lleva el plan entero (96 de 144 kg).

### Las frases

Las que nombraban Concepción cambian de texto **en su sitio**, sin moverse del
guion: de la instructora, la presentación (1109), el río (1111) y el cierre
(1112); de la voz de tierra, las mismas (024, 026 y 027). El río dice ahora
«Bahía Negra está en esta orilla»: el pueblo está en la orilla oeste, la de
quien llega del Chaco. Y una nueva por voz, **al final de cada una**: el río
Negro, de la instructora (1131) y de la voz de tierra (033). Sin grabar. El
rótulo del objetivo pasa a `mision.chaco.bahiaNegra`, que se lee y no se dice.

### Lo que se prueba sin navegador

`content/el-chaco-a-estima.test.ts`, diecisiete: la misión en Estigarribia y
acabando en Bahía Negra, que se monta con el vuelo; los 324,6 km a 051,5°
dentro del mundo; el círculo que abarca la pista; el relieve sin quince metros
de bulto; el Paraguay, vértice a vértice de la línea del plano; el río Negro
sobre la lámina en el relieve fino y dentro del cauce de OpenStreetMap hasta
los 21 km, con la boca a menos de 1.200 m del hito; que la recta ve el
Paraguay entre dos y cuatro kilómetros antes de la pista y nunca el río Negro;
el alternativo, que es Estigarribia y el campo más cercano; los aviones (caben
el JAZ 20 y el JAZ 25, lleva el plan solo el JAZ 20, y al JAZ 25 le bastaría
la norma); el plan con el 010; y volado con el piloto de cinemática, las tres
maneras de la tabla, los márgenes al sur y al norte, el GPS que vuelve sin río
y todo de vuelta al cumplirla. Y las frases en los dos idiomas, sin «mandar» y
sin Concepción. Sin el cambio, la prueba no encuentra
`BAHIA_NEGRA_DESDE_ESTIGARRIBIA`.

### Lo medido en el juego

`scripts/ver-el-chaco-a-estima.mjs`, en el puerto 5695, con la Intel por ANGLE
(`OGA_GPU=1`; las tres tiradas escriben `ANGLE (Intel, Mesa Intel(R) Iris(R)
Xe Graphics (RPL-P), OpenGL 4.6)`), la avioneta en Taguató y el reloj por
dieciséis. El plan que sale en el juego: **HDG 061**, 49,0° verdaderos para
el curso de 051,5°, 324,6 km y **95,2 min** a 117 nudos de la tabla, que es la
verdadera de crucero a los 2.896 m del plan de vuelo de ese tramo; 111 sobre
el suelo. El viento del modelo, el del plan: ocho nudos hacia el 200.

| Tirada | Lo primero | Al verlo | Dónde, desde la pista | Bahía Negra | De la recta | Comprobaciones |
| --- | --- | --- | --- | --- | --- | --- |
| Con el rumbo del plan | el Paraguay | 95,3 min | 1,7 km al oeste, 0,4 al norte | **debajo**, a 1,83 km | 1,36 km a la izquierda | 17 de 18 |
| Sin corregir (`OGA_SIN_CORREGIR`) | el Paraguay | 94,2 min | 13,4 km al sur, 5,2 al este | a la izquierda, a 14,4 km | 13,7 km a la derecha | 18 de 18 |
| Al otro lado (`OGA_AL_OTRO_LADO`) | **el río Negro** | 99,4 min | 20,9 km al norte, 1,5 al oeste | a la derecha, a 20,9 km | 17,3 km a la izquierda | 18 de 18 |

Lo que dice:

- **Lo que se esconde, escondido**: en las tres, la GS y el trayecto de la
  tarjeta de casa no salen en ninguna de las 1.063 a 1.128 muestras sin GPS;
  el cronómetro, con «HDG 061° · 1:35:10 · Bahía Negra». Al ver el río vuelve
  la GS («GS 110») y la tarjeta enseña el dibujo de dónde quedó Bahía Negra,
  con lo lejos escrito («A 20,9 km»). Posado en Bahía Negra, la misión se
  cumple y la instructora dice el cierre. Sin errores en la página.
- **La que falló era la regla**: con el plan, el giróscopo y el medio grado
  del redondeo dejaron la avioneta 1,36 km a la izquierda, y el río salió con
  la pista a 1,83 km, dentro de la milla en la que la estima dice «debajo». El
  pueblo está a trescientos metros del agua: a tres kilómetros del río, la
  pista queda delante o debajo, y el banco pide ahora una de las dos. Con
  la regla así, la misma tirada da **18 de 18**, con los mismos 1,83 km.
- **Hacia un lado y hacia el otro, como en la cuenta**: al sur, el Paraguay;
  al norte, el río Negro, con la instructora diciéndolo. La deriva medida, 13,7
  y 17,3 km para una cuenta de 15,6, y 1,36 km con el plan: las tres llevan
  kilómetro y medio o dos hacia la izquierda, que es lo que se va el giróscopo
  que el juego hace precesar (H26r) y el automático vuela por él.
- **Lo que se ve en las fotos**: el Paraguay sale delante, ancho y pardo, con
  sus vueltas; la foto del momento del río Negro no lo enseña, porque a 2.900 m
  y a dos kilómetros queda a cincuenta grados por debajo del horizonte, detrás
  del cuadro. El banco saca ahora una foto dos minutos antes y otra dos
  minutos después del cero: dos minutos antes, con el plan, el Paraguay sale
  delante y a la derecha con sus vueltas y el pueblo en la orilla; dos minutos
  después, en la que se fue al norte, el río Negro es una línea oscura y
  sinuosa delante a la derecha. Las dos con la Intel. La segunda tirada al
  otro lado, también 18 de 18.

Y **el vuelo entero, aterrizando de verdad**:
`OGA_MISION=el-chaco-a-estima node scripts/verificar-vuelo-entero.mjs
estigarribia taguato 12 jaz-20 bahia-negra`, en el mismo puerto, con la GPU y
las fotos. El banco arranca, rueda, hace el back-taxi de Estigarribia,
despega y pasa a la final de la 02 de Bahía Negra, así que el tramo no se
vuela: lo de arriba es lo que lo mide. Al despegar, el plan (HDG 61, 95,2 min,
324,6 km) y «ya corre el reloj»; en la final, el río, con Bahía Negra delante
a 5,3 km; **una frustrada por toma larga**, y en la segunda la toma a 178 m
del umbral, en la zona de toma de 96 a 295 m, firme a 1,43 m/s; rueda, sale y
aparca. **La misión, cumplida, 2 de 2**, con el cierre de la instructora. 72
de 73 comprobaciones, seis sin medir. La que falla tampoco es de la misión:
el banco pedía a la torre un «cleared to land» al aterrizar, y en Bahía Negra
no hay nadie en la radio. Ahora no lo pide donde no hay torre ni AFIS, y
escribe con qué tarjeta saca las fotos. Volado otra vez: **73 de 73**, seis
sin medir, con la Intel; otra frustrada por toma larga y en la segunda la
toma a 164 m del umbral, firme a 1,47 m/s, y la misión cumplida.

### Lo que no hace

- **El río Negro más allá de los 26,5 km al norte**, fuera de lo que el juego
  tiene de él: una deriva al norte de más de un cuarto sobre la del viento del
  sitio no ve ningún río, y el GPS vuelve a los diez minutos del cero.
- **El JAZ 25**, que con la norma de un vuelo visual llegaría y con el plan del
  juego no. Hecho en la H327, con el alternativo de verdad.
- **Las frases nuevas y las cambiadas, sin grabar**: hasta que se graben, la
  versión grabada de las cambiadas sigue diciendo Concepción.

## Enmienda H327 (22-12-2026): Fuerte Olimpo, el alternativo de «El Chaco a estima»

El plan del juego lleva cuatro partidas: el tramo, el del destino a su
alternativo, la maniobra y la reserva. En la H325 el alternativo de Bahía
Negra era la vuelta a Mariscal Estigarribia, a 325 km, porque era el campo del
juego más cercano al destino y Fuerte Olimpo estaba en «próximamente». Desde
la H326 del ADR 0010 Fuerte Olimpo es un campo del juego, **a 95 km río abajo
de Bahía Negra**, y es el alternativo que pondría quien vuela esta ruta de
verdad: la parada de antes en la línea del norte, una pista de hormigón de
972 m, en la misma orilla y con el río de referencia para llegar. Así que es el
alternativo de la misión.

### Cómo: Fuerte Olimpo, destino de Estigarribia

El juego elige el alternativo **entre los campos de la ruta**
(`camposDeLaRuta` en `flight/alterno.ts`): el de salida y sus destinos, que
son los que se pueden montar en el mundo del vuelo (`vecinosQueSeMontan`). Un
campo que no está en el mundo no es un sitio al que se pueda ir. Fuerte Olimpo
no era destino de Estigarribia, y por eso no contaba.

Se miraron tres caminos:

- **Fuerte Olimpo como destino más de Estigarribia.** Es una ruta que se vuela
  —304 km cruzando el Chaco hasta los cerros Tres Hermanos—, y con ella el
  campo se monta en el vuelo, el hangar y el vuelo calculan el alternativo con
  la misma cuenta, y **la cuenta no cambia**: sigue siendo el campo de la ruta
  más cercano al destino. Es el que se eligió.
- **Elegir el alternativo entre todos los campos del juego** y montarlo
  aparte. Es más general, pero cambia la cuenta y lo que se monta en todos los
  vuelos del juego, Canarias incluida, y lo que la misión necesita es un campo
  y una ruta.
- **Un alternativo propio de la misión** (`Mission.alterno`). Ese campo es
  otra cosa: el campo donde acaba una misión que cierra su destino, y tiene que
  ser el mismo que elige el juego. No cambia el plan ni el combustible.

**La ruta**, con la proyección de `world/entre-aerodromos.ts`: **304,3 km a
068,6° verdaderos**, con el eje de 283 de los 370 km del medio mundo de
Estigarribia (740 km), y nueve kilómetros de sobra para aproximar. **De ida**,
como la de Concepción: el mundo de Fuerte Olimpo es de 280 km y no llega a
Estigarribia, y ensancharlo cambiaría el mundo de todos sus vuelos.

**Su pasillo de ortofoto**: la ruta entra en `RUTAS_DE_PARAGUAY`
(`world/cobertura-de-teselas.ts`), y sus teselas están bajadas —109 de z12 y
296 de z13, 3,8 MB de Sentinel-2, sin un fallo—; z14 ya estaba, alrededor de
los dos campos. El plan de Paraguay queda en 22.109 teselas y 220,4 MB.

**Lo que se monta**: Estigarribia trae ahora cuatro destinos, los que caben a
la vez (`VECINOS_A_LA_VEZ`, el tope medido con Gran Canaria en el ADR 0010),
así que en cada vuelo desde Estigarribia se montan todos los que caben en el
avión: uno más que antes para la avioneta, el biplano y el bimotor, que caben
en Fuerte Olimpo. Es el coste de un vecino que mide el ADR 0010, dentro de lo
que ya se publica.

### Qué otros vuelos cambian

Solo los que salen de Estigarribia, porque los campos de la ruta son los de
la salida. Con todos los aviones y todos los destinos:

| De Estigarribia a | Avión | Alternativo, antes | Alternativo, ahora |
| --- | --- | --- | --- |
| Bahía Negra | JAZ 20, JAZ 25 | Estigarribia, 325 km | **Fuerte Olimpo, 95 km** |
| Asunción | todos | Concepción, 200 km (del JAZ 50 arriba, Estigarribia, 475) | igual |
| Concepción | JAZ 20, 25, 40 | Asunción, 200 km | igual |
| **Fuerte Olimpo** (nueva) | JAZ 20, JAZ 25 | — | Bahía Negra, 95 km |
| **Fuerte Olimpo** (nueva) | JAZ 40 | — | Concepción, 270 km |

El bimotor no cabe en Bahía Negra, y de los campos de esta ruta el siguiente
es Concepción. Vallemí, a 124 km de Fuerte Olimpo, estaría más cerca, pero no
es destino de Estigarribia. Con 270 km el JAZ 40 lleva el plan igual (230 de
sus 280 kg).

Y **el destino que se propone sin elegir ninguno**, el vecino más cercano a la
salida (`destinoPorDefecto` en el hangar y `destinoDeSalida` en el juego):
desde Estigarribia pasa a ser Fuerte Olimpo, a 304 km, en vez de Bahía Negra
(325 km, la avioneta y el biplano) o Concepción (362 km, el bimotor).

### El plan nuevo y los aviones

Con 95,2 km de alternativo en vez de 324,6, las cuatro partidas, a la crucero
de la ficha (`combustibleDelPlan`):

| Avión | Con la vuelta (H325) | Con Fuerte Olimpo | Le cabe | Lo deja el peso |
| --- | --- | --- | --- | --- |
| JAZ 20 | 95,9 kg | **71,3 kg** | 144 kg | 147 kg |
| JAZ 25 | 274,1 kg | **202,4 kg** | 218 kg | 726 kg |

Los dos caben en los 960 m de pasto de Bahía Negra (ADR 0010, H324) y en los
972 m de hormigón de Fuerte Olimpo (H326), y los dos llevan el plan entero.
**La misión la vuelan los dos** (`aeronaves: ["jaz-20", "jaz-25"]`); a los
demás no se les ofrece, por la pista.

El biplano, volado con el piloto de cinemática, la crucero de su ficha (107
nudos) y el viento del sitio, del 010 a ocho nudos: **HDG 061**, corrección
−2,8°, **104,3 min**, y sin corregir se aparta 17,1 km.

| Cómo se vuela | Lo primero | Dónde, desde la pista | Bahía Negra | Al verlo |
| --- | --- | --- | --- | --- |
| Con el rumbo del plan | el Paraguay | 1,7 km al oeste, 3,6 al sur | delante, a 4,0 km | 103,2 min de 104,3 |
| Sin corregir | el Paraguay | 16,7 km al sur, 5,9 al este | a la izquierda, a 17,7 km | 102,4 min |
| La misma deriva al noroeste | **el río Negro** | 21,1 km al norte, 1,8 al oeste | a la derecha, a 21,2 km | 108,0 min |

Los márgenes son los de la avioneta: al sur el Paraguay se cruza con el triple
de deriva, y al norte el río Negro con un cuarto más (22,3 km); con un 30 % más
ya no sale ningún río, porque fuera de la foto del juego no se pinta.

### Las frases

No cambia ninguna. Ninguna de la misión nombra el alternativo ni la vuelta.
Donde el juego nombra el alternativo de cualquier vuelo —el rótulo de
«decidido antes», con las cifras— lo escribe con el nombre del escenario, no lo
dice; y la reserva dice «el aeropuerto más cercano» y deja la flecha.

### Lo que se prueba sin navegador

`content/el-chaco-a-estima.test.ts`, diecinueve: además de lo de la H325, que
**el alternativo es Fuerte Olimpo**, a 95,2 km, el más cercano a Bahía Negra
del juego entero, destino de Estigarribia y montado con el vuelo, dentro del
mundo y con pista para los dos aviones; que los dos aviones que caben en Bahía
Negra llevan el plan en el depósito y en el peso, con sus kilos, y que con la
vuelta de alternativo al biplano no le cabía; y **el biplano volado** con el
plan, sin corregir y con la deriva al otro lado, con sus márgenes. Sin el
cambio, la prueba falla en el alternativo y en los aviones de la misión. Y la
ruta nueva en lo que ya había: `world/cobertura-de-teselas.test.ts`, que las
rutas de los escenarios y las del plan de teselas sean las mismas, y las de
rutas, combustible, hangar y misiones, y las sesenta y siete de `world/` y
`content/` que recorren todos los escenarios, en verde.

### Lo medido en el juego

`scripts/ver-el-chaco-a-estima.mjs`, en el puerto 5695, con la Intel por ANGLE
(`OGA_GPU=1`; todas las tiradas, hangar y vuelo, escriben `ANGLE (Intel, Mesa
Intel(R) Iris(R) Xe Graphics (RPL-P), OpenGL 4.6)`), en Taguató y con el reloj
por dieciséis. El banco mira ahora, antes de volar, **el plan que enseña el
juego**: en el hangar, la ficha de Bahía Negra desde Estigarribia, con el
avión de la tirada; y en el vuelo, el alternativo, los campos montados y lo
que lleva el depósito.

- **En el hangar**, la ficha dice «SGBN · 325 km · ALTN SGOL · Bahía Negra,
  Alto Paraguay» y la carga, **71 kg** con la avioneta y **202 kg** con el
  biplano. Al lado, la ruta nueva: «SGOL · 304 km · ALTN SGBN · Fuerte
  Olimpo», 69 kg con la avioneta. La captura lo enseña.
- **En el vuelo**, el alternativo es `fuerte-olimpo`, montado con Asunción,
  Concepción y Bahía Negra, y el avión sale con el plan entero en el
  depósito: 71,3 de 144 kg la avioneta y 202,4 de 218 el biplano.

| Tirada | El plan en el juego | Lo primero | Al verlo | Bahía Negra | De la recta | Comprobaciones |
| --- | --- | --- | --- | --- | --- | --- |
| JAZ 20, con el rumbo del plan | HDG 061, 95,2 min, 117 kt a 2.896 m | el Paraguay | 95,4 min | debajo, a 1,79 km | 1,57 km a la izquierda | **21 de 21** |
| JAZ 25, con el rumbo del plan | HDG 061, 104,3 min, 107 kt a 2.286 m | el Paraguay | 108,4 min | delante, a 3,01 km | 0,32 km a la derecha | 20 de 21 |

**La que falló en el biplano era el banco, no la misión.** El río salió
cuatro minutos después del cero, fuera del minuto y medio que pide el banco.
El JAZ 25 es el fumigador, de radial, y no lleva piloto automático
(`llevaPilotoAutomatico`): el botón no engancha, y el banco, que escribía solo
el rumbo en los objetivos del automático, lo volaba con rumbo y sin altura.
Con el gas a fondo buscando la verdadera del plan subió de 2.286 a 6.076 m,
voló a 103 nudos de media en vez de 107 y llegó tarde. Ahora el banco sostiene
también la altura del plan, como la sostiene a mano quien vuela; en la
avioneta no cambia nada, porque su automático ya la sostenía.

Volado otra vez con el banco así: **21 de 21**. El biplano cruzó a 2.286 m y a
107 nudos de media, con 0,80 de gas, y el Paraguay salió **a los 104,0 minutos
de un plan de 104,3**, con Bahía Negra **delante a 2,54 km** y a 0,44 km a la
izquierda de la recta, lo más que se apartó en todo el camino; la GS y el
trayecto, escondidos en las 1.189 muestras sin GPS. Posado en Bahía Negra, la
misión se cumple y la instructora dice el cierre. Sin errores en la página.

| Tirada | El plan en el juego | Lo primero | Al verlo | Bahía Negra | De la recta | Comprobaciones |
| --- | --- | --- | --- | --- | --- | --- |
| JAZ 25, con el banco sosteniendo la altura | HDG 061, 104,3 min, 107 kt a 2.286 m | el Paraguay | 104,0 min | delante, a 2,54 km | 0,44 km a la izquierda | **21 de 21** |

**Lo que se ve en las fotos no es lo mismo en los dos.** La avioneta, a 2.896
m, ve el suelo y, dos minutos antes del cero, el Paraguay delante con sus
vueltas. El biplano, a los 2.286 m de su plan, lo ve casi todo blanco, con el
río apenas insinuado debajo, dos minutos antes y al darlo por visto. El día
del sitio pone la base de las nubes a 1.800 m sobre el campo, y con los 450 m
de grosor de una capa sin lluvia (`grosorDeLaCapa`) la capa va de unos 1.970 a
2.420 m: por la cuenta, el biplano cruza dentro y la avioneta por encima. En
el juego no se ha medido. Ver «Lo que no hace».

### Lo que no hace

- **La vuelta, de Fuerte Olimpo a Estigarribia**: la ruta es de ida, como la
  de Concepción, porque el mundo de Fuerte Olimpo no llega.
- **Vallemí como alternativo del bimotor a Fuerte Olimpo**: no es destino de
  Estigarribia, así que al JAZ 40 le toca Concepción, a 270 km, y lo lleva.
- **El vuelo entero del biplano aterrizando en Bahía Negra**, con el banco del
  vuelo entero: lo de arriba mide la estima y la misión, y lo posa parado.
- **Por qué el biplano no ve el suelo a la altura de su plan.** La estima y la
  misión se cumplen igual, porque el río se da por visto por la distancia,
  pero lo que enseña la pantalla en ese momento es blanco. Queda por mirar si
  es la capa de nubes del día y, si lo es, a qué altura tiene que planear el
  biplano para cruzar por debajo o por encima, como haría quien vuela en
  visual.

## Enmienda H328 (22-12-2026): el biplano cruza el Chaco por debajo de la capa

Lo que la H327 dejó en «Lo que no hace»: el biplano no veía el suelo a la
altura de su plan porque **el plan lo metía en la capa de nubes del día**. La
regla nueva —un vuelo visual guarda trescientos metros con la capa, y por
encima solo si la capa no tapa más de cuatro octavos— vale para todos los
vuelos visuales del juego y está, con sus fuentes y la mesa de las rutas que
cambian, en la enmienda H328 del ADR 0019. Aquí, lo de la misión.

### El plan nuevo y los aviones

La capa de Mariscal Estigarribia, la que dibuja el juego con el tiempo del
sitio: base a 1.969 m (1.800 sobre la pista), techo a 2.419, tapadura 0,45.

| Avión | Antes | Ahora | Por qué |
| --- | --- | --- | --- |
| JAZ 25 | 7.500 ft, 2.286 m, dentro de la capa | **3.500 ft, 1.067 m** | 5.500 queda a 293 m de la base, que no llega a 300; por encima, 9.500, se pasa de su techo de 2.500 m |
| JAZ 20 | 9.500 ft, 2.896 m | 9.500 ft, igual | 477 m por encima del techo, con la capa en menos de cuatro octavos: ve el suelo |

**Los dos siguen llevando el plan, y la misión la siguen volando los dos.** La
carga se planea por la distancia a la crucero de la ficha
(`combustibleDelPlan`), así que no cambia: 202,4 kg de los 218 del biplano. Lo
que cambia es lo que se quema: a 3.500 ft el viaje le cuesta al biplano 106,0
kg en vez de 99,5 (`costeDelTramo`, de mil quinientos pies a mil quinientos
pies), dentro de los 127,3 que la carga pone para el viaje, sin tocar el
alternativo ni la reserva. `aeronaves` no cambia.

Ninguna frase cambia: ninguna de la misión dice a qué altura se va.

### Lo medido en el juego

`scripts/ver-el-chaco-a-estima.mjs` con `OGA_AVION=jaz-25` y con
`OGA_AVION=jaz-20`, en el puerto 5695, con `OGA_GPU=1`, en Taguató y con el reloj por dieciséis: todas las capturas,
hangar y vuelo, escriben `ANGLE (Intel, Mesa Intel(R) Iris(R) Xe Graphics
(RPL-P), OpenGL 4.6)`.

| Tirada | El plan en el juego | Al ver el río | Bahía Negra | De la recta | Comprobaciones |
| --- | --- | --- | --- | --- | --- |
| JAZ 25 | HDG 061, 104,3 min, 107 kt **a 1.067 m** | 104,0 min | delante, a 2,62 km | 0,32 km a la izquierda | **21 de 21** |
| JAZ 20 | HDG 061, 95,2 min, 117 kt a 2.896 m | 95,4 min | debajo, a 1,79 km | 1,56 km a la izquierda | **21 de 21** |

El biplano cruzó a 1.067 m de altura media, a 107 nudos de verdadera media y
con 0,75 de gas; lo más que se apartó de la recta, 0,46 km. Sale con el plan
entero en el depósito, 202,4 de 218 kg, y la ficha del hangar dice lo mismo
que antes: «SGBN 325 km ALTN SGOL Bahía Negra, Alto Paraguay 202 kg». La
avioneta, igual que en la H327. Posados los dos en Bahía Negra, la misión se
cumple y la instructora dice el cierre. Sin errores en la página.

**Lo que se ve, ahora sí, es el suelo.** El biplano, a los 1.067 m de su plan
nuevo, ve el Chaco entero dos minutos antes del cero, con el Paraguay y sus
vueltas cruzando el horizonte por delante; y al darlo por visto, el río debajo
y delante, con Bahía Negra en su orilla y el círculo del objetivo sobre la
pista. En la H327, a 2.286 m, las dos capturas salían casi blancas. La
avioneta, a 2.896 m, por encima de la capa, ve el suelo y el río con algún
velo de nube por medio, como en la H327.

### Lo que no hace

- **Volver a mirar la capa en el aire.** El plan se rehace en tierra si cambia
  el cielo; volando, el plan es el que se puso. Si en el vuelo largo cambia el
  tiempo al cruzar a otro mundo, el nivel no cambia con él.
