/**
 * **El plan de un vuelo visual no se mete en la nube del día**, en cada ruta
 * del juego y con cada avión visual que la puede volar (ADR 0037, H328).
 *
 * La capa es la que pone el juego al empezar en el campo de salida: la base
 * del tiempo del sitio sobre su pista y el grosor de su lluvia, con
 * `capaDelDia`, que es la cuenta de `colocarLaCapa`. Y el plan, el de
 * `cruceroDelTramo` con el relieve, la ficha y la capa, como `Game.cruceroDe`.
 *
 * Existe porque el biplano de «El Chaco a estima» salía a 7.500 ft dentro de
 * la capa de Estigarribia, de 1.970 a 2.420 m, y lo que enseñaba la pantalla
 * al ver el río era blanco.
 *
 * Con `H328_SONDA=<fichero>` escribe en él, por ruta y avión, el nivel sin la
 * capa y con ella, en pies: la mesa del ADR.
 */

import { describe, expect, it } from "vitest";
import { AIRCRAFT, type AircraftConfig } from "../flight/aircraft";
import { destinosParaEsteAvion } from "../flight/cabe";
import { costeDelTramo } from "../flight/nivel-que-ahorra";
import { frenteALaCapa, guardaLaNube } from "../flight/nivel-con-la-capa";
import { combustibleDelPlan, loQueCabe, quemaDeCrucero } from "../flight/combustible";
import { tramosDelPlan, camposDeLaRuta } from "../flight/alterno";
import { desplazarAerodromo } from "./aerodromo-desplazado";
import { campoDeCasa, campoVecino, type CampoEnElMundo } from "./campo-del-vuelo";
import { capaDelDia } from "./capa-de-nubes";
import { dondeCae } from "./entre-aerodromos";
import { vientoDeCasa } from "./meteo";
import { relieveDe } from "./relieve-en-disco";
import { cruceroDelTramo, planDelCruceroDelTramo, rutaDelTramo, type DelJuego } from "./ruta-del-tramo";
import { conViento, destinosDe, scenarioById, SCENARIOS, type Scenario } from "./scenarios";
import { vecinosQueSeMontan } from "./vecinos-del-vuelo";
import type { Ruta } from "../flight/ruta";
import { SIN_VISUAL_CON_EL_DIA_DEL_SITIO } from "../flight/sin-visual-del-sitio";

const PIE = 0.3048;

const VISUALES = AIRCRAFT.filter((a) => a.reglasDeVuelo === "visual");

interface Tramo {
  readonly nombre: string;
  readonly salida: CampoEnElMundo;
  readonly llegada: Scenario;
  readonly ruta: Ruta;
  readonly juego: Omit<DelJuego, "techo">;
  readonly capa: ReturnType<typeof capaDelDia>;
  readonly aviones: readonly AircraftConfig[];
}

/** Las rutas que ofrece el juego, con el tiempo del sitio en los dos campos. */
const TRAMOS: Tramo[] = [];
for (const sal of SCENARIOS) {
  if (!sal.aerodrome) continue;
  const deCasa = vientoDeCasa(sal.vientoDominante);
  const capa = capaDelDia(deCasa, sal.aerodrome.elevationM ?? 0);
  const origen = sal.aerodrome.origin;
  for (const id of destinosDe(sal)) {
    const lle = SCENARIOS.find((e) => e.id === id);
    if (!lle?.aerodrome) continue;
    const aviones = VISUALES.filter(
      (a) => destinosParaEsteAvion(a, [sal]).length === 1 && destinosParaEsteAvion(a, [lle]).length === 1,
    );
    if (aviones.length === 0) continue;
    const salida = campoDeCasa(conViento(sal, deCasa));
    const d = dondeCae(origen, lle.aerodrome.origin);
    const llegada = campoVecino(lle, d, desplazarAerodromo(lle.aerodrome, d.x, d.z), vientoDeCasa(lle.vientoDominante));
    const juego: Omit<DelJuego, "techo"> = {
      origen,
      enElAire: null,
      cotaDePista: (campo) => campo.escenario.aerodrome?.elevationM ?? 0,
      cota: relieveDe([sal.id, lle.id], origen),
    };
    TRAMOS.push({
      nombre: `${sal.id} → ${lle.id}`,
      salida,
      llegada: lle,
      ruta: rutaDelTramo(salida, llegada, { ...juego, techo: 11000 }),
      juego,
      capa,
      aviones,
    });
  }
}

/**
 * **Lo que la carga pone para el viaje**, kg: la distancia a la crucero de la
 * ficha y la media hora de maniobra, al consumo de crucero. Es la partida
 * `viaje` de `loQuePideSinTope` en `flight/combustible.ts` para un avión de
 * pistón, sin la reserva.
 */
function viajeDelPlan(a: AircraftConfig, metros: number): number {
  return quemaDeCrucero(a) * (metros / Math.max(20, a.cruiseSpeed) + 30 * 60);
}

