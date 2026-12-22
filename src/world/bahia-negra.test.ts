/**
 * **Bahía Negra, el último campo del norte, con lo que se decidió de él.**
 *
 * Entró con datos de cuatro fuentes —OurAirports, OpenStreetMap, el AD 3 del
 * AIP de la DINAC y el relieve medido— y lo que faltaba puesto a mano (ADR
 * 0010, enmienda H324). Las pruebas de todos los campos ya miran que las
 * cotas casen y que el circuito pase por encima del suelo; aquí se mira lo
 * propio de éste: que cada número sea el que se eligió y por qué, para que una
 * extracción nueva no lo cambie sin que nadie se entere.
 */
import { describe, expect, it } from "vitest";
import { AIRCRAFT } from "../flight/aircraft";
import { cabeEn, campoDe } from "../flight/cabe";
import { destinosPosibles, designador } from "../ui/hangar";
import { declinacion } from "../ui/carta/declinacion";
import { sinTorre } from "./aerodrome";
import { bomberosDe } from "./bomberos-publicados";
import { RUTAS_DE_PARAGUAY } from "./cobertura-de-teselas";
import { DESTACADOS, destacadosDesde } from "./lo-destacado";
import { PROXIMAMENTE } from "./proximamente";
import { destinosDe, scenarioById, vecesLejosDe } from "./scenarios";
import { esDura } from "./superficie";
import { umbralPublicado } from "./umbrales-publicados";

// Sin tipos de Node en el juego: el `fs` de la prueba, como en `cota-de-pista.test.ts`.
const fs = (
  globalThis as unknown as {
    process: { getBuiltinModule(nombre: string): unknown };
  }
).process.getBuiltinModule("node:fs") as {
  readFileSync(ruta: string, cod?: string): Uint8Array & string;
};

const BAHIA_NEGRA = scenarioById("bahia-negra");
const CONCEPCION = scenarioById("concepcion");
const ESTIGARRIBIA = scenarioById("estigarribia");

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

