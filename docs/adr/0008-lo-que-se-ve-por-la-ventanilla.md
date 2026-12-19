# 0008 — Lo que se ve por la ventanilla

Fecha: 2026-09-19
Estado: aceptado; la lista y las palabras, sustituidas por el ADR 0013

## Contexto

Con el ADR 0007 aparecieron los vuelos de verdad: cincuenta o sesenta
kilómetros de una isla a otra, diez o quince minutos de reloj. Y con ellos
apareció lo que no se había tenido nunca, porque nunca había habido sitio para
que apareciera: **el rato muerto**.

Contado al decidir por dónde seguir:

> «Durante los vuelos largos pueden pasar cosas, entretener a la niña que vuela
> mucho rato y al adulto que quiere más acción.»

Y antes, sobre a dónde va esto:

> «Quiero sobrevolar más zonas, contar historias, cambiar de época.»

El circuito no tiene rato muerto: se despega, se vira cuatro veces y se
aterriza, y en los tres minutos que dura siempre hay algo que hacer. Una ruta
sí lo tiene, y un crucero en el que no pasa nada durante doce minutos enseña
que volar es aburrido — que es falso y además es lo contrario de lo que este
juego quiere dejar.

## La decisión

Que la comandante señale lo que se pasa por debajo, como en un vuelo de verdad:
«miren por la ventanilla, a la izquierda: Teide, 3.715 metros».

Es la solución más barata de todas las que se consideraron y la única que suma
en las tres direcciones que importan a la vez:

- **Entretiene** sin pedir nada. No hay que apretar un botón ni acertar nada:
  pasa, y quien quiera mira.
- **Enseña geografía**, que es de las cosas que este juego puede dejar sin
  proponérselo — como la llegada que nombra el aeropuerto.
- **Da una razón para mirar por la ventana**, que en un simulador para niños no
  es poco: la tentación es mirar los relojes, y lo que hace a alguien piloto es
  mirar fuera.

Y es la primera pieza de «contar historias», que es a donde va esto: hoy el
nombre y la cota, mañana el sitio con algo que decir de sí mismo.

## Lo que se descartó

- **Misiones en ruta.** Aros que aparecen, cosas que recoger. Rompe la regla de
  que lo que se enseña es real: un vuelo entre Los Rodeos y Reina Sofía no
  tiene aros. Y compite con el paisaje en vez de enseñarlo.
- **Una avería programada.** Da acción, sí, y es exactamente lo que la regla de
  las tres eses no quiere de entrada: dramatizar por entretener. Una avería se
  entrena, y se entrena cuando toca, no para llenar un hueco.
- **Escribir la lista a mano.** Es lo que habría costado veinte minutos, y es
  lo que se rechaza en la regla 4. Un niño que aprenda aquí que ese volcán es
  el Teide tiene que acertar el día que lo vea desde un avión de verdad; una
  lista escrita de memoria acierta casi siempre, que es otra manera de decir que
  falla.

## Cómo está hecho

Tres piezas, separadas para poder comprobar cada una sin volar:

| Pieza | Qué hace |
| --- | --- |
| `scripts/osm-a-hitos.mjs` | Extrae de OpenStreetMap los puntos con nombre que se reconocen desde el aire dentro del cuadro del horizonte, y los versiona en `data/hitos/`. |
| `src/world/hitos.ts` | La geometría: qué hito se ve desde dónde y **por qué lado**. |
| `src/flight/lo-que-se-ve.ts` | El momento: en crucero, con altura, de uno en uno, nunca encima de otra voz y cada sitio una vez por vuelo. |

Tres clases, y ninguna más: **cumbres** de más de mil metros, **islas** y
**pueblos** de más de cinco mil habitantes. Es lo que se reconoce desde un
avión y es lo que OpenStreetMap trae como punto con nombre. Nada de polígonos:
un río es una geometría grande y lo que hace falta aquí es un sitio al que
apuntar.

Con cupo por clase, que es lo que evita el locutor: sin él, Tenerife daba
catorce montañas y ni una isla, porque tiene más cumbres mapeadas que ninguna
otra cosa y ordenar por altura se llevaba la lista entera. Y con ocho
kilómetros de separación dentro de cada clase, que el macizo del Teide trae el
pico, Pico Viejo y Montaña Blanca en un puñado de kilómetros y nombrarlas
seguidas no enseña nada.

