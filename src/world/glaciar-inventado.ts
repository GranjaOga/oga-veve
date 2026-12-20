/**
 * **Un glaciar de valle con su cordillera, que no existen**, generados a partir
 * de una semilla.
 *
 * El tercero de los escenarios inventados que pide el issue #14, y van juntos
 * el glaciar y la cordillera seria porque un glaciar de valle no existe sin la
 * cordillera que lo alimenta. Entra por la puerta que abrieron la isla Yvyty
 * (`isla-inventada.ts`) y el desierto Yvyku'ity (`desierto-inventado.ts`): por
 * piezas y no por ruido. El ruido suelto hace sierras redondas; no hace un
 * circo, ni una arista, ni un valle en U, ni una morrena. Y un glaciar de valle
 * se lee desde el aire precisamente por eso:
 *
 * - **El circo**: la cabecera en forma de butaca, con su pared de roca detrás
 *   y el fondo lleno de nieve, donde nace el hielo.
 * - **Las aristas y los horns**: cuando dos circos se comen una montaña por los
 *   dos lados queda una cresta afilada, y cuando son tres o más, una pirámide
 *   de caras planas, como el Cervino. Es lo que hace que una cordillera
 *   glaciada se vea dentada y no redonda.
 * - **La lengua**: el hielo que baja por el valle, abombado, con la nieve de
 *   arriba hasta la línea de equilibrio y el hielo desnudo y sucio por debajo,
 *   una cascada de seracs donde el lecho da un escalón y las ojivas, los arcos
 *   claros y oscuros que deja debajo de ella.
 * - **Las morrenas**: las laterales, dos crestas de piedra suelta a los lados
 *   de la lengua y bastante más altas que ella, porque el glaciar ha adelgazado
 *   desde que las dejó; y la frontal, el arco que cierra el valle donde llegó
 *   la lengua en su máximo. Entre las laterales y el hielo, la roca pelada que
 *   el hielo acaba de dejar, sin un árbol: la línea de recorte se ve desde
 *   lejos.
 * - **El valle en U** aguas abajo, de fondo llano y paredes empinadas, con el
 *   lago proglaciar entre el frente y la morrena frontal, y el sandur, la
 *   llanura de grava que el río trenzado extiende hasta el fiordo.
 *
 * Todo eso sale de la semilla y de los números de `GlaciarInventado`, y la
 * misma semilla da la misma cordillera en cada partida y en cada máquina, nudo
 * a nudo. Una prueba lo comprueba.
 *
 * Dónde está, por qué ahí y con qué alturas, en el ADR 0038, enmienda H312: no
 * vive bajo el cielo de Asunción, porque a veinticinco grados sur los Andes casi
 * no tienen hielo.
 *
 * Las coordenadas son las del mundo: x al este y **z al sur**. Ver `rumbo.ts`.
 */

import { Color } from "three";
import { ValueNoise2D } from "./noise";
import type { Laguna } from "./lagunas";

/** Un punto `[x, z]` del mundo, m. */
type Punto = readonly [number, number];
/** Una tabla `[s, valor]` por metros de eje del valle, de la cabecera al mar. */
type Perfil = readonly (readonly [number, number])[];

export interface GlaciarInventado {
  /**
   * Hasta dónde llega la tierra: a esta distancia del centro baja al mar por
   * los cuatro lados, como en todos los inventados. Por el este entra además
   * el fiordo, que es el mismo valle inundado.
   */
  readonly costa: number;
  /**
   * **La línea de equilibrio**, m: por encima, el glaciar gana más nieve en
   * invierno de la que pierde en verano y queda blanco todo el año; por debajo,
   * pierde, y a final del verano es hielo desnudo. Es la línea de nieve del
   * glaciar, y es la que separa lo blanco de lo gris en la lengua.
   */
  readonly lineaDeEquilibrio: number;
  /** El límite del bosque, m: por encima no crece la lenga. */
  readonly limiteDelBosque: number;
  /** El eje del valle, de la cabecera del circo al fiordo. */
  readonly eje: readonly Punto[];
  /** La cota del fondo de roca del valle por metros de eje. */
  readonly fondo: Perfil;
  /** Y el medio ancho de ese fondo llano, m. */
  readonly anchoDelFondo: Perfil;
  /**
   * **La lengua**: la cota del hielo en el eje, por metros de eje, hasta el
   * frente; lo que se abomba de través (positivo, más alto en el centro); y
   * dónde da el escalón con su cascada de seracs, `[desde, hasta]`.
   */
  readonly lengua: {
    readonly superficie: Perfil;
    readonly frente: number;
    readonly abombado: Perfil;
    readonly cascada: readonly [number, number];
  };
  /**
   * **Las morrenas**: la cresta de las laterales por metros de eje —la cota
   * que tuvo el hielo en su máximo—, y dónde está la frontal y cuánto sube
   * sobre el sandur.
   */
  readonly morrenas: {
    readonly laterales: Perfil;
    readonly frontal: number;
    readonly altoDeLaFrontal: number;
  };
  /**
   * **La cota del lago proglaciar**, m: la de su lámina, que es la del portillo
   * por donde se vacía. No es la del mar: el agua tiene que poder bajar del
   * lago al sandur y del sandur al fiordo. Ver `lagoDelGlaciar`.
   */
  readonly lago: number;
  /** Por dónde va el río trenzado: su separación del eje, m (negativo, al norte), por metros de eje. */
  readonly rio: Perfil;
  /** Las aristas, como líneas de cresta `[x, z, cota]`. */
  readonly aristas: readonly (readonly (readonly [number, number, number])[])[];
  /** Los horns: `[x, z, cota, giro de sus caras en grados]`. */
  readonly horns: readonly (readonly [number, number, number, number])[];
  /**
   * Los circos colgados de las paredes del valle: centro, radio, cota del
   * fondo, hacia dónde abre su boca (grados verdaderos) y si guarda hielo.
   */
  readonly circos: readonly {
    readonly x: number;
    readonly z: number;
    readonly radio: number;
    readonly fondo: number;
    readonly boca: number;
    readonly hielo: boolean;
  }[];
  /**
   * **Los nunataks de la cuenca**: los lomos del lecho que asoman por encima
   * de la nieve, `[metros de eje, metros de través, radio, alto sobre el
   * fondo]`. Una cuenca de neviza sin una roca no tiene escala: desde el aire
   * es una sábana blanca, y con una roca oscura en medio se ve que es grande y
   * que la nieve la rodea y sigue.
   */
  readonly nunataks: readonly (readonly [number, number, number, number])[];
}

