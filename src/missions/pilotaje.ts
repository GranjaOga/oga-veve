/**
 * **Navegar mirando afuera** (#29, «La yerba al mercado»; ADR 0037, enmienda
 * H323).
 *
 * Entre dos campos de interior a veinticinco kilómetros no se vuela con la
 * radio ni con el GPS: se vuela mirando, con lo que se reconoce desde la
 * cabina. Es lo que el *Pilot's Handbook of Aeronautical Knowledge* llama
 * *pilotage*, navegar con referencias del terreno (FAA-H-8083-25C, cap. 16).
 * De Coronel Oviedo a Villarrica la referencia es la sierra del Ybytyruzú, y
 * lo que se lee de ella es **dónde la tiene uno respecto del morro**, como se
 * dice en una cabina: «a las diez», «a las nueve».
 *
 * Esto no mira si se va por una recta ni por un pasillo: mira **qué se ve**.
 * Con la marcación de la sierra desde el morro —el punto de su cresta más
 * cercano— y la del campo de destino, reconoce tres cuadros:
 *
 * - **adelante a la izquierda**: el destino delante y la sierra entre las diez
 *   y las once, lejos. Es como se ve el camino bueno al salir: se dice para
 *   que se sepa qué es esa sierra y dónde llevarla;
 * - **a la izquierda**: la sierra a las nueve, más cerca, y el destino todavía
 *   por delante. Es lo que se ve al llegar;
 * - **delante**: la sierra justo por delante, cerca, y el destino a la
 *   derecha. Es irse hacia la sierra, y se cuenta cómo se vuelve: girando
 *   hasta llevarla otra vez adelante a la izquierda.
 *
 * Cada cuadro tiene que durar `DURA` segundos **con el morro quieto** —un
 * viraje que barre la sierra por delante no es irse hacia ella— y se dice una
 * vez por vuelo: lo que se explica no se vuelve a explicar. Nada castiga, y la misión se cumple
 * aterrizando por cualquier camino.
 *
 * Sin three.js, sin audio y sin DOM: lo prueba
 * `content/la-yerba-al-mercado.test.ts`.
 */

export type CuadroDeLaSierra = "adelante" | "izquierda" | "delante";

export interface SucesoDelPilotaje {
  readonly que: CuadroDeLaSierra;
  /** A cuánto queda la sierra: el punto de su cresta más cercano, m. */
  readonly distancia: number;
  /** Su marcación desde el morro, grados: negativa a la izquierda. */
  readonly marcacion: number;
  /** La del destino, grados: negativa a la izquierda. */
  readonly destino: number;
}

/** Lo que mira del vuelo en cada paso. */
export interface LecturaDelPilotaje {
  readonly x: number;
  readonly z: number;
  /** El rumbo del morro, rad, del norte hacia el este. */
  readonly rumbo: number;
  readonly enElAire: boolean;
}

type Punto = { readonly x: number; readonly z: number };

/** **Lo que dura un cuadro para darlo por visto**, s, con el morro quieto. */
export const DURA = 3;

/**
 * **Girando**, grados por segundo: más que esto no es llevar la sierra en un
 * sitio, es estar virando. Un viraje normal gira tres por segundo y barre los
 * treinta grados de «justo delante» en diez segundos, que es más que `DURA`:
 * lo que separa irse hacia la sierra de pasarla por delante es que el morro
 * se quede quieto. Un grado por segundo es la tercera parte de un viraje
 * normal, más de lo que mueve el morro quien vuela derecho.
 */
export const GIRANDO = 1;

/**
 * **Hasta dónde se reconoce la sierra**, m. Desde Coronel Oviedo la cresta
 * más cercana queda a 29 km, y a mil quinientos pies asoma algo menos de un
 * grado sobre el horizonte; más lejos, con la calima del verano, ya no se
 * distingue de una loma. Medido en el relieve del juego.
 */
export const SE_VE_A = 30000;

/** **Lo cerca que hace falta estar para irse hacia ella**, m: no a treinta kilómetros. */
export const CERCA = 12000;

/** **Y lo cerca del destino que ya no se enseña el camino**, m: a cinco kilómetros se busca la pista. */
export const LLEGANDO = 5000;

/** El rumbo de un punto a otro, rad, del norte hacia el este. */
function rumboDe(desde: Punto, hasta: Punto): number {
  return Math.atan2(hasta.x - desde.x, -(hasta.z - desde.z));
}

