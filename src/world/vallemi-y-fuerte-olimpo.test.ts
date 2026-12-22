/**
 * **Vallemí y Fuerte Olimpo, los dos campos que quedaban del norte, con lo que
 * se decidió de ellos.**
 *
 * Entraron con datos de cuatro fuentes —OurAirports, OpenStreetMap, el AD 3
 * del AIP de la DINAC y el relieve medido— y lo que faltaba puesto a mano
 * (ADR 0010, enmienda H326). Las pruebas de todos los campos ya miran que las
 * cotas casen y que el circuito pase por encima del suelo; aquí se mira lo
 * propio de éstos: que cada número sea el que se eligió y por qué, para que
 * una extracción nueva no lo cambie sin que nadie se entere.
 */
import { describe, expect, it } from "vitest";
import { AIRCRAFT } from "../flight/aircraft";
import { cabeEn, campoDe } from "../flight/cabe";
import { destinosPosibles, designador } from "../ui/hangar";
import { declinacion } from "../ui/carta/declinacion";
import { esAfis, sinTorre } from "./aerodrome";
import { bomberosDe } from "./bomberos-publicados";
import { RUTAS_DE_PARAGUAY } from "./cobertura-de-teselas";
import { RADIO } from "./frecuencias-publicadas";
import { destacadosDesde } from "./lo-destacado";
import { PROXIMAMENTE } from "./proximamente";
import { destinosDe, scenarioById, vecesLejosDe, type Scenario } from "./scenarios";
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