/** Lo que se calcula una vez por cordillera y no en cada nudo. */
export interface Preparado {
  readonly glaciar: GlaciarInventado;
  readonly ruido: ValueNoise2D;
  /** Los metros de eje acumulados en cada punto del eje. */
  readonly acumulado: Float64Array;
}

export function prepararGlaciar(glaciar: GlaciarInventado, semilla: number): Preparado {
  const acumulado = new Float64Array(glaciar.eje.length);
  for (let i = 1; i < glaciar.eje.length; i++) {
    const [ax, az] = glaciar.eje[i - 1]!;
    const [bx, bz] = glaciar.eje[i]!;
    acumulado[i] = acumulado[i - 1]! + Math.hypot(bx - ax, bz - az);
  }
  return { glaciar, ruido: new ValueNoise2D(semilla), acumulado };
}

/**
 * **Cada pieza de la cordillera en un punto**: la cota y cuánto hay de cada
 * cosa para pintarla. La cota y el color salen de la misma cuenta, así que lo
 * que se pinta de hielo es lo que sube como hielo.
 */
export interface Piezas {
  /** La cota, m. */
  altura: number;
  /** Cuánto de glaciar hay: el hielo de la lengua y de los circos, de cero a uno. */
  hielo: number;
  /** Metros de eje desde la cabecera, por donde cae el punto. */
  eje: number;
  /** Metros del eje del valle, con signo: negativos al norte. */
  lado: number;
  /** Cuánto de morrena, lateral o frontal, de cero a uno. */
  morrena: number;
  /**
   * Cuánto de suelo recién descubierto: lo que el hielo ha dejado desde su
   * máximo, entre las morrenas y la lengua. Roca pulida y derrubios, sin un
   * árbol.
   */
  recorte: number;
  /** Cuánto de sandur, la llanura de grava del río, y cuánto de cauce trenzado. */
  sandur: number;
  cauce: number;
  /** Cuánto de fondo de valle llano fuera del sandur: turba y bosque. */
  vega: number;
  /** Metros tierra adentro desde la costa: negativos, en el mar. */
  costa: number;
}

/** Unas piezas vacías, para reutilizar sin pedir memoria en cada nudo. */
export function piezasVacias(): Piezas {
  return {
    altura: 0,
    hielo: 0,
    eje: 0,
    lado: 0,
    morrena: 0,
    recorte: 0,
    sandur: 0,
    cauce: 0,
    vega: 0,
    costa: 0,
  };
}

/** La cota de la cordillera en un punto, m. En el mar, cero o menos. */
export function alturaDelGlaciar(p: Preparado, x: number, z: number): number {
  return piezasDelGlaciar(p, x, z).altura;
}

/**
 * **Cuánto se curva la pared del valle**: la U sube `PARED` metros en
 * `ANCHO_DE_PARED` metros de través desde el borde del fondo. Con mil cien en
 * mil ciento cincuenta, la pared llega a cincuenta y pico grados arriba, que es lo
 * que tiene un valle glaciar de verdad: el hielo ensancha el fondo y empina
 * las paredes, al revés que un río, que lo deja en V.
 */
const PARED = 1100;
const ANCHO_DE_PARED = 1150;

/**
 * **Las filas de seracs de la cascada**: cada cuántos metros de eje se repite
 * una, y cuánto cae de golpe en su grieta. Ciento diez metros son tres nudos
 * de la malla, lo justo para que cada fila tenga su losa y su caída; con los
 * veintiocho de caída, la losa queda a unos diecisiete grados y la cara de la
 * grieta pasa de los cincuenta.
 */
const FILA_DE_SERACS = 110;
const ALTO_DE_SERAC = 28;

/**
 * Lo alto de una ojiva de onda sobre su seno, m, al pie de la cascada. Las
 * de verdad, de unos metros (Nye, 1958); más, y las olas se verían como
 * escalones.
 */
const ALTO_DE_OJIVA = 5;

/** Cuánto de cascada hay a estos metros de eje, de cero a uno, con su labio y su pie redondeados. */
export function enLaCascada(cascada: readonly [number, number], s: number): number {
  const [ini, fin] = cascada;
  return suave(ini - 100, ini + 60, s) * (1 - suave(fin - 60, fin + 120, s));
}

/**
 * **En qué fila de seracs cae un punto**, contada en filas. La grieta va de
 * través al flujo y se curva: el centro corre más que los bordes, así que la
 * fila va por delante en el centro y los bordes se quedan atrás —convexa
 * aguas abajo, como las grietas transversales de Nye (1952)—. Y se mella a lo
 * ancho cada noventa metros, hasta media fila: los bloques de al lado no caen
 * a la vez. Con la mitad, desde el fiordo las filas se leían todavía como
 * los escalones de un aliviadero.
 */
export function faseDeLaCascada(p: Preparado, s: number, lado: number, ancho: number): number {
  const r = lado / ancho;
  return (s + 55 * r * r + (p.ruido.fbm(lado / 90 + 7.1, s / 250 - 2.2, 2) - 0.5) * 150) / FILA_DE_SERACS;
}

