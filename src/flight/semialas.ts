/**
 * **La pérdida por semiala** (#40, ADR 0039).
 *
 * El modelo de coeficientes tiene un solo ángulo de ataque, el del aire en el
 * plano de simetría, y lo que cada semiala ve de más o de menos al alabear o
 * al derrapar entra por dos derivadas fijas: `clP·p̂` y `clBeta·β`. Lejos de
 * la pérdida eso es exacto a primer orden y es lo que se ha volado siempre.
 * Cerca de ella deja de valer: la semiala que baja ve más ángulo, pasa antes
 * su pérdida, sostiene menos y baja más. Eso es la caída de ala, y con la
 * curva cayendo, la autorrotación que lleva a la barrena.
 *
 * Aquí se cuenta **solo lo que la recta no cuenta**: cada semiala con su
 * ángulo y su `C_L` de la curva de la ficha, menos lo que daría la recta con
 * ese mismo ángulo. Mientras las dos semialas y el plano de simetría están en
 * la recta, ese resto es cero y no se suma nada: el vuelo de siempre sale
 * igual bit a bit, porque la cuenta de siempre no se toca. Pasada la pérdida
 * de una de ellas, el resto es la sustentación que esa semiala ha perdido, y
 * su diferencia por su brazo es el alabeo; la de las resistencias, la guiñada.
 *
 * Unidades SI y radianes, como todo el modelo.
 */

import type { AircraftConfig } from "./aircraft";
import { liftCoefficient, postStallDrag } from "./fdm";

/**
 * **Dónde empieza la pérdida a lo largo del ala**: en la raíz o en la punta.
 *
 * Es una propiedad de la forma del ala y no del avión entero. Un ala recta,
 * rectangular o de poco estrechamiento, y con torsión (la punta con menos
 * incidencia que la raíz), entra en pérdida por la raíz y los alerones siguen
 * mordiendo; un ala en flecha la empieza por las puntas, porque la corriente
 * que se va hacia fuera engorda allí la capa límite. Ver el ADR 0039.
 */
export type DondeEmpiezaLaPerdida = "raiz" | "punta";

/**
 * El centro de la sustentación de una mitad de la semiala, en fracción de la
 * semienvergadura, con el reparto elíptico: `∫η·√(1−η²)dη / ∫√(1−η²)dη` entre
 * `desde` y `hasta`. Cerrada, para que el número salga de la cuenta y no de
 * una mano.
 */
export function centroDeLaMitad(desde: number, hasta: number): number {
  const momento = (e: number) => -Math.pow(1 - e * e, 1.5) / 3;
  const area = (e: number) => 0.5 * (e * Math.sqrt(1 - e * e) + Math.asin(e));
  return (momento(hasta) - momento(desde)) / (area(hasta) - area(desde));
}

/**
 * **El centro de la mitad de dentro de la semiala** (0,244 de la
 * semienvergadura), con el reparto elíptico: donde se pone lo que pierde un ala
 * recta con torsión, que entra en pérdida por la raíz.
 */
export const CENTRO_DE_LA_RAIZ = centroDeLaMitad(0, 0.5);

/**
 * **El brazo de la parte que entra antes en pérdida**, en fracción de la
 * semienvergadura. Es donde se pone, en el modelo, lo que pierde la semiala al
 * pasar su pérdida, y también donde se mide lo que le añade el giro (`p·y/V`).
 *
 * - **Desde la raíz**, el centro de la mitad de dentro, 0,244. Pierde la parte
 *   de dentro, que casi no amortigua; la de fuera, con los alerones, sigue
 *   sosteniendo y frenando el giro. Pasada la pérdida el ala sigue amortiguada:
 *   cae poco y se para sola.
 * - **Desde la punta**, la tira entera del amortiguamiento de la ficha
 *   (`tiraDelAmortiguamiento`, 0,42–0,43 en los tres de flecha): la pérdida empieza
 *   donde está el amortiguamiento y lo lleva consigo. Pasada la pérdida, todo
 *   el amortiguamiento cambia de signo con la pendiente de la curva: autorrota.
 *
 * Y no más fuera que esa tira: con un brazo mayor, la parte de la cuenta que
 * sigue a la recta crecería con el giro más que el amortiguamiento de la ficha
 * que la compensa, y a mucho giro el avión se embalaría sin tope (medido: el
 * JAZ 110 pasaba de cinco mil grados por segundo). Con esta tira, lejos de la
 * pérdida las dos se anulan y lo que queda es la curva, que tiene tope.
 */
export function brazoDeLaPerdida(
  ac: Pick<AircraftConfig, "dondeEmpiezaLaPerdida" | "aero">,
): number {
  return dondeEmpiezaEn(ac) === "punta" ? tiraDelAmortiguamiento(ac.aero) : CENTRO_DE_LA_RAIZ;
}

