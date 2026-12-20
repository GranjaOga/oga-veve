/**
 * El Chaco a estima (#29): de Mariscal Estigarribia a Concepción con rumbo y
 * reloj. Que la ruta es la del juego y cruza el Chaco hasta el río; que el río
 * es la línea del plano; que los aviones son los que llegan; y que el plan del
 * cronómetro, volado con el viento del sitio, llega al río con Concepción
 * delante, y sin corregir se aparta lo que empuja el viento.
 */
import { describe, expect, it } from "vitest";
import {
  CONCEPCION_DESDE_ESTIGARRIBIA,
  EL_CHACO_A_ESTIMA,
  MISSIONS,
  RIO_PARAGUAY_DESDE_ESTIGARRIBIA,
  missionsFor,
} from "./missions";
import { SCENARIOS, destinosDe, scenarioById, vecesLejosDe } from "../world/scenarios";
import { camposDeLaRuta, tramosDelPlan } from "../flight/alterno";
import { vecinosQueSeMontan } from "../world/vecinos-del-vuelo";
import { AIRCRAFT } from "../flight/aircraft";
import { destinosParaEsteAvion } from "../flight/cabe";
import { combustibleDelPlan, loQueCabe } from "../flight/combustible";
import { colocacionDeLaEstima } from "../flight/estima";
import { dondeCae } from "../world/entre-aerodromos";
import { TIEMPO_DE_CASA, vientoComoVector } from "../world/meteo";
import { RIOS } from "../ui/rios";
import { EstimaDeLaMision, distanciaALaLinea } from "../missions/a-estima";
import { ES_PY } from "../i18n/es-PY";
import { EN } from "../i18n/en";

const GRADO = Math.PI / 180;
const m = EL_CHACO_A_ESTIMA;
const salida = scenarioById(m.scenario);
const destino = scenarioById(m.destino!);
const montados = vecinosQueSeMontan(salida, destinosDe(salida).map((id) => scenarioById(id)), destino.id);
const campos = camposDeLaRuta(salida, montados);
const concepcion = campos.find((c) => c.id === destino.id)!;

/** El viento típico del sitio, m/s hacia donde va el aire: del 010 a ocho nudos. */
const DEL_SITIO = vientoComoVector({ ...TIEMPO_DE_CASA, ...salida.vientoDominante });

/** El plan del cronómetro con ese viento y la crucero de la ficha. */
function planCon(avion: string, viento = DEL_SITIO) {
  const a = AIRCRAFT.find((x) => x.id === avion)!;
  return colocacionDeLaEstima({
    destino: { x: concepcion.x, z: concepcion.z },
    campo: { x: 0, z: 0 },
    viento,
    velocidad: a.cruiseSpeed,
    declinacion: salida.magneticVariation ?? 0,
    suelo: () => 170,
    cotaDeLaPista: 168,
  });
}

/**
 * Vuela el plan como un piloto de cinemática: el morro quieto en `rumbo`, la
 * verdadera del plan y el viento sumado, hasta ver el río o rendirse.
 */
function volar(plan: ReturnType<typeof planCon>, rumbo: number, viento = DEL_SITIO) {
  const e = new EstimaDeLaMision(plan, m.aEstima!);
  const dt = 1;
  let x = 0;
  let z = 0;
  // En tierra no corre nada: el disco lleno y quieto.
  expect(e.paso({ x, z, rumbo: 0, enElAire: false }, dt)).toEqual([]);
  expect(e.queda).toBeCloseTo(plan.tiempo, 6);
  expect(e.sinGps).toBe(true);
  const sucesos: string[] = [];
  const grados = (((rumbo / GRADO) % 360) + 360) % 360;
  for (let i = 0; i < 4 * plan.tiempo && e.sinGps; i++) {
    for (const s of e.paso({ x, z, rumbo: grados, enElAire: true }, dt)) sucesos.push(s.que);
    x += (Math.sin(rumbo) * plan.velocidad + viento.x) * dt;
    z += (-Math.cos(rumbo) * plan.velocidad + viento.z) * dt;
  }
  return { e, sucesos };
}

