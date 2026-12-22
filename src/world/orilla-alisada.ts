/**
 * **La orilla dibujada, alisada**: las cotas con las que se malla el mapa fino
 * cerca del agua de casa, para que el borde de la lámina siga una raya suave y
 * no los escalones de la rejilla.
 *
 * ## Por qué salían escalones
 *
 * La lámina es un plano a la cota del río, y la orilla que se ve es la raya
 * en la que ese plano corta la malla: en cada triángulo, donde la cota
 * repartida entre sus tres nudos pasa por la del agua. El relieve de los
 * campos de río viene en metros enteros y a cincuenta y dos metros por
 * muestra, y el llano del río es lo más llano del juego: en Bahía Negra el 41 %
 * de las aristas que cruzan el agua van de un nudo a un metro sobre la lámina
 * a otro justo a su cota, y en Concepción el 55 %. En esas aristas el corte cae
 * **en el propio nudo**, y en las que van de un metro arriba a uno abajo, en la
 * mitad: la orilla no puede pasar más que por nudos y medios de arista, y sale
 * en dientes del tamaño de un cuadro. En las orillas altas —tres metros de
 * barranca contra uno de agua, en Vallemí y Fuerte Olimpo— el corte se pega al
 * nudo de agua y la orilla copia la escalera de la rejilla.
 *
 * ## Lo que se hace
 *
 * Se saca un campo suave de «tierra o agua» —la cota sobre la lámina,
 * recortada a ±`LIMITE` y pasada dos veces por un filtro binomial de tres por
 * tres— y, **solo en la franja de la orilla**, cada nudo se dibuja a la cota
 * que pone su corte donde lo pone ese campo:
 *
 * - La tierra baja, la de hasta `TOPE` sobre la lámina, y el agua que el
 *   campo da por tierra, a la cota del campo: como mucho un metro sobre la
 *   lámina, y la tierra, como mucho un metro y dos tercios por debajo de donde
 *   estaba. Así se rellenan los entrantes de un nudo, que son el escalón.
 * - Menos el agua de las cintas de una muestra —tierra a los dos lados y agua
 *   por delante y por detrás—, que se queda somera, a un cuarto de su hondura:
 *   el brazo del río Negro en Bahía Negra no se corta.
 * - El agua que el campo da por agua, a la del campo por una escala: la de la
 *   tierra que tiene al lado. Junto a una barranca de tres metros que no se
 *   toca, el nudo de agua se hunde —hasta cuatro metros— para que el corte de
 *   la arista caiga donde lo pone el campo, y no pegado a él. Va debajo de la
 *   lámina.
 * - La tierra alta no se toca nunca, ni nada fuera de la franja. Las pistas,
 *   que van como poco a dos metros sobre el agua (`orilla` en `scenarios.ts`),
 *   quedan siempre fuera.
 *
 * **Lo que se pisa no cambia**: esto es solo la malla que se dibuja. El mapa de
 * alturas, del que salen `sampleHeight`, `esAgua` y el avión que flota, sigue
 * siendo el medido. El agua lo nota sola: el mapa de orillas se lee de la
 * malla, no del mapa —ver `Terrain.mapasDeOrillas`—.
 *
 * Ver el ADR 0010, enmienda H332, con lo medido y lo que se descartó.
 */

/** Hasta cuántos metros sobre o bajo la lámina cuenta el campo, m. */
export const LIMITE_DE_LA_ORILLA = 1;

/** La tierra que puede pasar a dibujarse bajo el agua, m sobre la lámina. */
export const TOPE_DE_LA_ORILLA = 1;

/** Las pasadas del filtro, y con ellas lo ancha que es la franja, en nudos. */
const PASADAS = 2;

/**
 * Lo más que se hunde un nudo de agua junto a tierra alta, en veces el campo:
 * cuatro metros bajo la lámina. Más hondo, el cuadro de la orilla cae en
 * picado y a través del agua cercana, que deja ver el fondo, sale la falda de
 * dientes que se vio en la isla inventada (ver `docs/pipeline-terreno.md`).
 * Junto a un acantilado el corte se queda donde estaba, pegado al agua, que
 * en una pared es donde va.
 */
const ESCALA_MAXIMA = 4;

/**
 * Las cotas con las que se dibuja la malla de un mapa de alturas cuadrado de
 * `lado` nudos con el agua a `nivel`, o `null` si no cambia ninguna.
 */
