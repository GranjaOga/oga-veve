/**
 * **Los puntos de espera deducidos, a la distancia que pide su pista.**
 *
 * Cuando OpenStreetMap no trae los puntos de espera de un campo, el extractor
 * (`osm-a-aerodromo.mjs`) los deduce de dónde cada calle de rodaje llega a la
 * pista. Va aparte para que la regla se pueda probar sin bajar nada y para que
 * `rehacer-esperas.mjs` la aplique a un `.aero.json` ya extraído con el mismo
 * código, sin pasar por Overpass.
 *
 * Hasta H330 la doble raya iba **siempre a noventa metros del eje**, que era
 * la distancia de las dos primeras pistas del juego, grandes y con ILS. En un
 * campo pequeño está mal: Fuerte Olimpo, 972 m de hormigón y vuelo visual,
 * tenía la raya a catorce metros de su plataforma. Por eso cada campo pequeño
 * acabó con la suya puesta a mano. Ahora la distancia sale de la tabla de la
 * OACI que la fija, por el largo de la pista y por cómo se aproxima a ella.
 */

import { aLaRecta } from "./anillos-de-osm.mjs";
import { SENDAS } from "../src/world/sendas-publicadas.ts";

const redondear = (n) => Math.round(n * 10) / 10;

/**
 * **El número de clave de la pista**, de 1 a 4, por su largo.
 *
 * Anexo 14 de la OACI, volumen I (novena edición, 2022), tabla 1-1: menos de
 * 800 m, la 1; de 800 a menos de 1.200, la 2; de 1.200 a menos de 1.800, la 3;
 * y de 1.800 en adelante, la 4.
 *
 * **Es una aproximación, y se sabe.** La tabla no clasifica pistas sino
 * aviones, por su *longitud de campo de referencia* —la que necesita para
 * despegar a plena carga, a nivel del mar y sin viento—, y la clave de un
 * aeródromo es la del avión más exigente para el que está hecho. Ese dato no
 * está en OpenStreetMap ni en OurAirports; el largo de la pista sí, y una
 * pista se construye para el avión que va a usarla.
 */
export function claveDeLargo(largoM) {
  if (largoM < 800) return 1;
  if (largoM < 1200) return 2;
  if (largoM < 1800) return 3;
  return 4;
}

/**
 * **Anexo 14, volumen I, tabla 3-2**: distancia mínima del eje de la pista a
 * un punto de espera de la pista, por tipo de pista y por número de clave (de
 * la 1 a la 4). Leída en la edición consolidada de la novena edición, julio de
 * 2022, con la enmienda 18 (27 de noviembre de 2025).
 *
 * - `visual`, «non-instrument runway»: la de vuelo visual. Es la que se
 *   supone cuando no se sabe nada de la pista.
 * - `noPrecision`, «non-precision approach runway»: la que tiene una
 *   aproximación por instrumentos sin senda de precisión —una RNP con guía
 *   vertical barométrica, un VOR, un NDB—.
 * - `precision`, «precision approach runway, category I» (y las II y III,
 *   que en clave 3 y 4 piden lo mismo y en 1 y 2 no existen): la del ILS.
 *
 * Los noventa metros de antes son la última fila: pista de precisión de clave
 * 3 o 4. La tabla deja acercarlos donde la espera queda más baja que el
 * umbral (nota a) y pide alejarlos donde el ILS lo necesita (nota b, y 3.12.6
 * a 3.12.9). Ninguna de las dos se aplica aquí: la primera es una rebaja que
 * se puede tomar o no, y la segunda depende de dónde estén las antenas, que
 * solo dice el plano del campo.
 */
export const TABLA_3_2 = Object.freeze({
  visual: Object.freeze([30, 40, 55, 75]),
  noPrecision: Object.freeze([40, 40, 75, 75]),
  precision: Object.freeze([60, 60, 90, 90]),
});

/** La distancia de la tabla 3-2 para una pista de este largo y este tipo, m. */
export function distanciaDeEspera(largoM, tipo) {
  const fila = TABLA_3_2[tipo] ?? TABLA_3_2.visual;
  return fila[claveDeLargo(largoM) - 1];
}

/** El largo de una pista por su eje, m. */
export function largoDelEje(pista) {
  const eje = pista.centerline ?? [];
  let largo = 0;
  for (let i = 1; i < eje.length; i++)
    largo += Math.hypot(eje[i][0] - eje[i - 1][0], eje[i][1] - eje[i - 1][1]);
  return largo;
}

/**
 * **Qué tipo de pista es**, para la tabla 3-2: `precision`, `noPrecision` o
 * `visual`.
 *
 * De lo que el juego sabe de cada cabecera, que es lo que publica su AIP y
 * está ya transcrito en `sendas-publicadas.ts` —el apartado 2.14, las luces y
 * el PAPI, y el 2.19, las radioayudas—, y de lo que traiga el propio fichero
 * del campo en sus umbrales:
 *
 * - **De precisión** si alguna de sus dos cabeceras tiene ILS (`ils`) o luces
 *   de aproximación de precisión (`precision1`, `precision2`). Una pista es de
 *   precisión aunque lo sea por una sola cabecera: la doble raya protege la
 *   pista, no una dirección.
 * - **De no precisión** si alguna tiene una senda publicada sin ILS, que es la
 *   de una aproximación RNP con guía vertical —la de Pedro Juan Caballero—.
 * - **Visual** si no se sabe nada, que es lo que se supone en un campo del que
 *   no hay AIP: la distancia más corta de su clave. Es también la de un campo
 *   pequeño de verdad, que casi nunca tiene otra.
 */