/**
 * **En qué ojiva cae un punto**, contada en ojivas desde el pie de la
 * cascada. Una por año: lo que avanza el hielo en un año al salir de ella, y
 * cada vez menos aguas abajo, que el pie comprime: en las medidas clásicas,
 * unos doscientos metros al pie que van menguando. Y curvada aguas abajo, como las
 * grietas: el centro, que corre más, va por delante. A la primera se curvaron
 * al revés, con los bordes por delante.
 */
export function faseDeLaOjiva(finCascada: number, s: number, lado: number, ancho: number): number {
  const r = lado / ancho;
  const k = s - finCascada + 90 * r * r;
  return k / 180 + k * k * 2.2e-6;
}

/** La cuesta de una arista y de un horn, m por m: cuarenta y tantos grados. */
const CUESTA_DE_ARISTA = 0.95;
const CUESTA_DE_HORN = 1.15;

export function piezasDelGlaciar(
  p: Preparado,
  x: number,
  z: number,
  out: Piezas = piezasVacias(),
): Piezas {
  const { glaciar: g, ruido } = p;

  // ── La costa ──
  // Torcida con dos ruidos, como la de la isla y la del desierto, para que no
  // sea un cuadrado.
  const wx = (ruido.fbm(x / 2600 + 3.1, z / 2600 - 8.4, 3) - 0.5) * 1000 +
    (ruido.fbm(x / 600 - 1.3, z / 600 + 7.7, 2) - 0.5) * 220;
  const wz = (ruido.fbm(x / 2600 - 5.7, z / 2600 + 1.9, 3) - 0.5) * 1000 +
    (ruido.fbm(x / 600 + 4.4, z / 600 - 2.6, 2) - 0.5) * 220;
  const L = g.costa;
  const cuadrada = Math.pow(
    Math.pow(Math.abs(x + wx) / L, 6) + Math.pow(Math.abs(z + wz) / L, 6),
    1 / 6,
  );
  const costa = (1 - cuadrada) * L;
  out.costa = costa;

  // Por dónde del valle cae el punto: lo piden casi todas las piezas.
  const eje = ejeDelValle(p, x, z);
  const s = eje.s;
  const lado = eje.lado;
  const d = Math.abs(lado);
  out.eje = s;
  out.lado = lado;

  // ── La cordillera, antes del hielo ──
  // Las aristas torcidas con un ruido de kilómetro: rectas parecerían tejados.
  const rx = x + (ruido.fbm(x / 1100 + 17.3, z / 1100 - 4.1, 3) - 0.5) * 520;
  const rz = z + (ruido.fbm(x / 1100 - 9.8, z / 1100 + 12.6, 3) - 0.5) * 520;
  // El hombro: lo que queda entre arista y arista por encima del valle, la
  // repisa que el glaciar no llegó a cortar. Más bajo hacia la costa.
  // Hacia la cabecera el hombro sube: ahí la cordillera es más alta y el
  // hielo tiene que quedarse en su cuenca, no derramarse por encima.
  // Con seiscientos cincuenta, donde el ruido lo bajaba, el hielo de la
  // cuenca pasaba por encima del hombro y acababa en un cantil.
  const cabecera = 900 * (1 - suave(1800, 4200, s)) * (1 - suave(2600, 3600, d));
  let monte = (520 + (ruido.fbm(x / 1800 + 2.2, z / 1800 - 6.6, 3) - 0.5) * 380) *
    suave(200, 2600, costa) + cabecera;
  for (const arista of g.aristas) monte = Math.max(monte, cresta(arista, rx, rz));
  for (const [hx, hz, cota, giro] of g.horns) {
    const dx = rx - hx;
    const dz = rz - hz;
    const d = Math.hypot(dx, dz);
    // Tres caras planas y tres aristas entre ellas: donde el coseno sale
    // negativo la distancia cuenta menos, y por ahí baja una arista.
    const angulo = Math.atan2(dx, -dz) - (giro * Math.PI) / 180;
    const caras = 1 + 0.3 * Math.cos(3 * angulo);
    monte = Math.max(monte, cota - CUESTA_DE_HORN * d * caras);
  }
  // La roca no es lisa: canales y espolones en las paredes, más cuanto más
  // alto, que es donde no hay suelo que los tape.
  monte += (ruido.fbm(x / 420 - 7.7, z / 420 + 3.9, 4) - 0.5) * 130 * suave(350, 1300, monte);

  // ── Los circos colgados ──
  // Una butaca: el fondo casi llano y la pared que sube con fuerza, abierta
  // hacia la boca. Se recorta la montaña con ella.
  let hieloDeCirco = 0;
  let montePelado = Infinity;
  for (const c of g.circos) {
    const dx = x - c.x;
    const dz = z - c.z;
    const r = Math.hypot(dx, dz) / c.radio;
    if (r > 2.2) continue;
    const boca = (c.boca * Math.PI) / 180;
    const hacia = r > 0 ? (dx * Math.sin(boca) - dz * Math.cos(boca)) / (r * c.radio) : 0;
    // Hacia la boca la pared no sube: por ahí se sale el hielo al valle.
    const pared = r * (1 - 0.55 * Math.max(0, hacia));
    const butaca = c.fondo - 120 * Math.max(0, hacia) * r + 900 * Math.pow(pared, 2.4);
    if (butaca < monte) {
      monte = butaca;
      montePelado = butaca;
      if (c.hielo) {
        // El hielo del circo, abombado en el fondo y sin llegar a la pared.
        const espesor = 45 * (1 - suave(0.55, 1.05, r));
        if (espesor > 0) hieloDeCirco = Math.max(hieloDeCirco, espesor);
      }
    }
  }

  // ── El valle en U ──
  const fondo = tabla(g.fondo, s);
  const b = tabla(g.anchoDelFondo, s);
  const fuera = Math.max(0, d - b) / ANCHO_DE_PARED;
  // Y la cabecera cerrada: detrás del circo del glaciar la pared sube igual
  // que a los lados. Sin esto, el valle seguía recto y cortaba la arista.
  const detras = Math.max(0, -s) / ANCHO_DE_PARED;
  let valle = fondo + PARED * (fuera * fuera + detras * detras);
  // Los nunataks: un lomo del lecho, de techo ancho y flancos de pared, que
  // asoma de la cuenca. Con un cono, lo que asomaba eran sesenta metros de
  // radio, menos de dos nudos de la malla; redondo y de techo llano, desde
  // arriba eran dos botones. Así que alargado en el sentido del hielo, que
  // es como lo pule, con el contorno mellado y el lomo de roca rota.
  for (const [ns, nl, radio, alto] of g.nunataks) {
    const mella = 1 + (ruido.fbm(x / 140 + ns * 0.01, z / 140 - nl * 0.01, 2) - 0.5) * 0.7;
    const r = Math.hypot((s - ns) / 1.5, lado - nl) / mella;
    if (r < radio) {
      valle += alto * (1 - suave(radio * 0.3, radio, r)) +
        (ruido.fbm(x / 60 - 2.2, z / 60 + 5.4, 2) - 0.5) * 50 * (1 - suave(radio * 0.5, radio, r));
    }
  }
  let h = Math.min(monte, valle);
  // La roca, sin el hielo encima.
  const roca = h;
  const conHieloDeCirco = hieloDeCirco > 0 && h === montePelado;
  if (conHieloDeCirco) h += hieloDeCirco;

  // ── La lengua ──
  const { lengua } = g;
  let hielo = 0;
  // El frente no es una recta: abomba en el centro, que es lo que más corre,
  // y se mella donde se parten los témpanos.
  const ancho0 = Math.max(b, 300);
  const frente = lengua.frente + 160 * (1 - Math.min(1, (d / ancho0) * (d / ancho0))) +
    (ruido.fbm(x / 180 - 3.7, z / 180 + 6.2, 2) - 0.5) * 140;
  if (s <= frente) {
    const abombado = tabla(lengua.abombado, s);
    const ancho = Math.max(b, 300);
    let encima = tabla(lengua.superficie, s) - abombado * (d / ancho) * (d / ancho) +
      // Y no es un plato: ondula algo a lo ancho y a lo largo.
      (ruido.fbm(x / 260 + 5.5, z / 260 - 2.5, 2) - 0.5) * 8;
    const [iniCascada, finCascada] = lengua.cascada;
    // La cuenca, con las lomas suaves del lecho que tapa: sin ellas, una
    // sábana. Catorce metros en cuatrocientos, que no llegan a la cuesta de
    // la cuenca: el hielo sigue bajando.
    encima += (1 - suave(iniCascada - 500, iniCascada - 100, s)) *
      (ruido.fbm(x / 420 - 8.2, z / 420 + 1.6, 2) - 0.5) * 14;
    // **La cascada de seracs, rota de través.** Donde el lecho da el escalón
    // el hielo se acelera y se estira, y se parte en grietas transversales al
    // flujo; los bloques que quedan entre ellas son los seracs. Así que la
    // cascada baja en filas: cada una, una losa que cae de golpe en la grieta
    // de la siguiente. Lisa, con su cuesta de siempre, se leía como el muro
    // de una presa.
    const cascada = enLaCascada(lengua.cascada, s);
    if (cascada > 0) {
      const fila = faseDeLaCascada(p, s, lado, ancho);
      const f = fila - Math.floor(fila);
      encima += cascada * (ALTO_DE_SERAC * (f - 0.5) +
        // Y cada bloque con su alto: ninguno es igual al de al lado.
        (ruido.fbm(lado / 70 + 2.3, Math.floor(fila) * 0.71 + 4.4, 1) - 0.5) * 24);
    }
    // **Las ojivas de onda**, al pie: el hielo que pasó la cascada en verano y
    // el que la pasó en invierno salen distintos, y la compresión del pie los
    // ondula, una loma y un seno por año. Más altas junto a la cascada.
    if (s > finCascada - 50 && s < lengua.frente) {
      const ola = suave(finCascada - 50, finCascada + 150, s) *
        (1 - suave(finCascada + 500, lengua.frente - 100, s));
      encima += ola * ALTO_DE_OJIVA * Math.sin(faseDeLaOjiva(finCascada, s, lado, ancho) * Math.PI * 2);
    }
    // El hielo llena la cuenca de arriba, pero no se sale del valle: más allá
    // del hombro lo que hay es otra vertiente. A la primera, con el límite a
    // kilómetro y medio, la cuenca salía como un rectángulo de hielo de dos
    // kilómetros y medio de ancho. Y por detrás de la cabecera tampoco: la
    // pared del circo lo cierra.
    const dentro = (1 - suave(b + 450, b + 850, d)) * suave(-800, -400, s);
    if (encima > roca && dentro > 0) {
      h = roca + (encima - roca) * dentro;
      // Y el borde del hielo, fundido en veinticinco metros: con seis, el
      // color saltaba de un nudo al siguiente y el borde salía en sierra.
      hielo = Math.min(1, (h - roca) / 25);
    }
  }
  if (conHieloDeCirco && hielo === 0) hielo = Math.min(1, hieloDeCirco / 6);
  out.hielo = hielo;

  // ── Las morrenas laterales ──
  // La cresta va donde llegaba el hielo en su máximo: más arriba en la pared
  // que el de hoy, porque el glaciar ha adelgazado. Con la cota de la cresta,
  // la pared de la U dice a qué distancia del eje queda.
  const { morrenas } = g;
  const [desde] = morrenas.laterales[0]!;
  let morrena = 0;
  let recorte = 0;
  if (s >= desde && s <= morrenas.frontal) {
    const cresta = tabla(morrenas.laterales, s);
    const ALTO = 32;
    const dm = b + ANCHO_DE_PARED * Math.sqrt(Math.max(0, cresta - ALTO - fondo) / PARED);
    const perfil = cresta - 0.42 * Math.abs(d - dm);
    if (perfil > h) {
      morrena = Math.min(1, (perfil - h) / 8);
      h = perfil;
    }
    // Dentro de la morrena y fuera del hielo: lo recién descubierto.
    if (d < dm && hielo < 1) recorte = Math.max(recorte, (1 - hielo) * suave(dm + 10, dm - 60, d));
  }

  // ── La morrena frontal ──
  // Un arco que abomba aguas abajo, como el frente de la lengua que la dejó, y
  // que por los lados se curva hacia arriba hasta juntarse con las laterales.
  const bT = tabla(g.anchoDelFondo, morrenas.frontal) + 380;
  const k = Math.min(1, d / bT);
  const arco = morrenas.frontal + 260 * (1 - k * k);
  if (d < bT + 200 && Math.abs(s - arco) < 600) {
    const rio = tabla(g.rio, s);
    // El río la rompe por un portillo.
    const portillo = suave(45, 140, Math.abs(lado - rio));
    const base = tabla(g.fondo, arco);
    const alto = morrenas.altoDeLaFrontal * portillo * (1 - suave(bT, bT + 200, d));
    // Más empinada hacia el lago, donde se apoyaba el hielo, que hacia el sandur.
    const perfil = base + alto - (s < arco ? 0.3 : 0.2) * Math.abs(s - arco);
    if (perfil > h) {
      morrena = Math.max(morrena, Math.min(1, (perfil - h) / 6));
      h = perfil;
    }
  }
  out.morrena = morrena;
  out.recorte = recorte * (1 - morrena);

  // ── El sandur y el río trenzado ──
  let sandur = 0;
  let cauce = 0;
  let vega = 0;
  if (s > arco && d < b + 120) {
    const llano = 1 - suave(b - 250, b + 60, d);
    const rio = tabla(g.rio, s);
    // El lecho trenzado, de cuatrocientos metros de ancho, que se ensancha
    // hacia el mar.
    const anchoDelRio = 200 + 0.06 * (s - morrenas.frontal);
    sandur = llano * (1 - suave(anchoDelRio * 0.8, anchoDelRio * 1.25, Math.abs(lado - rio)));
    // Los brazos: rayas de agua que se abren y se juntan, a lo largo del valle.
    // Más anchos que la malla: con setenta metros salían a cuadros.
    const brazos = ruido.fbm((lado - rio) / 150 + 3.3, s / 900 - 1.7, 3);
    cauce = sandur * (1 - suave(0.035, 0.09, Math.abs(brazos - 0.5)));
    h -= 1.6 * cauce;
    vega = llano * (1 - sandur);
  }
  out.sandur = sandur;
  out.cauce = cauce;
  out.vega = vega;

  // ── El mar ──
  // La tierra baja al mar por los cuatro lados. A cero, dos metros bajo la
  // lámina, como en la isla: hundido, los cuadros de la orilla caían en picado.
  if (costa < 1600) {
    const queda = suave(-60, 1600, costa);
    if (h > 0) h *= queda;
  }
  if (costa < 0) h = Math.min(h, 0);
  out.altura = h;
  return out;
}

