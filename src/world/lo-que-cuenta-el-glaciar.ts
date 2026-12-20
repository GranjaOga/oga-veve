/**
 * **Lo que cuenta la instructora del glaciar** (#14): qué es ese río blanco
 * entre las montañas, y qué son las lomas de piedra que lo acompañan.
 *
 * Son dos cosas, y van por orden. Primero **el glaciar**: la nieve de todo el
 * año arriba y el hielo viejo y gris abajo, que es lo que separa la línea de
 * equilibrio. Y después **las morrenas laterales**, que solo se entienden
 * sabiendo ya qué es el glaciar: las dejó cuando era más grande, y dicen
 * hasta dónde llegaba. Cada una, una vez por vuelo, y la segunda nunca antes
 * que la primera.
 *
 * Cómo se ve y cuándo se dice es lo mismo que la raya de la umbría y la
 * solana (`world/umbria-y-solana.ts`): fuera de las fases de trabajo, con
 * hueco, desde la cabina o la cámara que sigue al avión, y con lo que se
 * cuenta a la vista entero —contra el relieve, la capa del parte y la bruma
 * que se pinta—. Por eso se usa su mismo reloj (`LaRayaDelAlisio`) y su misma
 * cuenta de veces. Lo que cambia es **qué tiene que verse**:
 *
 * - Del glaciar, un punto de la neviza de la cuenca y otro del hielo desnudo
 *   de abajo, porque la frase habla de los dos; y **delante**, que la frase
 *   empieza por «mirá adelante». Debajo del avión no vale: no está adelante.
 * - De las morrenas, la cresta de las dos laterales y el hielo entre ellas, y
 *   mirándolas desde arriba: de canto, una loma de piedra no se distingue de
 *   la ladera.
 *
 * Los puntos no se escriben a mano: salen de las piezas de la misma cuenta
 * que da la cota (`piezasDelGlaciar`), así que si el glaciar cambia, cambian
 * con él.
 */

import { DESDE_ARRIBA, type MomentoDeMirar } from "../flight/lo-que-se-ve";
import type { CapaDeNubes } from "./capa-de-nubes";
import { piezasDelGlaciar, piezasVacias, type Preparado } from "./glaciar-inventado";
import { laCapaTapa, seVe } from "./hitos";
import {
  DEBAJO,
  DELANTE,
  MIRAR_LA_RAYA_CADA,
  SE_EXPLICA_HASTA_LA_VEZ,
  type OjoQueMira,
  type PuntoDeLaCara,
} from "./lado-verde-y-seco";

/** Lo que se cuenta: el glaciar, o sus morrenas. */
export type QueDelGlaciar = "glaciar" | "morrenas";

/** Una de las dos cosas que se cuentan, con lo que tiene que verse para contarla. */
export interface LoQueSeCuentaDelGlaciar {
  readonly que: QueDelGlaciar;
  /** Hacia dónde apunta la tarjeta y se gira la cabeza: el centro de lo que se cuenta. */
  readonly centro: PuntoDeLaCara;
  /** Lo que tiene que verse entero para contarlo. */
  readonly puntos: readonly PuntoDeLaCara[];
}

/**
 * **Hasta dónde se cuenta el glaciar**, m: diez kilómetros. La lengua tiene
 * uno de ancho y tres y pico de largo; a diez, valle arriba desde la boca del
 * fiordo, se ve de seis grados de ancho y con la cuenca blanca y el hielo
 * gris separados, que es lo que dice la frase. Más lejos, hablaría de algo
 * que no se distingue.
 */
export const ALCANCE_DEL_GLACIAR = 10_000;

/**
 * **Y las morrenas, a cuatro**: son crestas de piedra de cien metros de ancho,
 * del gris de la roca de al lado, y más lejos no se separan de la ladera.
 */
export const ALCANCE_DE_LAS_MORRENAS = 4_000;

/**
 * **Desde cuántos grados por encima** se miran las morrenas: una loma de
 * piedra al borde del hielo se lee mirándola desde arriba, con el hielo al
 * lado. Rasante, es una ladera más.
 */
export const MORRENAS_DESDE_ARRIBA = 8;

