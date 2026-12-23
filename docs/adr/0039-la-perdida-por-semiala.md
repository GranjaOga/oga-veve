# 0039 — La pérdida por semiala

**Fecha**: 2026-12-19 · **Estado**: aceptada · #40 · enmienda el modelo de
coeficientes del [ADR 0002](0002-modelo-de-vuelo-propio.md)

## Contexto

El modelo de coeficientes tiene **un solo ángulo de ataque**, el del aire que
pasa por el plano de simetría (`anguloDeAtaque(u, w)` en `step`), y una sola
sustentación para toda el ala con él. Lo que cada semiala ve de más o de menos
entra por dos derivadas fijas: el amortiguamiento de alabeo, `clP·p̂`, y el
efecto diedro, `clBeta·β`. Las dos son, físicamente, que cada semiala ve un
ángulo distinto —la que baja, más; la que recibe el aire de lado, más—, pero el
modelo no cuenta esos dos ángulos: suma su efecto con un coeficiente que vale
lejos de la pérdida. Y la pérdida es una bandera para todo el avión: pasada,
el `C_L` cae igual en las dos alas.

Así que nada hacía que una semiala entrara en pérdida antes que la otra. No
había caída de ala, ni autorrotación, y el amortiguamiento seguía amortiguando
dentro de la pérdida, cuando en un ala de verdad se vuelve del revés. Las gafas
de física (tercera parte, tanda 140) lo dejaron dicho: pintar una semiala en
rojo sería dibujar algo que el avión del juego no hace.

## Lo real

- **El ángulo de cada semiala.** Un ala que gira con velocidad de alabeo `p` ve
  en cada sección, a la distancia `y` del eje, el aire que llega con un ángulo
  de más `p·y/V`: la que baja, más; la que sube, menos. Es la cuenta de tiras con
  la que cualquier libro de mecánica de vuelo saca la derivada de amortiguamiento
  de alabeo, y es la misma que da `clP`.
- **El derrape.** Con diedro, o con el ala alta, la semiala que recibe el aire
  de lado (la de barlovento) lo recibe algo más desde abajo y ve más ángulo: es
  el efecto diedro visto por dentro, el que da `clBeta`.
- **Pasada la pérdida, el amortiguamiento cambia de signo.** El amortiguamiento
  de alabeo es proporcional a la pendiente de la curva de sustentación: mientras
  sube, la semiala que baja sostiene más y frena el giro; pasada la pérdida la
  curva baja, la que baja sostiene **menos** y baja más. Es la autorrotación, la
  caída de ala y la entrada en barrena. Los problemas del ala recta a gran ángulo
  de ataque se reflejan «sobre todo en el alabeo, por las propiedades de pérdida
  y de autorrotación del ala» (J. R. Chambers y S. B. Grafton, *Aerodynamic
  Characteristics of Airplanes at High Angles of Attack*, NASA TM-74097, 1977).
- **Dónde empieza la pérdida a lo largo del ala depende de su forma.** En un ala
  recta lo deciden el estrechamiento y la torsión (H. A. Soulé y R. F. Anderson,
  *Design Charts Relating to the Stalling of Tapered Wings*, NACA Report 703,
  1940): la de escuela, rectangular o de poco estrechamiento y con la punta con
  menos incidencia que la raíz, entra por la raíz, y los alerones de la punta
  siguen mordiendo. Un ala en flecha tiende a empezarla por las puntas, porque la
  corriente que se va hacia fuera engorda allí la capa límite; es lo que da el
  encabritamiento de las alas en flecha a mucho ángulo (G. C. Furlong y J. G.
  McHugh, NACA Report 1339, 1957, que resume sus ensayos a baja velocidad; de
  este y del anterior se ha comprobado la referencia y el asunto, no se han
  leído enteros aquí).
- **La norma pide menos caída al avión ligero que al de transporte.** En una
  pérdida con las alas niveladas, la avioneta tiene que poder evitar más de 15°
  de alabeo o de guiñada con el uso normal de los mandos (14 CFR 23.201 d; 25°
  por encima de 25.000 ft, 23.201 e); el de transporte no puede pasar de unos 20°
  de alabeo entre la pérdida y el final de la recuperación (14 CFR 25.203 b), y
  en una pérdida en viraje, de unos 60° hacia el lado del viraje o 30° al
  contrario (25.203 c). Son límites con piloto, no cifras que copiar, y dicen lo
  mismo que la física: el ala recta cae poco, la de flecha más.

## Decisión

**Cada semiala con su ángulo y su `C_L`, y solo lo que la recta no da**
(`flight/semialas.ts`, llamado desde `integrate` en `fdm.ts`).

1. **El ángulo de cada semiala**: el del plano de simetría, más el del giro en
   su brazo (`brazo·p̂`, con el mismo `p̂` del amortiguamiento, su ráfaga de
   alabeo y su suelo de velocidad), más el del derrape. El del derrape sale de
   `clBeta` de la ficha para que en la recta dé el mismo alabeo que siempre: con
   dos tiras de media ala en `η = √(2·|clP|/CLα)` —la tira que da el `clP` de la
   ficha—, `δ = −2·clBeta·β/(η·CLα)`. En la avioneta, `η` es 0,43 y diez grados de
   derrape dan 0,8° de más a la de barlovento.
2. **El `C_L` de cada una**, de la curva de la ficha (`liftCoefficient`) con la
   pérdida de ese paso: la de la ficha con los flaps que lleva y la red del
   peldaño, la misma que usa todo lo demás.
3. **Se suma solo el resto**: lo que cada semiala da menos lo que daría la recta
   con su mismo ángulo, `R = C_L(α) − (cl0 + CLα·α)`. En la recta es exactamente
   cero. El alabeo sale de la diferencia de las fuerzas normales de los dos
   restos por su brazo; la guiñada, de la de las axiales (la resistencia de la
   pérdida de cada semiala, y la sustentación perdida, que con el ala levantada
   tiraba un poco hacia delante). La sustentación y la resistencia de la pérdida
   del avión entero pasan a ser la media de las dos semialas, en vez de las de su
   ángulo único. Todo con la presión del plano de simetría y el suelo de la
   sustentación, como la cuenta de la que sale.
4. **El brazo, por la forma del ala** (`dondeEmpiezaLaPerdida` en la ficha,
   `brazoDeLaPerdida`):
   - **Desde la raíz**, el centro de la mitad de dentro de la semiala con el
     reparto elíptico, **0,244** de la semienvergadura. Pierde la parte de dentro,
     que casi no amortigua; la de fuera sigue frenando el giro. Pasada la
     pérdida el alabeo sigue amortiguado: en la avioneta, el `clP` efectivo
     tres grados pasada la pérdida baja de −0,48 a −0,24, la mitad, y no cambia
     de signo.
   - **Desde la punta**, la tira entera del amortiguamiento de la ficha, `η`
     (0,42–0,43 en los tres de flecha): la pérdida empieza donde está el
     amortiguamiento y se lo lleva. Pasada la pérdida, el amortiguamiento entero
     cambia de signo con la pendiente de la curva: autorrota. En el JAZ 90, tres
     grados pasada la pérdida, de −0,43 a +0,21.
   - **Ni un brazo más fuera que `η`.** La primera versión ponía la punta en el
     centro de la mitad de fuera, 0,705. Con eso, la parte del resto que sigue a
     la recta crecía con el giro más deprisa que el `clP` de la ficha que la
     compensa, y a mucho giro el avión se embalaba sin tope: medido, el JAZ 110
     pasó de cinco mil grados por segundo y acabó en `NaN` en una recuperación.
     Con `η`, lejos de la pérdida las dos rectas se anulan y lo que queda es la
     curva, que tiene tope.
