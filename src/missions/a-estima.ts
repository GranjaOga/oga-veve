/**
 * **Una misión a estima**: el rumbo y el reloj de «Rumbo y reloj» puestos en
 * un vuelo de verdad, de un campo a otro (ADR 0037, enmienda H317).
 *
 * El ejercicio de la estima (`flight/estima.ts`) se cierra en el aire cuando
 * el reloj llega a cero, encima de un pueblo. Una misión no se cierra así: se
 * cierra aterrizando. Lo que dura la estima aquí es **hasta que aparece la
 * primera referencia de verdad**, la que dice dónde se está sin que lo diga
 * una pantalla. En «El Chaco a estima» es el río Paraguay: trescientos
 * veinticinco kilómetros de llano sin nada que se reconozca, y de pronto el
 * río. O el río Negro, si el avión se fue al norte de la recta: la primera
 * línea que se ve es la que cierra la estima (`AEstima.otras`).
 *
 * Los pasos:
 *
 * 1. **En tierra**, el plan ya está en el cronómetro —el rumbo corregido por
 *    el viento y el tiempo, con la misma cuenta que el ejercicio,
 *    `colocacionDeLaEstima`—, el disco lleno y quieto, y el plano sin el
 *    avión: la carta en las rodillas.
 * 2. **Al despegar** el reloj empieza a correr, encima del campo, que es el
 *    único punto que se sabe dónde está. Es lo que hace un piloto: poner el
 *    reloj en marcha al pasar por encima de algo conocido.
 * 3. **Al ver la referencia** —a `alVerla` metros de la orilla—, se dice
 *    dónde quedó el destino mirado desde el morro, con el dibujo de la
 *    estima, y lo apartado de la recta, que es lo que empujó el viento sin
 *    corregir. Desde ahí el plano vuelve a saber dónde está el avión: ya se
 *    sabe sin él.
 * 4. Y si la referencia no sale —se voló para otro lado—, el GPS vuelve
 *    cuando el reloj lleva `DE_GRACIA` en cero: perderse no se castiga
 *    dejando a nadie sin carta para siempre.
 *
 * Sin three.js, sin audio y sin DOM: lo prueba `a-estima.test.ts`.
 */

import { dondeQuedo, type ColocacionDeLaEstima, type DondeQuedo } from "../flight/estima";
import type { AEstima, DichoDeLaMision, ReferenciaDeLaEstima } from "./types";

/**
 * **Lo que se espera con el reloj en cero antes de devolver el GPS**, s: diez
 * minutos. Con el rumbo del plan, la referencia sale antes de que el reloj
 * llegue a cero o muy poco después; si a los diez minutos no ha salido, se
 * voló a otra parte, y lo que enseña ya no es la estima sino que perderse
 * tiene salida.
 */
export const DE_GRACIA = 10 * 60;

export type FaseDeLaEstimaDeLaMision = "enTierra" | "volando" | "vista" | "sinVer";

export type SucesoDeLaEstimaDeLaMision =
  /** El reloj se pone en marcha: se acaba de despegar, encima del campo. */
  | { readonly que: "arranca" }
  /** El reloj llega a cero. Sin voz: el disco vacío y el aro en ocre lo dicen. */
  | { readonly que: "cero" }
  /**
   * Se ve una referencia: cuál —0 la del plan, y desde 1 las `otras`—, lo que
   * se dice de ella, dónde quedó el destino, a cuánto y lo apartado de la recta.
   */
  | ({ readonly que: "referencia"; readonly dice: DichoDeLaMision } & LoVisto)
  /** El reloj lleva `DE_GRACIA` en cero y la referencia no salió: vuelve el GPS. */
  | { readonly que: "sinVerla" };

/** Lo que se vio al llegar a una referencia. */
export interface LoVisto {
  /** Cuál: 0 la del plan, y desde 1 las `otras`, en su orden. */
  readonly cual: number;
  readonly donde: DondeQuedo;
  readonly distancia: number;
  readonly lateral: number;
}

