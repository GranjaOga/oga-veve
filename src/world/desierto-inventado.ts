/**
 * **Un desierto de costa que no existe**, generado a partir de una semilla.
 *
 * El segundo de los escenarios inventados que pide el issue #14, y entra por
 * la puerta que abrió la isla Yvyty (`isla-inventada.ts`): un relieve que sale
 * de una semilla, dibujado por piezas, y una paleta pintada a mano. El ruido
 * suelto de `generarHeightfield` no sabe hacer un desierto, igual que no sabía
 * hacer una isla: hace lomas, y un campo de lomas color arena se lee como una
 * playa grande, no como un desierto. Un desierto se lee desde el aire por
 * cinco cosas, y aquí se ponen a propósito:
 *
 * - **Las dunas, con su forma y su viento.** Una duna no es una loma: el
 *   viento sube la arena por la cara de barlovento, tendida —de cinco a doce
 *   grados—, y la suelta por la cresta, donde cae por la cara de sotavento
 *   hasta quedarse en su ángulo de reposo, de treinta y pico grados (Bagnold,
 *   *The Physics of Blown Sand and Desert Dunes*, 1941). Y se alinean de
 *   través al viento que las forma: las crestas, en hileras perpendiculares a
 *   él, partidas y torcidas (McKee, *A Study of Global Sand Seas*, USGS
 *   Professional Paper 1052, 1979). Desde el aire es una raya clara y otra
 *   oscura, una y otra vez, y la oscura mira siempre al mismo lado.
 * - **El reg**: el llano de grava entre las dunas y la meseta, más oscuro que
 *   la arena porque las piedras llevan encima el barniz del desierto, una
 *   película de óxidos de hierro y manganeso que oscurece la roca con los
 *   siglos (Dorn y Oberlander, *Science* 213, 1981).
 * - **Una meseta con su escarpe**: la roca dura de arriba hace de tapa y la de
 *   debajo se cae en una pared, con un talud de derrubios al pie. Es el horizonte
 *   de cualquier desierto de roca.
 * - **Un uadi**: el cauce seco que baja de la meseta por un cañón y se pierde
 *   en el llano. Pálido —limo y arena fina que trajo la última riada— y con
 *   los únicos árboles del desierto en sus orillas.
 * - **Una vlei**: donde el uadi muere contra las dunas, que le cierran el
 *   paso, queda una hoya de arcilla blanca. Es Sossusvlei, en el Namib: el río
 *   Tsauchab no llega al mar porque las dunas se lo impiden.
 *
 * Y el mar al oeste, con las dunas llegando hasta el agua, como en la costa
 * del Namib. No es un adorno: el cielo de los inventados es el de Asunción, a
 * veinticinco grados sur, y a esa latitud los desiertos de verdad están en la
 * costa oeste de los continentes —el Namib, el de Atacama—, donde el viento
 * del sur que manda en la costa es el que alinea las dunas.
 *
 * Todo sale de la semilla y de los números de `DesiertoInventado`: la misma
 * semilla da el mismo desierto en cada partida y en cada máquina, nudo a nudo.
 * Una prueba lo comprueba.
 *
 * Las coordenadas son las del mundo: x al este y **z al sur**. Ver `rumbo.ts`.
 */

import { Color } from "three";
import { ValueNoise2D } from "./noise";
import { delante, traves } from "./rumbo";