/** Cuánto por encima del suelo se apunta en cada punto, m: como en `lado-verde-y-seco.ts`. */
const SOBRE_EL_SUELO = 30;

/**
 * **Los puntos de lo que se cuenta**, sacados de las piezas.
 *
 * Se busca en una rejilla de cuarenta metros por el valle, una vez por
 * escenario: el punto de la neviza en el eje, a setecientos metros de la
 * cabecera y por encima de la línea de equilibrio; el del hielo desnudo, en el
 * eje y a medio kilómetro del frente; y la cresta de cada morrena lateral a
 * tres kilómetros de la cabecera, con el hielo de en medio.
 */
export function loQueSeCuentaDelGlaciar(p: Preparado): LoQueSeCuentaDelGlaciar[] {
  const g = p.glaciar;
  const piezas = piezasVacias();
  const frente = g.lengua.frente;
  const S_NIEVE = 700;
  const S_HIELO = frente - 500;
  const S_MORRENAS = 3000;
  type Mejor = { punto: PuntoDeLaCara; nota: number } | null;
  let nieve: Mejor = null;
  let hielo: Mejor = null;
  let entreMorrenas: Mejor = null;
  let norte: Mejor = null;
  let sur: Mejor = null;
  const mejor = (antes: Mejor, punto: PuntoDeLaCara, nota: number): Mejor =>
    !antes || nota < antes.nota ? { punto, nota } : antes;
  // Por dónde pasa el valle: del primer punto del eje al último, con un
  // margen de kilómetro y medio a cada lado, y solo hasta pasado el frente:
  // el sandur y el fiordo no tienen nada que contar aquí, y la búsqueda se
  // hace al cargar.
  const hasta = g.eje.filter((_, i) => i === 0 || p.acumulado[i - 1]! <= frente + 500);
  const xs = hasta.map(([x]) => x);
  const zs = hasta.map(([, z]) => z);
  for (let x = Math.min(...xs) - 1500; x <= Math.max(...xs) + 500; x += 40)
    for (let z = Math.min(...zs) - 1500; z <= Math.max(...zs) + 1500; z += 40) {
      piezasDelGlaciar(p, x, z, piezas);
      const { eje: s, lado, altura } = piezas;
      const punto = { x, z, ele: altura };
      if (piezas.hielo === 1 && Math.abs(lado) < 120) {
        if (altura > g.lineaDeEquilibrio + 150) nieve = mejor(nieve, punto, Math.abs(s - S_NIEVE) + Math.abs(lado));
        if (altura < g.lineaDeEquilibrio - 300) hielo = mejor(hielo, punto, Math.abs(s - S_HIELO) + Math.abs(lado));
        entreMorrenas = mejor(entreMorrenas, punto, Math.abs(s - S_MORRENAS) + Math.abs(lado));
      }
      // La cresta de la morrena: lo más alto de la morrena cerca de esos
      // metros de eje, a cada lado.
      if (piezas.morrena > 0.8 && Math.abs(s - S_MORRENAS) < 60) {
        if (lado < 0) norte = mejor(norte, punto, -altura);
        else sur = mejor(sur, punto, -altura);
      }
    }
  const salida: LoQueSeCuentaDelGlaciar[] = [];
  if (nieve && hielo) {
    // El centro, entre los dos: es hacia donde se mira la lengua entera.
    const centro = {
      x: (nieve.punto.x + hielo.punto.x) / 2,
      z: (nieve.punto.z + hielo.punto.z) / 2,
      ele: (nieve.punto.ele + hielo.punto.ele) / 2,
    };
    salida.push({ que: "glaciar", centro, puntos: [nieve.punto, hielo.punto] });
  }
  if (norte && sur && entreMorrenas)
    salida.push({ que: "morrenas", centro: entreMorrenas.punto, puntos: [norte.punto, entreMorrenas.punto, sur.punto] });
  return salida;
}

/** Lo visto: qué, a cuánto y de qué lado del morro. */
export interface GlaciarALaVista {
  readonly cosa: LoQueSeCuentaDelGlaciar;
  /** En planta, m. */
  readonly distancia: number;
  /** Ángulo del centro respecto al morro, de 0 a 180 grados. */
  readonly desdeElMorro: number;
  /** De qué lado del morro cae: hacia dónde se gira la cabeza. */
  readonly lado: "izquierda" | "derecha";
}