5. **Por tipo**: los cinco de ala recta (JAZ 20, 25, 40, 50 y 60) desde la raíz;
   los tres de flecha (JAZ 90, 110 y 120), desde la punta. **Ninguno tiene una
   fuente propia**: no hay a mano ensayos de pérdida de esos aviones que digan
   cuánto cae cada uno. Lo que tiene fuente es la clase (ala recta con torsión,
   ala en flecha), y los dos brazos salen de una regla —el reparto elíptico y la
   tira del `clP` de la ficha—, no de ajustar nada. La curva pasada la pérdida
   es la misma para todos, la de siempre.
6. **La bandera de pérdida (`stalled`) y el avisador no cambian**: siguen
   mirando el ángulo del plano de simetría. El avisador es una veleta en el
   costado del morro, y eso es lo que ve.
7. **A la vista**: `Fuerzas.semialas` lleva el ángulo y el `C_L` de cada
   semiala (siempre, también lejos de la pérdida, que la que baja ve más ángulo
   al alabear), si ha pasado su pérdida, la pérdida de la física y la de la
   ficha (la de los colores de la cuña), el brazo, si la pérdida por semiala
   está sumando (`cuenta`) y los pares que suma, en N·m. El banco lo lee con
   `__oga.semialas()`. Las gafas no lo dibujan todavía: es la segunda parte.
   (Ya lo dibujan: ver la enmienda H306, al final.)

## Lo que cambia y lo que no, medido

**Fuera de la pérdida, nada, bit a bit.** Mientras `cuenta` es falso el paso
hace las mismas operaciones que antes en el mismo orden (el `p̂` se calcula
unas líneas antes con la misma expresión). Medido de dos maneras:

- Contra el código de antes (915d4b2b) en una copia fija, paso a paso y
  comparando posición, velocidad, orientación y giros con `Object.is`, los ocho
  aviones a 1/120 s, con alabeos a fondo, flaps, pie y ráfagas: en todas las
  tiradas en las que no se encendió nunca, el vuelo sale idéntico hasta el
  último paso.
- `semialas.test.ts` vuela los ocho, sin ayudas, en Taguató y en Tukã, cuatro
  maniobras de veinte segundos con ráfagas (alabeos a fondo a 1,4 veces la
  pérdida, alabeos a fondo con todos los flaps a 1,3, viraje de 30°, alabeo con
  pie): **no se enciende ni una vez** en 96 vuelos.

**Dónde sí se enciende** (las pruebas dirigidas, con una sonda temporal que
apuntaba cada prueba en la que sumaba algo): en las que tiran hasta la pérdida
a propósito —«entra en pérdida donde dicen sus coeficientes», el avisador
«frenando hacia la pérdida», la mano medida, el tirón a mano del automático, las
gafas «tirando», el «vuelo largo y brusco» de `fdm.test.ts` a 59 °/s de alabeo—
y en la final con un motor de la mesa (abajo). En alabeos cruzados de verdad
(alerón a fondo con medio pie, sin ayudas) también, con el JAZ 90 a 1,42 veces
la pérdida pero con 20° de derrape y 40 °/s: eso ya es una pérdida.

**En pérdida simétrica, no hay alabeo, pero no es bit a bit.** Con las alas
niveladas y sin mandos de lado, el giro y el derrape son de redondeo, y en cuanto el ángulo pasa la pérdida el resto los multiplica: el
vuelo se separa del de antes en la última cifra. Medido en los ocho, catorce
segundos tirando hasta el fondo: el alabeo no pasa de 0,05°.

**Resbalando, cae la semiala de dentro.** Con pie a la derecha y el alerón
sosteniendo el ala izquierda baja, tirando despacio, en los ocho la primera
semiala en pasar su pérdida es la izquierda, la de barlovento, y el par que suma
la tumba hacia ella. Con los mandos quietos desde ese momento, el alabeo, ahora
y con el código de antes (mismo vuelo hasta ese instante):

| | +0,5 s | +1 s | +1,5 s | +3 s |
|---|---|---|---|---|
| JAZ 20 | −5,3° (antes −3,6°) | −11,5° (−2,8°) | −20,2° (−1,8°) | −49,1° (0,2°) |
| JAZ 25 | −7,1° (−5,5°) | −12,5° (−5,4°) | −19,3° (−5,3°) | −40,3° (−5,9°) |
| JAZ 40 | 2,1° (3,0°) | −1,2° (2,4°) | −8,6° (0,0°) | −53,7° (−7,7°) |
| JAZ 50 | 1,1° (1,8°) | −1,1° (2,7°) | −6,0° (2,7°) | −34,6° (−0,6°) |
| JAZ 60 | 4,1° (5,8°) | 0,3° (8,1°) | −6,3° (8,9°) | −45,3° (2,2°) |
| JAZ 90 | 8,0° (11,2°) | 1,5° (16,8°) | −7,0° (21,4°) | −53,3° (26,4°) |
| JAZ 110 | 3,5° (3,9°) | 2,9° (5,7°) | −0,7° (7,5°) | −24,9° (12,2°) |
| JAZ 120 | −0,6° (−0,2°) | −2,1° (0,8°) | −6,4° (1,7°) | −37,5° (3,5°) |

Con el pie y el tirón sostenidos, en tres segundos se tumban todos: es lo que
pasa con los mandos de una barrena puestos.

**La avioneta cae poco y el reactor más.** Un empujón de alabeo (medio segundo
de ráfaga de 0,15 rad/s) con el ala dos grados pasada la pérdida, sin mandos de
lado; el alabeo máximo en los cuatro segundos siguientes:

| | ahora | antes |
|---|---|---|
| JAZ 20, 25, 40, 50, 60 (raíz) | 5,0–6,4° | 4,1–5,0° |
| JAZ 90 | 17,6° | 4,4° |
| JAZ 110 | 13,8° | 3,2° |
| JAZ 120 | 9,0° | 3,2° |

**La recuperación de manual la saca.** Un segundo y medio después de la primera
semiala: alerones al centro, morro abajo hasta que el ala vuelve a volar, el pie
contrario al giro; volando, gas y las alas niveladas con el pie. Los ocho salen
de la pérdida y a los cuarenta segundos están nivelados (menos de 5°) y sin
girar (menos de 1 °/s).

**Volado en el navegador**, en Taguató sobre Tenerife Norte, a reloj normal,
con la Intel (`OGA_PUERTO=5694 node scripts/verificar-perdida-por-semiala.mjs
tenerife-norte <avión> taguato`, sobre 404c49dd): el mismo resbale hacia la
izquierda tirando despacio, con el pie automático y el amortiguamiento de ese
peldaño puestos, unas sesenta muestras por segundo.