export interface DesiertoInventado {
  /**
   * De dónde sopla el viento que forma las dunas, grados verdaderos. Las
   * crestas van de través a él y la cara de caída mira hacia donde va. Es el
   * viento de siempre del parte del escenario: el que formó las dunas es el
   * que sopla.
   */
  readonly vientoDeLasDunas: number;
  /**
   * Hasta dónde llega la tierra, m: la costa del oeste corre por esta x, y por
   * los otros tres lados la tierra baja al mar a esta distancia del centro.
   */
  readonly costa: { readonly oeste: number; readonly lado: number };
  /** Cota del reg junto al centro del mapa, m, y lo que sube tierra adentro, m por km hacia el este. */
  readonly reg: { readonly cota: number; readonly subida: number };
  /** El mar de dunas: una elipse torcida, lo alto de las dunas y su separación. */
  readonly erg: {
    readonly centro: readonly [number, number];
    readonly semiejes: readonly [number, number];
    /** Las más altas, m sobre el reg, sin contar la ondulación grande. */
    readonly alto: number;
    /** De cresta a cresta, m. */
    readonly separacion: number;
  };
  /** La meseta: centro, semiejes, rumbo verdadero del eje largo y alto sobre el reg, m. */
  readonly meseta: {
    readonly centro: readonly [number, number];
    readonly semiejes: readonly [number, number];
    readonly eje: number;
    readonly alto: number;
  };
  /** El cauce seco, de dentro de la meseta a la vlei, como puntos `[x, z]`. */
  readonly uadi: readonly (readonly [number, number])[];
  /** La hoya donde muere el uadi, cerrada por las dunas. */
  readonly vlei: { readonly x: number; readonly z: number; readonly radio: number };
}

/** Lo que se calcula una vez por desierto y no en cada nudo. */
export interface Preparado {
  readonly desierto: DesiertoInventado;
  readonly ruido: ValueNoise2D;
  /** Hacia dónde va el viento de las dunas, vector unitario, y su través. */
  readonly va: readonly [number, number];
  readonly traves: readonly [number, number];
  /** La cota del fondo de la vlei, m. */
  readonly cotaDeLaVlei: number;
  /**
   * La cota del lecho del uadi cada `PASO_DEL_LECHO` metros de cauce, de la
   * meseta a la hoya. Ver `lechoDelUadi`.
   */
  readonly lecho: Float32Array;
}

/** Cada cuánto se apunta la cota del lecho, m de cauce. */
const PASO_DEL_LECHO = 25;

export function prepararDesierto(desierto: DesiertoInventado, semilla: number): Preparado {
  const ruido = new ValueNoise2D(semilla);
  const va = delante(desierto.vientoDeLasDunas + 180);
  const p = { desierto, ruido, va, traves: traves(desierto.vientoDeLasDunas + 180) };
  // La hoya, unos metros por debajo del reg de su sitio: es donde se estanca
  // el agua las pocas veces que el uadi corre.
  const { x, z } = desierto.vlei;
  const lecho = lechoDelUadi(p, baseDelReg(p, x, z) - 4);
  // Y nunca por encima de donde llega el lecho: el agua acaba en ella.
  return { ...p, cotaDeLaVlei: lecho[lecho.length - 1]!, lecho };
}

/**
 * **El lecho del uadi, siempre cuesta abajo.** Cinco metros por debajo del reg
 * de cada sitio, y nunca más alto que el tramo de aguas arriba: el reg ondula,
 * y un cauce que copiara la ondulación subiría a trozos, y el agua no sube.
 * Así que se recorre de la meseta a la hoya quedándose con lo más bajo que
 * haya salido hasta ahí, y al final no queda más alto que la hoya.
 */
function lechoDelUadi(
  p: Pick<Preparado, "desierto" | "ruido">,
  cotaDeLaVlei: number,
): Float32Array {
  const puntos = p.desierto.uadi;
  const cotas: number[] = [];
  let lecho = Infinity;
  // Por metros de cauce contados desde la meseta, que es como los busca quien
  // pinta: el tramo y la vuelta de cada uno salen de ahí.
  let i = 0;
  let empieza = 0;
  for (let s = 0; i + 1 < puntos.length; s += PASO_DEL_LECHO) {
    let [ax, az] = puntos[i]!;
    let [bx, bz] = puntos[i + 1]!;
    let largo = Math.hypot(bx - ax, bz - az);
    while (s - empieza > largo && i + 2 < puntos.length) {
      empieza += largo;
      i++;
      [ax, az] = puntos[i]!;
      [bx, bz] = puntos[i + 1]!;
      largo = Math.hypot(bx - ax, bz - az);
    }
    const k = Math.min(1, (s - empieza) / largo);
    lecho = Math.min(lecho, baseDelReg(p, ax + (bx - ax) * k, az + (bz - az) * k) - 5);
    cotas.push(lecho);
    if (k >= 1) break;
  }
  cotas.push(Math.min(lecho, cotaDeLaVlei));
  // Y el último tramo, que baja hasta la hoya sin escalón.
  const final = cotas[cotas.length - 1]!;
  const ultimos = Math.min(cotas.length, Math.round(600 / PASO_DEL_LECHO));
  for (let j = 0; j < ultimos; j++) {
    const i = cotas.length - 1 - j;
    const w = 1 - j / ultimos;
    cotas[i] = Math.min(cotas[i]!, cotas[i]! + (final - cotas[i]!) * w);
  }
  return Float32Array.from(cotas);
}