/** Lo alto de una arista en un punto: su cresta menos la cuesta de sus flancos. */
function cresta(
  puntos: readonly (readonly [number, number, number])[],
  x: number,
  z: number,
): number {
  let mejor = -Infinity;
  for (let i = 0; i + 1 < puntos.length; i++) {
    const [ax, az, ah] = puntos[i]!;
    const [bx, bz, bh] = puntos[i + 1]!;
    const dx = bx - ax;
    const dz = bz - az;
    const k = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(x - (ax + dx * k), z - (az + dz * k));
    mejor = Math.max(mejor, ah + (bh - ah) * k - CUESTA_DE_ARISTA * d);
  }
  return mejor;
}

/**
 * Por dónde del valle cae un punto: los metros de eje desde la cabecera y la
 * distancia al eje, con signo —negativa a la izquierda bajando, que con el
 * valle de oeste a este es el norte—.
 */
function ejeDelValle(p: Preparado, x0: number, z0: number): { s: number; lado: number } {
  // El valle no va a tramos rectos: se tuerce con un ruido de dos kilómetros,
  // y con él todo lo que va por el valle —la lengua, las morrenas, el río—,
  // que si no se leían como un rectángulo visto desde arriba.
  const x = x0 + (p.ruido.fbm(x0 / 2200 - 13.1, z0 / 2200 + 5.3, 2) - 0.5) * 440;
  const z = z0 + (p.ruido.fbm(x0 / 2200 + 8.4, z0 / 2200 - 11.9, 2) - 0.5) * 440;
  const puntos = p.glaciar.eje;
  let mejor = Infinity;
  let s = 0;
  let lado = 0;
  for (let i = 0; i + 1 < puntos.length; i++) {
    const [ax, az] = puntos[i]!;
    const [bx, bz] = puntos[i + 1]!;
    const dx = bx - ax;
    const dz = bz - az;
    const largo = Math.hypot(dx, dz);
    const t = ((x - ax) * dx + (z - az) * dz) / (largo * largo || 1);
    const k = Math.min(1, Math.max(0, t));
    const d = Math.hypot(x - (ax + dx * k), z - (az + dz * k));
    if (d < mejor) {
      mejor = d;
      // Más allá de las puntas, el eje sigue recto: el valle no acaba en
      // redondo en la cabecera ni en el mar.
      const primero = i === 0 && t < 0;
      const ultimo = i + 2 === puntos.length && t > 1;
      s = p.acumulado[i]! + (primero || ultimo ? t : k) * largo;
      const cruz = (dx * (z - az) - dz * (x - ax)) / (largo || 1);
      lado = primero || ultimo ? cruz : Math.sign(cruz) * d;
    }
  }
  return { s, lado };
}