**El lado, en flecha antes que en palabra.** La tarjeta lleva una flecha al
borde que corresponde y la figura de lo que es —montaña, isla, pueblo—, así que
funciona sin leer, que es la regla 2. El nombre lo dice la voz siempre y se
escribe a partir del segundo peldaño; la cota, a partir del tercero.

**Y lo dice quien lo diría.** Una avioneta no lleva megafonía ni tiene a quién
hablarle por ella: ahí quien señala el paisaje es la instructora, que va
sentada al lado, y entonces no es «miren», es «mirá». Son los dos registros de
la regla 1 dentro del mismo juego y no se mezclan.

## Consecuencias

- Aparece una razón para que las rutas sean largas, que es justo lo que el
  ADR 0007 dejó abierto y lo que hacía falta antes de estirarlas más.
- Y aparece el sitio donde colgar lo siguiente: un hito con algo que contar de
  sí mismo, un hito de otra época, un hito que solo se ve de noche. La estructura
  ya está; lo que falte será dato, y saldrá de donde se pueda citar.
- Cuesta unos kilobytes por escenario y ni un fotograma: son unos pocos puntos
  y una distancia por fotograma.
- Un escenario sin hitos extraídos no falla: la comandante calla, que es
  exactamente lo que hacía antes.

## Enmienda H191 (07-12-2026): por qué se calla la comandante al bajar, y qué es una milla

### El caso

El juego cumple la cabina estéril desde septiembre: la comandante solo cuenta
cosas en crucero, y al empezar la bajada se calla (`flight/lo-que-se-ve.ts`,
`audio/momentos-de-crucero.ts`). Y desde el peldaño de las cifras la ruta se
mide en millas. Las dos cosas son de verdad, y nadie le decía a quien juega
por qué. Lo pedía el #95.

### Lo real

| Qué | Dónde | Lo que dice |
| --- | --- | --- |
| Fases críticas, FAA | 14 CFR 121.542 (c) y 135.100 (c) | Rodaje, despegue, aterrizaje y todo lo que se vuela por debajo de 10.000 ft, salvo el crucero. Ahí, nada de conversación que no sea del vuelo (b). |
| De dónde sale | 46 FR 5500-5502, 19-01-1981 | La norma nace de accidentes en los que se perdió la disciplina de cabina; cita el Eastern 212 de Charlotte (1974) y la colisión de PSA en San Diego (1978). Pone como ejemplo de conversación no esencial «the passing scenery». |
| El Eastern 212 | NTSB-AAR-75-9, págs. 15 y 20 | Bajando, la tripulación habló de cosas ajenas al vuelo, y esas conversaciones distrajeron y contribuyeron al accidente. |
| Paraguay | DINAC R 91, Enm. 5, cap. A, pág. 8/28 | «Fases críticas de vuelo»: la misma definición que la FAA, con los 10 000 pies. |
| Europa | Reg. (UE) 965/2012, anexo I (30) y (109a), ORO.GEN.110(f), CAT.GEN.MPA.105(a)(9) | Fases críticas sin cifra de altura (carrera, salida, final, frustrada y toma) y procedimientos de cabina estéril. |
| La milla | BIPM, Folleto del SI, 8.ª ed., tabla 8 y nota (d), pág. 127 | 1 M = 1852 m, fijada en Mónaco en 1929; se eligió porque es, aproximadamente, un minuto de arco en la superficie de la Tierra. El nudo es una milla por hora (nota (f)). |
| En la aviación | Anexo 5 de la OACI, 3.2.2 y tabla 3-3, por su trasposición CAAN CAR-5; AIP España GEN 2.1 | La milla náutica y el nudo, unidades fuera del SI admitidas para la distancia de navegación y la velocidad. |

Las fuentes, con sus extractos, se bajaron fuera del repositorio.

### Lo puesto

`src/flight/porques-de-cabina.ts` decide cuándo; el diccionario, qué se dice.

| Porqué | Cuándo toca | Peldaños | Clave |
| --- | --- | --- | --- |
| Cabina estéril | Con pasaje, bajando hacia el destino y por debajo de diez mil pies. En un salto a cuatro mil pies es al empezar a bajar; en un reactor, al pasar los diez mil. Vale hasta 300 m sobre el campo. | Los tres donde explica la instructora | `vuelo.porque.esteril`; con cifras, `vuelo.porque.esterilConCifras` |
| Nudos | La primera vez que hay millas o nudos a la vista en el aire y fuera de la cabina estéril: la flecha del destino, la cuenta del trayecto, la velocidad con unidades de piloto o el panel de cabina. | Solo Taguato: abajo no hay millas, y en el de cabina ya no explica nadie | `vuelo.porque.nudos`, con la tarjeta de la Tierra de perfil y «1 NM = 1852 m» |