/**
 * **Cada pieza del desierto en un punto**: lo que suma cada una a la cota y
 * cuánto hay de cada cosa para pintarla. La cota y el color salen de la misma
 * cuenta, así que lo que se pinta de duna es lo que sube como duna.
 */
export interface Piezas {
  /** La cota, m. */
  altura: number;
  /** Cuánto de mar de dunas hay, de cero a uno: la arena que tapa el reg. */
  erg: number;
  /** Lo alto de la duna sobre su seno, de cero en el seno a uno en la cresta. */
  duna: number;
  /** Cuánto de meseta, de cero al pie del talud a uno en lo alto. */
  meseta: number;
  /** Cuánto de cauce seco, de cero en la orilla a uno en el lecho. */
  uadi: number;
  /** Cuánto de hoya de arcilla. */
  vlei: number;
  /** Metros tierra adentro desde la costa: negativos, en el mar. */
  costa: number;
}

/**
 * **Solo el cauce y la hoya**, para quien no necesita más: la vegetación
 * pregunta por noventa mil sitios y solo planta donde hay agua debajo. Las
 * mismas cuentas que `piezasDelDesierto`, sin el resto.
 */
export function cauceYHoya(
  p: Preparado,
  x: number,
  z: number,
  out: Pick<Piezas, "uadi" | "vlei">,
): void {
  const { d } = distanciaAlUadi(p, x, z);
  out.uadi = 1 - suave(45, 150, d);
  const v = p.desierto.vlei;
  const borde = v.radio * (0.85 + 0.3 * p.ruido.fbm(x / 300 + 6.6, z / 300 - 1.1, 2));
  out.vlei = 1 - suave(borde * 0.75, borde, Math.hypot(x - v.x, z - v.z));
}

/** La cota del desierto en un punto, m. En el mar, cero, como el de la isla. */
export function alturaDelDesierto(p: Preparado, x: number, z: number): number {
  return piezasDelDesierto(p, x, z).altura;
}