| | JAZ 20 | JAZ 90 |
|---|---|---|
| Suena el avisador | 7,34 s | 5,52 s |
| Primera semiala en pérdida | la izquierda, a 8,04 s | la izquierda, a 5,82 s |
| Ahí, el ángulo de cada una (pérdida) | 16,1° y 15,1° (16,0°) | 15,1° y 14,4° (14,9°) |
| Ahí, el derrape y el alabeo | −6,3° y −5,9° | −7,9° y −4,1° |
| Bandera de pérdida del avión | 8,52 s | 6,23 s |
| Alabeo a +0,5, +1 y +1,5 s | −7,5°, −11,0° y −14,7° | −3,8°, −7,7° y −14,9° |
| El más inclinado en los tres segundos de después | −17,8° | −24,0° |
| Vuelve a volar, desde que se recupera | en 0,47 s | en 0,48 s |
| Doce segundos después | sin semiala en pérdida, 1,2° y 0,3 °/s como mucho | sin semiala en pérdida, 2,2° y 0,5 °/s como mucho |

Cae la de barlovento, la de dentro del resbale, en los dos, y la recuperación
de manual los saca. El avisador suena antes que ninguna semiala, siete décimas
en la avioneta y tres en el reactor.

**La final con un motor del JAZ 90 en la mesa sale en rojo en 3 de 16.** Es
`la-final-con-un-motor.test.mjs`, con el piloto del banco de emergencias
(`verificar-emergencias.mjs`) tal cual. No es fuera de la pérdida: **ese piloto
vuela la final en pérdida**. Medido con el código de antes, en seis de sus
finales la bandera de pérdida estaba puesta entre 8 y 26 segundos por final, a
unos 540 m sobre el campo, a 62–65 m/s y con el ángulo hasta 18–27°; el modelo
de antes se lo perdonaba, porque a 15° el ala que ha pasado su pérdida pierde
poco y las dos por igual. Ahora, un reactor de flecha que vira en pérdida deja
caer el ala: en tres finales (semillas 8, 12 y 13) no llega a la pista. El
umbral no se ha tocado, y el arreglo no es del modelo sino de ese piloto, que
no debería sostener la senda tirando por debajo de la pérdida.

**Arreglado en el piloto (H305, enmienda del [ADR 0025](0025-el-remolque.md),
la de los pilotos de los bancos).** Contadas paso a paso, no eran seis: las
dieciséis finales llevaban la bandera de pérdida puesta, de 0,8 a 35,6
segundos con el código de antes. Volaba la final con los primeros flaps a la
velocidad de los de aterrizar, y en el JAZ 90 la pérdida con los primeros es su
Vref. Ahora configura antes de frenar, como el ILS con un motor del manual de
su clase —tren y flaps 15 al entrar en la final, en la senda, y en seguida los
de aterrizar—, y nunca va por debajo del punto verde de los flaps que lleva:
ninguna final en pérdida, el ángulo no pasa de 11,3° y toca a 0,8 m del eje de
media y 2,5 el peor. La prueba mira ahora también la bandera de pérdida, con el
umbral del eje de siempre.

## Lo que no

- **El alerón no entra en el ángulo de cada semiala.** Un alerón bajado sube el
  `C_L` de su parte del ala y adelanta su pérdida: por eso en una pérdida no se
  levanta el ala con el alerón, y por eso en un derrape cruzado —pie hacia
  dentro y alerón hacia fuera para no sobrealabear— cae el ala de dentro, la del
  alerón bajado. Ponerlo como un ángulo de más en toda la semiala lo exageraría
  (está solo en la punta, y no adelanta la pérdida lo que sube el `C_L`), y en
  el ala recta ni siquiera está donde empieza la pérdida. Hoy el alerón sigue
  siendo el `clAileron·δa` de siempre. Así que **en un derrape cruzado el modelo
  puede dejar caer el ala de fuera**, la de barlovento, donde un avión de verdad
  suele dejar caer la de dentro: es lo primero que falta.
- **La velocidad distinta de cada semiala al guiñar** (la de fuera va más
  deprisa y sostiene más: `Clr`). Tampoco está en la cuenta lineal.
- **Cómo avanza la pérdida a lo largo del ala.** Cada semiala entra entera; la
  torsión no se cuenta como un ángulo de pérdida por tramo, porque eso movería
  la pérdida simétrica y con ella las velocidades de pérdida de toda la flota.
- **El efecto diedro de la flecha crece con el `C_L`** (y con él lo que el
  derrape le da a la semiala de barlovento cerca de la pérdida); el `clBeta` de
  las fichas es uno.
- **El encabritamiento de la pérdida de punta** de las alas en flecha.
- **Las gafas dibujando las dos semialas**, las voces y el helicóptero: fuera
  de esta parte. El modelo sencillo de Guyrami no tiene fuerzas, así que no
  tiene semialas.

## Enmienda (19-12-2026, H306): las gafas dibujan las dos semialas (#40)

La segunda parte de este encargo: las gafas de física leen `Fuerzas.semialas`
y pintan cada semiala con lo suyo, sin contar nada que no haya contado el
modelo en ese paso (`lecturaDeLasSemialas` en `flight/gafas-de-fisica.ts`, el
dibujo en `world/semialas-de-las-gafas.ts`).

### Lo que se dibuja

- **Cada semiala, pintada encima del ala con los colores de la cuña sobre su
  propio ángulo** (`estadoDeLaSemiala`): ámbar con menos margen que el de una
  final (1,3 veces la pérdida de la ficha), roja desde 1,1. Los umbrales son
  los de la cuña (`umbralesDeLaCuna`, la pérdida de la ficha con esos flaps y
  sin la red del peldaño), para que una semiala roja y la cuña roja digan lo
  mismo. **Verde no se pinta**: lejos de la pérdida no hay marca en ninguna
  ala y el dibujo es el de antes.
- **La que ha pasado su pérdida, rayada**: roja con franjas oscuras de la raíz a
  la punta. Las dos semialas de un resbale llegan rojas a la pérdida —la de
  barlovento solo va un grado por delante—, y lo que las distingue es cuál se ha
  roto. La bandera es la del modelo (`enPerdida`), con la pérdida de la física
  de ese paso, que es la que hace caer el ala; en los peldaños con red, la
  semiala está roja un rato antes de rayarse, igual que la cuña.
- **El par de alabeo que suma esa pérdida** (`Semialas.alabeo`), como una
  flecha curva alrededor del fuselaje en el plano de las alas: sale de arriba
  y baja hacia el ala que cae, y se ve de frente desde la cámara de detrás.
  Celeste, como la sustentación, que es la que falta de un lado. **Una vuelta
  entera es el par de una semiala que dejara de sostener del todo**: la mitad
  del peso en el brazo donde el modelo pone lo que pierde (`brazo·b/2`), así
  que el arco dice qué parte de una semiala se ha perdido de más en la otra.
  Medido sin navegador en el resbale de las pruebas, en el segundo y medio
  después de la primera semiala, llega a 90–125° en los de ala recta y a
  140–165° en los de flecha. Por debajo de dos grados no se dibuja, como los
  arcos de cabeceo.
- **Desde el peldaño de las cifras**, el ángulo de cada semiala en grados,
  encima de ella, en su color: quien ya lee números ve cuál va más cerca. En
  los de abajo, solo el dibujo y el color.