Cada porqué se cuenta una vez por sesión, como lo que el aire enseña por el
camino, y en su hueco (`Huecos`): la cabina estéril queda detrás de la bajada
y de los cinturones, no encima. Sin grabación no se pide y no se da por
contado; vuelve a poder tocar en el vuelo siguiente. Callan con una
emergencia, sin motor, de pasaje y con un ejercicio que calla las
explicaciones o la megafonía.

Se cuenta sin regañar: la comandante no se calla porque alguien hizo algo
mal, sino porque cerca del suelo se habla solo del vuelo.

### Las pruebas

`src/flight/porques-de-cabina.test.ts`: cada porqué toca una vez, en su
momento y en su peldaño, y no vuelve en el vuelo siguiente; sin pasaje no hay
cabina estéril que contar, y en la final ya no vale.

### En el banco

De Los Rodeos a La Palma con el JAZ 60 en Taguato, con la GPU y a tiempo
real, con los porqués pedidos sin grabar (`OGA_MOMENTOS=1`): 79 de 79
comprobaciones, y ninguna voz de persona encima de otra.

| Porqué | Toca | Se cuenta | Dónde |
| --- | --- | --- | --- |
| Nudos | 216,6 s | 217,5 s | Subiendo, a 920 m, unos 300 m sobre el campo |
| Cabina estéril | 1327,9 s | 1327,9 s | Bajando, al pasar los 3048 m; la comandante dijo la bajada a 1097,5 s y los cinturones a 1663,6 s |

La cabina estéril cayó donde tenía que caer. Los nudos no: a trescientos
metros recién despegado es justo la fase de trabajo de la que habla el otro
porqué, y la instructora explicaba millas en ella. Se cambió para que los
nudos esperen a estar fuera de la cabina estéril (`enFaseDeTrabajo`), como
lo que se ve por la ventanilla; ese cambio está comprobado en las pruebas y
no se volvió a volar.

## Enmienda H193 (07-12-2026): por qué los dos pilotos no comen lo mismo

### El caso

En los aviones con tripulación de cabina hay servicio a bordo, y la
comandante cuenta cosas en crucero. Faltaba una de las normas que mejor
explican la seguridad aérea entera, la de los platos distintos: quienes
llevan el avión no comen lo mismo, para que una comida en mal estado no deje
a los dos fuera a la vez. Lo pedía el #95.

### Lo real

| Qué | Dónde | Lo que dice |
| --- | --- | --- |
| La autoridad remite a la compañía | CAA británica, guía contra la gastroenteritis de las tripulaciones, v2.0, agosto de 2023, pág. 1 | «Follow company policy on eating crew meals.» La gastroenteritis es la causa más común de merma en vuelo de una tripulación. |
| La práctica y la hora | SKYbrary, «Food Poisoning» y «Pilot Incapacitation» | Platos distintos antes y durante el vuelo, y comer a horas distintas, con media hora como mínimo entre los dos pilotos a los mandos. Lo llama «common practice». |
| Una norma escrita, militar | Ministerio de Defensa británico, JSP 456, parte 2, vol. 2, cap. 17, párrafo 1709, pág. 2 | Comidas distintas para piloto y copiloto, en tierra y en el aire. |
| El caso | Japan Air Lines, 3-02-1975, de Anchorage a Copenhague; Eisenberg y otros, The Lancet, 1975 | Un desayuno contaminado enfermó a 196 de 344 pasajeros. Los pilotos habían comido otra cosa y aterrizaron. El informe propuso comidas distintas hechas por cocineros distintos, y muchas compañías lo adoptaron. |

No se ha encontrado una regla de la FAA ni de EASA que obligue a comer
distinto: lo que hay es la política de cada compañía en su manual de
operaciones. Por eso la frase no lo presenta como una ley. Las fuentes, con
sus extractos, se bajaron fuera del repositorio.

### Lo puesto

Lo cuenta la instructora y no la comandante. Pasa en la cabina de mando, que
es donde están ella y quien vuela, y la comandante le habla al pasaje: un
piloto que anuncia por megafonía lo que comen los pilotos no es lo que se oye
en un vuelo de verdad. Va como un tercer porqué de
`src/flight/porques-de-cabina.ts`, con las mismas reglas que los dos de la
H191, y nada de lo que cuenta la comandante en crucero cambia.

