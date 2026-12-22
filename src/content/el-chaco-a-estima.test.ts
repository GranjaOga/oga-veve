/**
 * El Chaco a estima (#29): de Mariscal Estigarribia a Bahía Negra con rumbo y
 * reloj. Que la ruta es la del juego y cruza el Chaco hasta el río; que los
 * ríos son los del juego —el Paraguay, la línea del plano; el río Negro, la
 * cinta del relieve y el cauce de OpenStreetMap—; que los aviones son los que
 * llegan con el plan; y que el plan del cronómetro, volado con el viento del
 * sitio, llega al Paraguay con Bahía Negra delante, y sin corregir se aparta
 * lo que empuja el viento: hacia el sur, al Paraguay; hacia el norte, al río
 * Negro, la frontera con Bolivia.
 */
import { describe, expect, it } from "vitest";
import {
  BAHIA_NEGRA_DESDE_ESTIGARRIBIA,
  EL_CHACO_A_ESTIMA,
  MISSIONS,
  RIO_NEGRO_DESDE_ESTIGARRIBIA,
  RIO_PARAGUAY_DESDE_ESTIGARRIBIA,
  missionsFor,
} from "./missions";
import { SCENARIOS, destinosDe, scenarioById, vecesLejosDe } from "../world/scenarios";
import { camposDeLaRuta, tramosDelPlan } from "../flight/alterno";
import { vecinosQueSeMontan } from "../world/vecinos-del-vuelo";
import { AIRCRAFT } from "../flight/aircraft";
import { destinosParaEsteAvion } from "../flight/cabe";
import { combustibleDelPlan, loQueCabe, loQueDejaElPeso } from "../flight/combustible";
import { colocacionDeLaEstima } from "../flight/estima";
import { dondeCae, distanciaEntre } from "../world/entre-aerodromos";
import { relieveDe } from "../world/relieve-en-disco";
import { TIEMPO_DE_CASA, vientoComoVector } from "../world/meteo";
import { RIOS } from "../ui/rios";
import { EstimaDeLaMision, distanciaALaLinea } from "../missions/a-estima";
import { ES_PY } from "../i18n/es-PY";
import { EN } from "../i18n/en";

const fs = (
  globalThis as unknown as {
    process: { getBuiltinModule(nombre: string): unknown };
  }
).process.getBuiltinModule("node:fs") as { readFileSync(ruta: string, cod: string): string };

const GRADO = Math.PI / 180;
const m = EL_CHACO_A_ESTIMA;
const salida = scenarioById(m.scenario);
const destino = scenarioById(m.destino!);
const montados = vecinosQueSeMontan(salida, destinosDe(salida).map((id) => scenarioById(id)), destino.id);
const campos = camposDeLaRuta(salida, montados);
const bahia = campos.find((c) => c.id === destino.id)!;
const negro = m.aEstima!.otras![0]!;

/** El viento típico del sitio, m/s hacia donde va el aire: del 010 a ocho nudos. */
const DEL_SITIO = vientoComoVector({ ...TIEMPO_DE_CASA, ...salida.vientoDominante });

/** El plan del cronómetro con ese viento y la crucero de la ficha. */
function planCon(avion: string, viento = DEL_SITIO) {
  const a = AIRCRAFT.find((x) => x.id === avion)!;
  return colocacionDeLaEstima({
    destino: { x: bahia.x, z: bahia.z },
    campo: { x: 0, z: 0 },
    viento,
    velocidad: a.cruiseSpeed,
    declinacion: salida.magneticVariation ?? 0,
    suelo: () => 170,
    cotaDeLaPista: 168,
  });
}

/**
 * **El viento del sitio, al otro lado de la recta**: lo mismo de cara, y el
 * costado al revés. Es la deriva de siempre hacia el otro lado.
 */
function alOtroLado(plan: ReturnType<typeof planCon>) {
  const u = { x: Math.sin(plan.curso), z: -Math.cos(plan.curso) };
  const deCara = DEL_SITIO.x * u.x + DEL_SITIO.z * u.z;
  return { x: 2 * deCara * u.x - DEL_SITIO.x, z: 2 * deCara * u.z - DEL_SITIO.z };
}

