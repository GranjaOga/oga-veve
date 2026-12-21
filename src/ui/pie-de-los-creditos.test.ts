/**
 * El pie de los créditos, comprobado sobre el texto que produce, como la
 * concha: el navegador de verdad lo pone `verificar-acceso.mjs`, que abre los
 * créditos y mide contraste, foco y nombres.
 */

import { afterEach, describe, expect, it, vi } from "vitest";
import { setLocale } from "../i18n";
import { CODIGO, CORREO, GRANJA, pieDeLosCreditos } from "./pie-de-los-creditos";

/*
 * `setLocale` le pone el idioma a la página, y aquí no hay página: se le da
 * una de mentira, y la vuelta al castellano se hace todavía con ella puesta.
 */
afterEach(() => {
  vi.stubGlobal("document", { documentElement: {} });
  setLocale("es-PY");
  vi.unstubAllGlobals();
});

describe("el pie de los créditos", () => {
  it("firma con la granja y da su correo", () => {
    const html = pieDeLosCreditos();
    expect(GRANJA).toBe("https://granjaoga.com/");
    expect(CORREO).toBe("hola@granjaoga.com");
    expect(html).toContain(`href="${GRANJA}"`);
    expect(html).toContain("Óga Veve, de Granja Óga");
    expect(html).not.toContain("·");
    expect(html).toContain(`href="mailto:${CORREO}"`);
  });

  /*
   * El código, con su repositorio en la organización de la granja. Y nada
   * más: ni sello de seguridad de fuera ni fila de redes.
   */
  it("lleva al código, y nada más: ni sello ni redes", () => {
    expect(CODIGO).toBe("https://github.com/GranjaOga/oga-veve");
    const enlaces = [...pieDeLosCreditos().matchAll(/<a\s([^>]*)>/g)].map((m) => m[1] ?? "");
    expect(enlaces).toHaveLength(3);
    expect(pieDeLosCreditos()).toContain(`href="${CODIGO}"`);
    expect(pieDeLosCreditos()).not.toMatch(/<ul|<svg|rel="me|sello/);
  });

  /*
   * La web y el código, en otra pestaña: en la misma se llevarían el vuelo a
   * medias. El correo no, que no saca del juego.
   */
  it("abre fuera la web, y el correo no", () => {
    for (const a of [...pieDeLosCreditos().matchAll(/<a\s([^>]*)>/g)].map((m) => m[1] ?? "")) {
      if (a.includes("mailto:")) expect(a).not.toContain("target=");
      else expect(a).toContain('target="_blank"');
    }
  });

  it("en inglés dice lo mismo", () => {
    vi.stubGlobal("document", { documentElement: {} });
    setLocale("en");
    const html = pieDeLosCreditos();
    expect(html).toContain("Óga Veve, by Granja Óga");
    expect(html).not.toContain("·");
  });
});
