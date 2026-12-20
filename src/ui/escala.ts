import { escribirMedida, escribirMedidas } from "./medidas-del-hud";

/**
 * De píxeles de pantalla a píxeles del HUD.
 *
 * En un teléfono apaisado el HUD se dibuja reducido —ver `zoom` en la regla de
 * pantallas bajas de `style.css`—, y eso parte las medidas en dos clases.
 * `getBoundingClientRect` devuelve píxeles **de pantalla**, ya reducidos; las
 * variables CSS que el HUD escribe con esas medidas se aplican **dentro** de
 * la capa reducida, donde vuelven a reducirse. Con una escala de 0,6 la
 * columna de mandos se apartaba el sesenta por ciento de lo que ocupaba el
 * rincón, y la tarjeta de aviso caía encima de los botones de arriba.
 *
 * `offsetWidth` y `offsetHeight` no pasan por aquí: esos ya vienen en los
 * píxeles del propio elemento.
 */
export function aPxDelHud(raiz: Element, pxDePantalla: number): number {
  return pxDePantalla / escalaDe(raiz);
}

/**
 * La escala efectiva con la que se dibuja `raiz`; 1 si no hay ninguna.
 *
 * Con `zoom` y, donde no lo hay, con la escala de su `transform`: Firefox 98
 * no entiende `zoom`, y de pie con ratón, de 600 a 699 de ancho, el HUD se
 * dibuja ahí a escala con `transform: scale()` (ADR 0030, enmienda H307, la
 * línea de H311). `getBoundingClientRect` da las cajas ya escaladas por los
 * dos caminos, así que lo que se convierte se convierte igual.
 */
