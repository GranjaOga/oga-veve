/**
 * **Los dos campos de la yerba, con lo que se decidió de cada uno.**
 *
 * Coronel Oviedo y Villarrica entraron con datos de tres fuentes y lo que
 * faltaba puesto a mano (ADR 0010, enmienda H321). Las pruebas de todos los
 * campos ya miran que las cotas casen y que el circuito pase por encima del
 * suelo; aquí se mira lo propio de estos dos: que cada número sea el que se
 * eligió y por qué, para que una extracción nueva no lo cambie sin que nadie
 * se entere.
 */
import { describe, expect, it } from "vitest";
import { AIRCRAFT } from "../flight/aircraft";
import { cabeEn, campoDe } from "../flight/cabe";
import { destinosPosibles, designador } from "../ui/hangar";
import { sinTorre } from "./aerodrome";
import { DESTACADOS } from "./lo-destacado";
import { destinosDe, scenarioById } from "./scenarios";
import { esDura } from "./superficie";

// Sin tipos de Node en el juego: el `fs` de la prueba, como en `cota-de-pista.test.ts`.
const fs = (
  globalThis as unknown as {
    process: { getBuiltinModule(nombre: string): unknown };
  }
).process.getBuiltinModule("node:fs") as {
  readFileSync(ruta: string, cod?: string): Uint8Array & string;
};

const CORONEL_OVIEDO = scenarioById("coronel-oviedo");
const VILLARRICA = scenarioById("villarrica");

/** La cota del relieve medido de un escenario, en coordenadas del fichero (x al este, y al norte). */
function relieve(id: string): (x: number, y: number) => number {
  const meta = JSON.parse(fs.readFileSync(`data/terrain/${id}.json`, "utf8")) as { tamanoM: number };
  const b = fs.readFileSync(`data/terrain/${id}.bin`);
  const d = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  const res = Math.round(Math.sqrt(d.length));
  const paso = meta.tamanoM / (res - 1);
  const mitad = meta.tamanoM / 2;
  const en = (f: number, c: number) =>
    d[Math.min(res - 1, Math.max(0, f)) * res + Math.min(res - 1, Math.max(0, c))]!;
  return (x, y) => {
    const fc = (x + mitad) / paso;
    const ff = (-y + mitad) / paso;
    const c0 = Math.floor(fc);
    const f0 = Math.floor(ff);
    const tc = fc - c0;
    const tf = ff - f0;
    return (
      (en(f0, c0) * (1 - tc) + en(f0, c0 + 1) * tc) * (1 - tf) +
      (en(f0 + 1, c0) * (1 - tc) + en(f0 + 1, c0 + 1) * tc) * tf
    );
  };
}