Va **en todos los peldaños con gafas** (de Tukã arriba; Guyrami no tiene
fuerzas): es dibujo, color y movimiento —la marca que aparece, cambia de color
y se raya, y la flecha que crece hacia el ala que cae mientras el avión se
tumba—, y se entiende sin leer. Ninguna frase hablada nueva.

**Con las dos semialas igual, las dos igual.** En una pérdida simétrica las dos
marcas cambian juntas y no hay flecha curva, porque el par es de redondeo.

**La marca sigue la planta del ala de cada modelo**: se mide una vez, de la
chapa `ala` del modelo pasada a los ejes del avión —la raíz junto al fuselaje y
la punta, con su borde de ataque y su borde de salida—, así que en los de
flecha la marca va hacia atrás con el ala. Mientras llega el modelo, con las
cajas, un rectángulo de la envergadura y la cuerda media.

### Lo que cuesta

Lejos de la pérdida el grupo entero está escondido: cero dibujos. Las mallas se
hacen una vez por modelo (dos triángulos por semiala, doce las franjas); el
color cambia solo cuando cambia el estado, el arco se corta con `drawRange`
como los de cabeceo, y la cifra se reescribe cuando cambia el grado, cuatro
veces por segundo como mucho. Una prueba vuela doscientas imágenes cambiando de
estado y comprueba que ninguna malla se rehace ni se vuelve a subir.

Con el banco de rendimiento de las gafas (`OGA_GPU=1 OGA_FISICA=1
OGA_SITIOS=aire,crucero node scripts/verificar-rendimiento.mjs tenerife-norte`,
Taguató, la Intel), la mediana por imagen a ×4, la tablet de gama media, con el
p95 entre paréntesis; «antes» es fc6917c2 en una copia fija, dos vueltas de cada:

| ×4 | antes | antes, otra vez | después | después, otra vez | con una pasada | con una pasada, otra vez |
|---|---|---|---|---|---|---|
| en el aire | 12,8 ms (17,9) | 13,2 ms (29,9) | 12,6 ms (15,9) | 13,2 ms (32,6) | 13,4 ms (27,6) | 13,3 ms (29,6) |
| en crucero | 12,1 ms (16,0) | 12,7 ms (21,1) | 12,3 ms (16,2) | 12,4 ms (18,5) | 12,8 ms (30,1) | 12,4 ms (16,4) |

Los mismos dibujos antes y después (153 en el aire, 149 en crucero) y los
mismos triángulos. Lo que cambia es menos que lo que cambian dos vueltas del
mismo código.

**Y un `✗` que salió y se arregló.** Esas dos vueltas del después daban, en el
aire a ×1, «2 materiales que se recompilan» (1,2 y 1,4 cambios de versión por
imagen), que el antes no daba. Ese sitio coloca el avión a 36 nudos, cerca de la
pérdida, y mientras se mide a ×1 las semialas salen pintadas. Eran la marca y
las franjas: three pinta lo
transparente de dos caras en dos pasadas, la de atrás y la de delante, y le pone
`needsUpdate` al material en cada una (`renderObject` en `WebGLRenderer`). Ahora
van de una pasada (`forceSinglePass`), que una placa plana no necesita ordenar
sus dos caras, y una prueba mira que ningún material del dibujo vuelva a ser
transparente de dos caras sin forzarlo. Con eso, las dos vueltas de las
columnas «con una pasada»: todo dentro, sin `✗` y sin ningún material que se
recompile, y la captura de Ruvichá igual que antes del arreglo.

Lo que queda en cada imagen es la lectura y la decisión, medidas en node (dos
millones de imágenes, JAZ 20): **65 ns por imagen lejos de la pérdida** —la
lectura, la comprobación de la planta y el grupo escondido— y 400 ns con las
semialas pintadas y el arco cambiando. Al lado de los 16,7 ms de una imagen, nada.
En el navegador, a reloj normal, las capturas de abajo van a 16,7 ms por imagen
de mediana tanto nivelado como en el segundo y medio con una semiala pasada: no
se sale de los sesenta (la sincronía vertical está puesta en ese banco, así que
no dice más que eso).

### Volado en el navegador

Con la Intel (`ANGLE (Intel, Mesa Intel(R) Iris(R) Xe Graphics (RPL-P), OpenGL
4.6)` en todas las capturas), en Tenerife Norte, el resbale de este ADR con el
banco de la pérdida por semiala, que ahora se pone las gafas y mira desde
detrás (`OGA_CAPTURAS`, `OGA_PANTALLA`), en el portátil (1280 × 800) y en el
teléfono apaisado con el dedo (915 × 412):

| | JAZ 20, Taguató | JAZ 20, Taguató Ruvichá | JAZ 90, Taguató |
|---|---|---|---|
| Primera semiala en pérdida | la izquierda, a 8,02 s | la izquierda, a 8,10 s | la izquierda, a 5,81 s |
| Cerca (las dos rojas) | 15,0° y 14,0° | 14,6° y 12,7° | 14,5° y 13,8° |
| Al pasar la primera | izquierda rayada, derecha roja; 16,8° y 15,7° | izquierda rayada, derecha roja; 16,7° y 14,4° | las dos rayadas en la misma captura |
| Medio segundo después | las dos rayadas, la flecha curva baja a la izquierda | izquierda rayada, derecha roja, la flecha curva baja a la izquierda | las dos rayadas, la flecha curva baja a la izquierda |

Lo que se ve, mirado como quien no sabe de aviones: en cuanto una semiala se
raya, es la de ese lado la que está mal, y medio segundo después la flecha curva
señala hacia ella mientras el avión se tumba hacia ese lado. En Ruvichá, donde el
derrape es mayor, la derecha sigue roja sin rayar y la diferencia se ve entera.
En el instante en que se raya la primera, el par es todavía de pocos grados de
arco y la flecha no sale: crece en las décimas siguientes.

**En Tukã no se raya ninguna**: con la red de ese peldaño la pérdida de la física
va más allá de lo que alcanza este piloto, y las dos semialas se quedan rojas,
como la cuña. Es lo que hace el avión en ese peldaño, no algo del dibujo.

**El cartel de la pérdida tapa el avión** en el teléfono y, en el JAZ 90, también
en el portátil: «Stall! Lower the nose» va en el centro de la pantalla, encima
del avión que se ve desde detrás, y se come media ala. La flecha curva y las
cifras quedan por encima y siguen diciendo cuál cae. El cartel es del HUD y esta
enmienda no lo mueve: lo aparta la siguiente (H337).

### Lo que no

- **El par de guiñada** de la pérdida por semiala (`Semialas.guinada`) no se
  dibuja: el de alabeo es el que tumba el avión, y dos flechas curvas en una
  pérdida ya no se leen.
- **La pérdida avanzando por el ala**: el modelo pierde cada semiala entera
  (arriba, «Lo que no»), y la marca la pinta entera; no se dibuja la mancha que
  crece desde la raíz o desde la punta, porque sería dibujar algo que el modelo
  no cuenta.

## Enmienda (23-12-2026, H337): el cartel de la pérdida no tapa el ala que cae (#40)

La enmienda H306 lo dejó dicho: con las gafas puestas y desde detrás, «Stall!
Lower the nose» salía en el centro de la pantalla y se comía media ala en el
teléfono y, en el JAZ 90, también en el portátil. Justo cuando hay que ver cuál
de las dos semialas se raya y hacia dónde baja la flecha curva, que es lo más
importante que enseña una pérdida.

