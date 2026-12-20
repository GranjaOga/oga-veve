/**
 * El reloj del cronómetro, como lo escribe un cronómetro: minutos y segundos,
 * y con la hora delante si pasa de una, que el cruce del Chaco a estima dura
 * hora y media con la avioneta (ADR 0037, enmienda H317).
 */
import { describe, expect, it } from "vitest";
import { minutosYSegundos, rumboDeTresCifras } from "./cronometro";

describe("el reloj del cronómetro", () => {
  it("en minutos y segundos por debajo de la hora", () => {
    expect(minutosYSegundos(7)).toBe("0:07");
    expect(minutosYSegundos(18 * 60 + 54)).toBe("18:54");
    expect(minutosYSegundos(3599)).toBe("59:59");
  });

  it("y con la hora delante desde la hora, nunca «99:07»", () => {
    expect(minutosYSegundos(3600)).toBe("1:00:00");
    expect(minutosYSegundos(99 * 60 + 7)).toBe("1:39:07");
    expect(minutosYSegundos(2 * 3600 + 5 * 60 + 9)).toBe("2:05:09");
  });

  it("sin negativos ni décimas: redondea hacia arriba, como una cuenta atrás", () => {
    expect(minutosYSegundos(-3)).toBe("0:00");
    expect(minutosYSegundos(59.2)).toBe("1:00");
  });

  it("y el rumbo en tres cifras", () => {
    expect(rumboDeTresCifras(124)).toBe("124");
    expect(rumboDeTresCifras(5)).toBe("005");
    expect(rumboDeTresCifras(0)).toBe("360");
  });
});