/**
 * Vuela el plan como un piloto de cinemática: el morro quieto en `rumbo`, la
 * verdadera del plan y el viento sumado, hasta ver un río o rendirse.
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
  let dicho: string | null = null;
  const grados = (((rumbo / GRADO) % 360) + 360) % 360;
  for (let i = 0; i < 4 * plan.tiempo && e.sinGps; i++) {
    for (const s of e.paso({ x, z, rumbo: grados, enElAire: true }, dt)) {
      sucesos.push(s.que);
      if (s.que === "referencia") dicho = s.dice.instructora ?? null;
    }
    if (!e.sinGps) break;
    x += (Math.sin(rumbo) * plan.velocidad + viento.x) * dt;
    z += (-Math.cos(rumbo) * plan.velocidad + viento.z) * dt;
  }
  /** Dónde se vio, desde la pista de Bahía Negra: km al este y al norte. */
  const desde = { este: (x - bahia.x) / 1000, norte: -(z - bahia.z) / 1000 };
  return { e, sucesos, dicho, desde };
}

describe("El Chaco a estima", () => {
  it("está en la lista y se ofrece en Mariscal Estigarribia", () => {
    expect(MISSIONS).toContain(m);
    expect(missionsFor("estigarribia", "jaz-20").map((x) => x.id)).toContain("el-chaco-a-estima");
    expect(missionsFor("estigarribia", "jaz-25").map((x) => x.id)).toContain("el-chaco-a-estima");
  });

  it("acaba en Bahía Negra, que Estigarribia trae como destino y se monta con el vuelo", () => {
    expect(SCENARIOS).toContain(destino);
    expect(destino.id).toBe("bahia-negra");
    expect(destinosDe(salida)).toContain("bahia-negra");
    expect(montados.map((s) => s.id)).toContain("bahia-negra");
    const ultimo = m.objectives[m.objectives.length - 1]!;
    expect(ultimo.kind).toBe("land");
    if (ultimo.kind !== "land") return;
    expect(Math.hypot(ultimo.sitio!.x - bahia.x, ultimo.sitio!.z - bahia.z)).toBeLessThan(5);
    expect(m.objectives.map((o) => o.kind)).toEqual(["takeoff", "land"]);
  });

  it("la ruta cruza el Chaco: 325 km a 051° verdaderos, dentro del mundo con sitio para aproximar", () => {
    const lejos = Math.hypot(bahia.x, bahia.z);
    expect(lejos / 1000).toBeCloseTo(324.6, 0);
    const curso = (Math.atan2(bahia.x, -bahia.z) / GRADO + 360) % 360;
    expect(curso).toBeCloseTo(51.5, 0);
    const medio = (salida.size * vecesLejosDe(salida)) / 2;
    expect(Math.max(Math.abs(bahia.x), Math.abs(bahia.z))).toBeLessThan(medio - 9000);
  });

  it("y el círculo donde se aterriza abarca la pista entera", () => {
    const origen = { x: bahia.x - destino.runway.x, z: bahia.z - destino.runway.z };
    for (const umbral of Object.values(destino.aerodrome!.runways[0]!.thresholds)) {
      const xy = (umbral as unknown as { xy: readonly [number, number] | null } | null)?.xy;
      expect(xy).toBeTruthy();
      if (!xy) continue;
      const d = Math.hypot(
        origen.x + xy[0] - BAHIA_NEGRA_DESDE_ESTIGARRIBIA.x,
        origen.z - xy[1] - BAHIA_NEGRA_DESDE_ESTIGARRIBIA.z,
      );
      expect(d).toBeLessThan(BAHIA_NEGRA_DESDE_ESTIGARRIBIA.radius);
    }
  });

  it("por el camino no hay nada que reconocer: una mesa que baja, sin quince metros de bulto en veinte kilómetros", () => {
    const cota = relieveDe([salida.id, destino.id], salida.aerodrome!.origin);
    const largo = Math.hypot(bahia.x, bahia.z);
    const u = { x: bahia.x / largo, z: bahia.z / largo };
    // Hasta veinticinco kilómetros del río, cada cinco, diez a cada lado.
    for (let d = 0; d <= largo - 25000; d += 5000) {
      const alturas: number[] = [];
      for (let l = -10000; l <= 10000; l += 1000) {
        const c = cota(u.x * d - u.z * l, u.z * d + u.x * l);
        if (c !== null) alturas.push(c);
      }
      expect(alturas.length).toBeGreaterThan(15);
      expect(Math.max(...alturas) - Math.min(...alturas), `a ${d / 1000} km`).toBeLessThan(16);
    }
  });

  it("el Paraguay es la línea del río que dibuja el plano, de vértice en vértice", () => {
    const o = salida.aerodrome!.origin;
    const linea = RIOS.py.flatMap((l) => l.map(([lon, lat]) => dondeCae(o, { lat, lon })));
    for (const p of RIO_PARAGUAY_DESDE_ESTIGARRIBIA) {
      const cerca = Math.min(...linea.map((q) => Math.hypot(q.x - p.x, q.z - p.z)));
      expect(cerca).toBeLessThan(2);
    }
    expect(m.aEstima?.referencia).toBe(RIO_PARAGUAY_DESDE_ESTIGARRIBIA);
    // Y pasa a trescientos y pico metros de la pista: el pueblo está en la orilla.
    expect(distanciaALaLinea(bahia, RIO_PARAGUAY_DESDE_ESTIGARRIBIA)).toBeLessThan(1500);
  });

  it("el río Negro es el del juego: la cinta de agua del relieve y el cauce de OpenStreetMap, desde su boca", () => {
    expect(negro.referencia).toBe(RIO_NEGRO_DESDE_ESTIGARRIBIA);
    const o = salida.aerodrome!.origin;
    const ob = destino.aerodrome!.origin;
    // De vuelta a metros desde Bahía Negra, norte hacia arriba.
    const R = 6371008;
    const enBahia = (p: { x: number; z: number }) => {
      const lat = o.lat - p.z / (R * GRADO);
      const lon = o.lon + p.x / (R * GRADO * Math.cos(((o.lat + lat) / 2) * GRADO));
      return dondeCae(ob, { lat, lon });
    };
    // La boca, a menos de mil doscientos metros del hito de las tres fronteras.
    const hito = dondeCae(o, { lat: -20.17236, lon: -58.1706 });
    const boca = RIO_NEGRO_DESDE_ESTIGARRIBIA[0]!;
    expect(Math.hypot(boca.x - hito.x, boca.z - hito.z)).toBeLessThan(1200);
    // Dentro del mapa fino, encima de la lámina de 79 m.
    const cota = relieveDe([destino.id], o);
    const enElMapa = RIO_NEGRO_DESDE_ESTIGARRIBIA.filter((p) => -enBahia(p).z < 9750);
    expect(enElMapa.length).toBe(10);
    for (const p of enElMapa) expect(cota(p.x, p.z)!).toBeLessThan(destino.waterLevel!);
    // Y hasta los 21 km, dentro del cauce que dibuja OpenStreetMap.
    const ciudad = JSON.parse(fs.readFileSync("data/cities/bahia-negra.city.json", "utf8")) as {
      agua: (readonly [number, number])[][];
    };
    const dentro = (x: number, y: number, poli: readonly (readonly [number, number])[]) => {
      let si = false;
      for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) {
        const [xi, yi] = poli[i]!;
        const [xj, yj] = poli[j]!;
        if (yi > y !== yj > y && x < xi + ((y - yi) * (xj - xi)) / (yj - yi)) si = !si;
      }
      return si;
    };
    const enOsm = RIO_NEGRO_DESDE_ESTIGARRIBIA.map(enBahia).filter((p) => -p.z <= 21100);
    expect(enOsm.length).toBe(33);
    for (const p of enOsm) expect(ciudad.agua.some((poli) => dentro(p.x, -p.z, poli)), `${p.x}, ${p.z}`).toBe(true);
  });

  it("volando el plan, lo primero que se reconoce es el Paraguay, a tres kilómetros de la pista", () => {
    const pasos = 4000;
    let primero: number | null = null;
    for (let i = 0; i <= pasos && primero === null; i++) {
      const f = i / pasos;
      const p = { x: bahia.x * f, z: bahia.z * f };
      if (distanciaALaLinea(p, RIO_PARAGUAY_DESDE_ESTIGARRIBIA) <= m.aEstima!.alVerla) primero = f;
      // El río Negro no sale por la recta: queda a más de cinco kilómetros.
      expect(distanciaALaLinea(p, RIO_NEGRO_DESDE_ESTIGARRIBIA)).toBeGreaterThan(5000);
    }
    expect(primero).not.toBeNull();
    const queda = (1 - primero!) * Math.hypot(bahia.x, bahia.z);
    expect(queda).toBeGreaterThan(2000);
    expect(queda).toBeLessThan(4000);
  });

  it("el alternativo es Fuerte Olimpo, el campo más cercano a Bahía Negra, y se monta con el vuelo", () => {
    const t = tramosDelPlan(campos[0]!, bahia, campos);
    // El que pondría quien vuela: a 95 km río abajo, la parada de antes de la línea del norte.
    expect(t.alterno?.id).toBe("fuerte-olimpo");
    expect(t.alAlterno / 1000).toBeCloseTo(95.2, 0);
    // Y es el más cercano a Bahía Negra de todo el juego, no solo de los que se montan.
    const ob = destino.aerodrome!.origin;
    const delJuego = SCENARIOS.filter((s) => s.aerodrome?.origin && s.id !== destino.id).sort(
      (a, b) => distanciaEntre(ob, a.aerodrome!.origin) - distanciaEntre(ob, b.aerodrome!.origin),
    )[0]!;
    expect(delJuego.id).toBe("fuerte-olimpo");
    // Está en el mundo del vuelo porque es destino de Estigarribia: se puede ir de verdad si hace falta.
    expect(destinosDe(salida)).toContain("fuerte-olimpo");
    expect(montados.map((s) => s.id)).toContain("fuerte-olimpo");
    const olimpo = scenarioById("fuerte-olimpo");
    const medio = (salida.size * vecesLejosDe(salida)) / 2;
    const fo = campos.find((c) => c.id === "fuerte-olimpo")!;
    expect(Math.hypot(fo.x, fo.z) / 1000).toBeCloseTo(304.3, 0);
    expect(Math.max(Math.abs(fo.x), Math.abs(fo.z))).toBeLessThan(medio - 9000);
    // Y los dos aviones de la misión caben en su pista.
    for (const id of m.aeronaves!) {
      const a = AIRCRAFT.find((x) => x.id === id)!;
      expect(destinosParaEsteAvion(a, [olimpo]).length, id).toBe(1);
    }
  });

  it("los aviones, por su alcance y su sitio: los que caben en Bahía Negra y llevan el plan en el depósito", () => {
    const t = tramosDelPlan(campos[0]!, bahia, campos);
    const caben = AIRCRAFT.filter((a) => !a.helicoptero && destinosParaEsteAvion(a, [destino]).length > 0).map(
      (a) => a.id,
    );
    expect(caben).toEqual(["jaz-20", "jaz-25"]);
    const llegan = caben.filter((id) => {
      const a = AIRCRAFT.find((x) => x.id === id)!;
      const plan = combustibleDelPlan(a, t);
      return plan <= loQueCabe(a) && plan <= loQueDejaElPeso(a);
    });
    expect(llegan).toEqual(["jaz-20", "jaz-25"]);
    expect(m.aeronaves).toEqual(llegan);
    const avioneta = AIRCRAFT.find((a) => a.id === "jaz-20")!;
    const biplano = AIRCRAFT.find((a) => a.id === "jaz-25")!;
    expect(combustibleDelPlan(avioneta, t)).toBeCloseTo(71.3, 0);
    expect(combustibleDelPlan(biplano, t)).toBeCloseTo(202.4, 0);
    expect(loQueCabe(biplano)).toBe(218);
    // Con la vuelta a Estigarribia de alternativo, el de antes, al biplano no le cabía: 274 kg.
    const conLaVuelta = combustibleDelPlan(biplano, { alDestino: t.alDestino, alAlterno: t.alDestino });
    expect(conLaVuelta).toBeCloseTo(274.1, 0);
    expect(conLaVuelta).toBeGreaterThan(loQueCabe(biplano));
    expect(missionsFor("estigarribia", "jaz-25").map((x) => x.id)).toContain("el-chaco-a-estima");
    expect(missionsFor("estigarribia", "jaz-40").map((x) => x.id)).not.toContain("el-chaco-a-estima");
    expect(missionsFor("estigarribia").map((x) => x.id)).not.toContain("el-chaco-a-estima");
  });

  it("con el viento del sitio, el plan apunta al viento: del 010, corrige a la izquierda", () => {
    const p = planCon("jaz-20");
    expect(p.correccion).toBeLessThan(-2);
    expect(p.rumboMagnetico).toBe(Math.round(51.5 + p.correccion + 12));
    expect(p.tiempo / 60).toBeGreaterThan(90);
    expect(p.tiempo / 60).toBeLessThan(100);
    // Sin corregir, el viento lo aparta a la derecha de la recta: al sudeste.
    expect(p.sinCorregir).toBeGreaterThan(14000);
  });

  it("con el rumbo del cronómetro llega al Paraguay con Bahía Negra delante y cerca de la recta", () => {
    const p = planCon("jaz-20");
    const { e, sucesos, dicho } = volar(p, p.rumbo);
    expect(sucesos[0]).toBe("arranca");
    expect(sucesos).toContain("referencia");
    expect(e.fase).toBe("vista");
    expect(e.sinGps).toBe(false);
    expect(e.alVerla?.cual).toBe(0);
    expect(dicho).toBe("mission.chaco.rio");
    expect(e.alVerla?.donde).toBe("delante");
    // Lo único que aparta es el redondeo del rumbo al grado: medio grado son 2,8 km en 325.
    expect(Math.abs(e.alVerla!.lateral)).toBeLessThan(0.5 * GRADO * p.lejos);
    // El reloj, casi en cero: el río está a un minuto de la pista.
    expect(e.queda).toBeLessThan(120);
  });

  it("con el morro en la recta sin corregir, el viento del sitio lo lleva al Paraguay al sur del pueblo", () => {
    const p = planCon("jaz-20");
    const { e, dicho, desde } = volar(p, p.curso);
    expect(e.fase).toBe("vista");
    expect(e.alVerla?.cual).toBe(0);
    expect(dicho).toBe("mission.chaco.rio");
    // Del 010, el viento empuja al sur: el río sale quince kilómetros al sur, y Bahía Negra queda a la izquierda.
    expect(e.alVerla!.lateral).toBeGreaterThan(0.8 * p.sinCorregir);
    expect(e.alVerla!.donde).toBe("izquierda");
    expect(desde.norte).toBeLessThan(-12);
    expect(desde.norte).toBeGreaterThan(-18);
    expect(e.transcurrido).toBeLessThan(p.tiempo);
  });

  it("y con la misma deriva hacia el otro lado, lo primero es el río Negro, la frontera con Bolivia", () => {
    const p = planCon("jaz-20");
    const { e, dicho, desde } = volar(p, p.curso, alOtroLado(p));
    expect(e.fase).toBe("vista");
    expect(e.alVerla?.cual).toBe(1);
    expect(dicho).toBe("mission.chaco.rioNegro");
    // Al norte de la recta lo mismo que al sur, y Bahía Negra, río abajo, a la derecha.
    expect(e.alVerla!.lateral).toBeLessThan(-0.8 * p.sinCorregir);
    expect(e.alVerla!.donde).toBe("derecha");
    expect(desde.norte).toBeGreaterThan(15);
    expect(desde.norte).toBeLessThan(22);
    // Sin acercarse al Paraguay, que al norte del pueblo corre al lado de la recta.
    expect(e.transcurrido - p.tiempo).toBeLessThan(5 * 60);
  });

  it("y las referencias son largas: al sur se cruza con el triple de deriva, y al norte con un cuarto más", () => {
    const p = planCon("jaz-20");
    const veces = (w: { x: number; z: number }, k: number) => {
      const u = { x: Math.sin(p.curso), z: -Math.cos(p.curso) };
      const deCara = w.x * u.x + w.z * u.z;
      return { x: deCara * u.x + k * (w.x - deCara * u.x), z: deCara * u.z + k * (w.z - deCara * u.z) };
    };
    for (const k of [0.5, 2, 3]) expect(volar(p, p.curso, veces(DEL_SITIO, k)).e.alVerla?.cual, `${k}`).toBe(0);
    for (const k of [0.5, 1.25]) expect(volar(p, p.curso, veces(alOtroLado(p), k)).e.alVerla?.cual, `${k}`).toBe(1);
    // Más al norte, el río Negro sigue, pero fuera de la foto del juego: no se pinta lo que no se tiene.
    expect(volar(p, p.curso, veces(alOtroLado(p), 1.5)).e.alVerla).toBeNull();
  });

  it("y con el biplano, lo mismo: más lento, más tiempo y más deriva, y los dos ríos la recogen", () => {
    const p = planCon("jaz-25");
    // A 107 nudos de su ficha: el mismo rumbo redondeado, un poco más de corrección y nueve minutos más.
    expect(p.rumboMagnetico).toBe(61);
    expect(p.correccion).toBeLessThan(planCon("jaz-20").correccion);
    expect(p.tiempo / 60).toBeGreaterThan(100);
    expect(p.tiempo / 60).toBeLessThan(110);
    expect(p.sinCorregir).toBeGreaterThan(planCon("jaz-20").sinCorregir);
    // Con el rumbo del plan, el Paraguay con Bahía Negra delante.
    const conPlan = volar(p, p.rumbo);
    expect(conPlan.e.alVerla?.cual).toBe(0);
    expect(conPlan.e.alVerla?.donde).toBe("delante");
    expect(Math.abs(conPlan.e.alVerla!.lateral)).toBeLessThan(0.5 * GRADO * p.lejos);
    expect(conPlan.e.queda).toBeLessThan(120);
    // Sin corregir, al Paraguay al sur del pueblo; con la deriva al otro lado, al río Negro.
    const sur = volar(p, p.curso);
    expect(sur.e.alVerla?.cual).toBe(0);
    expect(sur.e.alVerla?.donde).toBe("izquierda");
    expect(sur.desde.norte).toBeLessThan(-12);
    expect(sur.desde.norte).toBeGreaterThan(-20);
    const norte = volar(p, p.curso, alOtroLado(p));
    expect(norte.e.alVerla?.cual).toBe(1);
    expect(norte.dicho).toBe("mission.chaco.rioNegro");
    expect(norte.e.alVerla?.donde).toBe("derecha");
    expect(norte.desde.norte).toBeGreaterThan(15);
    expect(norte.desde.norte).toBeLessThan(24);
    const veces = (w: { x: number; z: number }, k: number) => {
      const u = { x: Math.sin(p.curso), z: -Math.cos(p.curso) };
      const deCara = w.x * u.x + w.z * u.z;
      return { x: deCara * u.x + k * (w.x - deCara * u.x), z: deCara * u.z + k * (w.z - deCara * u.z) };
    };
    // Y los márgenes, los de la avioneta: al sur el triple, al norte un cuarto más.
    for (const k of [0.5, 2, 3]) expect(volar(p, p.curso, veces(DEL_SITIO, k)).e.alVerla?.cual, `${k}`).toBe(0);
    for (const k of [0.5, 1.25]) expect(volar(p, p.curso, veces(alOtroLado(p), k)).e.alVerla?.cual, `${k}`).toBe(1);
    expect(volar(p, p.curso, veces(alOtroLado(p), 1.5)).e.alVerla).toBeNull();
  });

  it("si se vuela para otro lado, el GPS vuelve a los diez minutos del cero, sin río", () => {
    const p = planCon("jaz-20");
    const { e, sucesos } = volar(p, p.rumbo + Math.PI, { x: 0, z: 0 });
    expect(sucesos).toEqual(["arranca", "cero", "sinVerla"]);
    expect(e.sinGps).toBe(false);
    expect(e.alVerla).toBeNull();
  });

  it("cumplida, todo vuelve, haya salido el río o no", () => {
    const e = new EstimaDeLaMision(planCon("jaz-20"), m.aEstima!);
    e.paso({ x: 0, z: 0, rumbo: 0, enElAire: true }, 1);
    expect(e.sinGps).toBe(true);
    e.paso({ x: bahia.x, z: bahia.z, rumbo: 0, enElAire: false }, 1, true);
    expect(e.sinGps).toBe(false);
  });

  it("tiene sus frases en los dos idiomas, sin «mandar» y sin Concepción", () => {
    const dichos = [m.presenta, m.cierra, m.aEstima?.dice, negro.dice, ...m.objectives.map((o) => o.dice)];
    const claves = [
      m.nameKey,
      ...m.objectives.map((o) => o.rotulo),
      ...dichos.flatMap((d) => [d?.instructora, d?.tripulacion, d?.corta]),
    ].filter((k): k is NonNullable<typeof k> => k !== undefined);
    expect(claves.length).toBe(17);
    for (const k of claves) {
      expect(ES_PY[k], k).toBeTruthy();
      expect((EN as Record<string, string>)[k], k).toBeTruthy();
      expect(ES_PY[k], k).not.toMatch(/\bmand[aá]r?(le)?\b/i);
      expect(ES_PY[k], k).not.toMatch(/Concepci/);
    }
    // Voseo en lo que dice la instructora.
    expect(ES_PY["mission.chaco.rumbo"]).toMatch(/Seguí/);
    expect(ES_PY["mission.chaco.rio"]).toMatch(/buscá/);
    expect(ES_PY["mission.chaco.rioNegro"]).toMatch(/girá/);
    // Y lo que es: el río Negro es la frontera con Bolivia, y Bahía Negra está río abajo.
    expect(ES_PY["mission.chaco.rioNegro"]).toMatch(/frontera con Bolivia/);
    expect(ES_PY["mission.chaco.rioNegro"]).toMatch(/río abajo/);
  });
});