describe("las dos pistas, con su fuente", () => {
  it("Coronel Oviedo: la 03/21 de asfalto y treinta de ancho del AD 3", () => {
    const pista = CORONEL_OVIEDO.aerodrome!.runways[0]!;
    expect(designador(CORONEL_OVIEDO).split("/").sort()).toEqual(["03", "21"]);
    expect(pista.surface).toBe("asphalt");
    expect(pista.widthM).toBe(30);
    expect(esDura(pista.surface)).toBe(true);
  });

  it("Villarrica: la 17/35 de tierra, que cuenta como blanda", () => {
    const pista = VILLARRICA.aerodrome!.runways[0]!;
    expect(Object.keys(pista.thresholds).sort()).toEqual(["17", "35"]);
    expect(pista.surface).toBe("unpaved");
    expect(esDura(pista.surface)).toBe(false);
    expect(campoDe(VILLARRICA).superficie).toBe("hierba");
    // El número sale del rumbo con la declinación de hoy: 152,8° y 15,6° W.
    const rumbo = pista.thresholds["17"]!.headingTrue!;
    expect(Math.round((rumbo + 15.6) / 10)).toBe(17);
  });

  it("las cotas de los umbrales, las del relieve medido, a un metro", () => {
    for (const [esc, umbrales] of [
      [CORONEL_OVIEDO, { "03": 152, "21": 142 }],
      [VILLARRICA, { "17": 133, "35": 140 }],
    ] as const) {
      const cota = relieve(esc.id);
      const pista = esc.aerodrome!.runways[0]!;
      for (const [nombre, elev] of Object.entries(umbrales)) {
        const u = pista.thresholds[nombre]!;
        expect(u.elevM, `${esc.id} ${nombre}`).toBe(elev);
        expect(Math.abs(cota(u.xy![0], u.xy![1]) - elev), `${esc.id} ${nombre}`).toBeLessThan(1);
      }
      // Y el campo, a la del punto más alto de la pista, que es la de la OACI.
      expect(esc.aerodrome!.elevationM).toBe(Math.max(...Object.values(umbrales)));
    }
  });

  it("los dos, sin nadie en la radio", () => {
    expect(sinTorre(CORONEL_OVIEDO.aerodrome)).toBe(true);
    expect(sinTorre(VILLARRICA.aerodrome)).toBe(true);
    expect(CORONEL_OVIEDO.aerodrome!.privado).toBeUndefined();
    expect(VILLARRICA.aerodrome!.privado).toBeUndefined();
  });

  it("y con dónde salir y dónde volver: puestos y un punto de espera", () => {
    for (const esc of [CORONEL_OVIEDO, VILLARRICA]) {
      expect(esc.aerodrome!.parkingPositions?.length, esc.id).toBeGreaterThanOrEqual(2);
      expect(esc.aerodrome!.holdingPositions?.length, esc.id).toBeGreaterThanOrEqual(1);
    }
  });
});

describe("qué aviones van", () => {
  const que = (esc: typeof CORONEL_OVIEDO) =>
    AIRCRAFT.filter((a) => cabeEn(a, campoDe(esc)).cabe).map((a) => a.id);

  it("a Coronel Oviedo, la avioneta, el biplano y el bimotor", () => {
    expect(que(CORONEL_OVIEDO)).toEqual(["jaz-20", "jaz-25", "jaz-40"]);
  });

  it("a Villarrica, la avioneta y el biplano: al bimotor no le da la tierra", () => {
    expect(que(VILLARRICA)).toEqual(["jaz-20", "jaz-25"]);
    const bimotor = AIRCRAFT.find((a) => a.id === "jaz-40")!;
    expect(cabeEn(bimotor, campoDe(VILLARRICA)).porQueNo).toBe("corta");
  });

  it("y ningún reactor en ninguno de los dos", () => {
    for (const id of ["jaz-90", "jaz-110", "jaz-120"]) {
      const a = AIRCRAFT.find((x) => x.id === id)!;
      expect(cabeEn(a, campoDe(CORONEL_OVIEDO)).cabe, id).toBe(false);
      expect(cabeEn(a, campoDe(VILLARRICA)).cabe, id).toBe(false);
    }
  });
});

describe("las rutas", () => {
  it("Coronel Oviedo–Villarrica en los dos sentidos, y los dos con Asunción", () => {
    expect(destinosDe(CORONEL_OVIEDO)).toEqual(["villarrica", "pettirossi"]);
    expect(destinosDe(VILLARRICA)).toEqual(["coronel-oviedo", "pettirossi"]);
    expect(destinosDe(scenarioById("pettirossi"))).toEqual(
      expect.arrayContaining(["coronel-oviedo", "villarrica"]),
    );
  });

  it("y la de la yerba se puede volar en avioneta", () => {
    const avioneta = AIRCRAFT.find((a) => a.id === "jaz-20")!;
    expect(destinosPosibles(CORONEL_OVIEDO, avioneta).map((d) => d.id)).toContain("villarrica");
    expect(destinosPosibles(VILLARRICA, avioneta).map((d) => d.id)).toContain("coronel-oviedo");
  });

  it("y el Ybytyruzú, que es la pared del vuelo, está en lo que se señala", () => {
    expect(DESTACADOS.some((d) => d.clave === "tres-kandu")).toBe(true);
  });
});