export function piezasDelDesierto(
  p: Preparado,
  x: number,
  z: number,
  out: Piezas = { altura: 0, erg: 0, duna: 0, meseta: 0, uadi: 0, vlei: 0, costa: 0 },
): Piezas {
  const { desierto: d, ruido } = p;

  // ── La costa ──
  // Torcida con dos ruidos, como la de la isla, para que no sea un cuadrado.
  const wx = (ruido.fbm(x / 2600 + 3.1, z / 2600 - 8.4, 3) - 0.5) * 1100 +
    (ruido.fbm(x / 600 - 1.3, z / 600 + 7.7, 2) - 0.5) * 220;
  const wz = (ruido.fbm(x / 2600 - 5.7, z / 2600 + 1.9, 3) - 0.5) * 1100 +
    (ruido.fbm(x / 600 + 4.4, z / 600 - 2.6, 2) - 0.5) * 220;
  const qx = x + wx;
  const qz = z + wz;
  const L = d.costa.lado;
  const cuadrada = Math.pow(Math.pow(Math.abs(qx) / L, 6) + Math.pow(Math.abs(qz) / L, 6), 1 / 6);
  const costa = Math.min((1 - cuadrada) * L, qx - d.costa.oeste);
  out.costa = costa;

  // ── El reg ──
  // El llano de grava, que sube despacio tierra adentro y ondula poco: es lo
  // más llano que hay en un desierto, y por eso va ahí la pista.
  let h = baseDelReg(p, x, z) * suave(-60, 900, costa);

  // ── El uadi y la vlei ──
  const { d: dUadi, s: sUadi } = distanciaAlUadi(p, x, z);
  const [vx, vz] = [d.vlei.x, d.vlei.z];
  const bordeVlei = d.vlei.radio * (0.85 + 0.3 * ruido.fbm(x / 300 + 6.6, z / 300 - 1.1, 2));
  const dVlei = Math.hypot(x - vx, z - vz);
  const vlei = 1 - suave(bordeVlei * 0.75, bordeVlei, dVlei);
  out.vlei = vlei;

  // ── El erg ──
  const [ex, ez] = d.erg.centro;
  const [ea, eb] = d.erg.semiejes;
  const ux = (qx - ex) / ea;
  const uz = (qz - ez) / eb;
  let erg = 1 - suave(0.7, 1, Math.hypot(ux, uz));
  // Ni dentro del cauce ni dentro de la hoya: el agua que baja de vez en
  // cuando se lleva la arena, y en Sossusvlei las dunas acaban justo en el
  // borde de la arcilla.
  erg *= suave(140, 520, dUadi) * suave(bordeVlei * 0.9, bordeVlei + 300, dVlei);
  // Y la arena llega al agua: es la costa del Namib en Sandwich Harbour.
  erg *= suave(-80, 120, costa);
  out.erg = erg;

  let duna = 0;
  if (erg > 0) {
    // A lo largo del viento y de través. `a` crece hacia donde va el viento.
    const a = x * p.va[0] + z * p.va[1];
    const c = x * p.traves[0] + z * p.traves[1];
    const lambda = d.erg.separacion;
    // Las crestas, torcidas y partidas: rectas serían una chapa ondulada.
    const curva = (ruido.fbm(c / 1500 + 11.3, a / 3200 - 4.2, 3) - 0.5) * 1.9 * lambda;
    const fase = (a + curva) / lambda;
    const f = fase - Math.floor(fase);
    // La cara de barlovento ocupa casi toda la onda y sube suave; la de
    // sotavento cae en la sexta parte que queda, de golpe. Con cuarenta metros
    // y quinientos sesenta de separación, siete grados de subida como mucho y
    // veinticuatro de caída: la malla de treinta y seis metros no da para los
    // treinta y cuatro de una cara de caída de verdad, pero sí para la raya de
    // sombra, que es lo que se ve desde el aire.
    const BARLOVENTO = 0.84;
    const perfil = f < BARLOVENTO
      ? suave(0, 1, f / BARLOVENTO)
      : 1 - Math.pow((f - BARLOVENTO) / (1 - BARLOVENTO), 0.8);
    // Lo alto, a trozos a lo largo de la cresta: las dunas barjanoides, que
    // es como se parte una hilera cuando no hay arena para todas.
    const trozo = suave(0.32, 0.62, ruido.fbm(c / 850 - 2.2, a / 1700 + 6.1, 2));
    const alto = d.erg.alto * erg * (0.3 + 0.7 * trozo);
    duna = perfil * (0.3 + 0.7 * trozo);
    // Y la ondulación grande, los draas: el mar de dunas no es plano debajo.
    const draa = 0.5 + 0.5 * Math.sin(((a + curva * 0.6) / (lambda * 4.3)) * Math.PI * 2);
    h += alto * perfil + erg * 22 * draa;
  }
  out.duna = duna;

  // ── La meseta ──
  const m = d.meseta;
  const t = (m.eje * Math.PI) / 180;
  const mx = qx - m.centro[0] + (ruido.fbm(x / 700 + 9.9, z / 700 + 3.3, 3) - 0.5) * 700;
  const mz = qz - m.centro[1] + (ruido.fbm(x / 700 - 7.1, z / 700 - 6.6, 3) - 0.5) * 700;
  const largo = mx * Math.sin(t) - mz * Math.cos(t);
  const ancho = mx * Math.cos(t) + mz * Math.sin(t);
  const uM = Math.hypot(largo / m.semiejes[0], ancho / m.semiejes[1]);
  // Metros dentro del borde, negativos fuera.
  const dentro = (1 - uM) * Math.min(m.semiejes[0], m.semiejes[1]);
  // El talud al pie, tendido, y la pared encima, casi vertical: la roca de la
  // tapa no se cae hasta que la de debajo se ha ido.
  let meseta = 0.3 * suave(-200, 0, dentro) + 0.7 * suave(0, 55, dentro);
  // El cañón por donde el uadi sale de la meseta.
  meseta *= suave(80, 240, dUadi);
  out.meseta = meseta;
  if (meseta > 0) {
    // La tapa no es una mesa de billar: ondula algo.
    const tapa = (ruido.fbm(x / 500 - 3.3, z / 500 + 4.8, 2) - 0.5) * 14;
    h += meseta * (m.alto + tapa);
  }

  // El lecho del uadi, siempre cuesta abajo, y la hoya, plana.
  const uadi = 1 - suave(45, 150, dUadi);
  out.uadi = uadi;
  if (uadi > 0) {
    const lecho = p.lecho[Math.min(p.lecho.length - 1, Math.round(sUadi / PASO_DEL_LECHO))]!;
    if (h > lecho) h += (lecho - h) * uadi;
  }
  if (vlei > 0) h = h + (p.cotaDeLaVlei - h) * vlei;

  // ── El mar ──
  // A cero, dos metros bajo la lámina, como el de la isla: hundido, los cuadros
  // de la orilla caían en picado y se veían a través del agua.
  if (costa < 0) h = Math.min(h, 0);
  out.altura = h;
  return out;
}