### Lo medido

Con el banco de la pérdida por semiala (`scripts/verificar-perdida-por-semiala.mjs`):
el resbale de este ADR en Tenerife Norte, en Taguató, con las gafas puestas y la
cámara de detrás, a reloj normal y con la Intel (`ANGLE (Intel, Mesa Intel(R)
Iris(R) Xe Graphics (RPL-P), OpenGL 4.6)` en todas las tiradas). En cada imagen,
desde que sale el cartel hasta que el ala vuelve a volar, la caja del cartel y
la de lo que de verdad se dibuja: los cuatro puntos de la marca de cada semiala
y los del tubo y la punta de la flecha curva que se pintan, proyectados con la
cámara de esa imagen. Con el código de antes (6f146d6f, en una copia fija), al
pasar la primera semiala, en píxeles de pantalla (izquierda–derecha ×
arriba–abajo):

| pantalla | avión | el cartel | semiala izquierda | semiala derecha | imágenes con el cartel encima |
|---|---|---|---|---|---|
| portátil, 1280 × 800 | JAZ 20 | 503–777 × 360–424 | 467–602 × 265–285 | 630–761 × 247–275 | ninguna de 160 |
| portátil, 1280 × 800 | JAZ 90 | 503–777 × 297–361 | 555–670 × 296–308 | 695–814 × 293–306 | 138 de 138 (65 también la flecha) |
| portátil, 900 × 600 | JAZ 20 | 332–568 × 290–345 | 321–422 × 243–257 | 442–541 × 229–250 | ninguna de 160 |
| portátil, 900 × 600 | JAZ 90 | 332–568 × 238–294 | 387–472 × 248–257 | 491–580 × 246–256 | 139 de 139 (74 también la flecha) |
| tablet, 1280 × 800, con el dedo | JAZ 20 | 503–777 × 315–379 | 468–602 × 274–294 | 630–761 × 256–284 | ninguna de 162 |
| tablet, 1280 × 800, con el dedo | JAZ 90 | 503–777 × 247–311 | 556–670 × 264–276 | 694–813 × 262–274 | 137 de 137 (76 también la flecha) |
| tablet, 1024 × 600, con el dedo | JAZ 20 | 394–630 × 265–320 | 383–484 × 231–245 | 504–603 × 217–238 | ninguna de 162 |
| tablet, 1024 × 600, con el dedo | JAZ 90 | 394–630 × 214–269 | 449–534 × 227–236 | 553–642 × 225–234 | 138 de 138 (77 también la flecha) |
| teléfono tumbado, 915 × 412, con el dedo | JAZ 20 | 355–560 × 192–237 | 358–436 × 198–209 | 452–527 × 188–204 | 118 de 161, una semiala |
| teléfono tumbado, 915 × 412, con el dedo | JAZ 90 | 355–560 × 192–237 | 407–475 × 273–281 | 490–561 × 272–279 | 117 de 139, la flecha |
| teléfono tumbado, 800 × 360, con el dedo | JAZ 20 | 301–499 × 154–192 | 313–381 × 170–179 | 395–461 × 161–175 | 161 de 161, una semiala |
| teléfono tumbado, 800 × 360, con el dedo | JAZ 90 | 301–499 × 154–192 | 356–415 × 229–235 | 428–490 × 228–234 | 6 de 138, la flecha |

El cartel no cambiaba de sitio en toda la pérdida: va apoyado en el cuadro, y el
del reactor es más alto, así que en el JAZ 90 sube hasta la fila del avión en
todas las pantallas. En la avioneta el cuadro es más bajo y el cartel queda por
debajo de las alas en el portátil y en la tablet, pero no en el teléfono, donde
el avión se ve justo encima del asa del cuadro. Ocho de las doce, tapadas.

### Lo que cambia

**Las semialas cuentan para el reparto del HUD como lo que el avión enseña y no
se tapa**, igual que la brújula del parabrisas desde el asiento (ADR 0030,
enmienda H31a). El juego dice dónde caen en la pantalla
(`Game.dondeCaenLasSemialas`, `SemialasDeLasGafas.cajaEnPantalla`), el HUD se lo
pasa al reparto (`Hud.ponerLasSemialas`), y el reparto hace con el cartel lo que
ya hacía cuando pisaba un mando: como se mueve y no espera nunca, primero se
estrecha en el tramo libre de su fila —al lado del avión, entero—, y si ahí no
cabe, sube por encima de lo que pisa. Lo que se lee y va detrás (la lámpara de
la torre, el subtítulo) también se aparta de las alas, por la misma regla. Por
qué así:

- **No se achica.** El texto es el tercer canal: el primero es la flecha que
  dice adónde llevar la palanca y el segundo la viñeta roja. Recogido a su
  flecha, quien lee perdía la frase; apartado, no pierde nada —ni la frase, ni
  la flecha, ni el parpadeo, ni su prioridad—, y quien no lee tiene la flecha y
  la viñeta en el mismo instante que antes.
- **No se sube siempre arriba.** El cartel vive apoyado en el cuadro a propósito
  (DESIGN.md, «El aviso»), y sin gafas debajo de él no hay nada pintado que no
  se vea ya. Se aparta solo cuando hay semialas pintadas.
- **Las dos semialas, aunque una no lleve marca**: lo que se mira es cuál de las
  dos cae, y la que no se pinta es la mitad de la comparación.
- **El círculo entero de la flecha curva**, y no lo que se dibuja de ella: crece
  en décimas de segundo —en los de flecha hasta 140–165° de arco, que ya baja
  por debajo del ala— y una caja que creciera con ella movería el cartel en
  cada imagen.
- **Con holgura**: 16 píxeles y una décima de lo que mide a cada lado, y al HUD
  solo se le dice cuando lo de ahora se sale de lo que ya tiene
  (`cajaQueSePublica`). Al caer el ala el avión se tumba y la cámara lo sigue
  con retraso: sin holgura, cada imagen era una caja nueva, un reparto y el
  cartel bailando de un lado al otro.
- **Lo que cuesta**: lejos de la pérdida, que es casi siempre, las semialas no se
  pintan y no se mira nada. Pintadas, treinta y dos puntos proyectados por
  imagen, y un reparto cada vez que el avión se sale de la holgura.

**Y lo que salió al apartarlo**: en 900 × 600 con el JAZ 90 el cartel se iba a
la izquierda del avión, a la altura de la tarjeta de las teclas que tocan, que
vive fuera del HUD y por delante de él: le tapaba la flecha y «Stall!», y se
leía «Lower the nose». La tarjeta ya se apartaba del aviso al colocarse, pero
del aviso en su sitio, que hasta ahora nunca dejaba. Lleva la marca de lo que
no se tapa (`data-no-se-tapa`) y el reparto la cuenta como el cartel del
cinturón (H311).

### Lo medido después