/** Dónde empieza la pérdida en este avión. Sin decirlo, en la raíz. */
export function dondeEmpiezaEn(ac: Pick<AircraftConfig, "dondeEmpiezaLaPerdida">): DondeEmpiezaLaPerdida {
  return ac.dondeEmpiezaLaPerdida ?? "raiz";
}

/**
 * **La tira que da el amortiguamiento de la ficha**, en fracción de la
 * semienvergadura: con dos tiras de media ala cada una, la recta da
 * `clP = −(η²/2)·CLα`, así que `η = √(2·|clP|/CLα)`. En la avioneta, 0,43.
 * Es la medida del derrape (`anguloDelDerrape`) y el brazo del ala en flecha
 * (`brazoDeLaPerdida`).
 */
export function tiraDelAmortiguamiento(aero: { readonly clP: number; readonly clAlpha: number }): number {
  return Math.sqrt((2 * Math.abs(aero.clP)) / aero.clAlpha);
}

/**
 * **Lo que el derrape le añade de ángulo a la semiala de barlovento**, rad
 * (con signo: positivo, la derecha). Es el efecto diedro visto por dentro: con
 * diedro, o con el ala alta, la semiala que recibe el aire de lado lo recibe
 * algo más desde abajo. Sale de `clBeta` de la ficha, para que en la recta las
 * dos tiras den el mismo alabeo por derrape que siempre:
 * `δ = −2·clBeta·β / (η·CLα)`.
 */
export function anguloDelDerrape(
  aero: { readonly clP: number; readonly clAlpha: number; readonly clBeta: number },
  beta: number,
): number {
  return (-2 * aero.clBeta * beta) / (tiraDelAmortiguamiento(aero) * aero.clAlpha);
}

/** Lo que se sabe de una semiala en un paso. */
export interface Semiala {
  /** Su ángulo de ataque, rad, medido donde empieza su pérdida. */
  alpha: number;
  /** Su coeficiente de sustentación, con los flaps y el suelo. */
  cl: number;
  /** Si ha pasado su pérdida en este paso. */
  enPerdida: boolean;
}

/**
 * **Las dos semialas en un paso**, lo que leen las gafas de física
 * (`lecturaDeLasSemialas` en `flight/gafas-de-fisica.ts`).
 *
 * Los dos ángulos y los dos `C_L` salen siempre, también lejos de la pérdida,
 * porque es lo que ve cada semiala; el alabeo y la guiñada son solo lo que
 * suma la pérdida por semiala sobre la cuenta de siempre, y valen cero
 * mientras no hay pérdida.
 */
export interface Semialas {
  izquierda: Semiala;
  derecha: Semiala;
  /** El ángulo de pérdida de la física en ese paso, rad: el de la ficha con sus flaps, más la red del peldaño. */
  anguloDePerdida: number;
  /** Y el de la ficha con esos flaps, sin la red: el que usan los colores de la cuña. */
  perdidaDeLaFicha: number;
  /** El brazo de la pérdida, en fracción de la semienvergadura. */
  brazo: number;
  /**
   * Si la pérdida por semiala suma algo en este paso: alguna semiala, o el
   * plano de simetría, ha pasado su pérdida. Mientras es `false` el paso es,
   * bit a bit, el de la cuenta de siempre.
   */
  cuenta: boolean;
  /** El par de alabeo que suma la pérdida por semiala, N·m, positivo ala derecha abajo. */
  alabeo: number;
  /** Y el de guiñada, N·m, positivo morro a la derecha. */
  guinada: number;
}

export function semialasEnReposo(): Semialas {
  return {
    izquierda: { alpha: 0, cl: 0, enPerdida: false },
    derecha: { alpha: 0, cl: 0, enPerdida: false },
    anguloDePerdida: 0,
    perdidaDeLaFicha: 0,
    brazo: 0,
    cuenta: false,
    alabeo: 0,
    guinada: 0,
  };
}

/**
 * **Lo que suma la pérdida por semiala**, en coeficientes; lo escribe
 * `semialasDelPaso` en un objeto que se reutiliza, que esto va varias veces
 * por fotograma.
 */
export interface RestoDeLasSemialas {
  /** Si hay algo que sumar: alguna semiala, o el plano de simetría, fuera de la recta. */
  activa: boolean;
  /** Lo que cambia el `C_L` del avión entero, sin flaps ni suelo. */
  sustentacion: number;
  /** Lo que cambia la resistencia de la pérdida del avión entero. */
  resistencia: number;
  /** El coeficiente de alabeo que suma, sobre `q·S·b`. */
  alabeo: number;
  /** Y el de guiñada, sobre `q·S·b`. */
  guinada: number;
}

