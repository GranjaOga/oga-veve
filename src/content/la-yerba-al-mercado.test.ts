/**
 * La yerba al mercado (#29, H323): de Coronel Oviedo a Villarrica mirando
 * afuera. Que la ruta, la sierra y el día son los del juego; que la yerba pesa
 * lo que pesa y cabe en el 172; que el avión es el que la lleva; y que la
 * misión reconoce dónde se ve la sierra desde el morro, no un pasillo.
 */
import { describe, expect, it } from "vitest";
import {
  DICIEMBRE_EN_EL_GUAIRA,
  LA_YERBA_AL_MERCADO,
  MISSIONS,
  SIERRA_DEL_YBYTYRUZU,
  VILLARRICA_DESDE_CORONEL_OVIEDO,
  YERBA_EN_LA_BODEGA,
  missionsFor,
} from "./missions";
import { destinosDe, scenarioById } from "../world/scenarios";
import { camposDeLaRuta, tramosDelPlan } from "../flight/alterno";
import { vecinosQueSeMontan } from "../world/vecinos-del-vuelo";
import { leerMetar } from "../world/meteo";
import { cotaDelParche, type ParcheDeRelieve } from "../world/parches-de-relieve";
import { AIRCRAFT } from "../flight/aircraft";
import { cabeEn, campoDe } from "../flight/cabe";
import { combustibleDelPlan } from "../flight/combustible";
import { DE_SU_CLASE } from "../flight/ficha-tecnica";
import { masaSinCombustibleDeLaHoja, pasajerosDeSuFicha } from "../flight/hoja-de-carga";
import { centradoDeSuTipo, centroDeGravedad, dondeCae as dondeCaeElCentro, repartoDeLaHoja } from "../flight/centrado";
import { PilotajeDeLaSierra, cuadroDe, type CuadroDeLaSierra } from "../missions/pilotaje";
import { ES_PY } from "../i18n/es-PY";
import { EN } from "../i18n/en";

// Sin tipos de Node en el juego: el `fs` de la prueba, como en `coronel-oviedo-y-villarrica.test.ts`.
const fs = (
  globalThis as unknown as {
    process: { getBuiltinModule(nombre: string): unknown };
  }
).process.getBuiltinModule("node:fs") as {
  readFileSync(ruta: string, cod?: string): Uint8Array & string;
};

const GRADO = Math.PI / 180;
const R = 6371008;
const m = LA_YERBA_AL_MERCADO;
const salida = scenarioById(m.scenario);
const destino = scenarioById(m.destino!);
const montados = vecinosQueSeMontan(salida, destinosDe(salida).map((id) => scenarioById(id)), destino.id);
const campos = camposDeLaRuta(salida, montados);
const villarrica = campos.find((c) => c.id === destino.id)!;
const jaz20 = AIRCRAFT.find((a) => a.id === "jaz-20")!;

/** El parche del Ybytyruzú, tal cual lo dibuja el juego. */
const parche = ((): ParcheDeRelieve => {
  const meta = JSON.parse(fs.readFileSync("data/terrain/parches/ybytyruzu.json", "utf8")) as Omit<ParcheDeRelieve, "datos">;
  const b = fs.readFileSync("data/terrain/parches/ybytyruzu.bin");
  return { ...meta, datos: new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) };
})();
/** La cota del parche en un punto del mundo de Coronel Oviedo: la inversa de `dondeCae`. */
function cota(x: number, z: number): number | null {
  const o = salida.aerodrome!.origin;
  const lat = o.lat - z / (R * GRADO);
  const k = Math.cos(((o.lat + lat) / 2) * GRADO);
  return cotaDelParche(parche, lat, o.lon + x / (R * GRADO * k));
}

/** Una lectura en vuelo: dónde y con el morro hacia dónde, en grados verdaderos. */
const en = (x: number, z: number, rumbo: number, enElAire = true) => ({ x, z, rumbo: rumbo * GRADO, enElAire });

/** El rumbo de la recta de Coronel Oviedo a Villarrica, grados verdaderos. */
const RUMBO = (Math.atan2(villarrica.x, -villarrica.z) / GRADO + 360) % 360;

/**
 * Vuela por puntos como un piloto de cinemática, con el morro en el rumbo de
 * cada tramo, a 55 m/s —los 107 nudos del 172 a su crucero— y paso de un
 * segundo. Devuelve los cuadros dichos, en orden.
 */
