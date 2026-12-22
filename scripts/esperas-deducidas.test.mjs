/**
 * **La doble raya deducida, a la distancia de su pista** (H330). Ver
 * `esperas-deducidas.mjs`.
 *
 * La regla, con la tabla 3-2 del Anexo 14 en sus tres filas y sus cuatro
 * claves; la deducción sobre una pista y una calle de laboratorio; y los
 * ficheros de los campos, que tienen que estar como los deja la regla: si
 * alguien la cambia y no vuelve a pasar `rehacer-esperas.mjs`, aquí se ve.
 */
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  aLaLinea,
  claveDeLargo,
  distanciaDeEspera,
  esperaDeducida,
  largoDelEje,
  segunLaTabla,
  tipoDePista,
} from "./esperas-deducidas.mjs";

/** Una pista norte-sur de `largo` metros, centrada en el origen. */
const pista = (largo, ref = "18/36", extra = {}) => ({
  ref,
  widthM: 30,
  centerline: [
    [0, largo / 2],
    [0, -largo / 2],
  ],
  ...extra,
});
/** Una calle que sale del eje hacia el este, de `largo` metros. */
const calle = (largo) => ({ ref: "A", path: [[0, 0], [largo / 2, 0], [largo, 0]] });

describe("la clave de la pista por su largo (tabla 1-1)", () => {
  it("con los cortes de la tabla: 800, 1.200 y 1.800 m", () => {
    expect([500, 799, 800, 1199, 1200, 1799, 1800, 3500].map(claveDeLargo)).toEqual([
      1, 1, 2, 2, 3, 3, 4, 4,
    ]);
  });
});

describe("la distancia de la tabla 3-2", () => {
  it("pista visual de clave 1 o 2: 30 y 40 m", () => {
    expect(distanciaDeEspera(700, "visual")).toBe(30);
    expect(distanciaDeEspera(972, "visual")).toBe(40);
  });
  it("pista visual de clave 3 o 4: 55 y 75 m", () => {
    expect(distanciaDeEspera(1500, "visual")).toBe(55);
    expect(distanciaDeEspera(1850, "visual")).toBe(75);
  });
  it("pista de precisión de clave 3 o 4: los noventa de antes", () => {
    expect(distanciaDeEspera(1500, "precision")).toBe(90);
    expect(distanciaDeEspera(3400, "precision")).toBe(90);
  });
  it("y de no precisión, y de precisión de clave 1 o 2", () => {
    expect(distanciaDeEspera(700, "noPrecision")).toBe(40);
    expect(distanciaDeEspera(1500, "noPrecision")).toBe(75);
    expect(distanciaDeEspera(1000, "precision")).toBe(60);
  });
  it("sin saber qué pista es, la visual", () => {
    expect(distanciaDeEspera(1000, undefined)).toBe(40);
  });
});

describe("qué pista es, por lo publicado", () => {
  const delFichero = (icao) =>
    JSON.parse(readFileSync(`data/aerodromes/${icao.toLowerCase()}.aero.json`, "utf8"));
  it("Asunción, Guaraní, Encarnación y Estigarribia, de precisión por su ILS", () => {
    for (const icao of ["SGAS", "SGES", "SGEN", "SGME"]) {
      const [principal] = delFichero(icao).runways;
      expect(tipoDePista(icao, principal), icao).toBe("precision");
    }
  });
  it("Pedro Juan Caballero, de no precisión por sus dos RNP", () => {
    expect(tipoDePista("SGPJ", delFichero("SGPJ").runways[0])).toBe("noPrecision");
  });
  it("Vallemí, Fuerte Olimpo y Concepción, visuales", () => {
    for (const icao of ["SGVM", "SGOL", "SGCO"])
      expect(tipoDePista(icao, delFichero(icao).runways[0]), icao).toBe("visual");
  });
  it("y un campo sin AIP, visual salvo que su fichero traiga luces de precisión", () => {
    expect(tipoDePista("XXXX", pista(1000))).toBe("visual");
    const conLuces = pista(1000, "18/36", {
      thresholds: { "36": { approachLights: { sistema: "precision1", largo: 900 } } },
    });
    expect(tipoDePista("XXXX", conLuces)).toBe("precision");
  });
});

describe("la deducción", () => {
  const distancias = (esperas, r) => esperas.map((h) => Math.round(aLaLinea(h.xy, r.centerline)));
  it("clave 1 o 2, visual: la raya a 40 m del eje, no a 90", () => {
    const r = pista(1000);
    const [h, ...resto] = esperaDeducida([calle(150)], [r], segunLaTabla("XXXX"));
    expect(resto).toEqual([]);
    expect(distancias([h], r)).toEqual([40]);
    expect(h.source).toBe("derivado");
  });
  it("clave 3 o 4, visual: a 55 y a 75 m", () => {
    for (const [largo, metros] of [
      [1500, 55],
      [2000, 75],
    ]) {
      const r = pista(largo);
      expect(distancias(esperaDeducida([calle(150)], [r], segunLaTabla("XXXX")), r)).toEqual([metros]);
    }
  });
  it("clave 3 o 4, de precisión: a 90 m", () => {
    const r = pista(2000, "18/36", { thresholds: { "18": { approachLights: { sistema: "precision2" } } } });
    expect(distancias(esperaDeducida([calle(150)], [r], segunLaTabla("XXXX")), r)).toEqual([90]);
  });
  it("y donde la calle no llega a esa distancia, la raya va donde acaba", () => {
    const r = pista(2000, "18/36", { thresholds: { "18": { approachLights: { sistema: "precision1" } } } });
    expect(distancias(esperaDeducida([calle(60)], [r], segunLaTabla("XXXX")), r)).toEqual([60]);
  });
});

describe("los ficheros de los campos, como los deja la regla", () => {
  /*
   * Cuatro Vientos se deja como estaba, a noventa: es de clave 3, y la tabla
   * da 55 si es visual y 75 si es de no precisión, que con su NDB propio no se
   * puede descartar sin su lista de cartas; y sus dos pistas paralelas, con
   * calles cortas entre las dos, juntan en una sola raya esperas de calles
   * distintas. Ver la enmienda H330 del ADR 0010.
   */
  const SE_DEJAN = new Set(["lecu"]);
  const campos = readdirSync("data/aerodromes")
    .filter((f) => f.endsWith(".aero.json"))
    .map((f) => [f.replace(".aero.json", ""), JSON.parse(readFileSync(`data/aerodromes/${f}`, "utf8"))])
    .filter(([, d]) => (d.holdingPositions ?? []).some((h) => h.source === "derivado"));

  it("hay campos con esperas deducidas que mirar", () => {
    expect(campos.map(([f]) => f)).toEqual(expect.arrayContaining(["sgas", "sgol", "sgvm", "sgpj", "sgco"]));
  });
  it.each(campos.filter(([f]) => !SE_DEJAN.has(f)))("%s: deducir otra vez da lo mismo", (f, d) => {
    const icao = d.id ?? f.toUpperCase();
    const derivadas = d.holdingPositions.filter((h) => h.source === "derivado");
    expect(esperaDeducida(d.taxiways, d.runways, segunLaTabla(icao))).toEqual(derivadas);
  });
  it("Vallemí y Fuerte Olimpo, a cuarenta metros del eje", () => {
    for (const f of ["sgvm", "sgol"]) {
      const d = campos.find(([g]) => g === f)?.[1];
      const [h] = d.holdingPositions;
      expect(largoDelEje(d.runways[0])).toBeLessThan(1200);
      expect(aLaLinea(h.xy, d.runways[0].centerline), f).toBeCloseTo(40, 0);
    }
  });
});
