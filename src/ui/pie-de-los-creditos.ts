/**
 * El pie de los créditos: quién firma el juego, cómo se le escribe y dónde
 * está su código.
 *
 * **Sin puntos medios entre los datos**: cada uno va en su elemento y los
 * separa la hoja, que «A · B · C» es huella de hecho con IA.
 *
 * Vive en dos sitios: los créditos, que lo pintan con `pieDeLosCreditos()`, y
 * el `<noscript>` de `index.html`, que no puede importar nada y lo lleva
 * escrito a mano. Por eso los datos están una sola vez, aquí, y
 * `meta.test.ts` mira que el `<noscript>` diga lo mismo.
 */

import { t } from "../i18n";

/** La web de Granja Óga, a la que lleva la firma. */
export const GRANJA = "https://granjaoga.com/";

export const CORREO = "hola@granjaoga.com";

/** El repositorio del código, en la organización de la granja desde el 21-12-2026. */
export const CODIGO = "https://github.com/GranjaOga/oga-veve";

/**
 * El pie, para los créditos.
 *
 * **La web y el código, en otra pestaña.** Un enlace que se abriera en la misma se
 * llevaría el juego por delante, con el vuelo a medias. El correo no: abre el
 * programa de correo y el juego se queda donde estaba.
 */
export function pieDeLosCreditos(): string {
  return `
    <footer class="creditos__pie">
      <p class="creditos__firma">
        <a href="${GRANJA}" target="_blank" rel="noopener noreferrer">${t("credits.firma")}</a>
        <a href="mailto:${CORREO}">${CORREO}</a>
        <a href="${CODIGO}" target="_blank" rel="noopener noreferrer">${t("pie.codigo")}</a>
      </p>
    </footer>
  `;
}