/**
 * **El lago proglaciar**, como una lámina a su cota: la que queda entre el
 * frente de la lengua y la morrena frontal.
 *
 * El primer lago compartía la lámina del mar, a dos metros, y el sandur que
 * sale de él empezaba a cuarenta: el río subía cuarenta metros para salir por
 * el portillo. El agua no sube. Así que el lago tiene su cota, la del
 * portillo, y su orilla sale del relieve: desde el centro de la cubeta se
 * camina en cada dirección hasta que el suelo —o el frente del hielo— asoma
 * por encima del agua, y un paso más, para que el borde de la lámina quede
 * debajo del terreno y no se vea. Hacia el sandur se para en la morrena: por
 * el portillo el suelo está a ras del agua, y es por donde se vacía.
 */
export function lagoDelGlaciar(
  p: Preparado,
  /** La cota del terreno que se dibuja, m: la de la malla, no la de la cuenta. */
  suelo: (x: number, z: number) => number,
): Laguna | null {
  const g = p.glaciar;
  const nivel = g.lago;
  const piezas = piezasVacias();
  // El centro de la cubeta: donde el fondo queda bajo el agua entre el frente
  // y la morrena.
  let sx = 0;
  let sz = 0;
  let n = 0;
  for (let x = -6000; x <= 6000; x += 100)
    for (let z = -6000; z <= 6000; z += 100) {
      piezasDelGlaciar(p, x, z, piezas);
      if (piezas.eje < g.lengua.frente + 150 || piezas.eje > g.morrenas.frontal) continue;
      if (piezas.hielo > 0 || suelo(x, z) >= nivel - 2) continue;
      sx += x;
      sz += z;
      n++;
    }
  if (n === 0) return null;
  const cx = sx / n;
  const cz = sz / n;
  const exterior: number[] = [];
  const RAYOS = 160;
  for (let i = 0; i < RAYOS; i++) {
    const a = (i / RAYOS) * Math.PI * 2;
    const ux = Math.sin(a);
    const uz = -Math.cos(a);
    let r = 0;
    for (; r < 3000; r += 15) {
      const x = cx + ux * r;
      const z = cz + uz * r;
      if (suelo(x, z) > nivel) break;
      piezasDelGlaciar(p, x, z, piezas);
      if (piezas.hielo > 0.5 || piezas.eje > g.morrenas.frontal + 220) break;
    }
    exterior.push(cx + ux * (r + 15), cz + uz * (r + 15));
  }
  return { de: "glaciar", cota: nivel, exterior, islas: [] };
}