export function orillaAlisada(
  alturas: ArrayLike<number>,
  lado: number,
  nivel: number,
): Float32Array | null {
  const n = lado;
  const total = n * n;
  const sobre = new Float32Array(total);
  let hayTierra = false;
  let hayAgua = false;
  for (let i = 0; i < total; i++) {
    const s = (alturas[i] ?? 0) - nivel;
    sobre[i] = s;
    if (s > 0) hayTierra = true;
    else hayAgua = true;
  }
  if (!hayTierra || !hayAgua) return null;

  /*
   * El campo, de −1 a 1. Un nudo justo a la cota del agua cuenta como agua
   * somera, a medio metro: el agua se pinta encima de él, y como cero puro el
   * filtro lo daría por tierra en cuanto tuviera un vecino seco.
   */
  let campo = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const s = sobre[i]!;
    const r = s === 0 ? -0.5 : Math.max(-LIMITE_DE_LA_ORILLA, Math.min(LIMITE_DE_LA_ORILLA, s));
    campo[i] = r / LIMITE_DE_LA_ORILLA;
  }
  const tmp = new Float32Array(total);
  for (let p = 0; p < PASADAS; p++) {
    for (let f = 0; f < n; f++)
      for (let c = 0; c < n; c++) {
        const i = f * n + c;
        const izq = campo[c > 0 ? i - 1 : i]!;
        const der = campo[c < n - 1 ? i + 1 : i]!;
        tmp[i] = 0.25 * izq + 0.5 * campo[i]! + 0.25 * der;
      }
    const sig = new Float32Array(total);
    for (let f = 0; f < n; f++)
      for (let c = 0; c < n; c++) {
        const i = f * n + c;
        const arr = tmp[f > 0 ? i - n : i]!;
        const aba = tmp[f < n - 1 ? i + n : i]!;
        sig[i] = 0.25 * arr + 0.5 * tmp[i]! + 0.25 * aba;
      }
    campo = sig;
  }

  /*
   * La franja: los nudos con tierra y agua a menos de `PASADAS` nudos, por la
   * cota medida o por el campo. Fuera de ella el filtro no mueve ningún corte,
   * y la cota se queda como estaba.
   */
  const marca = new Uint8Array(total);
  for (let i = 0; i < total; i++)
    marca[i] = (sobre[i]! > 0 ? 1 : 2) | (campo[i]! > 0 ? 4 : 8);
  const dilatar = (m: Uint8Array): Uint8Array => {
    const fila = new Uint8Array(total);
    for (let f = 0; f < n; f++)
      for (let c = 0; c < n; c++) {
        let v = 0;
        for (let d = -PASADAS; d <= PASADAS; d++) {
          const cc = c + d;
          if (cc >= 0 && cc < n) v |= m[f * n + cc]!;
        }
        fila[f * n + c] = v;
      }
    const out = new Uint8Array(total);
    for (let f = 0; f < n; f++)
      for (let c = 0; c < n; c++) {
        let v = 0;
        for (let d = -PASADAS; d <= PASADAS; d++) {
          const ff = f + d;
          if (ff >= 0 && ff < n) v |= fila[ff * n + c]!;
        }
        out[f * n + c] = v;
      }
    return out;
  };
  const cerca = dilatar(marca);

  const dibujadas = Float32Array.from({ length: total }, (_, i) => alturas[i] ?? 0);
  let cambiadas = 0;
  for (let f = 0; f < n; f++)
    for (let c = 0; c < n; c++) {
      const i = f * n + c;
      const s = sobre[i]!;
      if (s > TOPE_DE_LA_ORILLA) continue;
      const m = cerca[i]!;
      const orillaMedida = (m & 3) === 3;
      const orillaDelCampo = (m & 12) === 12;
      if (!orillaMedida && !orillaDelCampo) continue;
      const b = campo[i]!;
      let escala = 1;
      if (b <= 0 && s <= 0) {
        /*
         * La escala del agua: la que pone el corte de cada arista con tierra
         * donde lo pone el campo. Con tierra baja, que se dibuja a la cota del
         * campo, es uno; con tierra alta, que no se toca, su cota partida por
         * su campo. La media de las de alrededor.
         */
        let suma = 0;
        let cuantas = 0;
        for (let df = -1; df <= 1; df++)
          for (let dc = -1; dc <= 1; dc++) {
            const ff = f + df;
            const cc = c + dc;
            if ((df === 0 && dc === 0) || ff < 0 || cc < 0 || ff >= n || cc >= n) continue;
            const j = ff * n + cc;
            const bj = campo[j]!;
            if (bj <= 0) continue;
            const sj = sobre[j]!;
            suma += sj > TOPE_DE_LA_ORILLA ? sj / Math.max(bj, 0.05) : 1;
            cuantas++;
          }
        if (cuantas) escala = Math.min(ESCALA_MAXIMA, Math.max(1, suma / cuantas));
      }
      /*
       * Y una cinta de agua de una muestra no se seca, aunque el campo la dé
       * por tierra: se queda bajo la lámina, a un cuarto de su hondura. El
       * filtro se come lo que mide un nudo de ancho, y un brazo de río cortado
       * a trozos se ve más que un escalón.
       */
      const nueva =
        b > 0 && s < 0 && esCinta(sobre, n, f, c)
          ? nivel + 0.25 * Math.max(s, -LIMITE_DE_LA_ORILLA)
          : nivel + b * escala;
      if (nueva !== dibujadas[i]) {
        dibujadas[i] = nueva;
        cambiadas++;
      }
    }
  return cambiadas ? dibujadas : null;
}

/**
 * Si el nudo de agua `(c, f)` es un tramo de una cinta de una muestra: tierra
 * a dos lados opuestos y agua a los otros dos, los de la cruz. Un entrante de
 * la orilla —el escalón— tiene agua por un solo lado, o por dos que hacen
 * esquina; y un nudo de la orilla de un río ancho, agua a lo largo y detrás,
 * pero no tierra enfrente.
 */
function esCinta(sobre: Float32Array, n: number, f: number, c: number): boolean {
  const en = (df: number, dc: number): number => {
    const ff = f + df;
    const cc = c + dc;
    return ff >= 0 && cc >= 0 && ff < n && cc < n ? sobre[ff * n + cc]! : 0;
  };
  const cruce = (a: [number, number], b: [number, number]): boolean =>
    en(a[0], a[1]) > 0 &&
    en(-a[0], -a[1]) > 0 &&
    en(b[0], b[1]) < 0 &&
    en(-b[0], -b[1]) < 0;
  return (
    cruce([0, 1], [1, 0]) ||
    cruce([1, 0], [0, 1]) ||
    cruce([1, 1], [1, -1]) ||
    cruce([1, -1], [1, 1])
  );
}