| pantalla | avión | el cartel | semiala izquierda | semiala derecha | flecha curva | imágenes con el cartel encima |
|---|---|---|---|---|---|---|
| portátil, 1280 × 800 | JAZ 20 | 827–1101 × 360–424 | 468–602 × 266–285 | 630–761 × 248–276 | 600–613 × 180–198 | ninguna de 160 |
| portátil, 1280 × 800 | JAZ 90 | 931–1206 × 146–210 | 555–670 × 296–308 | 695–815 × 293–306 | 673–682 × 224–239 | ninguna de 137 |
| portátil, 900 × 600 | JAZ 20 | 597–833 × 201–256 | 321–422 × 243–257 | 442–541 × 229–250 | 421–429 × 179–191 | ninguna de 159 |
| portátil, 900 × 600 | JAZ 90 | 509–744 × 102–157 | 386–472 × 248–257 | 491–580 × 247–256 | 473–481 × 194–206 | ninguna de 139 |
| tablet, 1280 × 800, con el dedo | JAZ 20 | 906–1180 × 204–268 | 465–601 × 274–294 | 629–762 × 256–284 | 596–612 × 185–206 | ninguna de 128 |
| tablet, 1280 × 800, con el dedo | JAZ 90 | 931–1205 × 204–268 | 555–670 × 264–276 | 695–814 × 262–274 | 672–682 × 193–208 | ninguna de 115 |
| tablet, 1024 × 600, con el dedo | JAZ 20 | 723–959 × 60–115 | 382–483 × 231–245 | 504–603 × 217–238 | 478–491 × 164–181 | ninguna de 151 |
| tablet, 1024 × 600, con el dedo | JAZ 90 | 736–972 × 60–115 | 448–534 × 227–236 | 553–642 × 225–234 | 535–543 × 173–185 | ninguna de 135 |
| teléfono tumbado, 915 × 412, con el dedo | JAZ 20 | 383–588 × 81–126 | 358–436 × 198–209 | 452–527 × 188–204 | 435–442 × 149–159 | ninguna de 161 |
| teléfono tumbado, 915 × 412, con el dedo | JAZ 90 | 383–588 × 148–193 | 407–475 × 273–281 | 490–561 × 272–279 | 477–482 × 231–239 | ninguna de 138 |
| teléfono tumbado, 800 × 360, con el dedo | JAZ 20 | 79–277 × 146–184 | 313–381 × 170–179 | 395–461 × 161–175 | 381–386 × 127–135 | ninguna de 161 |
| teléfono tumbado, 800 × 360, con el dedo | JAZ 90 | 90–288 × 146–184 | 356–415 × 229–235 | 428–489 × 228–234 | 415–421 × 192–200 | ninguna de 139 |

Ninguna imagen con el cartel encima de una semiala o de la flecha, ni con la
tarjeta de las teclas encima del cartel, en las doce, con la Intel en todas.
Dónde va ahora: en su fila y al lado del avión en el portátil grande con la
avioneta (a la derecha) y en el teléfono pequeño (a la izquierda, ocho píxeles
más arriba); en las demás sube, a la derecha y por encima de las alas, en la
tablet de 1024 × 600 hasta debajo de la barra, y en el teléfono de 915 × 412
encima del avión, centrado. La avioneta cae igual que antes: la izquierda
primero, a 8,0 s, y −7,4°, −10,9° y −14,5° de alabeo a medio segundo, a uno y a
uno y medio en el portátil (sin gafas, en «Lo que cambia y lo que no, medido»:
−7,5°, −11,0° y −14,7°); el JAZ 90 a 5,8 s y −3,8°, −7,3° y −14,8° (allí −3,8°,
−7,7° y −14,9°). Y la imagen, a 16,7–17,1 ms de mediana
en el segundo y medio de después de la primera semiala, como nivelado: no se
sale de los sesenta (con la sincronía vertical puesta, el banco no dice más).

**Y en Taguató Ruvichá**, el peldaño del cuadro entero, en el portátil de
1280 × 800 y en el teléfono de 915 × 412 con el dedo, los dos aviones: tampoco
ninguna imagen con el cartel encima (140, 105, 141 y 126 imágenes).

**Carteles** (`npm run carteles` entero, sin tocar un umbral): 1823 de 1823. Se
pasó con el código de antes de colocar el cartel al encenderse, que sin gafas es
el mismo: esa línea solo corre con semialas pintadas, y carteles no se pone las
gafas.

### Que el banco lo vigile

El banco de la pérdida por semiala vuela varias pantallas y aviones de una vez
(`OGA_PANTALLA` y los aviones separados por comas), siempre con las gafas y
desde detrás, y falla si, desde que sale el cartel hasta que el ala vuelve a
volar, la caja del cartel pisa en alguna imagen la de una semiala o la de la
flecha, o la tarjeta de las teclas se le pone encima. Lo mide con lo que se
dibuja, no con la caja que el juego le da al reparto: un instrumento que mide
con la misma regla que lo medido no ve su fallo. Y falla también si no ha
mirado ninguna imagen, que un cartel que no sale no tapa nada pero tampoco
prueba nada.

**Y la imagen en que se enciende, también.** La primera tirada del después
daba, en las ocho que antes se tapaban, una sola imagen con el cartel encima:
siempre la primera. El reparto corre en la imagen siguiente a la que cambia lo
que se lee (`Repartidor.pedir`), y en esa el cartel aún está en su sitio. No
es una imagen que no se vea: el aviso que parpadea sale a opacidad entera, sin
el fundido de 160 ms —el banco lo midió: 1—, así que en cada pérdida el cartel
salía un instante encima del ala. Con las semialas pintadas, el HUD reparte en
la imagen en que se enciende (`Hud.setWarning`) y en la que el avión se sale de
la holgura con el cartel puesto (`Hud.ponerLasSemialas`). Eso obliga a maquetar
en mitad de la imagen, y pasa una vez por pérdida o pocas; sin gafas no cambia
nada. El banco cuenta todas las imágenes, también esa.

**Y la tarjeta que se colocaba después del reparto** (H339). En la ronda de la
t157, la tablet de 1280 × 800 con el dedo y la avioneta dio 40 imágenes de 157
con la tarjeta de las teclas encima del cartel, y repetida, unas veces sí y
otras no. Medido con el banco instrumentado, en una tirada de cuatro: al pedir
colocarse, la tarjeta se ponía arriba del todo y sin encoger hasta que su
observador la colocaba, después de maquetar; el reparto que corrió en ese rato
—la imagen siguiente al cambio de tecla, en la que cayó la vuelta de cada
treinta en que la tarjeta se vuelve a mirar— la contó en 16–250 × 0–136 y llevó
el cartel a la izquierda del avión, en su fila (81–355 × 315–379). Ella, que cae
en 16–250 × 371–507, se apartó de él hasta su tamaño más pequeño (16–144 ×
322–397) y se le quedó encima 62 imágenes: vive fuera del HUD, y moverse no
pedía otro reparto. Ahora se escribe y se mide dentro del observador, y al
colocarse avisa (`SE_HA_COLOCADO`): si no está donde la contó el último reparto,
se reparte antes de pintar. El banco fuerza ese orden con `OGA_ORDEN_FORZADO`
—la tecla cambia y el HUD reparte en la misma imagen, antes de que la tarjeta se
coloque—: con el código de antes, 101 imágenes de 160 con la tarjeta encima;
con este, ninguna en dos tiradas forzadas, ni en cinco seguidas sin forzar, ni
en las doce de pantalla y avión, con el cartel donde dice la tabla de arriba; y
carteles, 1823 de 1823. Cuesta, con la CPU a ×4, de 0,3 a 0,7 ms más en cada
vez que la tarjeta se coloca, y unos 4 ms las dos veces en que cambia de caja,
que son el reparto que faltaba.