const VALLEMI = scenarioById("vallemi");
const FUERTE_OLIMPO = scenarioById("fuerte-olimpo");
const CONCEPCION = scenarioById("concepcion");
const BAHIA_NEGRA = scenarioById("bahia-negra");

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
function largoDibujado(esc: Scenario): number {
  const eje = esc.aerodrome!.runways[0]!.centerline;
  const [a, b] = [eje[0]!, eje[eje.length - 1]!];
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

describe("Vallemí, con su fuente", () => {
  const pista = VALLEMI.aerodrome!.runways[0]!;

  it("la 17/35 de OurAirports, de hormigón y veinte de ancho como dice el AD 3", () => {
    expect(designador(VALLEMI).split("/").sort()).toEqual(["17", "35"]);
    expect(pista.widthM).toBe(20);
    expect(pista.surface).toBe("concrete");
    expect(esDura(pista.surface)).toBe(true);
  });

  it("el número cae en la raya con la declinación de hoy, y la del escenario lo casa con el HDG", () => {
    const rumbo = pista.thresholds["17"]!.headingTrue!;
    expect(rumbo).toBeCloseTo(158.8, 1);
    const hoy = -declinacion(-22.159371, -57.942395, 2026.97);
    expect(hoy).toBeGreaterThan(16);
    expect(hoy).toBeLessThan(17);
    // 175°: a medio grado de la raya entre la 17 y la 18.
    expect(Math.abs(rumbo + hoy - 175)).toBeLessThan(1);
    expect(Math.round((rumbo + VALLEMI.magneticVariation!) / 10)).toBe(17);
  });

  it("se dibuja y se despacha de punta a punta de OurAirports, que casa con los 1.200 del AD 3", () => {
    expect(Math.round(largoDibujado(VALLEMI))).toBe(1193);
    for (const cabecera of ["17", "35"]) {
      const u = umbralPublicado("SGVM", cabecera)!;
      expect(u.tora).toBe(1193);
      expect(u.lda).toBe(1193);
    }
    // Y los umbrales, en las puntas de la pista dibujada.
    const eje = pista.centerline;
    expect(pista.thresholds["17"]!.xy).toEqual(eje[0]);
    expect(pista.thresholds["35"]!.xy).toEqual(eje[eje.length - 1]);
  });

  it("las cotas, las del relieve medido, a un metro", () => {
    const cota = relieve("vallemi");
    for (const [nombre, elev] of Object.entries({ "17": 81, "35": 81 })) {
      const u = pista.thresholds[nombre]!;
      expect(u.elevM, nombre).toBe(elev);
      expect(Math.abs(cota(u.xy![0], u.xy![1]) - elev), nombre).toBeLessThan(1);
    }
    expect(VALLEMI.aerodrome!.elevationM).toBe(81);
  });

  it("el río, a la orilla: la lámina diez metros por debajo de la pista", () => {
    expect(VALLEMI.waterLevel).toBe(71);
    expect(VALLEMI.orilla).toBe(8);
    expect(VALLEMI.aerodrome!.elevationM! - VALLEMI.waterLevel).toBeGreaterThanOrEqual(8);
  });

  it("con un AFIS en la radio, el del AD 3, y sin bomberos", () => {
    expect(esAfis(VALLEMI.aerodrome)).toBe(true);
    expect(sinTorre(VALLEMI.aerodrome)).toBe(false);
    const radio = RADIO["SGVM"]!;
    expect(radio.servicios[0]!.servicio).toBe("AFIS");
    expect(radio.servicios[0]!.frecuencias[0]!.mhz).toBe(122.5);
    expect(bomberosDe("SGVM")).toBe(0);
  });

  it("y con dónde salir y dónde volver: dos puestos a mano en la plataforma de OpenStreetMap", () => {
    const a = VALLEMI.aerodrome!;
    expect(a.parkingPositions?.length).toBe(2);
    expect(a.aprons?.length).toBe(1);
    expect(a.taxiways?.length).toBe(1);
  });
});

describe("Fuerte Olimpo, con su fuente", () => {
  const pista = FUERTE_OLIMPO.aerodrome!.runways[0]!;

  it("la 05/23 de hormigón de OpenStreetMap y OurAirports, y no el césped del AD 3", () => {
    expect(designador(FUERTE_OLIMPO).split("/").sort()).toEqual(["05", "23"]);
    expect(pista.surface).toBe("concrete");
    expect(pista.widthM).toBe(23.8);
  });

  it("el número y la brújula ya dicen lo mismo con la declinación de hoy", () => {
    const rumbo = pista.thresholds["23"]!.headingTrue!;
    const hoy = -declinacion(-21.045724, -57.882935, 2026.97);
    expect(Math.round((rumbo + hoy) / 10)).toBe(23);
    expect(Math.round((rumbo + FUERTE_OLIMPO.magneticVariation!) / 10)).toBe(23);
  });

  it("se dibuja y se despacha lo que se ve: 972 m entre las puntas", () => {
    expect(Math.round(largoDibujado(FUERTE_OLIMPO))).toBe(972);
    for (const cabecera of ["05", "23"]) {
      const u = umbralPublicado("SGOL", cabecera)!;
      expect(u.tora).toBe(972);
      expect(u.lda).toBe(972);
    }
  });

  it("las cotas, las del relieve medido, a un metro", () => {
    const cota = relieve("fuerte-olimpo");
    for (const [nombre, elev] of Object.entries({ "05": 81, "23": 80 })) {
      const u = pista.thresholds[nombre]!;
      expect(u.elevM, nombre).toBe(elev);
      expect(Math.abs(cota(u.xy![0], u.xy![1]) - elev), nombre).toBeLessThan(1);
    }
    expect(FUERTE_OLIMPO.aerodrome!.elevationM).toBe(81);
  });

  it("el río, a la orilla: la lámina siete metros por debajo de la pista", () => {
    expect(FUERTE_OLIMPO.waterLevel).toBe(73);
    expect(FUERTE_OLIMPO.orilla).toBe(6);
    // Río abajo de Bahía Negra y río arriba de Vallemí, como baja el río.
    expect(FUERTE_OLIMPO.waterLevel).toBeLessThan(BAHIA_NEGRA.waterLevel);
    expect(FUERTE_OLIMPO.waterLevel).toBeGreaterThan(VALLEMI.waterLevel);
    expect(VALLEMI.waterLevel).toBeGreaterThan(CONCEPCION.waterLevel);
  });

  it("sin nadie en la radio y sin bomberos", () => {
    expect(sinTorre(FUERTE_OLIMPO.aerodrome)).toBe(true);
    expect(RADIO["SGOL"]!.servicios).toEqual([]);
    expect(bomberosDe("SGOL")).toBe(0);
  });

  it("y dos puestos a mano en su plataforma", () => {
    expect(FUERTE_OLIMPO.aerodrome!.parkingPositions?.length).toBe(2);
  });
});

describe("qué aviones van", () => {
  const que = (esc: Scenario) => AIRCRAFT.filter((a) => cabeEn(a, campoDe(esc)).cabe).map((a) => a.id);

  it("a los dos, la avioneta, el biplano y el bimotor", () => {
    expect(que(VALLEMI)).toEqual(["jaz-20", "jaz-25", "jaz-40"]);
    expect(que(FUERTE_OLIMPO)).toEqual(["jaz-20", "jaz-25", "jaz-40"]);
  });

  it("el de ala alta no, por los bomberos; y el turbohélice regional y los reactores, por la pista", () => {
    for (const esc of [VALLEMI, FUERTE_OLIMPO]) {
      const ala = AIRCRAFT.find((a) => a.id === "jaz-50")!;
      expect(cabeEn(ala, campoDe(esc)).porQueNo, esc.id).toBe("bomberos");
      for (const id of ["jaz-60", "jaz-90", "jaz-110", "jaz-120"]) {
        const a = AIRCRAFT.find((x) => x.id === id)!;
        expect(cabeEn(a, campoDe(esc)).porQueNo, `${esc.id} ${id}`).toBe("corta");
      }
    }
  });
});

describe("las rutas: la línea del norte, tramo a tramo y en los dos sentidos", () => {
  it("Concepción ↔ Vallemí ↔ Fuerte Olimpo ↔ Bahía Negra", () => {
    expect(destinosDe(CONCEPCION)).toContain("vallemi");
    expect(destinosDe(VALLEMI)).toEqual(["concepcion", "fuerte-olimpo"]);
    expect(destinosDe(FUERTE_OLIMPO)).toEqual(["vallemi", "bahia-negra"]);
    expect(destinosDe(BAHIA_NEGRA)).toContain("fuerte-olimpo");
  });

  it("y caben en el mundo de cada uno, con los nueve kilómetros de aproximar", () => {
    const R = 6371008;
    const eje = (desde: Scenario, hasta: Scenario) => {
      const a = desde.aerodrome!.origin;
      const b = hasta.aerodrome!.origin;
      const dy = ((b.lat - a.lat) * Math.PI * R) / 180;
      const dx = ((b.lon - a.lon) * Math.PI * R * Math.cos((a.lat * Math.PI) / 180)) / 180;
      return Math.max(Math.abs(dx), Math.abs(dy));
    };
    for (const [desde, hasta] of [
      [CONCEPCION, VALLEMI],
      [VALLEMI, CONCEPCION],
      [VALLEMI, FUERTE_OLIMPO],
      [FUERTE_OLIMPO, VALLEMI],
      [FUERTE_OLIMPO, BAHIA_NEGRA],
      [BAHIA_NEGRA, FUERTE_OLIMPO],
    ] as const) {
      const mitad = (desde.size * vecesLejosDe(desde)) / 2;
      expect(eje(desde, hasta) + 9000, `${desde.id} → ${hasta.id}`).toBeLessThanOrEqual(mitad);
    }
    // Con una vez menos, ninguno de los dos llega: el ancho es el justo.
    expect(eje(VALLEMI, CONCEPCION) + 9000).toBeGreaterThan((VALLEMI.size * (vecesLejosDe(VALLEMI) - 1)) / 2);
    expect(eje(FUERTE_OLIMPO, VALLEMI) + 9000).toBeGreaterThan(
      (FUERTE_OLIMPO.size * (vecesLejosDe(FUERTE_OLIMPO) - 1)) / 2,
    );
  });

  it("las tres se pueden volar en avioneta, y el tramo de Bahía Negra no en bimotor", () => {
    const avioneta = AIRCRAFT.find((a) => a.id === "jaz-20")!;
    const bimotor = AIRCRAFT.find((a) => a.id === "jaz-40")!;
    expect(destinosPosibles(CONCEPCION, avioneta).map((d) => d.id)).toContain("vallemi");
    expect(destinosPosibles(VALLEMI, avioneta).map((d) => d.id)).toEqual(
      expect.arrayContaining(["concepcion", "fuerte-olimpo"]),
    );
    expect(destinosPosibles(FUERTE_OLIMPO, avioneta).map((d) => d.id)).toEqual(
      expect.arrayContaining(["vallemi", "bahia-negra"]),
    );
    expect(destinosPosibles(BAHIA_NEGRA, avioneta).map((d) => d.id)).toContain("fuerte-olimpo");
    expect(destinosPosibles(VALLEMI, bimotor).map((d) => d.id)).toContain("fuerte-olimpo");
    expect(destinosPosibles(FUERTE_OLIMPO, bimotor).map((d) => d.id)).not.toContain("bahia-negra");
  });

  it("y sus teselas, en el plan de Paraguay", () => {
    const tiene = (a: string, b: string) =>
      RUTAS_DE_PARAGUAY.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
    expect(tiene("SGCO", "SGVM")).toBe(true);
    expect(tiene("SGVM", "SGOL")).toBe(true);
    expect(tiene("SGOL", "SGBN")).toBe(true);
  });
});

describe("lo que se señala y lo que se promete", () => {
  it("ya no queda nada en «próximamente»", () => {
    expect(PROXIMAMENTE).toEqual([]);
  });

  it("el río Paraguay se señala desde los dos", () => {
    for (const esc of [VALLEMI, FUERTE_OLIMPO]) {
      expect(destacadosDesde(esc.aerodrome!.origin).some((h) => h.clave === "rio-paraguay"), esc.id).toBe(true);
    }
  });

  it("el fuerte, a kilómetro y medio al nordeste de la pista de Fuerte Olimpo", () => {
    const hito = destacadosDesde(FUERTE_OLIMPO.aerodrome!.origin).find((h) => h.clave === "fuerte-borbon")!;
    expect(hito).toBeDefined();
    const lejos = Math.hypot(hito.x, hito.z);
    expect(lejos).toBeGreaterThan(1000);
    expect(lejos).toBeLessThan(2500);
    // Al norte y al este: la z del mundo es el sur.
    expect(hito.z).toBeLessThan(0);
    expect(hito.x).toBeGreaterThan(0);
  });

  it("y la cementera, a un par de kilómetros al sudoeste de la de Vallemí", () => {
    const hito = destacadosDesde(VALLEMI.aerodrome!.origin).find((h) => h.clave === "cementera")!;
    expect(hito).toBeDefined();
    const lejos = Math.hypot(hito.x, hito.z);
    expect(lejos).toBeGreaterThan(1000);
    expect(lejos).toBeLessThan(3000);
    expect(hito.z).toBeGreaterThan(0);
    expect(hito.x).toBeLessThan(0);
  });
});