| Porqué | Cuándo toca | Peldaños | Clave |
| --- | --- | --- | --- |
| Platos distintos | Con tripulación de cabina, un minuto y medio después de anunciarse el servicio (`CON_EL_SERVICIO_EN_MARCHA`), en crucero, sin haber empezado a bajar y fuera de la cabina estéril. | Los tres donde explica la instructora | `vuelo.porque.platos`, con dos platos de perfil en la tarjeta, uno con fruta y otro con pescado |

El juego no tiene una puerta de cabina que se abra, y lo más parecido a «el
servicio llega a la cabina de mando» es el servicio ya en el pasillo. Un
minuto y medio deja atrás el anuncio de la tripulación, y en un salto entre
islas todavía cae antes de la bajada. Sin servicio no hay nada que contar, y
eso incluye todo avión sin tripulación de cabina.

Una vez por sesión, en su hueco (`Huecos`) y solo con su grabación. La
frase dice lo que hay, que a cada piloto le toca un plato distinto, y el
porqué en una línea: que nunca falle todo a la vez. La hora distinta no se
cuenta, para quedarse en corto.

### Las pruebas

`src/flight/platos-distintos.test.ts`: se cuenta una vez, en un vuelo con
servicio y no sin él, con el servicio ya en marcha y en crucero; no vuelve en
el vuelo siguiente; con el crucero entero en fase de trabajo no se cuenta, ni
con la bajada ya empezada; va en los tres peldaños de abajo, y el juego lo
pide con el servicio de su vuelo y con su dibujo. Contra el árbol de antes
del cambio, falla.

### En el banco

No se ha volado el vuelo con servicio en el navegador: el JAZ 90 de Tenerife
Norte a Gran Canaria con `OGA_CRUCERO=420` y `OGA_MOMENTOS=1` no encontró
sitio en la máquina en dos intentos. Queda por ver a qué hora del vuelo cae
y con quién se cruza en el hueco.

## Enmienda H198 (08-12-2026): lo que se cuenta en el tramo callado de la bajada

### El caso

De Lanzarote a Fuerteventura con el JAZ 60 en Taguato y el trayecto entero, la
bajada se quedaba 314 s sin una voz, de los 1183 s (recién pasado SOTAD, con
la cabina estéril ya contada) a la altitud de transición (1496 s). De Tenerife
Norte a La Gomera, 201 s. El banco del vuelo entero no admite más de 200 s
callado en un tramo (`SILENCIO_MAXIMO`), y ese tope sale de quien jugó de El
Hierro a La Gomera: «mucho rato volando en silencio». La enmienda H197 del ADR
0027 dejó escrito por qué la comandante calla ahí, y con razón: es la cabina
estéril. Pero la instructora no es de la tripulación, y quien juega está
aprendiendo justo cuando ve bajar el avión hacia la isla. Lo pedían el #93 y
el #95.

### Lo real

| Qué | Dónde | Lo que dice |
| --- | --- | --- |
| Cuándo se empieza a bajar | Boeing, 737 FCTM, 31-10-2008, pág. 4.20 | «The distance required for the descent is approximately 3 NM/1000 feet altitude loss for no wind conditions», y la comprobación: «10,000 feet AGL, 30 miles from the airport, at 250 knots». |
| La senda de tres grados | El mismo manual, pág. 5.66 | «300 feet per NM for a 3° path». |
| Cómo sabe el avión dónde está | FAA, Instrument Flying Handbook, FAA-H-8083-15B, págs. 9-25 y 9-26 | El GPS da la posición en cualquier sitio del mundo y no le afecta el tiempo; hacen falta cuatro satélites como poco para tener también la altura; los puntos de la ruta están en una base de datos del receptor, y la distancia y el rumbo a cada uno salen de ahí. |
| La aproximación RNP | Boeing, 737 FCTM, págs. 5.41 y 5.42 | Pide un GPS o un DME funcionando y una precisión de 0,3 NM en las RNAV (GNSS). |
| Hablar en la cabina estéril | 14 CFR 121.542 (b) y (c) | Por debajo de diez mil pies solo se habla del vuelo. |

