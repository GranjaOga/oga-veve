/**
 * Cruzar la cumbre (#29, H320): de Los Rodeos a Tenerife Sur con el alisio de
 * diciembre. Que la ruta y el día son los del juego; que la raya cruza la isla
 * de mar a mar; que los aviones son los que salen con ese viento de través; que
 * el aire, con la física que ya hay, distingue los tres caminos; y que la
 * misión reconoce el camino por lo que hace el avión y lo que le hace el aire.
 */
import { describe, expect, it } from "vitest";
import {
  ALISIO_DE_DICIEMBRE,
  CRUZAR_LA_CUMBRE,
  MISSIONS,
  RAYA_DE_LA_CUMBRE,
  TENERIFE_SUR_DESDE_LOS_RODEOS,
  missionsFor,
} from "./missions";
import { destinosDe, scenarioById } from "../world/scenarios";
import { camposDeLaRuta } from "../flight/alterno";
import { vecinosQueSeMontan } from "../world/vecinos-del-vuelo";
import { leerMetar } from "../world/meteo";
import { relieveDe } from "../world/relieve-en-disco";
import { CRUZADO_DEMOSTRADO } from "../flight/viento-cruzado";
import { DE_SU_CLASE } from "../flight/ficha-tecnica";
import { OndasDeMontana, capaDeAbajo, inversionDelDia } from "../flight/ondas";
import { aireDelParte, frecuenciaDeFlotabilidad } from "../flight/atmosphere";
import { CruceDeLaCumbre, MARGEN, caminoDe, type LecturaDelCruce } from "../missions/cruzar";
import { ES_PY } from "../i18n/es-PY";
import { EN } from "../i18n/en";

const GRADO = Math.PI / 180;
const PIE = 0.3048;
const NUDO = 0.514444;
const m = CRUZAR_LA_CUMBRE;
const salida = scenarioById(m.scenario);
const destino = scenarioById(m.destino!);
const montados = vecinosQueSeMontan(salida, destinosDe(salida).map((id) => scenarioById(id)), destino.id);
const sur = camposDeLaRuta(salida, montados).find((c) => c.id === destino.id)!;
const relieve = relieveDe(["tenerife-norte", "tenerife-sur", "la-gomera", "gran-canaria", "la-palma", "el-hierro"], salida.aerodrome!.origin);
const suelo = (x: number, z: number): number => Math.max(0, relieve(x, z) ?? 0);
const parte = leerMetar(ALISIO_DE_DICIEMBRE)!;
/** La inversión de diciembre en Canarias, la de los sondeos de Güímar del mes. */
const inv = inversionDelDia("GCXO", 12, null)!;
const techo = inv.base + inv.grosor;
/** A 6500 pies, el nivel visual hacia el sur. */
const ARRIBA = 6500 * PIE;

/** El viento del día, m/s hacia donde va el aire. */
function vientoDelDia(): { x: number; z: number } {
  const r = parte.vientoDe! * GRADO;
  return { x: -Math.sin(r) * parte.vientoKt * NUDO, z: Math.cos(r) * parte.vientoKt * NUDO };
}

/** Lo que el viento del día da de través a una pista de ese rumbo, nudos. */
function deTraves(pista: number): number {
  return Math.abs(Math.sin((parte.vientoDe! - pista) * GRADO)) * parte.vientoKt;
}

/** Los puntos de una línea quebrada cada `paso` metros. */
function porLaLinea(pts: readonly { x: number; z: number }[], paso = 500): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const largo = Math.hypot(b.x - a.x, b.z - a.z);
    for (let s = 0; s < largo; s += paso) out.push({ x: a.x + ((b.x - a.x) * s) / largo, z: a.z + ((b.z - a.z) * s) / largo });
  }
  out.push(pts[pts.length - 1]!);
  return out;
}

/** La recta de un campo al otro. */
const RECTA = [{ x: 0, z: 0 }, { x: sur.x, z: sur.z }];
/** La costa este, sobre el mar, desde la punta frente a Santa Cruz hasta la llegada a la 07. */
const COSTA = [
  { x: 12000, z: 8000 },
  { x: 2000, z: 24000 },
  { x: -8000, z: 40000 },
  { x: -13000, z: 43200 },
];

/**
 * Vuela un camino como un piloto de cinemática, paso a paso, y lee el cruce:
 * `alto` da la altura sobre el agua y `sacude` lo que sacude el aire en cada
 * punto.
 */
