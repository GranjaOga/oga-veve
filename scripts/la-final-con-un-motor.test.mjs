/**
 * **La final del piloto de las emergencias cae en el eje** (H99).
 *
 * Con un motor parado en Gran Canaria, el JAZ 90 se mecía ±25 m por la final y
 * tocaba de 2 a 29 m del eje, según la vez. Era la mano: un alerón por radián
 * que falta es en la avioneta un ala en ocho décimas y en el reactor un ala en
 * tres segundos, lo que tarda una racha en volver a ladearlo.
 *
 * Aquí se vuela el banco **tal cual está escrito**, con el modelo, las ayudas y
 * las rachas del juego y el viento de allí: ver `mesa-de-la-final.mjs`. El de
 * antes es ese mismo texto con la mano floja y la mirada fija.
 *
 * **Y sin volar en pérdida** (H305). El piloto volaba la final del JAZ 90 con
 * los primeros flaps a la velocidad de los de aterrizar, que en ese avión es su
 * pérdida con ellos: en las dieciséis finales llevaba la bandera de pérdida
 * puesta, de uno a treinta y seis segundos. El modelo de antes de la pérdida
 * por semiala (ADR 0039) se lo perdonaba y el eje salía bien; esta prueba solo
 * miraba el eje, y no lo vio. Ahora mira las dos cosas.
 */
import { describe, expect, it } from "vitest";
import { elPiloto, textoDelBanco, vuelaLaFinal } from "./mesa-de-la-final.mjs";

const banco = textoDelBanco();
const ahora = elPiloto(banco);

/** El de antes de H99: la mano de 1,6, el rumbo a 1,4 y la mirada a ochocientos metros. */
function elDeAntes() {
  const cambios = [
    ["laMano(s.airspeed) - s.rollRate * 0.3, -0.8, 0.8", "1.6 - s.rollRate * 0.3, -0.6, 0.6"],
    ["const GANANCIA_DEL_RUMBO = 2.5", "const GANANCIA_DEL_RUMBO = 1.4"],
    ["SEGUNDOS_DE_MIRADA * Math.hypot(s.velocity.x, s.velocity.z),\n            Math.min(2500, u * 0.6)", "800,\n            Math.min(2500, u * 0.6)"],
  ];
  return elPiloto(
    cambios.reduce((t, [a, b]) => {
      if (!t.includes(a)) throw new Error(`el banco ya no dice «${a}»`);
      return t.replace(a, b);
    }, banco),
  );
}

/** Las finales, una por semilla, con el motor parado alternando. */
const finales = (p, cuantas) =>
  Array.from({ length: cuantas }, (_, k) => vuelaLaFinal({ motor: k % 2, ...p, semilla: k + 1 }));

/** Lo que se aparta del eje al tocar, en cada final. Sin tocar, o fuera de la pista, mil. */
const alTocar = (p, cuantas) =>
  finales(p, cuantas).map((r) => (r.toco && r.toco.a > -50 && !r.roto ? Math.abs(r.toco.c) : 1000));

/** El eje al tocar y los segundos con la bandera de pérdida puesta, de cada final (H305). */
const ejeYPerdida = (p, cuantas) => {
  const r = finales(p, cuantas);
  return {
    eje: r.map((x) => (x.toco && x.toco.a > -50 && !x.roto ? Math.abs(x.toco.c) : 1000)),
    perdida: r.map((x) => x.enPerdida),
  };
};

describe("la final del piloto de las emergencias", () => {
  it("el JAZ 90 con un motor toca a menos de cinco metros del eje, y sin volar en pérdida", () => {
    // Medido (H305): 0,6 m de media y 2,9 el peor de 16, y ninguna en pérdida; antes, las dieciséis.
    const { eje, perdida } = ejeYPerdida({ avion: "jaz-90", piloto: ahora }, 16);
    expect(Math.max(...eje), eje.map((x) => x.toFixed(1)).join(" ")).toBeLessThan(5);
    expect(Math.max(...perdida), perdida.map((x) => x.toFixed(1)).join(" ")).toBe(0);
  });

  it("y con la mano de antes no: la mesa ve el fallo", () => {
    // Medido: 12 m de media y 33 de 48 por encima de cinco.
    const r = alTocar({ avion: "jaz-90", piloto: elDeAntes() }, 16);
    expect(r.filter((x) => x > 5).length, r.map((x) => x.toFixed(1)).join(" ")).toBeGreaterThan(6);
  });

  // Los demás que usan este piloto, y los grandes: nadie empeora.
  it.each([
    ["jaz-20", { motor: null }],
    ["jaz-40", {}],
    ["jaz-40", { motor: null, modo: "morro" }],
    ["jaz-50", {}],
    ["jaz-60", {}],
    ["jaz-90", { motor: null }],
    ["jaz-90", { viento: 12, vientoDe: 60 }],
    ["jaz-110", {}],
    ["jaz-120", {}],
    /*
     * Y el regreso pesado (H187), llegando como llegaba al banco: con 37,1 t,
     * a 1,35 veces la Vref del día, sin flaps ni tren. Con la final de siempre
     * se iba a la pérdida y no llegaba a la pista; con la suya, tren y flaps de
     * aterrizaje al entrar, por debajo de su placa.
     */
    ["jaz-90", { motor: null, modo: "pesado", masa: 37100, vref: 117.7 * 0.514444 * Math.sqrt(37100 / 30000), flaps0: 0, trenFuera: false }],
  ])("%s %o, en el eje y sin volar en pérdida", (avion, mas) => {
    const { eje, perdida } = ejeYPerdida({ avion, piloto: ahora, ...mas }, 8);
    expect(Math.max(...eje), eje.map((x) => x.toFixed(1)).join(" ")).toBeLessThan(7);
    expect(Math.max(...perdida), perdida.map((x) => x.toFixed(1)).join(" ")).toBe(0);
  });
});