/** Lo que mira del vuelo en cada paso. */
export interface LecturaDeLaEstimaDeLaMision {
  readonly x: number;
  readonly z: number;
  /** Grados verdaderos, del morro. */
  readonly rumbo: number;
  /** Si el avión está en el aire. */
  readonly enElAire: boolean;
}

/** La distancia de un punto a una línea quebrada, m. */
export function distanciaALaLinea(
  p: { readonly x: number; readonly z: number },
  linea: readonly { readonly x: number; readonly z: number }[],
): number {
  let mejor = Infinity;
  for (let i = 0; i + 1 < linea.length; i++) {
    const a = linea[i]!;
    const b = linea[i + 1]!;
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const largo2 = abx * abx + abz * abz;
    const t = largo2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.z - a.z) * abz) / largo2)) : 0;
    mejor = Math.min(mejor, Math.hypot(p.x - (a.x + t * abx), p.z - (a.z + t * abz)));
  }
  if (linea.length === 1) mejor = Math.hypot(p.x - linea[0]!.x, p.z - linea[0]!.z);
  return mejor;
}

export class EstimaDeLaMision {
  private faseActual: FaseDeLaEstimaDeLaMision = "enTierra";
  private corrido = 0;
  private dijoCero = false;
  private vista: LoVisto | null = null;

  constructor(
    /** El plan: encima del campo de salida, el rumbo y el tiempo al destino. */
    readonly plan: ColocacionDeLaEstima,
    readonly aEstima: AEstima,
  ) {}

  get fase(): FaseDeLaEstimaDeLaMision {
    return this.faseActual;
  }

  /** Lo que lleva corriendo el reloj, s. */
  get transcurrido(): number {
    return this.corrido;
  }

  /** Lo que queda en el cronómetro, s: nunca menos de cero. */
  get queda(): number {
    return Math.max(0, this.plan.tiempo - this.corrido);
  }

  /**
   * **Sin GPS a la vista**: en tierra y volando, hasta ver la referencia. El
   * plano sin el avión, la tarjeta de casa sin aguja ni distancia y sin la
   * señal del objetivo.
   */
  get sinGps(): boolean {
    return this.faseActual === "enTierra" || this.faseActual === "volando";
  }

  /** Lo que se vio al llegar a la referencia, para el banco y las pruebas. */
  get alVerla(): LoVisto | null {
    return this.vista;
  }

  /**
   * **Un paso**. `cumplida` es si la misión ya se cumplió: entonces todo
   * vuelve, haya salido la referencia o no, que el avión ya está en tierra
   * donde tenía que estar.
   */
  paso(l: LecturaDeLaEstimaDeLaMision, dt: number, cumplida = false): SucesoDeLaEstimaDeLaMision[] {
    const sucesos: SucesoDeLaEstimaDeLaMision[] = [];
    if (cumplida) {
      if (this.sinGps) this.faseActual = "sinVer";
      return sucesos;
    }
    if (this.faseActual === "enTierra") {
      if (!l.enElAire) return sucesos;
      this.faseActual = "volando";
      sucesos.push({ que: "arranca" });
    }
    if (this.faseActual !== "volando") return sucesos;
    this.corrido += Math.max(0, dt);
    if (!this.dijoCero && this.corrido >= this.plan.tiempo) {
      this.dijoCero = true;
      sucesos.push({ que: "cero" });
    }
    // La del plan primero: si dos salen en el mismo paso, se cuenta la que se esperaba.
    const todas: readonly ReferenciaDeLaEstima[] = [this.aEstima, ...(this.aEstima.otras ?? [])];
    const cual = todas.findIndex((r) => distanciaALaLinea(l, r.referencia) <= r.alVerla);
    if (cual >= 0) {
      const r = dondeQuedo(this.plan, l);
      this.vista = { cual, donde: r.donde, distancia: r.distancia, lateral: r.lateral };
      this.faseActual = "vista";
      sucesos.push({ que: "referencia", dice: todas[cual]!.dice, ...this.vista });
      return sucesos;
    }
    if (this.corrido >= this.plan.tiempo + DE_GRACIA) {
      this.faseActual = "sinVer";
      sucesos.push({ que: "sinVerla" });
    }
    return sucesos;
  }
}