/** Interpola en una tabla `[s, valor]`, recta entre nudos y quieta fuera. */
export function tabla(t: Perfil, s: number): number {
  const [s0, v0] = t[0]!;
  if (s <= s0) return v0;
  for (let i = 1; i < t.length; i++) {
    const [s1, v1] = t[i]!;
    if (s <= s1) {
      const [sa, va] = t[i - 1]!;
      return va + ((v1 - va) * (s - sa)) / (s1 - sa || 1);
    }
  }
  return t[t.length - 1]![1];
}

/**
 * **Cuánto bosque cabe en un punto**, de cero a uno, para quien planta: la
 * lenga crece por debajo de su límite, en lo que no es hielo, ni morrena
 * fresca, ni el suelo que el hielo acaba de dejar, ni el lecho del río; y no
 * en las paredes de roca. Las mismas piezas que pintan el bosque.
 */
export function bosqueEn(p: Preparado, piezas: Piezas, x: number, z: number): number {
  const { glaciar: g, ruido } = p;
  if (piezas.altura < 4 || piezas.hielo > 0) return 0;
  const limite = g.limiteDelBosque + (ruido.fbm(x / 500 + 1.9, z / 500 - 7.3, 2) - 0.5) * 140;
  return (
    (1 - suave(limite - 80, limite, piezas.altura)) *
    (1 - piezas.morrena) *
    (1 - piezas.recorte) *
    (1 - piezas.sandur) *
    // La vega se encharca: bosquetes sueltos entre la pradera y el turbal.
    (1 - piezas.vega * (1 - suave(0.5, 0.62, ruido.fbm(x / 900 + 2.7, z / 900 - 5.1, 2))))
  );
}

/**
 * **La paleta del glaciar y su cordillera**, nudo a nudo, con las piezas de la
 * cota.
 *
 * Por bandas de altitud solo va lo que va por altitud —el bosque, el límite
 * del bosque, la nieve—, y aun eso se tuerce con lo que dice el sitio. El
 * resto lo dice de qué está hecho el suelo, como en el desierto:
 *
 * - **La nieve y el neviza**, por encima de la línea de equilibrio en el
 *   glaciar, y en la roca por encima de la línea de nieve, que no es la misma
 *   en todas las caras: en el hemisferio sur las que miran al sur no ven el
 *   sol y la guardan más abajo, y las que miran al norte la pierden antes.
 *   Las paredes de más de cincuenta grados no la sujetan. **No es blanca**: al
 *   sol de mediodía un blanco puro quema la foto y no deja ver la forma, y la
 *   nieve de verano lleva polvo y es gris azulada a la sombra.
 * - **El hielo desnudo** de la lengua, por debajo de la línea de equilibrio:
 *   gris azulado, sucio hacia los bordes y el frente, con las ojivas debajo
 *   de la cascada —arcos claros y oscuros, uno por año— y las morrenas
 *   centrales, rayas de piedra a lo largo de la lengua.
 * - **La roca**, gris oscura: esquistos y granitos, sin la caliza clara de
 *   los otros escenarios.
 * - **Las morrenas**, gris parduzco claro, de piedra suelta sin una planta, y
 *   el suelo que el hielo acaba de dejar, entre ellas y la lengua, gris claro:
 *   la línea de recorte con el bosque de fuera es lo que se lee desde lejos.
 * - **El sandur**, grava gris con los brazos del río más oscuros y mojados.
 * - **El bosque de lenga**, verde oscuro hasta su límite, y por encima la
 *   estepa de altura, parda y oliva, hasta la roca. Y en la vega, el turbal,
 *   pardo rojizo.
 *
 * Y la franja de la pista, tierra apisonada y clara alrededor del firme
 * oscuro, como la isla y el desierto.
 */
