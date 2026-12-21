/**
 * **Cruzar la cumbre**: de un campo a otro con una isla alta en medio y el
 * alisio soplando, por uno de tres caminos (ADR 0037, enmienda H320).
 *
 * Lo que distingue los caminos **no es una regla, es el aire**. El juego ya
 * tiene la onda de montaña, la inversión del alisio y el salto de la capa de
 * abajo (ADR 0011, H253 a H262): por encima del techo de la inversión el aire
 * sube y baja liso, que es la onda; sobre el mar, lejos de la isla, no hay
 * salto que valga; y pegado a la ladera de abajo del viento, por debajo de la
 * inversión, la capa que cruza los pasos en crítico vuelve con un salto que
 * sacude. Esto solo mira **qué hizo el avión y qué le hizo el aire**, y lo
 * dice:
 *
 * - **La raya**: una línea que cruza la isla de mar a mar entre los dos
 *   campos. Ir de uno a otro es cruzarla. Al cruzarla se mira por dónde: sobre
 *   el mar es **por el lado**; con margen sobre el suelo y sobre el techo de
 *   la inversión es **por arriba**; y si no, **bajo**. Los dos primeros se
 *   felicitan; el tercero no se dice, porque lo que lo cuenta es el aire.
 * - **El meneo**: lo que sacuden el salto y el rotor en el avión, el σ_w que
 *   le da el modelo y no otro número. Cuando pasa de lo ligero un par de
 *   segundos, la instructora cuenta qué es y qué se hace. Una vez por vuelo:
 *   lo que se explica no se vuelve a explicar.
 * - **Salir**: después del meneo, si el avión hace lo que se hace —subir por
 *   encima de la inversión o apartarse sobre el mar— y el aire se calma, se
 *   felicita. Volverse o rodear también es ganar. Si el meneo se acaba solo,
 *   porque la ladera cambió, no se felicita nada: no se hizo nada.
 *
 * Nada castiga: la misión se cumple aterrizando en el destino por cualquier
 * camino. Sin three.js, sin audio y sin DOM: lo prueba
 * `content/cruzar-la-cumbre.test.ts`.
 */

import { nivelDe } from "../flight/turbulencia";

/** Por dónde se cruzó la raya. */
export type CaminoDelCruce = "arriba" | "lado" | "bajo";

export type SucesoDeLaCumbre =
  /** Se cruzó la raya: por dónde, a qué altura y sobre qué suelo, m sobre el agua. */
  | { readonly que: "cruce"; readonly camino: CaminoDelCruce; readonly y: number; readonly suelo: number }
  /** El salto o el rotor sacuden: σ_w en m/s. */
  | { readonly que: "meneo"; readonly sacude: number }
  /** Tras el meneo, se subió o se apartó y el aire se calmó. */
  | { readonly que: "salio" };

/** Lo que mira del vuelo en cada paso. */
export interface LecturaDelCruce {
  readonly x: number;
  readonly z: number;
  /** La altura del avión, m sobre el agua. */
  readonly y: number;
  /** La del suelo debajo, m sobre el agua: cero o casi, el mar. */
  readonly suelo: number;
  readonly enElAire: boolean;
  /** Lo que sacuden aquí el salto de la capa de abajo y el rotor, σ_w en m/s: el más fuerte. */
  readonly sacude: number;
  /** El techo de la inversión del día, m sobre el agua, o nada si no hay. */
  readonly techoDeLaInversion: number | null;
}

/**
 * **El margen**, m: mil pies sobre lo más alto de lo que hay debajo, el suelo
 * o el techo de la inversión. Por debajo de ese techo está la capa del alisio
 * y su salto (H262: entero hasta la base, a cero en el techo); por encima,
 * solo la onda. Los mil pies son el margen sobre el relieve que el SERA pide
 * a un vuelo visual sobre zona poblada (SERA.5005 f) y el que se lleva sobre
 * una cresta para no ir rozándola; no se ha leído una cifra propia del vuelo
 * en montaña que sirva para todos los aviones.
 */
export const MARGEN = 300;

/** **Sobre el mar**: el suelo debajo, a menos de esto sobre el agua, m. */
export const MAR = 5;

/**
 * **Cuánto tiene que durar el meneo para contarlo**, s: dos segundos por
 * encima de lo ligero. Una racha suelta no es el salto.
 */
export const DURA_EL_MENEO = 2;

/** **Y la calma para dar por salido**, s: cinco segundos sin meneo, ya arriba o sobre el mar. */
export const DURA_LA_CALMA = 5;

/**
 * **Lo que ya no es volar, sino aparecer en otro sitio**, m: entre dos pasos,
 * más que esto. Ni a ×16 se anda tanto en un fotograma; es saltar a la final
 * o volver al puesto, y saltar no es cruzar por ningún camino.
 */