El juego ya hace las dos cosas: el plan pone el punto de descenso con tres
millas por cada mil pies (`MILLAS_POR_MIL_PIES` en `flight/ruta.ts`), y todos
sus aviones llevan GPS, que es lo que dibuja el avión en el mapa
(`flight/gps-con-apagones.ts`). Los nombres de cinco letras de los puntos de
la carta (Anexo 11 de la OACI, apéndice 2) se quedan fuera: no se comprobaron
con el texto del Anexo, solo se ven en Taguato, y FV07S o GM921 no lo son.

### Lo puesto

Dos porqués más en `src/flight/porques-de-cabina.ts`, contados por la
instructora una vez por sesión y en los tres peldaños donde explica.

| Porqué | Vale mientras | Abajo | En Taguato |
| --- | --- | --- | --- |
| Satélites | Se baja hacia el destino por la ruta de un plan y el GPS da posición (sin él, el mapa se queda quieto y no es verdad) | `vuelo.porque.satelites`: los puntos del mapa los lleva guardados y sabe dónde está por los satélites | `vuelo.porque.satelitesConCifras`: con cuatro satélites como poco |
| Rampa | Se baja hacia el destino a más de 1000 m sobre el campo, donde empieza la aproximación (`LEJOS_DE_LA_PISTA`, igual que `EN_APROXIMACION` de la megafonía) | `vuelo.porque.rampa`: una rampa larga y suave, por eso se empieza tan lejos | `vuelo.porque.rampaConCifras`: tres millas por cada mil pies, y diez mil pies a treinta millas; en la tarjeta, el dibujo del descenso con «3 NM / 1000 ft» |

No tienen un instante propio, como el frío a cero grados, así que no van
pegados a la última voz: tocan cuando el vuelo lleva cien segundos sin que
hable nadie, ni la máquina (`RATO_CALLADO`, que se lee de `Huecos`). Son la
mitad del tope del banco: un silencio que iba a pasar de él se parte antes, y
lo que tiene su momento (un paso, la torre, la máquina) nunca encuentra el
sitio ocupado por esto. La cabina estéril va primero si tocan a la vez. Lo que
deja de ser verdad mientras espera no se cuenta y vuelve a poder tocar, como
los otros porqués. La de los satélites nombra el mapa, así que está en la
tabla de lo nombrado (`flight/lo-que-se-nombra.ts`): espera a tener la carta a
la vista y, al sonar, la carta se señala. La comandante sigue callada: esto lo
dice la instructora, y es del vuelo mismo.

Las cuatro frases van al final de la lista de grabar, detrás del inicio de la
aproximación, sin renumerar nada.

### Las pruebas

`src/flight/porques-de-la-bajada.test.ts`: cada uno se cuenta una vez, en la
bajada y con el vuelo callado cien segundos; la cabina estéril va primero; si
nunca se calla tanto, no se cuentan; subiendo o en crucero, tampoco; sin plan
o sin GPS no vale lo de los satélites, y cerca de la pista no vale lo de la
rampa; van en los tres peldaños de abajo, con su cifra en Taguato; y el juego
los pide con el callado de los huecos, con la ruta del plan y el GPS, con la
voz de la instructora y, la de los satélites, con la carta a la vista. Con las
voces de la bajada que midieron los bancos de la H197 y de la H183, los dos
parten el silencio: de Fuerteventura queda en 100 s como mucho y de La Gomera
en 162 s. Contra el árbol de antes del cambio fallan 12 de las 16 que tenía
entonces.

### En el banco

De Lanzarote a Fuerteventura con el JAZ 60 en Taguato, la GPU, a tiempo real,
el trayecto entero y las frases sin grabar pedidas (`OGA_MOMENTOS=1`): 74 de 75
comprobaciones; la que falla es la toma del piloto del banco, a 2,13 m/s.

| Qué | Cuándo | Dónde |
| --- | --- | --- |
| Cabina estéril | 1160 s | 3045 m |
| Inicio de la aproximación, al pasar SOTAD | 1176 s | 2927 m |
| Satélites, con cifras | 1292,5 s, 105 s después de la última voz | 2900 m |
| Rampa | No tocó: después de los satélites no hubo cien segundos callados antes de los mil metros sobre el campo | |
| Altitud de transición | 1489 s | 1827 m |

El silencio más largo de la bajada fue de 189 s, desde los 1187 s, y el banco
lo da por bueno, pero no oye todo: la frase de los satélites todavía no está
grabada, y en el navegador del banco no suena, así que el banco no la oye y
ese tramo le parece callado hasta los 1376 s, cuando hablaron otro avión y la
torre. Con su toma, de unos doce segundos, la bajada habría quedado en 105 s y
72 s. La Gomera no se ha volado en esta tanda.