export function pintarGlaciar(
  p: Preparado,
  piezas: Piezas,
  x: number,
  z: number,
  /** La cuesta, m por m, sin tope: aquí hace falta distinguir 40° de 60°. */
  cuesta: number,
  variacion: number,
  sol: number,
  /** Cuánto de franja de pista, de cero a uno. */
  franja: number,
  /** Cuánto de explanada alrededor de la pista: sin turbal ni brazos de río. */
  explanada: number,
  out: Color,
): void {
  const { glaciar: g, ruido } = p;
  const h = piezas.altura;

  // El fondo: roca, más clara o más oscura según la mancha.
  out.copy(ROCA).lerp(ROCA_CLARA, clamp01(variacion * 1.3 - 0.15));

  // Lo que crece, por debajo de la roca: el bosque abajo, la estepa de altura
  // encima, y la roca solo donde la cuesta no deja suelo.
  const bosque = bosqueEn(p, piezas, x, z);
  const suelo = 1 - suave(0.75, 1.15, cuesta);
  if (h > 3) {
    TONO.copy(ESTEPA).lerp(ESTEPA_PARDA, clamp01(variacion * 1.5 - 0.3));
    const estepa = suelo * (1 - suave(g.limiteDelBosque + 250, g.limiteDelBosque + 520, h));
    out.lerp(TONO, estepa);
    out.lerp(BOSQUE, bosque * suelo * 0.95);
  }
  // El turbal de la vega, a manchas.
  if (piezas.vega > 0) {
    // Y la pradera húmeda alrededor, verde oliva, que es lo que más hay en
    // el fondo de un valle así: con el turbal de manta, desde arriba el valle
    // entero salía naranja.
    out.lerp(PRADERA, piezas.vega * 0.8 * (1 - bosque));
    const turba = piezas.vega * suave(0.52, 0.66, ruido.fbm(x / 700 - 4.4, z / 700 + 8.8, 2)) * (1 - explanada);
    out.lerp(TURBA, turba * 0.75);
  }

  // El suelo recién descubierto y las morrenas.
  if (piezas.recorte > 0) out.lerp(RECORTE, piezas.recorte * 0.9);
  if (piezas.morrena > 0) out.lerp(MORRENA, piezas.morrena);

  // El sandur, con sus brazos.
  if (piezas.sandur > 0) {
    out.lerp(GRAVA, piezas.sandur);
    if (piezas.cauce > 0) out.lerp(CAUCE, piezas.cauce * (1 - explanada) * 0.6);
  }

  // La nieve sobre la roca, por encima de la línea de nieve de esa cara. La
  // cara que no ve el sol la guarda doscientos metros más abajo; la que le da
  // de lleno, doscientos más arriba.
  const linea = g.lineaDeEquilibrio + 120 + (sol - 0.62) * 900 +
    (ruido.fbm(x / 450 + 9.1, z / 450 - 3.3, 3) - 0.5) * 260;
  const nieve = suave(linea - 60, linea + 120, h) * (1 - suave(0.95, 1.35, cuesta));
  if (nieve > 0 && piezas.hielo < 1) out.lerp(NIEVE, nieve);

  // El glaciar.
  if (piezas.hielo > 0) {
    const s = piezas.eje;
    const { lengua } = g;
    // Por debajo de la línea de equilibrio, hielo desnudo; por encima, neviza.
    const neviza = suave(g.lineaDeEquilibrio - 50, g.lineaDeEquilibrio + 80, h);
    TONO.copy(HIELO);
    // Sucio hacia los bordes y hacia el frente: el hielo que se funde suelta
    // la piedra que lleva dentro.
    const ancho = Math.max(300, tabla(g.anchoDelFondo, s));
    const borde = suave(0.55, 1.05, Math.abs(piezas.lado) / ancho);
    // Lo que es de la lengua —ojivas, cascada, grietas— solo en la lengua, como
    // su cota (`dentro` en `piezasDelGlaciar`): el hielo de los circos colgados
    // cae a los mismos metros de eje, y se pintaba con las filas de la cascada.
    const deLaLengua = 1 - suave(ancho + 450, ancho + 850, Math.abs(piezas.lado));
    const frente = suave(lengua.frente - 900, lengua.frente, s);
    TONO.lerp(HIELO_SUCIO, clamp01(borde * 0.8 + frente * 0.45));
    // Las ojivas, debajo de la cascada: un arco claro y uno oscuro por año,
    // curvados aguas abajo porque el centro corre más que los bordes. Lo
    // oscuro, en el seno de la ola. Ver `faseDeLaOjiva`.
    const [iniCascada, finCascada] = lengua.cascada;
    if (s > finCascada && s < lengua.frente - 150) {
      const ojiva = 0.5 - 0.5 * Math.sin(faseDeLaOjiva(finCascada, s, piezas.lado, ancho) * Math.PI * 2);
      TONO.lerp(HIELO_OSCURO, deLaLengua * ojiva * 0.55 * (1 - suave(finCascada + 900, lengua.frente, s)));
    }
    // Las morrenas centrales: dos rayas de piedra donde se juntaron los
    // hielos de los circos de arriba.
    for (const raya of [-0.36, 0.3]) {
      const lejos = Math.abs(piezas.lado / ancho - raya) * ancho;
      const central = (1 - suave(18, 55, lejos)) * suave(g.lineaDeEquilibrio + 100, g.lineaDeEquilibrio - 150, h);
      if (central > 0) TONO.lerp(MORRENA_CENTRAL, central * 0.8);
    }
    // La neviza, por encima de la línea de equilibrio, con sus manchas: la
    // nieve que el viento barre y la que amontona.
    TONO.lerp(NEVIZA, neviza);
    if (neviza > 0) TONO.multiplyScalar(1 + neviza * (ruido.fbm(x / 320 - 6.1, z / 320 + 2.8, 2) - 0.5) * 0.14);
    // **La cascada de seracs**: los bloques, más claros que el hielo de la
    // lengua —el hielo recién partido refleja más—, y la grieta al pie de cada
    // fila, de través y azul oscura. Es la misma fila que da la cota, así que
    // lo oscuro cae en la cara que cae. A la primera eran manchas de un ruido
    // redondo, y en la cuesta se estiraban en rayas verticales.
    const cascada = enLaCascada(lengua.cascada, s) * deLaLengua;
    if (cascada > 0) {
      const fila = faseDeLaCascada(p, s, piezas.lado, ancho);
      const f = fila - Math.floor(fila);
      TONO.lerp(SERAC, cascada * 0.75);
      TONO.lerp(GRIETA, cascada * (1 - suave(0.2, 0.42, f)) * 0.85);
    }
    // **Las grietas de la cuenca**, donde el hielo se acelera hacia la
    // cascada y se estira: de través, como las de la cascada pero más
    // espaciadas y a trozos, que la nieve tapa unas y otras no.
    const estira = suave(iniCascada - 750, iniCascada - 350, s) * (1 - suave(iniCascada - 120, iniCascada, s)) * deLaLengua;
    if (estira > 0) {
      const fila = (s + 40 * (piezas.lado / ancho) ** 2) / 95 +
        (ruido.fbm(piezas.lado / 150 - 3.3, s / 400 + 9.1, 2) - 0.5) * 0.6;
      const f = fila - Math.floor(fila);
      const aTrozos = suave(0.38, 0.55, ruido.fbm(piezas.lado / 90 + 4.2, Math.floor(fila) * 0.83 - 1.5, 1));
      TONO.lerp(GRIETA_NIEVE, estira * aTrozos * (1 - suave(0.2, 0.36, f)) * 0.6);
    }
    // **Y las del borde**: el roce con la pared estira el hielo en diagonal,
    // y las grietas salen de la orilla a unos cuarenta y cinco grados,
    // apuntando aguas arriba (Nye, 1952). Desde el aire, una espiga a cada
    // lado de la lengua.
    // Solo en una franja junto a la orilla y donde la lengua ya va encajada:
    // en la cuenca, que se abre el doble que el fondo, la espiga rayaba la
    // nieve entera.
    const r = Math.abs(piezas.lado) / ancho;
    const orilla = suave(0.7, 0.85, r) * (1 - suave(1.05, 1.25, r)) * suave(800, 1200, s) *
      (1 - suave(lengua.frente - 600, lengua.frente - 300, s)) * (1 - cascada);
    if (orilla > 0) {
      const fila = (s - Math.abs(piezas.lado)) / 120;
      const f = fila - Math.floor(fila);
      const aTrozos = suave(0.4, 0.55, ruido.fbm(piezas.lado / 80 - 6.6, Math.floor(fila) * 0.77 + 2.9, 1));
      TONO.lerp(neviza > 0.5 ? GRIETA_NIEVE : HIELO_OSCURO, orilla * aTrozos * (1 - suave(0.22, 0.38, f)) * 0.5);
    }
    out.lerp(TONO, piezas.hielo);
  }

  // La playa de cantos, gris, y el fondo del mar.
  if (piezas.costa < 200 && h < 6 && h > 0.5) out.lerp(PLAYA, 1 - suave(2, 6, h));
  if (franja > 0) out.lerp(FRANJA, franja * 0.9);
  if (h < 2) out.lerp(FONDO, 0.7);

  // El sol, como en la isla y el desierto: aclarando poco y tiñendo, no
  // mezclando con un ocre claro. Con algo más de contraste, que a cincuenta y
  // cinco grados sur el sol de mediodía ya no está en la vertical y una ladera
  // a la sombra se lee como tal. Y lo frío más azul a la sombra, que es lo que
  // hace la nieve.
  out.multiplyScalar(0.56 + sol * 0.5);
  const calor = sol > 0.62 ? (sol - 0.62) * 0.25 : 0;
  const frio = sol < 0.62 ? (0.62 - sol) * 0.6 : 0;
  out.r *= 1 + calor * 0.5 - frio * 0.35;
  out.b *= 1 - calor * 0.4 + frio * 0.5;
}

