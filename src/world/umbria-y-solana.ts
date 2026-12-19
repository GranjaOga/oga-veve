/**
 * **La ladera del sol y la de la sombra** (#87): la raya entre la umbría y la
 * solana, vista desde el avión.
 *
 * Fuera de los trópicos el sol de mediodía va siempre hacia el ecuador. La
 * ladera que lo mira se calienta y pierde antes el agua; la que le da la
 * espalda la guarda, y ahí crece el bosque. Desde el aire se ve en una cresta
 * como una raya: verde oscuro de un lado, pardo del otro.
 *
 * **Dónde se ve no se pone a ojo**: lo mide `scripts/umbria-y-solana.mjs` con
 * el relieve —las crestas y hacia dónde mira cada ladera— y la ortofoto —cuánto
 * verde tiene cada una, a la misma altura—, aparta lo que en Canarias hace el
 * alisio y pasa una prueba de control por región. Hoy solo sale en Madrid, en
 * la rampa de la sierra de Guadarrama: en las islas, fuera del alisio, la
 * diferencia no pasa la prueba, y en Paraguay no hay crestas con una ladera a
 * cada lado que medir. Ver la enmienda H302 del ADR 0008.
 *
 * **Y qué lado es el del sol tampoco se escribe aquí**: el fichero trae la
 * umbría y la solana de cada tramo, y el lado de cada una sale de la latitud
 * del sitio. Al sur en Madrid; si un día sale una raya en Paraguay, al norte.
 *
 * Cómo se ve y cuándo se dice es lo mismo que la raya del alisio: la cresta y
 * las dos laderas a la vista, fuera de las fases de trabajo, una vez por vuelo.
 * Por eso se usa su misma cuenta (`seVenLasDosCaras`) y su mismo reloj
 * (`LaRayaDelAlisio`), con un alcance más corto. Ver
 * `world/lado-verde-y-seco.ts`.
 */

import FICHA from "../../data/hitos/umbria-y-solana.json";
import { dondeCae, type Sitio } from "./entre-aerodromos";
import type { PuntoDeLaCara, TramoDeLaRaya } from "./lado-verde-y-seco";

/** Cómo viene un tramo en el fichero: `[lat, lon, cota]`. */
interface TramoEnBruto {
  readonly cresta: readonly number[];
  readonly umbria: readonly number[];
  readonly solana: readonly number[];
  /** El verde medio de cada ladera, umbría y solana. */
  readonly indice: readonly number[];
}

interface ZonaEnBruto {
  readonly zona: string;
  readonly region: string;
  readonly solanaMiraAl: "sur" | "norte";
  readonly tramos: readonly TramoEnBruto[];
}

/** Las zonas medidas, tal cual están en el fichero, con o sin tramos. */
export const ZONAS_MEDIDAS: readonly ZonaEnBruto[] = (FICHA as unknown as { zonas: ZonaEnBruto[] }).zonas;

/** Lo que dio la prueba de control de cada región. */
export const REGIONES_MEDIDAS: Readonly<Record<string, { readonly pasa: boolean; readonly p: number | null }>> = (
  FICHA as unknown as { regiones: Record<string, { pasa: boolean; p: number | null }> }
).regiones;

/**
 * Hasta dónde del campo de casa se pone la raya en el mundo, m: lo mismo que
 * la del alisio y los destacados.
 */
const HASTA = 400_000;

/**
 * **Hasta dónde se señala**, m: doce kilómetros. La raya del alisio es una
 * isla entera partida en dos y se ve a veinte; estas laderas tienen uno o dos
 * kilómetros, y más lejos el bosque y el monte bajo son el mismo verde gris.
 */
export const ALCANCE_DE_LA_UMBRIA = 12_000;

/**
 * La raya de la umbría y la solana de las zonas que caen cerca de este
 * origen, en sus metros. Para la cuenta de lo que se ve, la umbría va en
 * `verde` y la solana en `seco`: es la ladera verde la que decide de qué lado
 * se dibuja la tarjeta.
 */
export function umbriaDesde(origen: Sitio): TramoDeLaRaya[] {
  const salida: TramoDeLaRaya[] = [];
  const aqui = (p: readonly number[]): PuntoDeLaCara => {
    const { x, z } = dondeCae(origen, { lat: p[0]!, lon: p[1]! });
    return { x, z, ele: p[2] ?? 0 };
  };
  for (const { zona, tramos } of ZONAS_MEDIDAS)
    for (const t of tramos) {
      const cresta = aqui(t.cresta);
      if (Math.hypot(cresta.x, cresta.z) > HASTA) continue;
      salida.push({ isla: zona, cresta, verde: aqui(t.umbria), seco: aqui(t.solana) });
    }
  return salida;
}
