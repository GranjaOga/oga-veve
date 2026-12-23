/**
 * **La columna de motor de un helicóptero de agujas**, la del UH-1H, como en
 * su panel (figura 2-5 del TM 55-1520-210-10, enmienda H335): el doble
 * tacómetro arriba y, debajo y en columna, el torquímetro, el generador de gas
 * y la temperatura de escape; y el depósito aparte, a la izquierda del
 * tacómetro y a su altura, que en el Huey va arriba del grupo del centro y no
 * en la columna de motor. Igual que en la cabina por dentro
 * (`modelos/jaz-uh-1h.py`), para que los dos digan lo mismo. Va en la caja
 * `motor` de la familia de
 * esferas, donde la avioneta lleva su tacómetro, y el resto del cuadro —los
 * seis de vuelo y la placa— es el de cualquier avión de esferas.
 *
 * Las escalas no se deciden aquí: salen de `relojesDelRotorDe` en `cuadro.ts`,
 * con las marcas del manual de la ficha. Y lo que marca cada aguja, de
 * `lecturaDeLosRelojes` en `flight/relojes-del-helicoptero.ts`.
 *
 * **Crece con la escalera como las demás esferas**, sin una regla propia: las
 * cifras de las escalas y las lecturas desde `CIFRAS_DESDE`, y los rótulos,
 * sus unidades y las glosas traducidas desde `LETRAS_DESDE` (`familia.ts`). En
 * los peldaños de abajo lo que se lee es la aguja sobre su arco: en el doble
 * tacómetro, las dos agujas juntas en el verde.
 */

import { t, type TranslationKey } from "../i18n";
import { MEDIDAS, type Cuadro, type Escala, type RelojesDelRotor } from "./cuadro";
import { CARA, agujaSvg, escalaSvg, esferaSvg, relojSvg } from "./esfera-svg";
import { MARCA_ROTULO, marca } from "./familia";

/** Las agujas que se mueven, por su `data-rotor-aguja`. */
export type AgujaDelRotor = "motor" | "rotor" | "par" | "egt" | "n1";

/** Lo que encoge la escala del rotor dentro del tacómetro: a la mitad. */
const DENTRO = 0.5;

/**
 * La aguja corta y ancha del rotor: llega a su escala, la de dentro, y por
 * debajo de la larga de la turbina se sigue viendo cuando van juntas.
 */
function agujaDelRotorSvg(): string {
  const l = MEDIDAS.aguja * DENTRO * CARA;
  return `<path class="esfera__aguja" d="M50 50 L46.4 ${50 - l * 0.7} L50 ${50 - l} L53.6 ${50 - l * 0.7} Z" />`;
}

/** Una aguja que gira sobre el eje, para escribirle solo `rotate(grados)`. */
function aguja(que: AgujaDelRotor, dibujo: string): string {
  return `<g transform="translate(50 50)"><g data-rotor-aguja="${que}"><g transform="translate(-50 -50)">${dibujo}</g></g></g>`;
}

/**
 * **El doble tacómetro**: la escala de la turbina por fuera, en cientos de rpm,
 * y la del rotor por dentro, en decenas, con la aguja larga de la turbina
 * encima de la corta del rotor. Sin lectura, como el de verdad: lo que se lee
 * es si las dos agujas van juntas y en el verde.
 *
 * Los nombres van abajo, en el hueco del barrido, de dentro a fuera: ROTOR y
 * su unidad junto a la escala de dentro, la de la turbina y su ENGINE junto al
 * borde.
 */
export function tacometroDobleSvg(
  r: RelojesDelRotor,
  donde: { x: number; y: number; radio: number },
): string {
  const texto = (y: number, s: string, clase: string) =>
    `<text x="50" y="${y}" ${marca(s)} class="${clase}">${s}</text>`;
  const cara = `
    ${escalaSvg(r.motor)}
    <g class="esfera__dentro">${escalaSvg(r.rotor, { encoge: DENTRO })}</g>
    ${texto(66, r.rotor.rotulo, "esfera__unidad")}
    ${r.rotor.unidad ? texto(73, r.rotor.unidad, "esfera__unidad") : ""}
    ${r.motor.unidad ? texto(80.5, r.motor.unidad, "esfera__unidad") : ""}`;
  const encima = aguja("rotor", agujaDelRotorSvg()) + aguja("motor", agujaSvg(MEDIDAS.aguja));
  return esferaSvg("tacometro", r.motor.rotulo, cara, encima, donde);
}