/** Lo que mide la pista dibujada entre sus dos puntas, m. */
function largoDibujado(): number {
  const eje = BAHIA_NEGRA.aerodrome!.runways[0]!.centerline;
  const [a, b] = [eje[0]!, eje[eje.length - 1]!];
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

describe("la pista, con su fuente", () => {
  const pista = BAHIA_NEGRA.aerodrome!.runways[0]!;

  it("la 02/20 del AD 3, cuarenta y cinco de ancho y de tierra con césped, que cuenta como blanda", () => {
    expect(designador(BAHIA_NEGRA).split("/").sort()).toEqual(["02", "20"]);
    expect(pista.widthM).toBe(45);
    expect(pista.surface).toBe("grass");
    expect(esDura(pista.surface)).toBe(false);
    expect(campoDe(BAHIA_NEGRA).superficie).toBe("hierba");
  });

  it("el número es el publicado, no el del rumbo de hoy, y la declinación del escenario los casa", () => {
    // 192° verdaderos: con la declinación de hoy (WMM2025) daría la 21.
    const rumbo = pista.thresholds["20"]!.headingTrue!;
    expect(rumbo).toBe(192);
    const hoy = -declinacion(-20.230777, -58.170455, 2026.97);
    expect(hoy).toBeGreaterThan(16);
    expect(hoy).toBeLessThan(17.5);
    expect(Math.round((rumbo + hoy) / 10)).toBe(21);
    // Con la del escenario, el HDG en final y el número pintado dicen lo mismo.
    expect(Math.round((rumbo + BAHIA_NEGRA.magneticVariation!) / 10)).toBe(20);
  });

  it("se dibuja y se despacha lo medido, 960 m, y no los mil del AD 3", () => {
    expect(Math.round(largoDibujado())).toBe(960);
    for (const cabecera of ["02", "20"]) {
      const u = umbralPublicado("SGBN", cabecera)!;
      expect(u.tora).toBe(960);
      expect(u.lda).toBe(960);
      expect(u.desplazado).toBe(0);
    }
    expect(campoDe(BAHIA_NEGRA).largo).toBeLessThanOrEqual(960);
  });

  it("las cotas de los umbrales, las del relieve medido, a un metro", () => {
    const cota = relieve("bahia-negra");
    const umbrales = { "02": 82, "20": 81 };
    for (const [nombre, elev] of Object.entries(umbrales)) {
      const u = pista.thresholds[nombre]!;
      expect(u.elevM, nombre).toBe(elev);
      expect(Math.abs(cota(u.xy![0], u.xy![1]) - elev), nombre).toBeLessThan(1);
    }
    // Y el campo, a la del punto más alto de la pista, que es la de la OACI.
    expect(BAHIA_NEGRA.aerodrome!.elevationM).toBe(82);
  });

  it("y el río, a la orilla: la lámina tres metros por debajo de la pista, y la orilla declarada", () => {
    expect(BAHIA_NEGRA.waterLevel).toBe(79);
    expect(BAHIA_NEGRA.orilla).toBe(2);
    expect(BAHIA_NEGRA.aerodrome!.elevationM! - BAHIA_NEGRA.waterLevel).toBeGreaterThanOrEqual(2);
  });

  it("sin nadie en la radio y sin bomberos: el AD 3 no le publica ni dependencia ni salvamento", () => {
    expect(sinTorre(BAHIA_NEGRA.aerodrome)).toBe(true);
    expect(BAHIA_NEGRA.aerodrome!.privado).toBeUndefined();
    expect(bomberosDe("SGBN")).toBe(0);
  });

  it("y con dónde salir y dónde volver: puestos y un punto de espera, puestos a mano", () => {
    const a = BAHIA_NEGRA.aerodrome!;
    expect(a.parkingPositions?.length).toBe(2);
    expect(a.holdingPositions?.length).toBe(1);
    expect(a.taxiways?.length).toBe(1);
  });
});

describe("qué aviones van", () => {
  const que = (esc: typeof BAHIA_NEGRA) =>
    AIRCRAFT.filter((a) => cabeEn(a, campoDe(esc)).cabe).map((a) => a.id);

  it("la avioneta y el biplano: al bimotor no le da la pista de tierra", () => {
    expect(que(BAHIA_NEGRA)).toEqual(["jaz-20", "jaz-25"]);
    const bimotor = AIRCRAFT.find((a) => a.id === "jaz-40")!;
    expect(cabeEn(bimotor, campoDe(BAHIA_NEGRA)).porQueNo).toBe("corta");
  });

  it("y ningún reactor: una pista de tierra de menos de un kilómetro", () => {
    for (const id of ["jaz-90", "jaz-110", "jaz-120"]) {
      const a = AIRCRAFT.find((x) => x.id === id)!;
      expect(cabeEn(a, campoDe(BAHIA_NEGRA)).cabe, id).toBe(false);
    }
  });
});

describe("las rutas", () => {
  it("Bahía Negra–Concepción en los dos sentidos, y de Mariscal Estigarribia a Bahía Negra", () => {
    // Y Fuerte Olimpo, río abajo, desde que entró (enmienda H326).
    expect(destinosDe(BAHIA_NEGRA)).toEqual(["concepcion", "estigarribia", "fuerte-olimpo"]);
    expect(destinosDe(CONCEPCION)).toContain("bahia-negra");
    expect(destinosDe(ESTIGARRIBIA)).toContain("bahia-negra");
  });

  it("y caben en el mundo de cada uno, con los nueve kilómetros de aproximar", () => {
    const R = 6371008;
    const eje = (desde: typeof BAHIA_NEGRA, hasta: typeof BAHIA_NEGRA) => {
      const a = desde.aerodrome!.origin;
      const b = hasta.aerodrome!.origin;
      const dy = ((b.lat - a.lat) * Math.PI * R) / 180;
      const dx = ((b.lon - a.lon) * Math.PI * R * Math.cos((a.lat * Math.PI) / 180)) / 180;
      return Math.max(Math.abs(dx), Math.abs(dy));
    };
    for (const [desde, hasta] of [
      [BAHIA_NEGRA, CONCEPCION],
      [BAHIA_NEGRA, ESTIGARRIBIA],
      [CONCEPCION, BAHIA_NEGRA],
      [ESTIGARRIBIA, BAHIA_NEGRA],
    ] as const) {
      const mitad = (desde.size * vecesLejosDe(desde)) / 2;
      expect(eje(desde, hasta) + 9000, `${desde.id} → ${hasta.id}`).toBeLessThanOrEqual(mitad);
    }
    // Y ninguno pasa de los 748 km medidos en el ADR 0010.
    for (const esc of [BAHIA_NEGRA, CONCEPCION]) {
      expect(esc.size * vecesLejosDe(esc)).toBeLessThanOrEqual(748000);
    }
  });

  it("las dos se pueden volar en avioneta", () => {
    const avioneta = AIRCRAFT.find((a) => a.id === "jaz-20")!;
    expect(destinosPosibles(BAHIA_NEGRA, avioneta).map((d) => d.id)).toEqual(
      expect.arrayContaining(["concepcion", "estigarribia"]),
    );
    expect(destinosPosibles(CONCEPCION, avioneta).map((d) => d.id)).toContain("bahia-negra");
    expect(destinosPosibles(ESTIGARRIBIA, avioneta).map((d) => d.id)).toContain("bahia-negra");
  });

  it("y sus teselas, en el plan de Paraguay", () => {
    const tiene = (a: string, b: string) =>
      RUTAS_DE_PARAGUAY.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
    expect(tiene("SGCO", "SGBN")).toBe(true);
    expect(tiene("SGME", "SGBN")).toBe(true);
  });

  it("ya no es «próximamente», y el río Paraguay se señala hasta allí", () => {
    expect(PROXIMAMENTE.some((p) => p.ciudad === "Bahía Negra")).toBe(false);
    const rio = DESTACADOS.find((d) => d.clave === "rio-paraguay")!;
    const masAlNorte = Math.max(...rio.puntos.map((p) => p[0]));
    expect(masAlNorte).toBeGreaterThan(-20.23);
    expect(destacadosDesde(BAHIA_NEGRA.aerodrome!.origin).some((h) => h.clave === "rio-paraguay")).toBe(true);
  });

  it("y la boca del río Negro, con el hito de las tres fronteras, a seis kilómetros y medio al norte", () => {
    const hito = destacadosDesde(BAHIA_NEGRA.aerodrome!.origin).find((h) => h.clave === "rio-negro")!;
    expect(hito).toBeDefined();
    const lejos = Math.hypot(hito.x, hito.z);
    expect(lejos).toBeGreaterThan(6000);
    expect(lejos).toBeLessThan(7000);
    // Al norte: la z del mundo es el sur.
    expect(hito.z).toBeLessThan(0);
  });
});