/**
 * **Cuánto mira al viento un punto de la costa**: uno donde el viento de las
 * dunas entra del mar de frente, menos uno donde sale hacia él. Es lo que pone
 * ancha la rompiente donde rompe el mar de fondo que trae ese viento. Ver
 * `rompiente.ts`.
 */
export function ladoDelVientoDelDesierto(d: DesiertoInventado, x: number, z: number): number {
  const r = Math.hypot(x, z);
  const fuera = suave(300, 1400, r);
  if (fuera <= 0) return 0;
  const rumbo = Math.atan2(x, -z);
  return Math.cos(rumbo - (d.vientoDeLasDunas * Math.PI) / 180) * fuera;
}

/** La cota del reg sin dunas ni meseta, m. */
function baseDelReg(p: Pick<Preparado, "desierto" | "ruido">, x: number, z: number): number {
  const { desierto: d, ruido } = p;
  return (
    d.reg.cota +
    (d.reg.subida * x) / 1000 +
    (ruido.fbm(x / 1900 + 21.7, z / 1900 - 13.2, 3) - 0.5) * 9 +
    // La grava: un metro arriba o abajo, lo que no deja nada liso.
    (ruido.fbm(x / 180 - 4.4, z / 180 + 9.5, 2) - 0.5) * 2.4
  );
}

/**
 * Distancia al cauce del uadi, m, y por dónde del cauce cae, en m desde la
 * meseta. Culebrea: los puntos de entrada se tuercen con un ruido antes de
 * medir, y el cauce recto sale con meandros.
 */