### Lo que no

- **Las flechas de las fuerzas** —la sustentación, que sube derecha desde el
  ala, y el peso— no entran en la caja: en el teléfono la de la sustentación
  sube casi hasta la barra de arriba, y apartarse también de ella dejaría al
  cartel sin sitio. Ahí el cartel sube por encima del avión y le tapa la
  punta; el ala, la flecha curva y las cifras quedan a la vista.
- **Sin gafas**, el cartel sigue donde estaba: no hay nada pintado en el ala, y
  el avión que se tumba se ve igual que antes.

## Enmienda (23-12-2026, H340): los pares de alabeo y de guiñada, a la vista (#40)

El peldaño de cabina enseñaba con las gafas los pares de cabeceo (los dos arcos
de `arcosDelCabeceo`), y el issue pedía también «los pares de alabeo y de
guiñada en las flechas, que el modelo también suma». Van aquí porque el par que
suma la pérdida por semiala es uno de los términos del alabeo.

### Lo que se dibuja, y de dónde sale

**Los mismos dos arcos del cabeceo, en los otros dos ejes**: en cada uno, lo
que pone su mando y lo que pone el resto del avión. El paso guarda ahora el par
entero de alabeo y el de guiñada que integran las ecuaciones de Euler, sin sus
términos cruzados (`Fuerzas.alabeo`, `Fuerzas.guinada`), y de cada suma el
término del mando (`alabeoDeLosAlerones`, `clAileron·δa`; `guinadaDelTimon`,
`cnRudder·δr`). El resto es el par entero menos ese término: no es un reparto
inventado, es el resto de la misma suma.

- **En el resto del alabeo** van el diedro (`clBeta·β`), el amortiguamiento
  (`clP·p̂`), lo que suma la pérdida por semiala y, en los peldaños de abajo, las
  ayudas (que en el de cabina son cero).
- **En el de la guiñada**, la veleta (`cnBeta·β`), el amortiguamiento
  (`cnR·r̂`), la guiñada adversa de los alerones (`cnAileron·δa`), los motores que
  no tiran igual (`parDeLosMotores`, y el ave en un motor) y la pérdida por
  semiala.

El paso guarda también, para el banco y las pruebas, el diedro, la veleta y los
motores por separado (`alabeoDelDiedro`, `guinadaDeLaVeleta`,
`guinadaDeLosMotores`). Dibujados son dos arcos por eje y no seis, por lo mismo
que en el cabeceo: lo que manda quien vuela y lo que pone el avión, y que se
anulen es por qué no gira.

**A escala del mando, no del peso** (`MANDO_A_FONDO`): media vuelta es lo que
darían los alerones, o el timón de dirección, a fondo con el aire de ese paso
(`alabeoAFondo`, `guinadaAFondo`). Así el arco del mando dice cuánto mando se
lleva, y el del resto, si el mando puede con él. Es la Vmc dibujada (H333): con
un motor parado, al frenar, el par de los motores crece contra un timón que ya
no da más, y en la Vmc el arco de los motores llega a la media vuelta del timón
entero. Hasta `ARCO_HASTA` (300°, cinco tercios del mando a fondo): más no cabe,
y ya ningún mando puede con él. La escala del cabeceo no se toca: sigue siendo
la del peso a un cuarto de cuerda, y los arcos de un eje no se comparan con los
de otro, que están en planos distintos.

**Dónde van** (`world/flechas-de-fisica.ts`): blanco el del mando y celeste el
del resto, como los de cabeceo; el de fuera a 0,26 envergaduras y el de dentro
al 72 % de él.

- **El de alabeo**, alrededor del eje del fuselaje, en el plano que se ve de
  frente desde detrás: **sale del ala que empuja hacia abajo y baja con ella**.
  Cada par es un ala empujada hacia abajo, y dos que se anulan son las dos alas
  empujadas a la vez, una cada uno. La primera versión los sacaba de arriba,
  como la flecha curva de las semialas, y en la captura del resbale los cuatro
  arcos arrancaban del mismo palmo que la flecha de la sustentación: cuatro
  puntas enredadas, sin que se leyera cuál era cuál. Van por dentro del círculo
  de la flecha curva de las semialas, que mide 0,30.
- **El de guiñada**, alrededor del eje vertical: sale del morro y va hacia el
  lado al que lo lleva, a 0,20 envergaduras por encima del centro de gravedad,
  por encima de la deriva y contra el cielo. En el plano de las alas pasaría por
  encima de ellas, y desde detrás sería una raya sobre el ala. Desde la cámara
  de detrás se ve aplastado, algo desde arriba: lo que se lee es hacia dónde
  apunta.

**Sin tapar las semialas**: se pintan antes que sus marcas (`ORDEN_DE_LOS_GIROS`,
14 y 15, contra 16 y 17 de las marcas), así que en una pérdida lo que se pisan lo
pisa la semiala. **Ni debajo del cartel de la pérdida**: el cartel se aparta de
la caja de las semialas (H337), que encierra las dos alas y el círculo entero de
la flecha curva, y los arcos nuevos van por dentro de ella —el de alabeo, por
dentro de ese círculo; el de guiñada, entre las puntas—. No se dio por hecho: el
banco de la pérdida cuenta ahora también las imágenes en que la caja del cartel
pisa lo que se pinta de estos arcos, y falla si alguna (abajo).

**En tierra no salen** (`arcosDelGiro` da `null`): ahí el modelo gira el avión
también con las ruedas —la de morro, el freno de cada pata, el tren que no deja
alabear—, y eso no lo suma como par sino aparte, después de Euler. Dibujar solo
lo del aire sería dibujar media cuenta.

**Por debajo de dos grados de arco no se dibuja nada**, como en el cabeceo:
volando recto y coordinado, los cuatro están escondidos y no cuestan nada.

### Lo que dicen, medido sin navegador

`flight/pares-de-alabeo-y-guinada.test.ts`, el modelo de coeficientes sin
ayudas, como en el peldaño de cabina, en los ocho aviones (los seis con más de un
motor en lo de los motores):

- **El par dibujado es el que gira el avión**: en un paso, lo que cambian el giro
  de alabeo y el de guiñada es el par guardado entre su inercia, a la novena
  cifra, con su signo. El del mando es lo que cambia el par al mover el mando, y
  la guiñada adversa queda en el resto, en contra del alerón.
- **Virando a 30° sin pie**, el avión va coordinado (derrape de 0,6 a 1,3°) y no
  hay guiñada que dibujar: el timón, cero, y el resto, de −0,1 a 0,9° de arco. El
  alabeo, dos arcos pequeños y contrarios, de 2 a 9°.
- **Resbalando con las alas a nivel** y el pie a 0,4: el timón, 72° (el 40 % de
  la media vuelta), contra un resto de −71 a −76°, que es la veleta casi entero
  (−69 a −74°): la deriva, con el aire entrando de lado, le contesta igual y al
  revés. Y el diedro levanta el ala de barlovento: los alerones la sostienen con
  de −17° (JAZ 25) a −164° (JAZ 90, el ala en flecha, casi a fondo) y el resto
  les contesta lo mismo.