export function escalaDe(raiz: Element): number {
  const cs = getComputedStyle(raiz);
  const z = Number.parseFloat(cs.zoom);
  const zoom = Number.isFinite(z) && z > 0 ? z : 1;
  // «matrix(a, b, c, d, e, f)»: sin giro, «a» es la escala.
  const m = /^matrix\(([^,]+),/.exec(cs.transform ?? "");
  const t = m ? Number.parseFloat(m[1] ?? "") : 1;
  return zoom * (Number.isFinite(t) && t > 0 ? t : 1);
}

/**
 * Dónde empieza el rincón de avisos por la izquierda, en píxeles del HUD, o
 * nada si está vacío.
 *
 * Lo usa la lámpara de la torre para centrarse **en el hueco que queda a la
 * izquierda del rincón** y no en la pantalla entera: en una tablet de 1024 o
 * en un teléfono el rincón llega hasta el centro, y la lámpara tapaba la
 * tarjeta de la orden —«hold here» encima de «esperá a la luz»—.
 */
export function escribirRincon(raiz: HTMLElement): void {
  const rincon = raiz.querySelector(".rincon");
  if (!rincon) return;
  const c = rincon.getBoundingClientRect();
  /*
   * En quien lo lee y no en la raíz, como todas las medidas del HUD: ver
   * `ui/medidas-del-hud.ts`.
   */
  escribirMedida(raiz, "--rincon-alto", `${Math.round(aPxDelHud(raiz, c.height))}px`);
  /*
   * **Y lo que ocupa sin la frase de la tarjeta**, para la columna de mandos,
   * que va debajo del rincón donde hay alto. La columna se toca y no se mueve
   * por lo que se lee (ADR 0030, H28f): con la frase más larga de la tarjeta,
   * 234 letras, la columna bajaba hasta detrás del cuadro. Ahora se coloca
   * con la tarjeta en su dibujo; si la frase no cabe, el reparto la recoge
   * (`ui/reparto.ts`).
   */
  const senal = rincon.querySelector<HTMLElement>(".senal");
  let sobra = 0;
  if (senal && !senal.hidden && senal.offsetHeight > 0) {
    const cs = getComputedStyle(senal);
    const px = (v: string): number => Number.parseFloat(v) || 0;
    const sinFrase =
      Math.max(
        ...[".senal__dibujo", ".senal__tecla", ".senal__letra"].map(
          (s) => senal.querySelector<HTMLElement>(s)?.offsetHeight ?? 0,
        ),
      ) +
      px(cs.paddingTop) +
      px(cs.paddingBottom) +
      px(cs.borderTopWidth) +
      px(cs.borderBottomWidth);
    sobra = Math.max(0, senal.offsetHeight - sinFrase);
  }
  /*
   * **Y dónde acaba por la derecha la columna de la izquierda**, para la
   * cabina, donde el rincón vive a ese lado con el tutor debajo: el subtítulo
   * empieza a su lado y no encima de la tarjeta de la orden ni de la tecla
   * que toca. Lo más a la derecha de los dos que se vea.
   */
  const tutor = raiz.querySelector('[data-hud="tutor"]')?.getBoundingClientRect();
  const derecha = Math.max(
    c.width > 2 ? c.right : 0,
    tutor && tutor.width > 2 ? tutor.right : 0,
  );
  escribirMedidas(raiz, {
    "--rincon-alto-mandos": `${Math.round(aPxDelHud(raiz, c.height) - sobra)}px`,
    "--rincon-izquierda": c.width > 2 ? `${Math.round(aPxDelHud(raiz, c.left))}px` : null,
    "--rincon-derecha": derecha > 0 ? `${Math.round(aPxDelHud(raiz, derecha))}px` : null,
    "--columna-tope": topeDeLaColumna(raiz),
  });
}

/** Lo que se deja entre la columna de mandos y el cuadro, en píxeles del HUD. */
const ENCIMA_DEL_CUADRO = 8;

/**
 * **Hasta dónde puede bajar la columna de mandos**: el margen de arriba más
 * grande con el que acaba encima del cuadro —el asa incluida, que va por
 * delante y se lleva el toque— y dentro de la pantalla, en píxeles del HUD; o
 * nada si no hay columna (ADR 0030, enmienda H307, la línea de H309).
 *
 * La columna cuelga de lo que tiene encima —la barra, el rincón con la tarjeta
 * en su dibujo, la fila del aviso de pie— **sin saber dónde empieza el
 * cuadro**, y todo eso crece con lo que se lee: el cronómetro de la estima
 * alarga el rincón, y la radio alargaba la barra hasta que pasó a colgar de
 * ella sin estirarla (H315). De pie con el reactor, en 600 × 900 la
 * radio sola llevaba el freno, el tren, los aerofrenos y los flaps detrás del
 * asa; con el cronómetro y la orden más larga, en 500 × 800 el freno caía
 * debajo del asa, y en una de 1280 × 800 tumbada la tarjeta del destino salía
 * por debajo de la pantalla. Se había arreglado por piezas —la frase de la
 * tarjeta fuera de la cuenta (H28f), la columna en filas (H301), el HUD a
 * escala (H307)—, y cada pieza nueva encima la volvía a bajar. Así que la
 * columna lo sabe: baja lo que pide la hoja **hasta aquí**, y lo que se lee y
 * ya no cabe encima lo coloca el reparto, que es quien se aparta
 * (`ui/reparto.ts`).
 *
 * El cuadro se cuenta **subido** aunque esté recogido: se sube de un toque, y
 * la columna no puede quedar detrás ni saltar cuando se sube. Y solo lo que le
 * queda debajo: tumbado el cuadro va en el medio y la columna, al lado, hasta
 * el borde de la pantalla. No depende del margen que se escribe —ni el alto de
 * la columna, ni dónde empieza su fila, ni el cuadro—, así que escribirlo no
 * vuelve a cambiar la medida.
 */
function topeDeLaColumna(raiz: HTMLElement): string | null {
  const columna = raiz.querySelector<HTMLElement>(".hud__derecha");
  if (!columna || columna.offsetHeight <= 0) return null;
  const escala = escalaDe(raiz);
  const caja = columna.getBoundingClientRect();
  /*
   * Lo de dentro y no solo la caja, que en dos de fondo las tarjetas se salen;
   * pero solo lo que va con ella. Con el dedo el freno es de pulgar y va fijo
   * abajo a la derecha: contado, la columna medía hasta el borde y en la
   * tablet de 1280 × 800 subía hasta la barra, con la lámpara encima de la
   * tarjeta de la orden.
   */
  const piezas = [...columna.children]
    .filter((h) => !["fixed", "absolute"].includes(getComputedStyle(h).position))
    .map((h) => h.getBoundingClientRect())
    .filter((h) => h.width > 0 && h.height > 0);
  const izq = Math.min(caja.left, ...piezas.map((h) => h.left));
  const der = Math.max(caja.right, ...piezas.map((h) => h.right));
  const abajo = Math.max(caja.bottom, ...piezas.map((h) => h.bottom));
  const margen = Number.parseFloat(getComputedStyle(columna).marginTop) || 0;
  // Donde empezaría sin margen, en píxeles de pantalla: el principio de su fila.
  const sinMargen = caja.top - margen * escala;
  let suelo = window.innerHeight - 16 * escala;
  const cuadro = raiz.querySelector<HTMLElement>('[data-hud="cuadro"]');
  if (cuadro) {
    // Recogido baja con `transform`: se le quita para contarlo subido.
    const t = getComputedStyle(cuadro).transform;
    const baja =
      t && t !== "none" && typeof DOMMatrixReadOnly === "function"
        ? (new DOMMatrixReadOnly(t).m42 || 0) * escala
        : 0;
    for (const sel of ['[data-hud="cuadro-tirador"]', '[data-hud="tablero"]', '[data-hud="cuadro-tel"]']) {
      const pieza = cuadro.querySelector(sel)?.getBoundingClientRect();
      if (!pieza || pieza.width <= 0 || pieza.height <= 0) continue;
      if (Math.min(pieza.right, der) - Math.max(pieza.left, izq) <= 1) continue;
      suelo = Math.min(suelo, pieza.top - baja);
    }
  }
  const tope = (suelo - ENCIMA_DEL_CUADRO * escala - (abajo - caja.top) - sinMargen) / escala;
  return `${Math.max(0, Math.floor(tope))}px`;
}