/**
 * **Si desde aquí se ve lo que se cuenta**, con las reglas de arriba. `suelo`
 * contesta la cota del terreno, como en `seVe`; `capa`, la del parte; y
 * `ademas`, lo que además tiene que cumplir cada punto —el juego mira la nube
 * y la bruma que se pintan—.
 */
export function seVeDelGlaciar(
  cosa: LoQueSeCuentaDelGlaciar,
  ojo: OjoQueMira,
  suelo: ((x: number, z: number) => number | null) | null,
  capa: CapaDeNubes | null,
  ademas?: (p: { readonly x: number; readonly y: number; readonly z: number }) => boolean,
): GlaciarALaVista | null {
  const dx = cosa.centro.x - ojo.x;
  const dz = cosa.centro.z - ojo.z;
  const d = Math.hypot(dx, dz);
  const rel = anguloRelativo(ojo.rumbo, rumboHacia(dx, dz));
  const bajoElHorizonte = (Math.atan2(ojo.y - cosa.centro.ele, d) * 180) / Math.PI;
  if (cosa.que === "glaciar") {
    if (d > ALCANCE_DEL_GLACIAR) return null;
    // «Mirá adelante»: delante del morro, y no debajo.
    if (Math.abs(rel) > DELANTE) return null;
  } else {
    if (d > ALCANCE_DE_LAS_MORRENAS) return null;
    if (bajoElHorizonte < MORRENAS_DESDE_ARRIBA) return null;
    if (Math.abs(rel) > DELANTE && bajoElHorizonte < DEBAJO) return null;
  }
  const aLaVista = cosa.puntos.every((p) => {
    const alli = { x: p.x, y: p.ele + SOBRE_EL_SUELO, z: p.z };
    if (suelo && !seVe(ojo, alli, suelo)) return false;
    if (laCapaTapa(ojo, alli, capa)) return false;
    return ademas ? ademas(alli) : true;
  });
  if (!aLaVista) return null;
  return { cosa, distancia: d, desdeElMorro: Math.abs(rel), lado: rel < 0 ? "izquierda" : "derecha" };
}

/**
 * **Lo que se mira en este momento**: el glaciar mientras no se haya contado
 * en este vuelo, y las morrenas solo después. Sin el glaciar contado, la
 * frase de las morrenas habla de «el glaciar» a quien no sabe todavía qué es.
 */
export function queToca(
  cosas: readonly LoQueSeCuentaDelGlaciar[],
  glaciarContado: boolean,
): readonly LoQueSeCuentaDelGlaciar[] {
  return cosas.filter((c) => (c.que === "glaciar" ? !glaciarContado : glaciarContado));
}

/**
 * **Cuándo se puede contar**: volando —ni en el suelo ni en la final—, a más
 * de seiscientos metros sobre el campo y sin nadie hablando.
 *
 * **No es la regla de la ventanilla** (`enFaseDeTrabajo`), y es a propósito.
 * Aquella calla a la avioneta a menos de ocho kilómetros del campo, que es lo
 * que protege su circuito; y este glaciar está a cinco del único campo que
 * tiene, así que con ella no se contaría nunca. Lo que protege el circuito
 * aquí es la altura: se vuela a doscientos cincuenta metros sobre el campo, y
 * a seiscientos o más no se está en él, se está mirando el valle.
 */
export function puedeContarse(m: MomentoDeMirar): boolean {
  return !enElTrabajoDelValle(m) && !m.alguienHabla;
}

/**
 * **Si se va volando**: en la fase de ir volando, o sin fase. Los inventados
 * no tienen aeródromo, y sin aeródromo no hay plan de vuelo que diga en qué
 * fase se está: la fase llega vacía siempre, en tierra y en el aire. Ahí lo
 * que separa volar de estar en tierra es la altura, que se mira aparte. Con
 * «en vuelo» a secas, en el glaciar no se contaba nunca: lo dijo el banco con
 * la tarjeta de verdad.
 */