El banco se voló antes de pasar los satélites por la tabla de lo nombrado. En
ese mismo vuelo el paso de la cota al mar, que nombra la cinta de la altura,
se pidió y no sonó, y eso apunta a que la cámara del banco no tiene el cuadro a
la vista; si es así, con la puerta puesta los satélites esperarían allí sin
sonar y la rampa tocaría en su lugar. Con las voces de la H197, la rampa sola
deja la bajada en 100 s y 188 s. No se ha vuelto a volar.

## Enmienda H302 (19-12-2026): la ladera del sol y la de la sombra

### El caso

El #87 pide, entre lo que solo se ve desde arriba, **a qué lado mira la
ladera**: la umbría y la solana tienen vegetación distinta, y la frontera se
ve desde el aire como una raya. La raya del alisio (el lado verde y el lado
seco, en la tanda 141) ya enseñaba una raya en la cresta, pero su porqué es el
viento, no el sol; y en Canarias las dos se confunden, porque la cara norte de
una montaña es a la vez la que da la espalda al sol y la que recibe el alisio.
La raya del alisio no dejó enmienda en ningún ADR: va aquí, que es el de lo que
se ve por la ventanilla, y esta es la primera que la nombra.

### Lo real

| Qué | De dónde | Lo que dice |
| --- | --- | --- |
| Hacia dónde está el sol a mediodía | La altura del sol a mediodía es 90° − \|latitud − declinación\|, y la declinación va de −23,44° a +23,44° a lo largo del año | Fuera de los trópicos el sol de mediodía queda siempre del lado del ecuador. En la rampa de Guadarrama (40,6° N), al sur, entre 26° en invierno y 73° en verano; en Tenerife (28,3° N), al sur, entre 38° y 85°; en Asunción (25,3° S), al norte, entre 41° en junio y 88° en diciembre. Ninguno de los sitios del juego está entre los trópicos, así que en todos la solana es la que mira al ecuador |
| Cuánto cambia la ladera con su orientación | P. G. Holland y D. G. Steyn, «Vegetational responses to latitudinal variations in slope angle and aspect», *Journal of Biogeography* 2 (3), 1975, pág. 179 (doi 10.2307/3037989; resumen consultado en el catálogo de FRAMES, frames.gov/catalog/67580) | Con un modelo de la radiación de onda corta que recibe al año una ladera según su pendiente y su orientación, predicen que el efecto de la orientación es **mayor hacia los 45° de latitud y menor en el ecuador y en los polos** |
| Lo que hay en cada sitio | Lo medido (abajo) | La umbría sale claramente más verde en la rampa de Guadarrama; en las islas, fuera del alisio, apenas; en Paraguay no hay crestas que medir |

Lo de Holland y Steyn cuadra con lo medido: Madrid está a 40° y la diferencia
se ve; Canarias está a 28°, más cerca del ecuador, y lo que cambia una ladera
de verde a seca allí es el agua que trae el alisio, no el sol.

### Lo medido

`scripts/umbria-y-solana.mjs` cruza cada zona con rectas de sur a norte —la
dirección del sol de mediodía—, una cada kilómetro (cada quinientos metros en
los mapas cercanos). En cada recta busca las **crestas locales**: un alto que
domina kilómetro y medio a cada lado y que tiene una ladera de bajada de 120 m
o más a cada lado. De cada ladera cuenta solo lo que **mira de verdad** al
norte o al sur (a menos de 60° de su orientación, del mismo relieve) y está
**a la misma altura** que la otra (entre el fondo más alto de los dos y la
cresta, sin el 15 % de cada extremo), para que no se cuele la vegetación que
cambia con la cota. El verde, con el índice de exceso de verde de la ortofoto,
como la raya del alisio y con su mismo umbral: 0,035.

- **Qué lado es la solana** sale de la latitud de cada zona, no de una regla.
- **El alisio, aparte.** En Canarias cada cresta se clasifica con los cuatro
  alisios que usa la raya del alisio (del norte al nordeste): es **la cresta
  del alisio** si con alguno de ellos es la principal de la isla; **a
  sotavento** si con todos queda detrás de la principal; **a barlovento** si
  con todos queda delante; y **en medio** si no. Solo las de sotavento cuentan
  como umbría y solana: en las demás el sol y el alisio se suman y una foto no
  los separa.