function distanciaAlUadi(p: Preparado, x: number, z: number): { d: number; s: number } {
  const { ruido, desierto } = p;
  const qx = x + (ruido.fbm(x / 650 + 31.1, z / 650 - 17.3, 2) - 0.5) * 240;
  const qz = z + (ruido.fbm(x / 650 - 12.8, z / 650 + 40.2, 2) - 0.5) * 240;
  let mejor = Infinity;
  let donde = 0;
  let recorrido = 0;
  const puntos = desierto.uadi;
  for (let i = 0; i + 1 < puntos.length; i++) {
    const [ax, az] = puntos[i]!;
    const [bx, bz] = puntos[i + 1]!;
    const dx = bx - ax;
    const dz = bz - az;
    const k = Math.min(1, Math.max(0, ((qx - ax) * dx + (qz - az) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(qx - (ax + dx * k), qz - (az + dz * k));
    const largo = Math.hypot(dx, dz);
    if (d < mejor) {
      mejor = d;
      donde = recorrido + k * largo;
    }
    recorrido += largo;
  }
  return { d: mejor, s: donde };
}

/**
 * **La paleta del desierto**, nudo a nudo, con las piezas de la cota.
 *
 * No va por bandas de altitud: en un desierto el color no lo pone la altura,
 * lo pone de qué está hecho el suelo, y eso son cinco cosas que se reconocen
 * desde el aire. Las referencias, de abajo arriba:
 *
 * - **La arena del erg**, que enrojece tierra adentro. En el Namib las dunas
 *   de la costa son pálidas, de un ocre amarillento, y a cincuenta y noventa
 *   kilómetros del mar ya son de un rojo de albaricoque: la arena vieja lleva
 *   una película de hematites que la de la costa, recién llegada de la playa,
 *   todavía no tiene (Walden, White y Drake, *Journal of African Earth
 *   Sciences* 22, 1996; White, Walden y Gurney, *Geomorphology* 86, 2007).
 *   Aquí el mismo degradado de oeste a este, en doce kilómetros y no en
 *   noventa: se enseña que cambia y hacia dónde, no la distancia.
 * - **El seno entre dunas**, más gris y más oscuro que la cresta: es el suelo
 *   de debajo asomando entre hilera e hilera. Es lo que deja leer las dunas
 *   con el sol de mediodía, que a veinticinco grados sur en verano está casi
 *   en la vertical y apenas les hace sombra.
 * - **El reg**, pardo oscuro: grava con barniz del desierto.
 * - **La meseta**: arriba, roca con barniz, casi negra; en la pared, las capas
 *   de arenisca, pardas y rojizas, que se pintan por la cota; y el talud, de
 *   derrubios.
 * - **El uadi y la vlei**, lo más claro del desierto: limo y arcilla, que
 *   desde el aire son una cinta pálida y una mancha blanca.
 *
 * Y la franja de la pista, tierra apisonada y clara alrededor del firme
 * oscuro, que es lo que la isla enseñó a hacer para que una pista se vea en
 * final a dos kilómetros.
 */
export function pintarDesierto(
  p: Preparado,
  piezas: Piezas,
  x: number,
  z: number,
  pendiente: number,
  variacion: number,
  sol: number,
  /** Cuánto de franja de pista, de cero a uno. */
  franja: number,
  /**
   * Cuánto de explanada alrededor de la pista, de cero a uno: el reg
   * nivelado, sin lenguas de arena. Ver abajo.
   */
  explanada: number,
  out: Color,
): void {
  // El reg, más claro o más oscuro según la mancha: la grava no es pareja.
  out.copy(REG_OSCURO).lerp(REG_CLARO, clamp01(variacion * 1.4 - 0.2));
  // Y sobre la grava, las lenguas de arena que el viento arrastra por el reg:
  // más largas a lo largo de él que de través, claras sobre lo oscuro. Son las
  // «sand streaks» que se ven desde el aire en cualquier reg, y vuelven a
  // decir de dónde sopla. Con el reg liso, en final no había nada que mirar
  // más que la pista.
  //
  // Cortas, y no las cintas de kilómetro y medio de la primera tanda de fotos:
  // el viento de las dunas es el de la pista, así que en final las cintas
  // corrían paralelas a ella, claras como su franja, y a dos kilómetros se
  // veían cinco pistas en vez de una. Por lo mismo, no hay lenguas en la
  // explanada de alrededor de la pista: el reg nivelado de un campo de verdad.
  const a = x * p.va[0] + z * p.va[1];
  const c = x * p.traves[0] + z * p.traves[1];
  const lengua = suave(0.55, 0.74, p.ruido.fbm(a / 800 + 5.5, c / 180 - 3.3, 3));
  if (lengua > 0) out.lerp(ARENA_COSTA, lengua * 0.45 * (1 - piezas.meseta) * (1 - explanada));

  // La arena, que enrojece hacia el este, con su seno más gris.
  if (piezas.erg > 0) {
    ARENA.copy(ARENA_COSTA).lerp(ARENA_ROJA, suave(-4500, 3500, x));
    // En el seno asoma el suelo de debajo; en la cresta, arena limpia.
    ARENA.lerp(SENO, (1 - suave(0.05, 0.45, piezas.duna)) * 0.55);
    out.lerp(ARENA, Math.min(1, piezas.erg * 1.6));
  }

  // La meseta: la pared con sus capas, el talud y la tapa con barniz.
  if (piezas.meseta > 0) {
    const pared = clamp01((pendiente - 0.45) / 0.4);
    const capa = 0.5 + 0.5 * Math.sin(piezas.altura / 9 + variacion * 6);
    MEZCLA.copy(ARENISCA).lerp(ARENISCA_CLARA, capa);
    // Arriba la tapa, abajo el talud, y la pared donde la cuesta lo dice.
    TONO.copy(TALUD).lerp(HAMADA, suave(0.6, 0.95, piezas.meseta));
    TONO.lerp(MEZCLA, pared);
    out.lerp(TONO, suave(0, 0.25, piezas.meseta));
  }

  if (piezas.uadi > 0) out.lerp(LIMO, piezas.uadi * 0.85);
  if (piezas.vlei > 0) out.lerp(ARCILLA, piezas.vlei * 0.95);
  // La playa: la franja que moja la marea.
  if (piezas.costa < 160 && piezas.costa > -40 && piezas.altura < 8)
    out.lerp(PLAYA, 1 - suave(60, 160, piezas.costa));
  if (franja > 0) out.lerp(FRANJA, franja * 0.9);
  if (piezas.altura < 2) out.lerp(FONDO, 0.7);

  // El sol, como en la isla: aclarando poco y tiñendo, no mezclando con un
  // ocre claro, que lo dejaba todo color playa. Algo más de contraste que en
  // la isla: la cara de caída de una duna tiene que leerse más oscura que la
  // de subida, con el poco sol de lado que haya.
  out.multiplyScalar(0.62 + sol * 0.48);
  const calor = sol > 0.62 ? (sol - 0.62) * 0.3 : 0;
  const frio = sol < 0.62 ? (0.62 - sol) * 0.5 : 0;
  out.r *= 1 + calor * 0.6 - frio * 0.3;
  out.b *= 1 - calor * 0.6 + frio * 0.4;
}

/*
 * Los colores, en sRGB como se escriben y en lineal como se mezclan —`Color`
 * convierte al leer el hexadecimal—. Más oscuros de lo que parecen: con el sol
 * casi en la vertical, todo lo que le mira sube, y la primera paleta de la
 * isla salió color playa por no tenerlo en cuenta.
 */
const REG_OSCURO = new Color(0x5a4a3b);
const REG_CLARO = new Color(0x7e6a56);
const ARENA_COSTA = new Color(0xb39572);
const ARENA_ROJA = new Color(0xa25f38);
const SENO = new Color(0x857462);
const HAMADA = new Color(0x463931);
const ARENISCA = new Color(0x7d4c33);
const ARENISCA_CLARA = new Color(0xa0714c);
const TALUD = new Color(0x6a5443);
const LIMO = new Color(0xb3a589);
const ARCILLA = new Color(0xd0c8b6);
const PLAYA = new Color(0xb19d7c);
const FRANJA = new Color(0xa99c82);
const FONDO = new Color(0x3a5a5e);
const ARENA = new Color();
const MEZCLA = new Color();
const TONO = new Color();

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Paso suave de 0 a 1 entre `a` y `b`. */
function suave(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
