/**
 * **Las rutas que un avión visual no puede volar con el día de su sitio**:
 * ningún nivel de la tabla guarda la nube, y por debajo de la capa no cabe
 * ninguna altitud sobre la mínima del relieve (ADR 0019, H328). Con el tiempo
 * de cada campo —`vientoDeCasa`—, que es el que se vuela si no se pide otro.
 *
 * **Generada, no escrita a mano**: la escribe `npm run sin-visual` con la
 * misma cuenta del plan (`planDelCruceroDelTramo`) sobre el relieve del
 * juego, y `world/niveles-con-la-capa.test.ts` comprueba que sigue
 * cuadrando con la cuenta viva en todas las rutas. Existe porque el hangar no
 * traza rutas ni tiene el relieve, y tiene que saberlo para no ofrecer ese
 * avión: ver `destinosParaEsteAvion` en `flight/cabe.ts`.
 *
 * Cada entrada, «salida>destino>avión».
 */
export const SIN_VISUAL_CON_EL_DIA_DEL_SITIO: readonly string[] = [
  "tenerife-norte>la-palma>jaz-25",
];

/** Si con el día de su sitio este avión no puede ir en visual de `salida` a `destino`. */
export function sinVisualConElDiaDelSitio(avion: string, salida: string, destino: string): boolean {
  return SIN_VISUAL_CON_EL_DIA_DEL_SITIO.includes(`${salida}>${destino}>${avion}`);
}