/** El crucero del plan, m, como `Game.cruceroDe`: con la capa o sin ella. */
function crucero(t: Tramo, a: AircraftConfig, conCapa: boolean): number {
  return cruceroDelTramo(t.ruta, t.salida, {
    ...t.juego,
    techo: a.alturaDeCrucero,
    visual: true,
    ficha: a,
    capa: conCapa ? t.capa : null,
  });
}

/** Y cómo se cruza: a un nivel, a una altitud bajo la capa o sin poder ir en visual. */
function comoCruza(t: Tramo, a: AircraftConfig) {
  return planDelCruceroDelTramo(t.ruta, t.salida, {
    ...t.juego,
    techo: a.alturaDeCrucero,
    visual: true,
    ficha: a,
    capa: t.capa,
  }).como;
}

const proceso = (
  globalThis as unknown as {
    process: { env: Record<string, string | undefined>; getBuiltinModule(nombre: string): unknown };
  }
).process;
const SONDA = proceso.env.H328_SONDA;

describe("el plan de un vuelo visual guarda la nube del día", () => {
  it("hay rutas con aviones visuales, y alguna con capa", () => {
    expect(TRAMOS.length).toBeGreaterThan(20);
    expect(TRAMOS.some((t) => t.capa !== null)).toBe(true);
  });

  it("en cada ruta, el nivel de cada avión visual queda fuera de la nube, o no hay nivel", () => {
    const mal: string[] = [];
    for (const t of TRAMOS)
      for (const a of t.aviones) {
        const n = crucero(t, a, true);
        if (n > 0 && !guardaLaNube(n, t.capa))
          mal.push(`${t.nombre} ${a.id}: ${Math.round(n / PIE)} ft, ${frenteALaCapa(n, t.capa)}`);
      }
    expect(mal).toEqual([]);
  });

  it("donde el plan de antes ya guardaba la nube, no cambia nada", () => {
    const cambian: string[] = [];
    for (const t of TRAMOS)
      for (const a of t.aviones) {
        const antes = crucero(t, a, false);
        if (guardaLaNube(antes, t.capa) && crucero(t, a, true) !== antes) cambian.push(`${t.nombre} ${a.id}`);
      }
    expect(cambian).toEqual([]);
  });

  /*
   * El caso que lo abrió: el biplano a Bahía Negra. La capa de Estigarribia,
   * 1.800 m sobre la pista y 450 de grosor; 7.500 ft caen dentro y 5.500, a
   * menos de trescientos metros de la base. Le queda 3.500, el único de su
   * sentido por debajo que guarda la nube: su techo no le deja ir por encima.
   */
  it("el biplano de «El Chaco a estima» baja de 7.500 a 3.500 ft, y la avioneta sigue a 9.500 por encima", () => {
    const t = TRAMOS.find((x) => x.nombre === "estigarribia → bahia-negra")!;
    expect(t.capa).not.toBeNull();
    const biplano = AIRCRAFT.find((a) => a.id === "jaz-25")!;
    const avioneta = AIRCRAFT.find((a) => a.id === "jaz-20")!;
    expect(Math.round(crucero(t, biplano, false) / PIE)).toBe(7500);
    expect(frenteALaCapa(crucero(t, biplano, false), t.capa)).toBe("en-la-nube");
    expect(Math.round(crucero(t, biplano, true) / PIE)).toBe(3500);
    expect(frenteALaCapa(crucero(t, biplano, true), t.capa)).toBe("libre");
    expect(Math.round(crucero(t, avioneta, true) / PIE)).toBe(9500);
    expect(frenteALaCapa(crucero(t, avioneta, true), t.capa)).toBe("encima");
  });

  /*
   * **Y el combustible del plan sigue cuadrando.** La carga se planea por
   * distancia y a la crucero de la ficha —ver `combustibleDelPlan`—, así que
   * no cambia con el nivel; lo que cambia es lo que se quema de verdad. Lo
   * que cuenta el despacho por kilos a ese nivel —`costeDelTramo`, de mil
   * quinientos pies sobre la salida a mil quinientos sobre la llegada, con la
   * subida dentro— tiene que caber en lo que la carga pone para el viaje: la
   * distancia a la crucero de la ficha y la media hora de maniobra, que es la
   * de rodar, subir y la aproximación (`loQuePideSinTope`). Sin tocar el
   * alternativo ni la reserva. En todas las rutas que cambian.
   */
  it("en las rutas que cambian de nivel, lo que se quema al nivel nuevo cabe en lo que carga el plan para el viaje", () => {
    const noCabe: string[] = [];
    let cambian = 0;
    for (const t of TRAMOS)
      for (const a of t.aviones) {
        const antes = crucero(t, a, false);
        const despues = crucero(t, a, true);
        if (despues === antes || despues <= 0) continue;
        cambian++;
        const cotaSalida = t.salida.escenario.aerodrome?.elevationM ?? 0;
        const cotaLlegada = t.llegada.aerodrome?.elevationM ?? 0;
        const quema = costeDelTramo(a, despues, t.ruta.total, cotaSalida, cotaLlegada);
        const viaje = viajeDelPlan(a, t.ruta.total);
        if (!quema.cabe || quema.kilos > viaje)
          noCabe.push(`${t.nombre} ${a.id}: ${quema.kilos.toFixed(1)} de ${viaje.toFixed(1)} kg`);
      }
    expect(cambian).toBeGreaterThan(0);
    expect(noCabe).toEqual([]);
  });

  /*
   * Y la misión: los dos aviones siguen llevando el plan entero a Bahía
   * Negra, porque la carga no depende del nivel.
   */
  it("en «El Chaco a estima» el biplano sigue llevando el plan: 202 kg de los 218 que le caben", () => {
    const biplano = AIRCRAFT.find((a) => a.id === "jaz-25")!;
    const sal = scenarioById("estigarribia");
    const montados = vecinosQueSeMontan(sal, destinosDe(sal).map((id) => scenarioById(id)), "bahia-negra");
    const campos = camposDeLaRuta(sal, montados);
    const tramos = tramosDelPlan(campos.find((c) => c.id === sal.id)!, campos.find((c) => c.id === "bahia-negra")!, campos);
    const carga = combustibleDelPlan(biplano, tramos);
    expect(Math.round(carga)).toBe(202);
    expect(carga).toBeLessThanOrEqual(loQueCabe(biplano));
  });

  /*
   * **La tabla del hangar cuadra con la cuenta viva**: las rutas sin visual con
   * el día del sitio, en `flight/sin-visual-del-sitio.ts`. Con
   * `OGA_ESCRIBE_SIN_VISUAL=1` —`npm run sin-visual`— la reescribe.
   */
  it("la tabla de las rutas sin visual del hangar es la que da el plan, ruta a ruta", () => {
    const vivas: string[] = [];
    for (const t of TRAMOS)
      for (const a of t.aviones)
        if (comoCruza(t, a) === "sin-visual") vivas.push(`${t.salida.id}>${t.llegada.id}>${a.id}`);
    vivas.sort();
    if (proceso.env.OGA_ESCRIBE_SIN_VISUAL === "1") {
      const fs = proceso.getBuiltinModule("node:fs") as {
        readFileSync(ruta: string, cod: string): string;
        writeFileSync(ruta: string, texto: string): void;
      };
      const ruta = new URL("../flight/sin-visual-del-sitio.ts", import.meta.url).pathname;
      const antes = fs.readFileSync(ruta, "utf8");
      const lista = vivas.map((v) => `  "${v}",\n`).join("");
      fs.writeFileSync(
        ruta,
        antes.replace(/(SIN_VISUAL_CON_EL_DIA_DEL_SITIO: readonly string\[\] = \[\n)[\s\S]*?(\];)/, `$1${lista}$2`),
      );
    } else expect([...SIN_VISUAL_CON_EL_DIA_DEL_SITIO].sort()).toEqual(vivas);
    // Y la causa medida de la que hay hoy: de Los Rodeos a La Palma el plan
    // vuelve sobre Anaga por la salida de la 12, y la mínima del relieve queda
    // por encima de todo lo que deja la capa.
    expect(vivas).toContain("tenerife-norte>la-palma>jaz-25");
  });

  if (SONDA) {
    it("sonda: el nivel de cada ruta con la capa y sin ella", () => {
      const filas: string[] = [];
      for (const t of TRAMOS) {
        const capa = t.capa ? `${Math.round(t.capa.base)}-${Math.round(t.capa.techo)} m ${t.capa.tapadura}` : "sin capa";
        for (const a of t.aviones) {
          const antes = crucero(t, a, false);
          const despues = crucero(t, a, true);
          const cs = t.salida.escenario.aerodrome?.elevationM ?? 0;
          const cl = t.llegada.aerodrome?.elevationM ?? 0;
          const kilos = (n: number) => (n > 0 ? costeDelTramo(a, n, t.ruta.total, cs, cl).kilos.toFixed(1) : "-");
          const porLaDistancia = viajeDelPlan(a, t.ruta.total);
          filas.push(
            [
              t.nombre.padEnd(44),
              a.id.padEnd(7),
              capa.padEnd(20),
              String(Math.round(antes / PIE)).padStart(6),
              frenteALaCapa(antes, t.capa).padEnd(16),
              String(Math.round(despues / PIE)).padStart(6),
              (antes === despues ? "igual" : "CAMBIA").padEnd(7),
              comoCruza(t, a).padEnd(10),
              `${(t.ruta.total / 1000).toFixed(1)} km`,
              `${kilos(antes)} kg → ${kilos(despues)} kg de ${porLaDistancia.toFixed(1)} del plan`,
            ].join(" "),
          );
        }
      }
      const fs = proceso.getBuiltinModule("node:fs") as { writeFileSync(ruta: string, texto: string): void };
      fs.writeFileSync(SONDA, `${filas.join("\n")}\n`);
    });
  }
});