export const SALTO = 2000;

/** De qué lado de la raya está un punto: el signo del producto vectorial. */
function lado(p: { readonly x: number; readonly z: number }, a: { readonly x: number; readonly z: number }, b: { readonly x: number; readonly z: number }): number {
  return Math.sign((b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x));
}

/** Si el paso de `p` a `q` corta la raya `a`–`b` dentro de ella. */
export function cortaLaRaya(
  p: { readonly x: number; readonly z: number },
  q: { readonly x: number; readonly z: number },
  a: { readonly x: number; readonly z: number },
  b: { readonly x: number; readonly z: number },
): boolean {
  const lp = lado(p, a, b);
  const lq = lado(q, a, b);
  if (lp === 0 || lq === 0 || lp === lq) return false;
  // Y la raya corta el paso: los extremos de la raya, a lados distintos del paso.
  return lado(a, p, q) !== lado(b, p, q);
}

/** Por dónde va quien cruza aquí, con lo que hay debajo y el techo de la inversión. */
export function caminoDe(l: Pick<LecturaDelCruce, "y" | "suelo" | "techoDeLaInversion">): CaminoDelCruce {
  if (l.suelo <= MAR) return "lado";
  if (l.y >= Math.max(l.suelo, l.techoDeLaInversion ?? 0) + MARGEN) return "arriba";
  return "bajo";
}

export class CruceDeLaCumbre {
  private antes: { x: number; z: number } | null = null;
  private dijoMeneo = false;
  private dijoSalida = false;
  private conMeneo = 0;
  private enCalma = 0;
  private ultimoCamino: CaminoDelCruce | null = null;
  /** Los caminos de cada vez que se cruzó la raya hacia el destino, en orden. Para el banco. */
  readonly caminos: CaminoDelCruce[] = [];
  /** Lo más que sacudió, σ_w en m/s. Para el banco. */
  masFuerte = 0;

  constructor(
    /** La raya, de mar a mar, entre los dos campos. */
    readonly raya: readonly [{ readonly x: number; readonly z: number }, { readonly x: number; readonly z: number }],
    /** Un punto del lado del destino: el campo. Cruzar hacia allí es lo que cuenta. */
    readonly destino: { readonly x: number; readonly z: number },
  ) {}

  /** Si ya se cruzó la raya hacia el destino alguna vez. */
  get cruzada(): boolean {
    return this.caminos.length > 0;
  }

  get explicoElMeneo(): boolean {
    return this.dijoMeneo;
  }

  /**
   * **Un paso**. `cumplida` es si la misión ya se cumplió: entonces no se
   * dice nada más.
   */
  paso(l: LecturaDelCruce, dt: number, cumplida = false): SucesoDeLaCumbre[] {
    const sucesos: SucesoDeLaCumbre[] = [];
    if (cumplida) return sucesos;
    const [a, b] = this.raya;
    const aqui = { x: l.x, z: l.z };
    const salto = this.antes !== null && Math.hypot(aqui.x - this.antes.x, aqui.z - this.antes.z) > SALTO;
    if (this.antes && !salto && l.enElAire && cortaLaRaya(this.antes, aqui, a, b)) {
      // Solo hacia el destino: volverse hacia casa no es cruzar.
      if (lado(aqui, a, b) === lado(this.destino, a, b)) {
        const camino = caminoDe(l);
        this.caminos.push(camino);
        // Un suceso, una voz: el mismo camino otra vez no se vuelve a decir.
        if (camino !== this.ultimoCamino) sucesos.push({ que: "cruce", camino, y: l.y, suelo: l.suelo });
        this.ultimoCamino = camino;
      }
    }
    this.antes = aqui;
    if (!l.enElAire) {
      this.conMeneo = 0;
      this.enCalma = 0;
      return sucesos;
    }
    const sacude = Math.max(0, l.sacude);
    this.masFuerte = Math.max(this.masFuerte, sacude);
    const meneo = nivelDe(sacude) !== "nada";
    this.conMeneo = meneo ? this.conMeneo + dt : 0;
    if (!this.dijoMeneo && this.conMeneo >= DURA_EL_MENEO) {
      this.dijoMeneo = true;
      sucesos.push({ que: "meneo", sacude });
    }
    if (this.dijoMeneo && !this.dijoSalida) {
      // Lo que se hace: arriba de la inversión, o sobre el mar. Y el aire, en calma.
      const fuera = caminoDe(l) !== "bajo";
      this.enCalma = fuera && !meneo ? this.enCalma + dt : 0;
      if (this.enCalma >= DURA_LA_CALMA) {
        this.dijoSalida = true;
        sucesos.push({ que: "salio" });
      }
    }
    return sucesos;
  }
}