export function restoEnReposo(): RestoDeLasSemialas {
  return { activa: false, sustentacion: 0, resistencia: 0, alabeo: 0, guinada: 0 };
}

/**
 * **Las dos semialas de este paso**: sus ángulos, y lo que su pérdida suma a
 * la cuenta de siempre.
 *
 * - El ángulo de cada una es el del plano de simetría más lo que le da el
 *   giro en su brazo, `p·y/V` (`brazo·p̂`, con el mismo `p̂` del amortiguamiento
 *   y su ráfaga de alabeo), más lo del derrape (`anguloDelDerrape`). La que
 *   baja, más; la de barlovento, más.
 * - Cada una con la curva de la ficha y la pérdida de este paso
 *   (`liftCoefficient`, `postStallDrag`).
 * - **Lo que se suma es solo lo que la recta no da**: `R = C_L(α) − (cl0 +
 *   CLα·α)` en cada semiala, que en la recta es exactamente cero. El alabeo,
 *   de la diferencia de las fuerzas normales por el brazo; la guiñada, de la
 *   de las axiales (la resistencia de la pérdida, y la sustentación perdida,
 *   que con el ala levantada tiraba un poco hacia delante).
 * - El avión entero sostiene la media de las dos, en lugar de lo de su ángulo
 *   único: `½(C_L izq + C_L der) − C_L(α)`. Con las dos iguales, cero.
 *
 * `sustentacionDelSuelo` es lo que el suelo le deja a la sustentación (el
 * factor de `efectoSuelo`), para que el resto vaya con el mismo suelo que la
 * cuenta de siempre.
 */
export function semialasDelPaso(
  out: RestoDeLasSemialas,
  vista: Semialas,
  aero: AircraftConfig["aero"],
  brazo: number,
  alpha: number,
  beta: number,
  pHat: number,
  stallAngle: number,
  conLosFlaps: number,
  sustentacionDelSuelo: number,
): void {
  const giro = brazo * pHat;
  const derrape = anguloDelDerrape(aero, beta);
  const alfaDer = alpha + giro + derrape;
  const alfaIzq = alpha - giro - derrape;
  const clDer = liftCoefficient(alfaDer, aero, stallAngle);
  const clIzq = liftCoefficient(alfaIzq, aero, stallAngle);

  vista.derecha.alpha = alfaDer;
  vista.izquierda.alpha = alfaIzq;
  vista.derecha.cl = (clDer + conLosFlaps) * sustentacionDelSuelo;
  vista.izquierda.cl = (clIzq + conLosFlaps) * sustentacionDelSuelo;
  vista.derecha.enPerdida = Math.abs(alfaDer) > stallAngle;
  vista.izquierda.enPerdida = Math.abs(alfaIzq) > stallAngle;
  vista.brazo = brazo;

  out.activa =
    vista.derecha.enPerdida || vista.izquierda.enPerdida || Math.abs(alpha) > stallAngle;
  vista.cuenta = out.activa;
  if (!out.activa) {
    out.sustentacion = 0;
    out.resistencia = 0;
    out.alabeo = 0;
    out.guinada = 0;
    return;
  }

  // Lo que cada semiala pierde (o gana, con el aire de cola) sobre la recta.
  const restoDer = (clDer - (aero.cl0 + aero.clAlpha * alfaDer)) * sustentacionDelSuelo;
  const restoIzq = (clIzq - (aero.cl0 + aero.clAlpha * alfaIzq)) * sustentacionDelSuelo;
  const cdDer = postStallDrag(alfaDer, stallAngle);
  const cdIzq = postStallDrag(alfaIzq, stallAngle);

  out.sustentacion = 0.5 * (clDer + clIzq) - liftCoefficient(alpha, aero, stallAngle);
  out.resistencia = 0.5 * (cdDer + cdIzq) - postStallDrag(alpha, stallAngle);

  // A ejes del avión: la normal sube el ala y la axial la tira hacia atrás.
  const cosA = Math.cos(alpha);
  const sinA = Math.sin(alpha);
  const normalDer = restoDer * cosA + cdDer * sinA;
  const normalIzq = restoIzq * cosA + cdIzq * sinA;
  const axialDer = cdDer * cosA - restoDer * sinA;
  const axialIzq = cdIzq * cosA - restoIzq * sinA;
  // Cada semiala es media ala a `brazo·b/2` del centro: sobre `q·S·b`, un cuarto del brazo.
  out.alabeo = (brazo / 4) * (normalIzq - normalDer);
  out.guinada = (brazo / 4) * (axialDer - axialIzq);
}
