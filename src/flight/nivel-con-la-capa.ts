/**
 * **Un vuelo visual no se planea dentro de una nube.**
 *
 * El plan elegía el nivel de un vuelo visual entre los legales por el rumbo
 * —ver `nivelesDelSentido` y `nivelQueAhorra`— sin mirar el cielo. En «El
 * Chaco a estima» el biplano salía a 7.500 ft, 2.286 m, y la capa de nubes
 * del día de Estigarribia va de unos 1.970 a 2.420 m: el plan lo metía dentro
 * de la nube, y la pantalla salía blanca justo cuando había que ver el río
 * (ADR 0037, enmiendas H327 y H328).
 *
 * ## La regla
 *
 * - **Trescientos metros de la nube, por arriba y por abajo.** Por debajo de
 *   3.050 m (10.000 ft), las condiciones de vuelo visual piden 5 km de
 *   visibilidad, 1.500 m de distancia horizontal a las nubes y **300 m (1.000
 *   ft) de distancia vertical** (OACI, Anexo 2, tabla 3-1; SERA.5001 y su
 *   tabla S5-1 en Europa; LAR 91 y su tabla A-1 en la región). Un plan no
 *   puede contar con los huecos de la capa para guardar la horizontal, así
 *   que lo que decide es la vertical: el nivel tiene que quedar trescientos
 *   metros por debajo de la base o trescientos por encima del techo.
 * - **Por encima, solo si la capa deja ver el suelo**: que no tape más de
 *   cuatro octavos. Lo escribe el reglamento argentino, el de la misma familia
 *   LAR que los de la región: el vuelo visual pide «referencia visual
 *   constante con la superficie terrestre», y eso «incluye la posibilidad de
 *   un vuelo VFR sobre las nubes […] siempre que los elementos citados no
 *   cubran más de cuatro octavos de la superficie terrestre desde la posición
 *   de la aeronave en vuelo y permita a ésta efectuar la navegación con
 *   referencia visual constante a la superficie terrestre y descender en
 *   cualquier momento en condiciones meteorológicas visuales» (RAAC parte
 *   91, 91.155 a) 1)). SERA no lo escribe así, pero la bajada del final pide
 *   lo mismo en todas partes: un vuelo visual no atraviesa una capa para
 *   llegar, y un plan no puede contar con encontrar el hueco de una capa
 *   rota. Así que se aplica igual en Canarias. Y en una misión a estima es
 *   justo lo que se necesita: el suelo, que es con lo que se navega.
 *
 * Los vuelos por instrumentos no cambian: atraviesan la capa, que para eso
 * van con un plan y con el control.
 *
 * La capa es **la que el juego dibuja para ese vuelo**: la de
 * `world/capa-de-nubes.ts`, con su base del parte y su grosor, y no otra
 * cuenta.
 */

import type { CapaDeNubes } from "../world/capa-de-nubes";

/** La distancia vertical a las nubes de un vuelo visual, m. Ver la cabecera. */
export const A_LA_NUBE = 300;

/**
 * **Hasta cuánto puede tapar una capa para ir por encima**: cuatro octavos,
 * la mitad del cielo. `SCT`, de tres a cuatro, deja ver el suelo; `BKN`, de
 * cinco a siete, ya no. Ver la cabecera.
 */
export const CUATRO_OCTAVOS = 0.5;

/** Dónde queda un nivel respecto de la capa. */
export type FrenteALaCapa =
  /** Sin capa, o a sus trescientos metros por debajo de la base. */
  | "libre"
  /** A menos de trescientos metros de la capa, o dentro. */
  | "en-la-nube"
  /** A trescientos metros por encima del techo, con la capa dejando ver el suelo. */
  | "encima"
  /** Por encima, pero con una capa que tapa más de cuatro octavos. */
  | "encima-sin-suelo";

/**
 * **Dónde queda un nivel de vuelo visual respecto de la capa del día**. `nivel`,
 * en altitud del mundo, m, como la base y el techo de la capa.
 */
export function frenteALaCapa(nivel: number, capa: CapaDeNubes | null | undefined): FrenteALaCapa {
  if (!capa) return "libre";
  // Un centímetro de holgura: los niveles llegan de pies y la capa de metros.
  if (nivel <= capa.base - A_LA_NUBE + 0.01) return "libre";
  if (nivel < capa.techo + A_LA_NUBE - 0.01) return "en-la-nube";
  return capa.tapadura > CUATRO_OCTAVOS ? "encima-sin-suelo" : "encima";
}

/** Si un vuelo visual puede planearse a ese nivel con esa capa. */
export function guardaLaNube(nivel: number, capa: CapaDeNubes | null | undefined): boolean {
  const donde = frenteALaCapa(nivel, capa);
  return donde === "libre" || donde === "encima";
}

// ── Por debajo de la capa, sin nivel ────────────────────────────────────

/**
 * **Hasta dónde sobre el suelo se va sin nivel de la tabla**, m. Un vuelo
 * visual nivelado solo tiene que ir a un nivel de crucero por su rumbo
 * «cuando se opere por encima de 900 m (3.000 ft) sobre el terreno o el agua»
 * (OACI, Anexo 2, 4.7; SERA.5005 g)). Por debajo, a la altitud que se pueda:
 * es como se vuela entre islas bajo el mar de nubes.
 */
export const SIN_NIVEL_HASTA = 900;

const PIE = 0.3048;

/**
 * **La altitud por debajo de la capa** cuando ningún nivel de la tabla guarda
 * la nube, m, o `null` si no cabe ninguna.
 *
 * La ventana: por arriba, la base menos sus trescientos metros, el suelo más
 * bajo del camino más `SIN_NIVEL_HASTA` —por encima de eso ya habría que ir a
 * un nivel— y el techo del avión; por abajo, `minima`, la altitud mínima del
 * vuelo visual sobre el terreno más alto del camino, la misma que el plan usa
 * para sus niveles: trescientos metros sobre lo más alto a seiscientos, la de
 * lo poblado de SERA.5005 f) y del Anexo 2, 4.6, puesta en todas partes. Se va
 * a lo más alto de la ventana, redondeado a cien pies hacia abajo, que es como
 * se escribe una altitud.
 *
 * Sin saber nada del suelo no hay ventana: sin el suelo más bajo no se sabe
 * hasta dónde se puede subir sin nivel.
 */
export function altitudBajoLaCapa(
  capa: CapaDeNubes | null | undefined,
  minima: number | null,
  sueloMasBajo: number | null | undefined,
  techo: number,
): number | null {
  if (!capa || sueloMasBajo === null || sueloMasBajo === undefined) return null;
  const arriba = Math.min(capa.base - A_LA_NUBE, sueloMasBajo + SIN_NIVEL_HASTA, techo);
  const pies = Math.floor(arriba / PIE / 100 + 1e-6) * 100;
  const metros = pies * PIE;
  if (pies <= 0 || (minima !== null && metros < minima - 0.01)) return null;
  return metros;
}