- **La prueba de control.** Si las laderas cambiaran de verde por azar, tantas
  crestas saldrían con la solana más verde como con la umbría. Por región —las
  islas, Madrid, Paraguay: un mismo sol y un mismo clima—, una prueba de signos
  con p < 0,05 repartido entre las tres (0,0167, la corrección de Bonferroni).
  Una región que no la pasa no pone ningún tramo, aunque alguna cresta salga.
- **Dos escalas.** La isla entera en el mapa lejano (unos 300 m por muestra,
  la foto del encuadre horizonte, como la raya del alisio) y lo que rodea a
  cada campo en el mapa cercano (unos 40 m, la foto del encuadre lejos, a
  8,4 m).
- **Y ladera a ladera**, sin buscar crestas: todo lo que mira al norte contra
  todo lo que mira al sur, con pendiente de ladera (15 %) y por bandas de cien
  metros. Dice si la umbría es más verde en general; las crestas dicen
  dónde se ve como una raya.

| Región | Crestas fuera del alisio | Umbría más verde | Solana más verde | Contraste medio | p | |
| --- | --- | --- | --- | --- | --- | --- |
| Madrid (mapa lejano de Cuatro Vientos) | 41 | 20 | 2 | 0,026 | 0,0001 | **raya: 20 tramos** |
| Canarias (siete islas, dos escalas) | 35 | 5 | 0 | 0,014 | 0,031 | no pasa |
| Paraguay (cordillera de los Altos e Ybytyruzú) | 4 | 2 | 2 | 0,042 | 0,69 | no pasa |

**Madrid.** Los veinte tramos están en la rampa de Guadarrama y las sierras
del oeste: alrededor de Abantos y Las Machotas, en la sierra de Hoyo de
Manzanares y hacia Robledo de Chavela, entre 780 y 1760 m. Ladera a ladera, la
umbría sale 0,023 más verde. En la foto del horizonte con las veinte crestas
encima, en la mayoría la umbría cae en el pinar oscuro y la solana en el monte
bajo, más claro.

**Canarias.** Con el alisio dentro, la cara norte sí sale más verde, y mucho:
en El Hierro, 11 de 12 crestas de la del alisio con 0,139 de contraste medio;
en Gran Canaria, 12 de 26; en Tenerife, 9 de 36. Pero eso es la raya del
alisio, que ya se cuenta. Fuera de él, a sotavento, quedan 35 crestas con cinco
a favor de la umbría y ninguna en contra (p = 0,031), que no pasa la prueba con
tres regiones. Y mirando las cinco en la ortofoto a 8 m, ninguna es limpia:
las dos de Tenerife están al pie del verde de Teno, donde la nube del alisio
se derrama por encima de la cresta; las dos del suroeste de Gran Canaria son
paredes de barranco que el mapa lejano, a 371 m, no llega a separar; y la de
Fuerteventura es color de suelo —rojo contra beige—, no planta. Ladera a
ladera, a sotavento, la diferencia se queda entre −0,011 y 0,037 en el mapa
lejano y entre −0,006 y 0,005 en los cercanos. **No se pone.**

**Paraguay.** En el parche del lago Ypacaraí, a 30 m, la cordillera de los
Altos da una sola cresta con laderas al norte y al sur, y con la solana más
verde: la cordillera corre del noroeste al sureste y sus laderas miran al
nordeste y al suroeste, no al sol. Ladera a ladera la umbría sale 0,035 más
verde, pero sin una cresta donde se vea como raya. El Ybytyruzú solo está en
el mapa lejano de Yvytu Rape, a 781 m por muestra: tres crestas, dos con la
umbría más verde y una al revés. Y la foto que lo cubre, el horizonte de Yvytu
Rape, está guardada a dos tercios del tamaño que dice su ficha, a 208 m por
píxel: el script lee el tamaño de verdad de cada foto por eso. Con esos datos
no se puede medir. **No se pone.**

### Lo puesto

- `data/hitos/umbria-y-solana.json`: lo medido de cada zona y de cada región,
  y los tramos de Madrid, con la cresta, un punto a media ladera de la umbría
  y otro de la solana.
- `src/world/umbria-y-solana.ts`: los pasa al marco del escenario y deja la
  umbría en el sitio de la ladera verde. Cuándo se ve y cuándo se dice es la
  cuenta de la raya del alisio —la cresta delante o debajo, los ojos por
  encima de ella, la cresta y las dos laderas a la vista sin relieve, capa,
  nube ni bruma en medio, una vez por vuelo y fuera de las fases de trabajo—,
  con **un alcance de 12 km en vez de 20**: son laderas de una loma, no de una
  isla. `seVenLasDosCaras` acepta el alcance; el de la raya del alisio no
  cambia.