/** Una marcación desde el morro, grados, de −180 a 180: negativa a la izquierda. */
export function marcacionDesde(rumbo: number, desde: Punto, hasta: Punto): number {
  const g = ((rumboDe(desde, hasta) - rumbo) * 180) / Math.PI;
  return ((((g + 180) % 360) + 360) % 360) - 180;
}

/** El punto de una línea quebrada más cercano a `p`. */
export function puntoMasCercano(linea: readonly Punto[], p: Punto): Punto {
  let mejor: Punto = linea[0] ?? p;
  let d2 = Number.POSITIVE_INFINITY;
  for (let i = 0; i + 1 < linea.length; i++) {
    const a = linea[i]!;
    const b = linea[i + 1]!;
    const ux = b.x - a.x;
    const uz = b.z - a.z;
    const l2 = ux * ux + uz * uz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * ux + (p.z - a.z) * uz) / l2)) : 0;
    const q = { x: a.x + t * ux, z: a.z + t * uz };
    const e = (q.x - p.x) ** 2 + (q.z - p.z) ** 2;
    if (e < d2) {
      d2 = e;
      mejor = q;
    }
  }
  return mejor;
}

/** Qué cuadro se ve desde aquí, si alguno. */
export function cuadroDe(
  l: LecturaDelPilotaje,
  sierra: readonly Punto[],
  destino: Punto,
): Omit<SucesoDelPilotaje, "que"> & { readonly que: CuadroDeLaSierra | null } {
  const aqui = { x: l.x, z: l.z };
  const cresta = puntoMasCercano(sierra, aqui);
  const distancia = Math.hypot(cresta.x - aqui.x, cresta.z - aqui.z);
  const marcacion = marcacionDesde(l.rumbo, aqui, cresta);
  const alDestino = marcacionDesde(l.rumbo, aqui, destino);
  const lejosDelDestino = Math.hypot(destino.x - aqui.x, destino.z - aqui.z);
  const base = { distancia, marcacion, destino: alDestino };
  if (!l.enElAire || distancia > SE_VE_A || lejosDelDestino < LLEGANDO) return { ...base, que: null };
  // Las once y las diez: entre veinte y sesenta y cinco grados a la izquierda, con el destino por delante.
  if (marcacion <= -20 && marcacion >= -65 && Math.abs(alDestino) <= 40) return { ...base, que: "adelante" };
  // Las nueve, con media hora de reloj a cada lado, y el destino todavía por delante.
  if (marcacion < -65 && marcacion >= -115 && Math.abs(alDestino) <= 60) return { ...base, que: "izquierda" };
  // Justo delante, cerca, y el destino a la derecha: se fue hacia la sierra.
  if (Math.abs(marcacion) <= 15 && distancia <= CERCA && alDestino >= 40) return { ...base, que: "delante" };
  return { ...base, que: null };
}

export class PilotajeDeLaSierra {
  private viendo: CuadroDeLaSierra | null = null;
  private durante = 0;
  private rumboAntes: number | null = null;
  private readonly dichos = new Set<CuadroDeLaSierra>();
  /** Los cuadros dichos, en orden. Para el banco. */
  readonly vistos: SucesoDelPilotaje[] = [];

  constructor(
    /** La cresta de la sierra, de punta a punta, en el mundo de salida. */
    readonly sierra: readonly Punto[],
    /** El campo de destino. */
    readonly destino: Punto,
  ) {}

  /**
   * **Un paso**. `cumplida` es si la misión ya se cumplió: entonces no se
   * dice nada más.
   */
  paso(l: LecturaDelPilotaje, dt: number, cumplida = false): SucesoDelPilotaje[] {
    if (cumplida) return [];
    const c = cuadroDe(l, this.sierra, this.destino);
    const giro =
      this.rumboAntes === null || dt <= 0
        ? 0
        : Math.abs(((((l.rumbo - this.rumboAntes) * 180) / Math.PI + 540) % 360) - 180) / dt;
    this.rumboAntes = l.rumbo;
    if (c.que !== this.viendo || giro > GIRANDO) {
      this.viendo = c.que;
      this.durante = 0;
    }
    if (!c.que) return [];
    this.durante += dt;
    if (this.durante < DURA || this.dichos.has(c.que)) return [];
    this.dichos.add(c.que);
    const suceso: SucesoDelPilotaje = { que: c.que, distancia: c.distancia, marcacion: c.marcacion, destino: c.destino };
    this.vistos.push(suceso);
    return [suceso];
  }
}