function volando(m: MomentoDeMirar): boolean {
  return m.fase === "en-vuelo" || (m.fase as string) === "";
}

/**
 * **Si se está trabajando**, con esa misma regla: en tierra, en la final o en
 * el circuito. Es lo que retira la tarjeta del glaciar ya puesta, como
 * `enFaseDeTrabajo` retira la de cualquier sitio de la ventanilla; con aquella,
 * la tarjeta se iba en el fotograma siguiente de salir.
 */
export function enElTrabajoDelValle(m: MomentoDeMirar): boolean {
  return !volando(m) || m.sobreElCampo < DESDE_ARRIBA;
}

/**
 * **Si la instructora lo cuenta en voz** la vez `vez` que se ve en este perfil
 * (la primera es la 1): las dos primeras, como el porqué de la umbría —la
 * primera se oye, la segunda se entiende—. Desde la tercera sale la tarjeta
 * sola, con su dibujo, que es lo que enseña a mirar. No hay recuerdo corto:
 * las dos frases ya lo son. Ver la memoria del proyecto «Explicar y dejar de
 * explicar».
 */
export function seCuentaEnVoz(vez: number): boolean {
  return vez <= SE_EXPLICA_HASTA_LA_VEZ;
}

/**
 * **Cuándo se cuenta cada cosa**: una vez por vuelo cada una, en cuanto se ve
 * y hay hueco, y las morrenas después del glaciar. El momento —fuera de las
 * fases de trabajo y sin nadie hablando— lo decide quien llama, con `puede`,
 * como en `LaRayaDelAlisio`; y lo que se vio en la aproximación no se guarda
 * para después, que entonces ya no se ve.
 */
export class LoQueCuentaElGlaciar {
  private cosas: readonly LoQueSeCuentaDelGlaciar[] = [];
  private mirado = 0;
  private readonly contado = new Set<QueDelGlaciar>();

  /** Otro escenario, otro glaciar —o ninguno—. Y lo contado se queda de aquel vuelo. */
  poner(cosas: readonly LoQueSeCuentaDelGlaciar[]): void {
    this.cosas = cosas;
    this.reiniciar();
  }

  /** Vuelo nuevo: se puede volver a contar. */
  reiniciar(): void {
    this.contado.clear();
    this.mirado = 0;
  }

  /** Lo que se cuenta en este escenario, para el banco. */
  get lista(): readonly LoQueSeCuentaDelGlaciar[] {
    return this.cosas;
  }

  /** Si hay glaciar en este escenario. */
  get hay(): boolean {
    return this.cosas.length > 0;
  }

  /** Si ya se contó en este vuelo. */
  yaContado(que: QueDelGlaciar): boolean {
    return this.contado.has(que);
  }

  /**
   * Un fotograma. Devuelve lo que toca contar cuando se ve, una vez por vuelo
   * cada cosa como mucho; si no, `null`.
   */
  paso(
    dt: number,
    puede: boolean,
    mirar: (cosa: LoQueSeCuentaDelGlaciar) => GlaciarALaVista | null,
  ): GlaciarALaVista | null {
    const pendientes = queToca(this.cosas, this.contado.has("glaciar")).filter((c) => !this.contado.has(c.que));
    if (pendientes.length === 0 || !puede) {
      this.mirado = 0;
      return null;
    }
    this.mirado += dt;
    if (this.mirado < MIRAR_LA_RAYA_CADA) return null;
    this.mirado = 0;
    for (const cosa of pendientes) {
      const vista = mirar(cosa);
      if (!vista) continue;
      this.contado.add(cosa.que);
      return vista;
    }
    return null;
  }
}

/** El rumbo verdadero hacia un desplazamiento, grados: la Z apunta al sur. Ver `world/hitos.ts`. */
function rumboHacia(dx: number, dz: number): number {
  return (Math.atan2(dx, -dz) * 180) / Math.PI;
}

/** De −180 a 180: negativo a babor, positivo a estribor. */
function anguloRelativo(rumbo: number, hacia: number): number {
  return ((((hacia - rumbo) % 360) + 540) % 360) - 180;
}