function volar(
  pts: readonly { x: number; z: number }[],
  alto: (x: number, z: number, h: number) => number,
  sacude: (x: number, z: number, y: number, h: number) => number,
): { cruce: CruceDeLaCumbre; sucesos: string[] } {
  const cruce = new CruceDeLaCumbre(m.cruce!.raya, { x: sur.x, z: sur.z });
  const sucesos: string[] = [];
  for (const p of porLaLinea(pts, 50)) {
    const h = suelo(p.x, p.z);
    const y = alto(p.x, p.z, h);
    const l: LecturaDelCruce = { x: p.x, z: p.z, y, suelo: h, enElAire: true, sacude: sacude(p.x, p.z, y, h), techoDeLaInversion: techo };
    // Cincuenta metros a sesenta metros por segundo: menos de un segundo por paso.
    for (const s of cruce.paso(l, 50 / 60)) sucesos.push(s.que === "cruce" ? `cruce:${s.camino}` : s.que);
  }
  return { cruce, sucesos };
}

describe("Cruzar la cumbre", () => {
  it("está en la lista y se ofrece en Los Rodeos al JAZ 40 y al JAZ 50", () => {
    expect(MISSIONS).toContain(m);
    expect(missionsFor("tenerife-norte", "jaz-40").map((x) => x.id)).toContain("cruzar-la-cumbre");
    expect(missionsFor("tenerife-norte", "jaz-50").map((x) => x.id)).toContain("cruzar-la-cumbre");
    expect(missionsFor("tenerife-norte", "jaz-20").map((x) => x.id)).not.toContain("cruzar-la-cumbre");
    expect(missionsFor("tenerife-norte", "jaz-25").map((x) => x.id)).not.toContain("cruzar-la-cumbre");
    expect(missionsFor("tenerife-norte").map((x) => x.id)).not.toContain("cruzar-la-cumbre");
  });

  it("acaba aterrizando en Tenerife Sur, que Los Rodeos trae y se monta con el vuelo, y el círculo abarca la pista", () => {
    expect(destinosDe(salida)).toContain("tenerife-sur");
    expect(montados.map((s) => s.id)).toContain("tenerife-sur");
    expect(m.objectives.map((o) => o.kind)).toEqual(["takeoff", "land"]);
    const ultimo = m.objectives[1]!;
    if (ultimo.kind !== "land") throw new Error("no es un aterrizaje");
    expect(Math.hypot(ultimo.sitio!.x - sur.x, ultimo.sitio!.z - sur.z)).toBeLessThan(5);
    const origen = { x: sur.x - destino.runway.x, z: sur.z - destino.runway.z };
    for (const umbral of Object.values(destino.aerodrome!.runways[0]!.thresholds)) {
      const xy = (umbral as unknown as { xy: readonly [number, number] | null } | null)?.xy;
      expect(xy).toBeTruthy();
      if (!xy) continue;
      const d = Math.hypot(origen.x + xy[0] - TENERIFE_SUR_DESDE_LOS_RODEOS.x, origen.z - xy[1] - TENERIFE_SUR_DESDE_LOS_RODEOS.z);
      expect(d).toBeLessThan(TENERIFE_SUR_DESDE_LOS_RODEOS.radius);
    }
  });

  it("la recta: 54 km al 205° verdadero", () => {
    expect(Math.hypot(sur.x, sur.z) / 1000).toBeCloseTo(53.7, 0);
    expect((Math.atan2(sur.x, -sur.z) / GRADO + 360) % 360).toBeCloseTo(204.9, 0);
  });

  it("la raya cruza la isla de mar a mar, con un campo a cada lado y la recta cortándola por la mitad", () => {
    const [a, b] = RAYA_DE_LA_CUMBRE;
    expect(suelo(a.x, a.z)).toBeLessThanOrEqual(5);
    expect(suelo(b.x, b.z)).toBeLessThanOrEqual(5);
    const lado = (p: { x: number; z: number }) => Math.sign((b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x));
    expect(lado({ x: 0, z: 0 })).toBe(-lado(sur));
    // Por encima de la isla: lo más alto de la raya pasa de los dos mil metros, el macizo del Teide.
    const alto = Math.max(...porLaLinea([a, b]).map((p) => suelo(p.x, p.z)));
    expect(alto).toBeGreaterThan(2000);
  });

  it("el día: alisio del 030 a 17 kt, dentro de lo que pide la onda en la cumbre, con la inversión de diciembre", () => {
    expect(parte.vientoDe).toBe(30);
    expect(parte.vientoKt).toBeGreaterThanOrEqual(15);
    expect(parte.vientoKt).toBeLessThanOrEqual(20);
    expect(Math.round(inv.base)).toBe(1379);
    expect(Math.round(techo)).toBe(1613);
    // La capa de abajo, subcrítica, y con pasos que la hacen saltar por debajo de donde llega.
    const capa = capaDeAbajo(inv, parte.vientoKt * NUDO);
    expect(capa.froude).toBeCloseTo(0.55, 2);
    expect(capa.saltaDesde).toBeLessThan(capa.llega);
  });

  it("los aviones salen con ese viento de través y llegan por arriba con su techo", () => {
    // Los Rodeos, 12/30: el alisio de través; Tenerife Sur, 07/25.
    const enLosRodeos = deTraves(salida.runway.heading);
    const enElSur = deTraves(destino.runway.heading);
    expect(enLosRodeos).toBeGreaterThan(15);
    for (const id of m.aeronaves!) {
      expect(enLosRodeos).toBeLessThanOrEqual(CRUZADO_DEMOSTRADO[id]!.kt);
      expect(enElSur).toBeLessThanOrEqual(CRUZADO_DEMOSTRADO[id]!.kt);
      expect(DE_SU_CLASE[id]!.techo!).toBeGreaterThan(ARRIBA);
    }
    // El JAZ 20 se queda en sus quince nudos.
    expect(enLosRodeos).toBeGreaterThan(CRUZADO_DEMOSTRADO["jaz-20"]!.kt);
  });

  it("todo lo que se dice está escrito en castellano del Paraguay y en inglés", () => {
    const c = m.cruce!;
    const dichos = [m.presenta!, m.cierra!, c.arriba, c.lado, c.meneo, c.salio];
    for (const d of dichos)
      for (const k of [d.instructora!, d.corta!, d.tripulacion!]) {
        expect(ES_PY[k as keyof typeof ES_PY], k).toBeTruthy();
        expect(EN[k as keyof typeof EN], k).toBeTruthy();
      }
    expect(ES_PY["mision.cruzar.sur" as keyof typeof ES_PY]).toBeTruthy();
  });

  describe("el aire, con la física que ya hay, distingue los tres caminos", () => {
    const v = vientoDelDia();
    const n = frecuenciaDeFlotabilidad(3000, aireDelParte(parte.temp, salida.aerodrome!.elevationM ?? 633));
    const o = new OndasDeMontana((x, z) => Math.max(0, suelo(x, z) - salida.waterLevel));
    o.calcularYa(sur.x / 2, sur.z / 2, v.x, v.z, n, inv);

    it("por arriba, a 6500 pies, ni salto ni rotor en toda la recta", () => {
      const sacude = porLaLinea(RECTA).map((p) => {
        const h = suelo(p.x, p.z);
        return Math.max(o.salto(p.x, p.z, ARRIBA, ARRIBA - h), o.rotor(p.x, p.z, ARRIBA, ARRIBA - h));
      });
      expect(Math.max(...sacude)).toBe(0);
    });

    it("por la costa, sobre el mar a 1500 pies, tampoco", () => {
      const alto = 1500 * PIE;
      const pts = porLaLinea(COSTA);
      for (const p of pts) expect(suelo(p.x, p.z)).toBeLessThanOrEqual(5);
      expect(Math.max(...pts.map((p) => o.salto(p.x, p.z, alto, alto)))).toBe(0);
    });

    it("bajo, a mil pies de la ladera por la recta, el salto sacude por encima de lo ligero", () => {
      const sacude = porLaLinea(RECTA).map((p) => {
        const h = suelo(p.x, p.z);
        return o.salto(p.x, p.z, h + 1000 * PIE, 1000 * PIE);
      });
      expect(Math.max(...sacude)).toBeGreaterThan(0.4);
    });
  });

  describe("la misión reconoce el camino por lo que hace el avión y el aire", () => {
    const quieto = () => 0;

    it("en tierra no pasa nada", () => {
      const c = new CruceDeLaCumbre(m.cruce!.raya, sur);
      expect(c.paso({ x: 0, z: 0, y: 633, suelo: 633, enElAire: false, sacude: 2, techoDeLaInversion: techo }, 10)).toEqual([]);
    });

    it("por arriba, a 6500 pies: se cruza por arriba y no hay meneo", () => {
      const { sucesos, cruce } = volar(RECTA, () => ARRIBA, quieto);
      expect(sucesos).toEqual(["cruce:arriba"]);
      expect(cruce.caminos).toEqual(["arriba"]);
    });

    it("por la costa: se cruza por el lado", () => {
      const { sucesos } = volar([{ x: 0, z: 0 }, ...COSTA, { x: sur.x, z: sur.z }], (_x, _z, h) => Math.max(1500 * PIE, h + 300), quieto);
      expect(sucesos).toEqual(["cruce:lado"]);
    });

    it("bajo por la ladera: el meneo se explica una vez, y la raya se cruza bajo sin decir nada", () => {
      // El aire de verdad no hace falta aquí: un salto de 1,2 m/s del kilómetro 14 al 19 de la recta, y otro del 35 al 40.
      const sacude = (x: number, z: number) => {
        const s = Math.hypot(x, z) / 1000;
        return (s > 14 && s < 19) || (s > 35 && s < 40) ? 1.2 : 0;
      };
      const { sucesos, cruce } = volar(RECTA, (_x, _z, h) => h + 300, sacude);
      expect(sucesos).toEqual(["meneo", "cruce:bajo"]);
      expect(cruce.explicoElMeneo).toBe(true);
    });

    it("y quien sale del meneo subiendo por encima de la capa se felicita", () => {
      const sacude = (x: number, z: number, y: number) => {
        const s = Math.hypot(x, z) / 1000;
        return s > 14 && s < 19 && y < techo ? 1.2 : 0;
      };
      // Bajo hasta el kilómetro 16 y de ahí, subiendo hasta 6500 pies en cuatro kilómetros.
      const alto = (x: number, z: number, h: number) => {
        const s = Math.hypot(x, z) / 1000;
        return s < 16 ? h + 300 : Math.min(ARRIBA, h + 300 + ((s - 16) / 4) * (ARRIBA - h - 300));
      };
      const { sucesos } = volar(RECTA, alto, sacude);
      expect(sucesos).toEqual(["meneo", "salio", "cruce:arriba"]);
    });

    it("si el meneo se acaba solo, sin subir ni apartarse, no se felicita nada", () => {
      const sacude = (x: number, z: number) => (Math.hypot(x, z) / 1000 > 14 && Math.hypot(x, z) / 1000 < 19 ? 1.2 : 0);
      const { sucesos } = volar(RECTA, (_x, _z, h) => h + 300, sacude);
      expect(sucesos).not.toContain("salio");
    });

    it("volverse hacia casa no es cruzar, y cumplida la misión no se dice nada", () => {
      const ida = [{ x: 0, z: 0 }, { x: sur.x * 0.6, z: sur.z * 0.6 }, { x: sur.x * 0.3, z: sur.z * 0.3 }, { x: sur.x * 0.6, z: sur.z * 0.6 }];
      const { cruce, sucesos } = volar(ida, () => ARRIBA, quieto);
      // Ida, vuelta y otra vez ida: dos cruces hacia el destino, y el mismo camino se dice una vez.
      expect(cruce.caminos).toEqual(["arriba", "arriba"]);
      expect(sucesos).toEqual(["cruce:arriba"]);
      const c = new CruceDeLaCumbre(m.cruce!.raya, sur);
      expect(c.paso({ x: 0, z: 0, y: 900, suelo: 600, enElAire: true, sacude: 2, techoDeLaInversion: techo }, 10, true)).toEqual([]);
    });

    it("saltar a la final por encima de la raya no es cruzarla por ningún camino", () => {
      const c = new CruceDeLaCumbre(m.cruce!.raya, sur);
      const aqui = (x: number, z: number): LecturaDelCruce => ({ x, z, y: 600, suelo: 0, enElAire: true, sacude: 0, techoDeLaInversion: techo });
      expect(c.paso(aqui(sur.x * 0.3, sur.z * 0.3), 0.1)).toEqual([]);
      expect(c.paso(aqui(sur.x * 0.9, sur.z * 0.9), 0.1)).toEqual([]);
      expect(c.cruzada).toBe(false);
    });

    it("el camino, por lo que hay debajo: el mar es el lado, y arriba pide mil pies sobre el techo de la inversión y el suelo", () => {
      expect(caminoDe({ y: 300, suelo: 0, techoDeLaInversion: techo })).toBe("lado");
      expect(caminoDe({ y: techo + MARGEN, suelo: 1200, techoDeLaInversion: techo })).toBe("arriba");
      expect(caminoDe({ y: techo + MARGEN - 1, suelo: 1200, techoDeLaInversion: techo })).toBe("bajo");
      expect(caminoDe({ y: 2400 + MARGEN - 1, suelo: 2400, techoDeLaInversion: techo })).toBe("bajo");
    });
  });
});
