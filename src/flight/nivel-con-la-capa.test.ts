/**
 * **El nivel de un vuelo visual con la capa del día**: dentro, por debajo,
 * por encima y sin capa (ADR 0037, H328). La regla, copiada aquí de su
 * fuente para que el código no se dé la razón a sí mismo: trescientos metros
 * de distancia vertical a las nubes (OACI, Anexo 2, tabla 3-1; SERA.5001), y
 * por encima solo con una capa que no tape más de cuatro octavos (RAAC 91,
 * 91.155 a) 1)).
 */

import { describe, expect, it } from "vitest";
import { AIRCRAFT } from "./aircraft";
import { frenteALaCapa, guardaLaNube } from "./nivel-con-la-capa";
import { cruceroDelPlan, rutaDe, type Fijo } from "./ruta";
import type { CapaDeNubes } from "../world/capa-de-nubes";

const PIE = 0.3048;
const MILLA = 1852;
const f = (nombre: string, este: number, papel: Fijo["papel"] = "ruta"): Fijo => ({
  nombre,
  x: este * MILLA,
  z: 0,
  papel,
  minima: null,
});

/** La capa de Estigarribia: 1.800 m sobre su pista, de 168 m, y 450 de grosor. */
const CHACO: CapaDeNubes = { base: 1968, techo: 2418, tapadura: 0.45 };
const biplano = AIRCRAFT.find((a) => a.id === "jaz-25")!;
const avioneta = AIRCRAFT.find((a) => a.id === "jaz-20")!;
const bimotor = AIRCRAFT.find((a) => a.id === "jaz-40")!;

/** Una ruta recta hacia el este, la de los niveles impares: 1.500, 3.500, 5.500… */
const AL_ESTE = rutaDe([f("A", 0, "despegue"), f("B", 90), f("C", 175, "umbral")], 0);

function nivel(a: typeof biplano, capa: CapaDeNubes | null, conFicha = true): number {
  return Math.round(
    cruceroDelPlan(
      AL_ESTE,
      {
        techo: a.alturaDeCrucero,
        cotaDeSalida: 0,
        declinacion: 0,
        visual: a.reglasDeVuelo === "visual",
        capa,
        ...(conFicha ? { ficha: a } : {}),
      },
      null,
    ) / PIE,
  );
}

describe("dónde queda un nivel respecto de la capa", () => {
  it("sin capa, todo libre", () => {
    expect(frenteALaCapa(2286, null)).toBe("libre");
    expect(guardaLaNube(2286, undefined)).toBe(true);
  });

  it("dentro de la capa, y a menos de trescientos metros por debajo o por encima, en la nube", () => {
    expect(frenteALaCapa(7500 * PIE, CHACO)).toBe("en-la-nube");
    expect(frenteALaCapa(CHACO.base - 299, CHACO)).toBe("en-la-nube");
    expect(frenteALaCapa(CHACO.techo + 299, CHACO)).toBe("en-la-nube");
    // 5.500 ft quedan a 292 m de la base: no llegan a los trescientos.
    expect(frenteALaCapa(5500 * PIE, CHACO)).toBe("en-la-nube");
  });

  it("a trescientos metros por debajo de la base, libre", () => {
    expect(frenteALaCapa(CHACO.base - 300, CHACO)).toBe("libre");
    expect(frenteALaCapa(3500 * PIE, CHACO)).toBe("libre");
  });

  it("a trescientos por encima del techo, encima si la capa deja ver el suelo, y si tapa más de cuatro octavos no", () => {
    expect(frenteALaCapa(CHACO.techo + 300, CHACO)).toBe("encima");
    expect(guardaLaNube(9500 * PIE, CHACO)).toBe(true);
    expect(frenteALaCapa(CHACO.techo + 300, { ...CHACO, tapadura: 0.5 })).toBe("encima");
    expect(frenteALaCapa(CHACO.techo + 300, { ...CHACO, tapadura: 0.75 })).toBe("encima-sin-suelo");
    expect(guardaLaNube(9500 * PIE, { ...CHACO, tapadura: 1 })).toBe(false);
  });
});

describe("el crucero del plan de un vuelo visual con la capa", () => {
  it("el biplano, que sin capa sube a 7.500 ft, con la del Chaco va a 3.500, por debajo", () => {
    expect(nivel(biplano, null)).toBe(7500);
    expect(nivel(biplano, CHACO)).toBe(3500);
  });

  it("la avioneta, que va a 9.500 por encima de la capa del Chaco, no cambia", () => {
    expect(nivel(avioneta, null)).toBe(9500);
    expect(nivel(avioneta, CHACO)).toBe(9500);
  });

  it("si la capa tapa más de cuatro octavos, la avioneta no va por encima: baja por debajo", () => {
    const rota = { ...CHACO, tapadura: 0.75 };
    expect(nivel(avioneta, rota)).toBe(3500);
  });

  it("sin la ficha, el de la regla de la distancia, también fuera de la nube", () => {
    const sinCapa = nivel(biplano, null, false);
    const capa: CapaDeNubes = { base: sinCapa * PIE - 100, techo: sinCapa * PIE + 350, tapadura: 0.45 };
    const conCapa = nivel(biplano, capa, false);
    expect(conCapa).not.toBe(sinCapa);
    expect(conCapa).toBeGreaterThan(0);
    expect(guardaLaNube(conCapa * PIE, capa)).toBe(true);
  });

  it("si ningún nivel guarda la nube, el plan no tiene nivel: no se inventa uno", () => {
    const niebla: CapaDeNubes = { base: 14, techo: 464, tapadura: 0.9 };
    expect(nivel(biplano, niebla)).toBe(0);
    expect(nivel(avioneta, niebla)).toBe(0);
    expect(nivel(biplano, niebla, false)).toBe(0);
  });

  it("los vuelos por instrumentos no miran la capa", () => {
    expect(nivel(bimotor, CHACO)).toBe(nivel(bimotor, null));
    expect(nivel(bimotor, { base: 14, techo: 464, tapadura: 0.9 })).toBe(nivel(bimotor, null));
  });
});