/** La glosa de debajo de un reloj, traducida: el rótulo no se traduce, ella sí. */
function glosa(x: number, y: number, clave: TranslationKey): string {
  return `<text x="${x}" y="${y}" ${MARCA_ROTULO} class="esfera__glosa">${t(clave)}</text>`;
}

/**
 * **Dónde va cada reloj** en la columna, en sus unidades: el tacómetro arriba a
 * la derecha con los tres de motor debajo, en columna —el par, el N1 y la EGT,
 * en ese orden—, y el depósito a la izquierda del tacómetro, a su altura; cada
 * uno con su glosa debajo. `pequenos` va en ese orden: los tres de la columna
 * y el depósito. Aparte del dibujo para que la prueba mire que caben.
 *
 * Hasta la H335 eran cuatro pequeños en dos filas de dos, con el tacómetro más
 * grande: el par y la EGT arriba, el N1 y el depósito abajo. Con tres en
 * columna caben más pequeños, en la misma proporción con el tacómetro que en
 * la cabina (seis décimas).
 */
export function repartoDeLaColumna(
  ancho: number,
  alto: number,
): {
  readonly tacometro: { x: number; y: number; radio: number };
  readonly pequenos: readonly { x: number; y: number; radio: number }[];
  /** Lo que baja la glosa desde el pie de su reloj. */
  readonly glosa: number;
} {
  const glosa = 11;
  const margen = 14;
  const rt = Math.min(ancho / 2 - 80, 60);
  const tacometro = { x: ancho - margen - rt, y: 8 + rt, radio: rt };
  const arriba = tacometro.y + rt + glosa + 8;
  // Tres a lo alto que quepan con su glosa, y el depósito a lo ancho junto al tacómetro.
  const r = Math.min((alto - arriba - 3 * (glosa + 6)) / 6, (ancho - 2 * margen - 2 * rt) / 2 - 8);
  const columna = [0, 1, 2].map((k) => ({
    x: tacometro.x,
    y: arriba + r + k * (2 * r + glosa + 6),
    radio: r,
  }));
  const deposito = { x: margen + r, y: tacometro.y, radio: r };
  return { tacometro, pequenos: [...columna, deposito], glosa };
}

/**
 * Un reloj de motor del helicóptero, con su aguja y su lectura.
 *
 * **Sin la explicación del motor de los aviones**, que habla de hélices y de
 * reactores: no va con un `data-dial` que empiece por `motor`, y la columna no
 * lleva `data-explica`. **Cada reloj lleva la suya**, de helicóptero: el doble
 * tacómetro, el par, la EGT y el N1 (`explicaDelDial` en `esfera-svg.ts`,
 * enmienda H295); el depósito, la de siempre.
 */
function pequeno(que: AgujaDelRotor | "fuel", e: Escala, donde: { x: number; y: number; radio: number }): string {
  return que === "fuel"
    ? relojSvg("fuel", e, e.rotulo, "data-fuel-aguja", "data-fuel-cifra", donde)
    : relojSvg(que, e, e.rotulo, `data-rotor-aguja="${que}"`, `data-rotor-cifra="${que}"`, donde);
}

/**
 * **La columna entera**, en el sitio de la de la avioneta. Sin la barra del
 * gas: en un helicóptero el gas lo lleva el regulador, y lo que mueve quien
 * vuela es el colectivo, que ya tiene su medidor en el HUD.
 */
export function columnaDelRotor(ancho: number, alto: number, c: Cuadro): string {
  const r = c.relojesDelRotor;
  if (!r) return "";
  const { tacometro, pequenos, glosa: baja } = repartoDeLaColumna(ancho, alto);
  const cuales: readonly [AgujaDelRotor | "fuel", Escala, TranslationKey][] = [
    ["par", r.par, "cuadro.glosa.par"],
    ["n1", r.n1, "cuadro.glosa.n1"],
    ["egt", r.egt, "cuadro.glosa.egt"],
    ["fuel", c.combustible, "cuadro.glosa.fuel"],
  ];
  const relojes = cuales
    .map(([que, e, clave], k) => {
      const donde = pequenos[k]!;
      return pequeno(que, e, donde) + glosa(donde.x, donde.y + donde.radio + baja, clave);
    })
    .join("");
  return `
    <rect data-fondo="motor" width="${ancho}" height="${alto}" rx="4" class="cr__franja" />
    ${tacometroDobleSvg(r, tacometro)}
    ${glosa(tacometro.x, tacometro.y + tacometro.radio + baja, "cuadro.glosa.rotor")}
    ${relojes}
  `;
}