describe("El Chaco a estima", () => {
  it("está en la lista y se ofrece en Mariscal Estigarribia", () => {
    expect(MISSIONS).toContain(m);
    expect(missionsFor("estigarribia", "jaz-20").map((x) => x.id)).toContain("el-chaco-a-estima");
  });

  it("acaba en Concepción, que Estigarribia trae como destino y se monta con el vuelo", () => {
    expect(SCENARIOS).toContain(destino);
    expect(destinosDe(salida)).toContain("concepcion");
    expect(montados.map((s) => s.id)).toContain("concepcion");
    const ultimo = m.objectives[m.objectives.length - 1]!;
    expect(ultimo.kind).toBe("land");
    if (ultimo.kind !== "land") return;
    expect(Math.hypot(ultimo.sitio!.x - concepcion.x, ultimo.sitio!.z - concepcion.z)).toBeLessThan(5);
    expect(m.objectives.map((o) => o.kind)).toEqual(["takeoff", "land"]);
  });

  it("la ruta cruza el Chaco: 362 km a 115° verdaderos, dentro del mundo con sitio para aproximar", () => {
    const lejos = Math.hypot(concepcion.x, concepcion.z);
    expect(lejos / 1000).toBeCloseTo(362, -1);
    const curso = (Math.atan2(concepcion.x, -concepcion.z) / GRADO + 360) % 360;
    expect(curso).toBeCloseTo(115.3, 0);
    const medio = (salida.size * vecesLejosDe(salida)) / 2;
    expect(Math.max(Math.abs(concepcion.x), Math.abs(concepcion.z))).toBeLessThan(medio - 9000);
  });

  it("y el círculo donde se aterriza abarca la pista entera", () => {
    const origen = { x: concepcion.x - destino.runway.x, z: concepcion.z - destino.runway.z };
    for (const umbral of Object.values(destino.aerodrome!.runways[0]!.thresholds)) {
      const xy = (umbral as unknown as { xy: readonly [number, number] | null } | null)?.xy;
      expect(xy).toBeTruthy();
      if (!xy) continue;
      const d = Math.hypot(
        origen.x + xy[0] - CONCEPCION_DESDE_ESTIGARRIBIA.x,
        origen.z - xy[1] - CONCEPCION_DESDE_ESTIGARRIBIA.z,
      );
      expect(d).toBeLessThan(CONCEPCION_DESDE_ESTIGARRIBIA.radius);
    }
  });

  it("el río es la línea del río Paraguay que dibuja el plano, de vértice en vértice", () => {
    const o = salida.aerodrome!.origin;
    const linea = RIOS.py.flatMap((l) => l.map(([lon, lat]) => dondeCae(o, { lat, lon })));
    for (const p of RIO_PARAGUAY_DESDE_ESTIGARRIBIA) {
      const cerca = Math.min(...linea.map((q) => Math.hypot(q.x - p.x, q.z - p.z)));
      expect(cerca).toBeLessThan(2);
    }
    expect(m.aEstima?.referencia).toBe(RIO_PARAGUAY_DESDE_ESTIGARRIBIA);
  });

  it("y la recta lo cruza a dos kilómetros y medio de la pista: lo primero que se reconoce es el río", () => {
    const pasos = 2000;
    let primero: number | null = null;
    for (let i = 0; i <= pasos; i++) {
      const f = i / pasos;
      const d = distanciaALaLinea({ x: concepcion.x * f, z: concepcion.z * f }, RIO_PARAGUAY_DESDE_ESTIGARRIBIA);
      if (primero === null && d <= m.aEstima!.alVerla) primero = f;
    }
    expect(primero).not.toBeNull();
    const queda = (1 - primero!) * Math.hypot(concepcion.x, concepcion.z);
    expect(queda).toBeGreaterThan(2000);
    expect(queda).toBeLessThan(8000);
    // Y el campo está a menos de tres de la orilla: se llega con el río a la vista.
    expect(distanciaALaLinea(concepcion, RIO_PARAGUAY_DESDE_ESTIGARRIBIA)).toBeLessThan(m.aEstima!.alVerla);
  });

  it("los aviones, por su alcance y su sitio: los de esferas que caben en Concepción y llevan el plan en el depósito", () => {
    const t = tramosDelPlan(campos[0]!, concepcion, campos);
    expect(t.alterno?.id).toBe("pettirossi");
    const llegan = AIRCRAFT.filter(
      (a) =>
        !a.helicoptero &&
        destinosParaEsteAvion(a, [destino]).length > 0 &&
        combustibleDelPlan(a, t) <= loQueCabe(a),
    ).map((a) => a.id);
    expect(llegan).toEqual(["jaz-20", "jaz-40"]);
    expect(m.aeronaves).toEqual(llegan);
    // El de motor radial cabe en la pista, pero no lleva el plan: no se le ofrece.
    const radial = AIRCRAFT.find((a) => a.id === "jaz-25")!;
    expect(destinosParaEsteAvion(radial, [destino]).length).toBeGreaterThan(0);
    expect(combustibleDelPlan(radial, t)).toBeGreaterThan(loQueCabe(radial));
    expect(missionsFor("estigarribia", "jaz-25").map((x) => x.id)).not.toContain("el-chaco-a-estima");
    expect(missionsFor("estigarribia").map((x) => x.id)).not.toContain("el-chaco-a-estima");
  });

  it("con el viento del sitio, el plan apunta al viento: del 010, corrige a la izquierda", () => {
    const p = planCon("jaz-20");
    expect(p.correccion).toBeLessThan(-2);
    expect(p.rumboMagnetico).toBe(Math.round(115.3 + p.correccion + 12));
    expect(p.tiempo / 60).toBeGreaterThan(90);
    expect(p.tiempo / 60).toBeLessThan(105);
    expect(planCon("jaz-40").tiempo).toBeLessThan(p.tiempo);
  });

  for (const avion of ["jaz-20", "jaz-40"]) {
    it(`${avion}: con el rumbo del cronómetro llega al río con Concepción delante y cerca de la recta`, () => {
      const p = planCon(avion);
      const { e, sucesos } = volar(p, p.rumbo);
      expect(sucesos[0]).toBe("arranca");
      expect(sucesos).toContain("referencia");
      expect(e.fase).toBe("vista");
      expect(e.sinGps).toBe(false);
      expect(e.alVerla?.donde).toBe("delante");
      // Lo único que aparta es el redondeo del rumbo al grado: medio grado son 3,2 km en 362.
      expect(Math.abs(e.alVerla!.lateral)).toBeLessThan(0.5 * GRADO * p.lejos);
      // El reloj, casi en cero: el río está a unos minutos de la pista.
      expect(e.queda).toBeLessThan(180);
    });

    it(`${avion}: con el morro en la recta sin corregir, el viento lo aparta y Concepción queda a la izquierda`, () => {
      const p = planCon(avion);
      const { e } = volar(p, p.curso);
      expect(e.fase).toBe("vista");
      // Del 010, el viento empuja al sur, a la derecha de la recta: Concepción queda al norte, a la izquierda.
      expect(e.alVerla!.lateral).toBeGreaterThan(0.6 * p.sinCorregir);
      expect(e.alVerla!.lateral).toBeGreaterThan(8000);
      expect(e.alVerla!.donde).toBe("izquierda");
    });
  }

  it("si se vuela para otro lado, el GPS vuelve a los diez minutos del cero, sin río", () => {
    const p = planCon("jaz-20");
    const { e, sucesos } = volar(p, p.rumbo + Math.PI, { x: 0, z: 0 });
    expect(sucesos).toEqual(["arranca", "cero", "sinVerla"]);
    expect(e.sinGps).toBe(false);
    expect(e.alVerla).toBeNull();
  });

  it("cumplida, todo vuelve, haya salido el río o no", () => {
    const e = new EstimaDeLaMision(planCon("jaz-40"), m.aEstima!);
    e.paso({ x: 0, z: 0, rumbo: 0, enElAire: true }, 1);
    expect(e.sinGps).toBe(true);
    e.paso({ x: concepcion.x, z: concepcion.z, rumbo: 0, enElAire: false }, 1, true);
    expect(e.sinGps).toBe(false);
  });

  it("tiene sus frases en los dos idiomas, sin «mandar»", () => {
    const claves = [
      m.nameKey,
      m.presenta?.instructora,
      m.presenta?.tripulacion,
      m.presenta?.corta,
      m.cierra?.instructora,
      m.cierra?.tripulacion,
      m.cierra?.corta,
      m.aEstima?.dice.instructora,
      m.aEstima?.dice.tripulacion,
      m.aEstima?.dice.corta,
      ...m.objectives.flatMap((o) => [o.rotulo, o.dice?.instructora, o.dice?.tripulacion, o.dice?.corta]),
    ].filter((k): k is NonNullable<typeof k> => k !== undefined);
    expect(claves.length).toBe(14);
    for (const k of claves) {
      expect(ES_PY[k], k).toBeTruthy();
      expect((EN as Record<string, string>)[k], k).toBeTruthy();
      expect(ES_PY[k], k).not.toMatch(/\bmand[aá]r?(le)?\b/i);
    }
    // Voseo en lo que dice la instructora.
    expect(ES_PY["mission.chaco.rumbo"]).toMatch(/Seguí/);
    expect(ES_PY["mission.chaco.rio"]).toMatch(/buscá/);
  });
});
