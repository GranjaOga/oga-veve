/**
 * Por debajo de qué nivel el agua de casa es el mar, m. Ver `esAguaDeCasa`.
 */
const NIVEL_DEL_MAR = 10;

/**
 * Lo que puede quedar el suelo por debajo del agua de casa y seguir siendo
 * agua de casa, tierra adentro, m. Ver `esAguaDeCasa`.
 */
const CAIDA_DEL_RIO = 10;

/**
 * **Si un suelo a `h` metros queda bajo el agua de casa**, que está a `nivel`.
 *
 * El agua de un escenario es una lámina a una cota, y eso es verdad para el
 * mar —en Canarias, a dos metros alrededor de todas las islas— y para el río
 * de casa **junto a casa**. Lejos no: un río baja. El Paraná pasa por Ciudad
 * del Este a ciento cinco metros y por Encarnación a ochenta y dos, y el
 * horizonte de Guaraní mide seiscientos sesenta kilómetros con tierras a
 * cuarenta y siete. Con la lámina de casa en todas partes, todo lo que queda
 * por debajo de ciento cinco —valles, esteros, la cuenca entera del Paraguay—
 * salía inundado en el horizonte, un mar en medio del continente.
 *
 * Así que tierra adentro el agua de casa es la que está **a su altura**: el
 * suelo que el modelo de terreno pone en la lámina o poco por debajo —el río,
 * cuya superficie es lo que mide el relieve—, y no lo que queda decenas de
 * metros más abajo, que es otro tramo del río con su propia agua, o tierra.
 * Los mapas finos de todos los campos están dentro de esa banda (su punto más
 * bajo, a menos de tres metros de su lámina), así que esto solo cambia el
 * horizonte. Y el mar es el mar: por debajo de su nivel todo es agua.
 */
export function esAguaDeCasa(h: number, nivel: number): boolean {
  if (h > nivel) return false;
  return nivel < NIVEL_DEL_MAR || h >= nivel - CAIDA_DEL_RIO;
}

/**
 * Lo que tapa la lámina del mar cerca, de 0 a 1: deja ver el fondo junto a la
 * costa, como el agua clara de las islas. Ver `opacidadDelAguaDeCasa`.
 */
export const OPACIDAD_DEL_MAR = 0.86;

/**
 * **Lo que tapa la lámina de agua de casa cerca**, de 0 a 1: la del mar en el
 * mar, y entera en un río.
 *
 * Los ríos del juego son el Paraná y el Paraguay, pardos, y el río Negro,
 * negro: no dejan ver el fondo. Y lo que se veía a través de la lámina no era
 * ningún fondo: el relieve mide la superficie del río, y bajo el agua solo se
 * mallan los cuadros con una esquina en tierra —ver `cuadroBajoElAgua` en
 * `terrain.ts`—, así que a lo largo de cada orilla se veía una banda oscura de
 * un cuadro de ancho, en escalones, contra el resto del río sin mallar. Era la
 * mitad de los escalones de la orilla en las capturas de Bahía Negra y Fuerte
 * Olimpo (ADR 0010, enmienda H332).
 */
export function opacidadDelAguaDeCasa(nivel: number): number {
  return nivel < NIVEL_DEL_MAR ? OPACIDAD_DEL_MAR : 1;
}