/*
 * Los colores, en sRGB como se escriben y en lineal como se mezclan —`Color`
 * convierte al leer el hexadecimal—. Más oscuros de lo que parecen, como en
 * los otros inventados: lo que mira al sol sube, y la nieve, que es lo más
 * claro del juego, se queda por debajo del blanco para que se lea su forma.
 */
const ROCA = new Color(0x4a4a4d);
const ROCA_CLARA = new Color(0x67645f);
const ESTEPA = new Color(0x5f6141);
const ESTEPA_PARDA = new Color(0x70664b);
const BOSQUE = new Color(0x2f3f27);
const TURBA = new Color(0x6b5640);
const PRADERA = new Color(0x5c6342);
const RECORTE = new Color(0x8b877e);
const MORRENA = new Color(0x938a7c);
const GRAVA = new Color(0x8d8b85);
const CAUCE = new Color(0x5f6b6e);
const NIEVE = new Color(0xc9d0d6);
const NEVIZA = new Color(0xc4ccd3);
const HIELO = new Color(0x8399a3);
const HIELO_SUCIO = new Color(0x6b6c6a);
const HIELO_OSCURO = new Color(0x6b7a80);
const SERAC = new Color(0xa9b8bf);
const GRIETA = new Color(0x2e5266);
const GRIETA_NIEVE = new Color(0x8095a3);
const MORRENA_CENTRAL = new Color(0x4f4c48);
const PLAYA = new Color(0x77726a);
const FRANJA = new Color(0xa39d90);
const FONDO = new Color(0x3c5a5c);
const TONO = new Color();

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Paso suave de 0 a 1 entre `a` y `b` (o de 1 a 0, si `b` es menor). */
function suave(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