- En el juego (`senalarLaUmbria`), detrás de la raya del alisio y con su
  propio hueco y su propia cuenta de veces explicada (`explicacionDeLaUmbria`).
- La tarjeta `umbria-izquierda` / `umbria-derecha`: la loma de canto, el sol
  arriba con los rayos en la ladera seca y tres pinos en la de la sombra. La
  de la sombra va del lado en que se ve y, de frente, a la izquierda, como la
  del alisio. Sin una palabra; desde Tukã, «Sol y sombra»; desde Taguato, «El
  lado del sol y el lado de la sombra».
- La voz de la instructora en los tres peldaños de abajo: el porqué las dos
  primeras veces del perfil, el recuerdo corto hasta la quinta y luego solo la
  tarjeta. Sin «umbría» ni «solana», que en Paraguay no se dicen, y sin decir
  hacia dónde está el sol: «el lado que mira al sol» vale en Madrid y en
  Asunción. Las dos frases van al final de la lista de grabar, sin renumerar,
  y esperan su toma.

### Las pruebas

`src/world/umbria-y-solana.test.ts`: solo Madrid pasa la prueba y las demás
regiones no ponen tramos; cada tramo con la umbría claramente más verde; el
lado del sol, al sur en las islas y en Madrid y al norte en Paraguay, y en
cada tramo la umbría del lado del polo; desde Cuatro Vientos la cresta es lo
alto entre las dos laderas en el relieve del juego; desde las islas y desde
Asunción no hay nada; con una loma de mentira, se ve a 8 km y no a 15 (la del
alisio sí llegaría), ni desde debajo de la cresta; la tarjeta, de cada lado;
con las crestas de verdad de Madrid, a seis kilómetros por el lado de la
sombra se ven más de la mitad; cada raya con su reloj; y las frases y los
rótulos en los dos idiomas. Contra lo de antes: con la prueba de control sin
repartir entre regiones, Canarias pondría cinco tramos y fallan dos; con la
solana fija al sur, como si la regla fuera de las islas, falla la de la
latitud; y sin apuntar las dos frases como pendientes de toma, falla
`por-grabar.test.ts`.

### En el banco

`scripts/ver-umbria.mjs` (`OGA_PUERTO=5694 OGA_GPU=1`), con la Intel de verdad
(ANGLE, Mesa Iris Xe): el JAZ 20 en Taguato, desde Cuatro Vientos, a seis
kilómetros de la cresta por el lado de la sombra, 1300 m por encima de ella y
con el morro hacia ella, a las once de la mañana y con CAVOK.

| Cresta | Qué salió | La tarjeta | Tocándola |
| --- | --- | --- | --- |
| Junto a Abantos (40,617° N, 4,198° O, 1577 m; contraste 0,116) | Señalada, una vez, en vuelo | `umbria-izquierda`, de frente como en un libro, con su frase de Taguato | La cabeza se gira hacia la cresta |
| Sierra de Hoyo de Manzanares (40,650° N, 3,950° O, 1311 m; contraste 0,064) | Igual | Igual | Igual |

Las dos salieron **sin voz**: las frases están por grabar y, sin toma, no se
le pasan a la voz del navegador. En las capturas se ve el pinar oscuro en las
laderas de este lado y un pardo más claro detrás de las crestas; no es una
raya nítida, porque a esa distancia el juego pinta la foto del horizonte, a
58 m por píxel. Y en la de Abantos, a la derecha, se ve dónde acaba el mundo
de Cuatro Vientos: su mapa lejano llega a 42 km del campo y la cresta está a
siete kilómetros del borde.

Al cuadro no le añade nada: ni una pieza en la escena, solo una mirada por
segundo y solo cerca de Madrid. Medida fuera del navegador con las veinte
crestas y el relieve de verdad, cuesta 16 µs con una cresta a la vista y 2 µs
sin ninguna cerca.

## Referencias

- ADR 0007 — volar a otro aeropuerto: de dónde salen los vuelos largos.
- ADR 0006 — el mundo de verdad: por qué los datos se extraen y se versionan.
- ADR 0004 — licencias: la ODbL de OpenStreetMap, anotada en `CREDITOS.md`.