- **Con un motor parado**: el par de los motores tira del morro hacia el parado,
  y **en la Vmc mide la media vuelta del timón, entre 0,97 y 1,03** en los seis;
  al 90 % de la Vmc, más; al 130 %, menos. Volando a 1,3 veces la Vmc con el pie
  sin derrape y las alas a nivel, el timón pone de 66 a 113° contra unos motores
  de −63 a −113°, y lo que el timón sostiene son los motores (más del 80 % del
  resto).
- **En la pérdida por semiala**, con el resbale de este ADR: antes de pasar la
  primera semiala, el resto —el diedro, con el aire por la izquierda— levanta el
  ala izquierda y los alerones la sostienen baja. Pasada la izquierda, lo que
  ella deja de sostener se suma al resto hacia su lado: en el segundo y medio de
  después, de media, el resto pasa de 38 a 32° en el JAZ 20, de 181 a 103° en el
  JAZ 90 y de 110 a −16° en el JAZ 110, que se da la vuelta; el par entero va
  hacia la izquierda en los ocho (de −2° en el JAZ 25 a −124° en el JAZ 110), y
  el avión cae hacia ese lado.

### Volado en el navegador

Con la Intel en todas las tiradas (`ANGLE (Intel, Mesa Intel(R) Iris(R) Xe
Graphics (RPL-P), OpenGL 4.6)`), en Tenerife Norte, en Taguató Ruvichá, con las
gafas y desde detrás, a 1280 × 800 (`scripts/verificar-pares-de-giro.mjs`, que
lee el último paso y lo que las gafas tienen a la vista; de media en el último
segundo, en grados de arco):

| caso | avión | lo que dicen |
|---|---|---|
| viraje a 30° sin pie | JAZ 20 | derrape 0,7°: guiñada, el timón 0 y el resto 0, nada dibujado; alabeo, los alerones 2,8 y el resto −2,8 |
| resbale, alas a nivel, pie a 0,4 | JAZ 20 | derrape −8,9°: el timón 72 contra el resto −72,5 (la veleta, −74,9); los alerones −33,6 contra el resto 33,6 (el diedro, 33,6) |
| un motor parado, sin derrape | JAZ 40 | los motores −72 hacia el parado, el resto −72,1 y el timón 72,1 contra ellos |
| un motor parado, sin derrape | JAZ 90 | los motores −48,1, el resto −48,7 y el timón 48,7 |
| a todo gas, recién despegada, sin pie | JAZ 20 | los motores 0; el resto de la guiñada, −4,3, lo que sobra de colocarla (11,8 en otra tirada, con 1,9° de derrape: el banco mira los motores y el timón en cero, y el resto lo dice sin acotarlo) |

En la captura del resbale se lee sin una palabra: arriba, la flecha blanca del
timón lleva el morro a la derecha y la celeste lo devuelve a la izquierda;
abajo, la blanca de los alerones empuja el ala izquierda hacia abajo y la
celeste, la derecha. Con un motor parado, lo mismo arriba, y nada abajo.

**Y en la pérdida**, el banco de la pérdida por semiala en Taguató Ruvichá, el
JAZ 20 y el JAZ 90, en el portátil de 1280 × 800 y en el teléfono de 915 × 412
con el dedo: cae la izquierda en los cuatro (a 8,1 s la avioneta y a 5,6 s el
reactor; −5,0°, −13,0° y −25,3° de alabeo a medio segundo, a uno y a uno y
medio en la avioneta del portátil) y la recuperación la saca. El cartel no pisa
ni las semialas, ni la flecha curva, ni lo que se pinta de los arcos de alabeo y
guiñada en ninguna de las 141, 126, 141 y 125 imágenes en que salen; y la
imagen, a 16,7 ms de mediana nivelado y con una semiala pasada. Medio segundo
después de la primera semiala, en la avioneta, se ven a la vez la izquierda
rayada, la flecha curva de la pérdida bajando hacia ella, los alerones empujando
esa ala hacia abajo y el resto, que todavía empuja la otra pero ya menos.

Con la primera versión, la de los arcos de alabeo saliendo de arriba, el mismo
banco dio lo mismo: cero imágenes con el cartel encima de nada.

**Carteles** (`npm run carteles` entero, sin tocar un umbral): 1823 de 1823.
Carteles no se pone las gafas, y esto no toca el HUD.

### Lo que cuesta

Con `OGA_GPU=1 OGA_FISICA=1 OGA_TRAMO=taguato-ruvicha node
scripts/verificar-rendimiento.mjs tenerife-norte` (la Intel, `ANGLE (Intel,
Mesa Intel(R) Iris(R) Xe Graphics (RPL-P), OpenGL 4.6)` en las cuatro tiradas),
la mediana por imagen a ×4, la tablet de gama media, con el p95 entre
paréntesis; «antes» es 37f48b3f en una copia fija, dos vueltas de cada,
alternadas:

| ×4 | antes | antes, otra vez | después | después, otra vez |
|---|---|---|---|---|
| en el puesto | 17,4 ms (34,8) | 14,1 ms (31,5) | 14,0 ms (30,8) | 14,0 ms (31,6) |
| en el aire | 16,6 ms (34,2) | 14,2 ms (30,8) | 13,6 ms (30,3) | 13,7 ms (30,5) |
| en crucero | 13,1 ms (28,2) | 12,2 ms (24,6) | 12,6 ms (19,6) | 12,5 ms (16,8) |
| en la nube | 12,2 ms (16,4) | 12,6 ms (16,8) | 12,9 ms (17,1) | 11,8 ms (16,4) |
| con la bandada | 15,1 ms (31,9) | 15,8 ms (32,6) | 15,2 ms (32,0) | 15,1 ms (32,5) |

Todo dentro, sin `✗` y sin ningún material que se recompile; lo que cambia es
menos que lo que cambian dos vueltas del mismo código, y los dibujos se mueven
dentro de lo que varían entre vueltas (en el aire, 147 y 153 antes, 154 y 153
después). Lejos de lo que se mira no se ve nada: por debajo de dos grados de
arco un arco no se dibuja. Pintado, cada arco son cuatro mallas planas que se
cortan con `drawRange` sin rehacerse; lo que queda en cada imagen —la lectura
y colocar los cuatro—, medido en node con los cuatro a la vista, 1,2 µs más.

### Lo que no

- **El pie para el par motor al despegar no sale, porque el modelo no lo tiene.**
  Ni el par de reacción de la hélice, ni el factor P, ni la estela de la hélice
  sobre la deriva: `motores.ts` lo dice del factor P y el paso no suma ninguno de
  los tres. Así que en la carrera y la subida de una avioneta a todo gas no hay
  par de guiñada que pida pie, y los arcos no lo dibujan: dibujarlo sería
  inventarlo. Lo que haría falta es del modelo, con su ADR —un par de guiñada
  que crece con la potencia y baja con la velocidad, del lado que gira la
  hélice—, y las gafas lo enseñarían sin tocarlas, en el arco del resto.
- **Ni el desglose en arcos**: el diedro, la veleta, el amortiguamiento, la
  adversa y los motores van juntos en el arco del resto, como en el cabeceo.
  Separados están en el paso, para el banco y las pruebas.
- **Ni cifras ni frases habladas**: son del peldaño de cabina, que no lleva
  glosa en los arcos de cabeceo, y salen porque quien vuela se ha puesto las
  gafas.
- **En tierra**, ninguno de los dos (arriba).