export function tipoDePista(icao, pista) {
  const cabeceras = String(pista.ref ?? "")
    .split("/")
    .map((c) => c.trim())
    .filter(Boolean);
  const publicadas = SENDAS[String(icao ?? "").toUpperCase()] ?? {};
  let tipo = "visual";
  for (const c of cabeceras) {
    const senda = publicadas[c];
    const umbral = pista.thresholds?.[c];
    const luces = [senda?.luces?.sistema, umbral?.approachLights?.sistema ?? umbral?.approachLights];
    if (senda?.ils || umbral?.ils || luces.some((l) => typeof l === "string" && l.startsWith("precision")))
      return "precision";
    if (senda && senda.senda != null) tipo = "noPrecision";
  }
  return tipo;
}

/**
 * Deduce los puntos de espera de dónde cada calle de rodaje toca la pista, a
 * la distancia que le da `distanciaDe(pista)`.
 *
 * Va aparte de la extracción porque necesita las calles ya proyectadas, y esas
 * se construyen después de las pistas.
 */
export function esperaDeducida(taxiways, runways, distanciaDe) {
  const salida = [];

  for (const pista of runways) {
    const eje = pista.centerline;
    if (!eje || eje.length < 2) continue;
    const media = (pista.widthM ?? 45) / 2;
    const DEL_EJE = distanciaDe(pista);

    for (const calle of taxiways) {
      const camino = calle.path;
      if (!camino || camino.length < 2) continue;
      // ¿Llega esta calle hasta el asfalto de la pista?
      const toca = camino.some((p) => aLaLinea(p, eje) < media + 6);
      if (!toca) continue;

      // Se recorre desde cada extremo hacia dentro y se coge el primer punto
      // que cruza la distancia de la espera. Desde los dos, porque una calle
      // puede tocar la pista por cualquiera de sus dos puntas —o por las dos,
      // si la atraviesa—.
      /*
       * **Y si la calle no llega tan lejos, la espera va donde acaba.**
       *
       * Las dos salidas de Encarnación miden treinta y ocho metros de punta a
       * punta: con la espera a noventa metros, **ninguna la cruzaba** y de ahí
       * no salía ni un punto de espera. Sin punto de espera no hay ruta de
       * rodaje, y sin ruta el juego arranca el vuelo con el avión ya alineado
       * en la pista: un aeropuerto de verdad convertido en un despegue de
       * arcade.
       *
       * Así que cuando la calle se queda corta, la espera se pone en su punto
       * más lejano del eje, siempre que esté fuera de la franja de pista. Es
       * lo mismo que se hace en un campo pequeño de verdad: la doble raya está
       * donde acaba la calle, no a una distancia de manual.
       */
      const DEL_ASFALTO = 12;
      const masLejos = camino.reduce((a, b) =>
        aLaLinea(b, eje) > aLaLinea(a, eje) ? b : a,
      );
      const alcance = aLaLinea(masLejos, eje);
      if (alcance < DEL_EJE) {
        // No hay cruce que interpolar: el punto más lejano **es** el final de
        // la calle, y ahí va la doble raya. Si ni siquiera eso sale de la
        // franja de pista, esta calle no sirve de espera.
        if (alcance < media + DEL_ASFALTO) continue;
        const xy = [redondear(masLejos[0]), redondear(masLejos[1])];
        if (
          !salida.some((p) => Math.hypot(p.xy[0] - xy[0], p.xy[1] - xy[1]) < 40)
        ) {
          salida.push({
            xy,
            ref: calle.ref ?? null,
            runway: pista.ref || null,
            source: "derivado",
          });
        }
        continue;
      }

      for (const orden of [camino, [...camino].reverse()]) {
        for (let i = 0; i < orden.length - 1; i++) {
          const d1 = aLaLinea(orden[i], eje);
          const d2 = aLaLinea(orden[i + 1], eje);
          if (d1 <= DEL_EJE || d2 > DEL_EJE) continue;
          // Interpolación lineal entre los dos vértices que cruzan el umbral.
          const t = (d1 - DEL_EJE) / (d1 - d2);
          const xy = [
            redondear(orden[i][0] + (orden[i + 1][0] - orden[i][0]) * t),
            redondear(orden[i][1] + (orden[i + 1][1] - orden[i][1]) * t),
          ];
          if (
            salida.some(
              (p) => Math.hypot(p.xy[0] - xy[0], p.xy[1] - xy[1]) < 40,
            )
          )
            break;
          salida.push({
            xy,
            ref: calle.ref ?? null,
            runway: pista.ref || null,
            source: "derivado",
          });
          break;
        }
      }
    }
  }
  return salida;
}

/**
 * La distancia de la espera de cada pista de un campo, por la tabla 3-2.
 * Es la que pasa el extractor a `esperaDeducida`.
 */
export const segunLaTabla = (icao) => (pista) =>
  distanciaDeEspera(largoDelEje(pista), tipoDePista(icao, pista));

/** Distancia de un punto a una polilínea, en el plano del fichero. */
export function aLaLinea(p, linea) {
  let mejor = Infinity;
  for (let i = 0; i < linea.length - 1; i++) {
    mejor = Math.min(mejor, aLaRecta(p, linea[i], linea[i + 1]));
  }
  return mejor;
}