function volar(
  tramos: readonly { readonly hasta: { x: number; z: number } }[],
  desde = { x: 0, z: 0 },
  p = new PilotajeDeLaSierra(SIERRA_DEL_YBYTYRUZU, villarrica),
): { dichos: CuadroDeLaSierra[]; p: PilotajeDeLaSierra; fin: { x: number; z: number } } {
  const dichos: CuadroDeLaSierra[] = [];
  let aqui = desde;
  for (const { hasta } of tramos) {
    const largo = Math.hypot(hasta.x - aqui.x, hasta.z - aqui.z);
    const rumbo = Math.atan2(hasta.x - aqui.x, -(hasta.z - aqui.z)) / GRADO;
    for (let s = 0; s < largo; s += 55) {
      const q = { x: aqui.x + ((hasta.x - aqui.x) * s) / largo, z: aqui.z + ((hasta.z - aqui.z) * s) / largo };
      for (const suceso of p.paso(en(q.x, q.z, rumbo), 1)) dichos.push(suceso.que);
    }
    aqui = hasta;
  }
  return { dichos, p, fin: aqui };
}

describe("La yerba al mercado", () => {
  it("está en la lista y se ofrece en Coronel Oviedo al JAZ 20, y no al biplano ni sin avión", () => {
    expect(MISSIONS).toContain(m);
    expect(missionsFor("coronel-oviedo", "jaz-20").map((x) => x.id)).toContain("la-yerba-al-mercado");
    expect(missionsFor("coronel-oviedo", "jaz-25").map((x) => x.id)).not.toContain("la-yerba-al-mercado");
    expect(missionsFor("coronel-oviedo").map((x) => x.id)).not.toContain("la-yerba-al-mercado");
    // Los dos que van a Villarrica por la regla de siempre; el fumigador no lleva bultos.
    const vanALosDos = AIRCRAFT.filter(
      (a) => !a.helicoptero && cabeEn(a, campoDe(salida)).cabe && cabeEn(a, campoDe(destino)).cabe,
    ).map((a) => a.id);
    expect(vanALosDos).toEqual(["jaz-20", "jaz-25"]);
    expect(m.aeronaves).toEqual(["jaz-20"]);
  });

  it("acaba aterrizando en Villarrica, que Coronel Oviedo trae y se monta con el vuelo, y el círculo abarca la pista", () => {
    expect(destinosDe(salida)).toContain("villarrica");
    expect(montados.map((s) => s.id)).toContain("villarrica");
    expect(m.objectives.map((o) => o.kind)).toEqual(["takeoff", "land"]);
    const ultimo = m.objectives[1]!;
    if (ultimo.kind !== "land") throw new Error("no es un aterrizaje");
    expect(ultimo.sitio).toBe(VILLARRICA_DESDE_CORONEL_OVIEDO);
    // El centro de la pista, a menos de diez metros de lo que monta el juego.
    expect(Math.hypot(ultimo.sitio!.x - villarrica.x, ultimo.sitio!.z - villarrica.z)).toBeLessThan(10);
    const origen = { x: villarrica.x - destino.runway.x, z: villarrica.z - destino.runway.z };
    for (const umbral of Object.values(destino.aerodrome!.runways[0]!.thresholds)) {
      const xy = (umbral as unknown as { xy: readonly [number, number] | null } | null)?.xy;
      expect(xy).toBeTruthy();
      if (!xy) continue;
      const d = Math.hypot(origen.x + xy[0] - VILLARRICA_DESDE_CORONEL_OVIEDO.x, origen.z - xy[1] - VILLARRICA_DESDE_CORONEL_OVIEDO.z);
      expect(d).toBeLessThan(VILLARRICA_DESDE_CORONEL_OVIEDO.radius);
    }
  });

  it("la recta: 25 km al 189° verdadero", () => {
    expect(Math.hypot(villarrica.x, villarrica.z) / 1000).toBeCloseTo(25.2, 1);
    expect(RUMBO).toBeCloseTo(188.9, 0);
  });

  it("la sierra: su cresta sobre el relieve del parche, de 566 a 829 m, y el Tres Kandú lo más alto", () => {
    const cotas = SIERRA_DEL_YBYTYRUZU.map((p) => cota(p.x, p.z));
    for (const c of cotas) expect(c).not.toBeNull();
    for (const c of cotas) expect(c!).toBeGreaterThan(560);
    expect(Math.max(...cotas.map((c) => c!))).toBeGreaterThan(820);
    expect(cotas.at(-1)!).toBe(Math.max(...cotas.map((c) => c!)));
    // Y entre la recta y la sierra, llano: nada de cuatrocientos metros en los diez kilómetros al este de la recta.
    for (let s = 0; s <= 1; s += 0.05)
      for (let d = 0; d <= 10000; d += 250) {
        const x = villarrica.x * s + d;
        const z = villarrica.z * s;
        const c = cota(x, z);
        if (c !== null) expect(c).toBeLessThan(400);
      }
  });

  it("por la recta, la sierra no va de pared a la izquierda: va adelante a la izquierda y llega a las nueve al final", () => {
    const vistos: { km: number; que: CuadroDeLaSierra | null; marcacion: number; distancia: number }[] = [];
    for (let s = 0.04; s <= 0.8; s += 0.04) {
      const c = cuadroDe(en(villarrica.x * s, villarrica.z * s, RUMBO), SIERRA_DEL_YBYTYRUZU, villarrica);
      vistos.push({ km: s * 25.2, que: c.que, marcacion: c.marcacion, distancia: c.distancia });
    }
    // Al salir, a las diez o las once y lejos.
    expect(vistos[0]!.que).toBe("adelante");
    expect(vistos[0]!.marcacion).toBeLessThan(-20);
    expect(vistos[0]!.marcacion).toBeGreaterThan(-65);
    expect(vistos[0]!.distancia).toBeGreaterThan(25000);
    // Y a las nueve en los últimos kilómetros, ya a menos de veinte.
    const ultimo = vistos.at(-1)!;
    expect(ultimo.que).toBe("izquierda");
    expect(ultimo.distancia).toBeLessThan(20000);
    // Nunca justo delante.
    expect(vistos.some((v) => v.que === "delante")).toBe(false);
    // Y va girando hacia la izquierda: la marcación no vuelve hacia el morro.
    for (let i = 1; i < vistos.length; i++) expect(vistos[i]!.marcacion).toBeLessThanOrEqual(vistos[i - 1]!.marcacion + 1e-9);
  });

  it("el día: un mediodía de diciembre en el Guairá, del 030 a 8 kt y 32 °C", () => {
    const parte = leerMetar(DICIEMBRE_EN_EL_GUAIRA)!;
    expect(m.dia).toBe(DICIEMBRE_EN_EL_GUAIRA);
    expect(parte.vientoDe).toBe(30);
    expect(parte.vientoKt).toBe(8);
    expect(parte.temp).toBe(32);
    // El viento de los dos escenarios.
    expect(salida.vientoDominante).toMatchObject({ vientoDe: 30, vientoKt: 8 });
    expect(destino.vientoDominante).toMatchObject({ vientoDe: 30, vientoKt: 8 });
  });

  it("la yerba: cincuenta kilos en la bodega 1, bajo su rótulo, y el 172 sale con el plan por debajo de su peso máximo y centrado", () => {
    expect(m.bodega).toBe(YERBA_EN_LA_BODEGA);
    expect(m.carga).toBeUndefined();
    const t = centradoDeSuTipo(jaz20)!;
    expect(YERBA_EN_LA_BODEGA).toBeLessThanOrEqual(t.bodegas[0]!.maximo);
    const pasajeros = pasajerosDeSuFicha(jaz20);
    const reparto = { ...repartoDeLaHoja(t, pasajeros), bodegas: [YERBA_EN_LA_BODEGA, 0] };
    const sinCombustible = masaSinCombustibleDeLaHoja(jaz20, pasajeros, reparto);
    // Con la yerba pesa lo que su ficha, que ya contaba algo más que la gente: unos kilos menos.
    expect(sinCombustible).toBeLessThanOrEqual(jaz20.masaSinCombustible);
    expect(jaz20.masaSinCombustible - sinCombustible).toBeLessThan(10);
    const tramos = tramosDelPlan(campos[0]!, villarrica, campos);
    const plan = combustibleDelPlan(jaz20, { alDestino: tramos.alDestino, alAlterno: tramos.alAlterno });
    expect(sinCombustible + plan).toBeLessThan(DE_SU_CLASE["jaz-20"]!.mtow!);
    expect(dondeCaeElCentro(t, centroDeGravedad(t, reparto, plan))).toBe("dentro");
  });

  it("volada por la recta: la sierra adelante a la izquierda al salir, a la izquierda al llegar, y nada más", () => {
    const { dichos } = volar([{ hasta: { x: villarrica.x * 0.85, z: villarrica.z * 0.85 } }]);
    expect(dichos).toEqual(["adelante", "izquierda"]);
  });

  it("yéndose hacia la sierra, se cuenta cómo se vuelve; y volviendo, se reconoce", () => {
    // Ocho kilómetros por la recta, y de ahí derecho a la punta norte de la sierra, hasta ponerse a nueve de ella.
    const ocho = { x: villarrica.x * 0.32, z: villarrica.z * 0.32 };
    const punta = SIERRA_DEL_YBYTYRUZU[0]!;
    const largo = Math.hypot(punta.x - ocho.x, punta.z - ocho.z);
    const haciaLaSierra = { x: punta.x - ((punta.x - ocho.x) * 9000) / largo, z: punta.z - ((punta.z - ocho.z) * 9000) / largo };
    const ida = volar([{ hasta: ocho }, { hasta: haciaLaSierra }]);
    expect(ida.dichos).toEqual(["adelante", "delante"]);
    // Y girando hacia Villarrica, la sierra queda a la izquierda: se reconoce.
    const cerca = { x: villarrica.x + (haciaLaSierra.x - villarrica.x) * 0.4, z: villarrica.z + (haciaLaSierra.z - villarrica.z) * 0.4 };
    const vuelta = volar([{ hasta: cerca }], haciaLaSierra, ida.p);
    expect(vuelta.dichos).toEqual(["izquierda"]);
  });

  it("un viraje que barre la sierra por delante no es irse hacia ella, y en tierra no se dice nada", () => {
    const p = new PilotajeDeLaSierra(SIERRA_DEL_YBYTYRUZU, villarrica);
    // A diez kilómetros de la sierra, girando a tres grados por segundo de cara a ella y más allá.
    const dichos: string[] = [];
    const aqui = { x: 2000, z: 26000 };
    for (let r = 200; r >= 0; r -= 3) for (const s of p.paso(en(aqui.x, aqui.z, r), 1)) dichos.push(s.que);
    expect(dichos).not.toContain("delante");
    const enTierra = new PilotajeDeLaSierra(SIERRA_DEL_YBYTYRUZU, villarrica);
    for (let i = 0; i < 60; i++) expect(enTierra.paso(en(0, 0, RUMBO, false), 1)).toEqual([]);
  });

  it("cada cuadro, una vez; y cumplida la misión, nada", () => {
    const p = new PilotajeDeLaSierra(SIERRA_DEL_YBYTYRUZU, villarrica);
    let n = 0;
    for (let i = 0; i < 30; i++) n += p.paso(en(villarrica.x * 0.1, villarrica.z * 0.1, RUMBO), 1).length;
    expect(n).toBe(1);
    const cumplida = new PilotajeDeLaSierra(SIERRA_DEL_YBYTYRUZU, villarrica);
    for (let i = 0; i < 30; i++) expect(cumplida.paso(en(villarrica.x * 0.1, villarrica.z * 0.1, RUMBO), 1, true)).toEqual([]);
  });

  it("lo que dice, en castellano paraguayo y en inglés, con la instructora abajo y la voz de tierra en cabina", () => {
    const dichos = [m.presenta!, m.cierra!, m.pilotaje!.adelante, m.pilotaje!.izquierda, m.pilotaje!.delante];
    for (const d of dichos) {
      for (const k of [d.instructora!, d.corta!, d.tripulacion!]) {
        expect(ES_PY[k as keyof typeof ES_PY]).toBeTruthy();
        expect(EN[k as keyof typeof EN]).toBeTruthy();
      }
      expect(d.dibujo).toBeTruthy();
    }
    expect(m.presenta!.dibujo).toBe("yerba-camino");
    // Voseo, no tuteo.
    expect(ES_PY["mission.yerba.adelante"]).toMatch(/Llevala/);
    expect(ES_PY["mission.yerba.delante"]).toMatch(/Girá/);
  });
});
