/**
 * **La pérdida por semiala** (#40, ADR 0039), sin navegador.
 *
 * Lo que se fija aquí:
 *
 * - **Fuera de la pérdida no cambia nada**: en vuelo normal, con alabeos a
 *   fondo, virajes, flaps y ráfagas, la pérdida por semiala no suma ni una vez
 *   en ningún avión, y entonces el paso es el de siempre bit a bit.
 * - **En pérdida simétrica no hay alabeo.**
 * - **Con resbale cae la semiala de dentro**, la de barlovento, que es la que
 *   entra antes en pérdida.
 * - **La recta cae poco y la flecha cae más**: pasada la pérdida, el ala recta
 *   sigue amortiguando el alabeo y la de flecha autorrota.
 * - **La recuperación de manual la saca**: morro abajo y las alas niveladas
 *   con el timón de dirección.
 * - Y lo que leerán las gafas: el ángulo de cada semiala, también lejos de la
 *   pérdida.
 */

import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { CoefficientFlightModel } from "./fdm";
import { AIRCRAFT, MEDIDOS, PYKASU, type AircraftConfig } from "./aircraft";
import { neutralControls, type ControlInputs } from "./model";
import { bankAngleOf } from "../ui/actitud";
import { perdidaCon } from "./velocidades-de-despegue";
import { TAGUATO, TUKA } from "./tiers";
import type { AssistLayers } from "./assists";
import {
  anguloDelDerrape,
  brazoDeLaPerdida,
  CENTRO_DE_LA_RAIZ,
  restoEnReposo,
  semialasDelPaso,
  semialasEnReposo,
  tiraDelAmortiguamiento,
} from "./semialas";
import { liftCoefficient } from "./fdm";
import { anguloDePerdida } from "./flaps";

const GRADO = Math.PI / 180;
const DT = 1 / 120;

function colocado(ac: AircraftConfig, veces: number, flaps = 0, ayudas?: AssistLayers): CoefficientFlightModel {
  const m = new CoefficientFlightModel({ aircraft: ac, ground: () => 0, assist: 0 });
  if (ayudas) m.setAssists(ayudas);
  m.reset({
    position: new Vector3(0, 1500, 0),
    heading: 0.3,
    airspeed: perdidaCon(ac, flaps) * veces,
    equilibrado: true,
    flapsDelEquilibrio: flaps,
  });
  return m;
}

const alabeo = (m: CoefficientFlightModel) => bankAngleOf(m.state.orientation);

describe("las dos semialas, en la cuenta", () => {
  it("el brazo de la pérdida: la mitad de dentro en el ala recta, la tira del amortiguamiento en la de flecha", () => {
    expect(CENTRO_DE_LA_RAIZ).toBeCloseTo(0.244, 3);
    for (const ac of MEDIDOS) {
      const brazo = brazoDeLaPerdida(ac);
      if (ac.dondeEmpiezaLaPerdida === "punta") {
        expect(brazo, ac.id).toBe(tiraDelAmortiguamiento(ac.aero));
        expect(brazo, ac.id).toBeGreaterThan(CENTRO_DE_LA_RAIZ);
      } else expect(brazo, ac.id).toBe(CENTRO_DE_LA_RAIZ);
    }
  });

  it("cada avión dice dónde empieza su pérdida: los de ala en flecha, en la punta", () => {
    const enFlecha = new Set(["jaz-90", "jaz-110", "jaz-120"]);
    for (const ac of MEDIDOS)
      expect(ac.dondeEmpiezaLaPerdida, ac.id).toBe(enFlecha.has(ac.id) ? "punta" : "raiz");
  });

  it("en la recta, el derrape da a las dos tiras el mismo alabeo que `clBeta` de la ficha", () => {
    for (const ac of MEDIDOS) {
      const a = ac.aero;
      const beta = 0.1;
      const d = anguloDelDerrape(a, beta);
      // Dos tiras de media ala en η: Cl = (η/4)·CLα·(αizq − αder).
      const eta = tiraDelAmortiguamiento(a);
      expect((eta / 4) * a.clAlpha * (-2 * d), ac.id).toBeCloseTo(a.clBeta * beta, 12);
      // Y la de barlovento —aire por la derecha con β > 0— ve más ángulo.
      expect(d, ac.id).toBeGreaterThan(0);
    }
  });

  it("en la recta no suma nada, y la que baja ve más ángulo", () => {
    const out = restoEnReposo();
    const vista = semialasEnReposo();
    const a = PYKASU.aero;
    semialasDelPaso(out, vista, a, CENTRO_DE_LA_RAIZ, 0.1, 0, 0.05, a.alphaStall, 0, 1);
    expect(out.activa).toBe(false);
    expect([out.sustentacion, out.resistencia, out.alabeo, out.guinada]).toEqual([0, 0, 0, 0]);
    expect(vista.cuenta).toBe(false);
    // p > 0 es el ala derecha bajando: ve más ángulo, y la izquierda menos, lo mismo.
    expect(vista.derecha.alpha - 0.1).toBeCloseTo(CENTRO_DE_LA_RAIZ * 0.05, 15);
    expect(0.1 - vista.izquierda.alpha).toBeCloseTo(CENTRO_DE_LA_RAIZ * 0.05, 15);
    expect(vista.derecha.cl).toBeCloseTo(liftCoefficient(vista.derecha.alpha, a, a.alphaStall), 15);
  });

  it("pasada la pérdida de una, ella sostiene menos y el ala cae hacia su lado", () => {
    const out = restoEnReposo();
    const vista = semialasEnReposo();
    const a = PYKASU.aero;
    // Justo en la pérdida, rodando a la derecha: la derecha la pasa, la izquierda no.
    semialasDelPaso(out, vista, a, CENTRO_DE_LA_RAIZ, a.alphaStall, 0, 0.1, a.alphaStall, 0, 1);
    expect(vista.derecha.enPerdida).toBe(true);
    expect(vista.izquierda.enPerdida).toBe(false);
    expect(out.alabeo).toBeGreaterThan(0); // ala derecha abajo
    expect(out.guinada).toBeGreaterThan(0); // y el morro hacia ella
    expect(out.sustentacion).toBeLessThan(0);
  });

  /*
   * El amortiguamiento de alabeo justo pasada la pérdida: el de la ficha más lo
   * que suma la pérdida por semiala, por unidad de `p̂`. En la recta sigue
   * negativo (amortigua: la caída se para sola); en la flecha, positivo
   * (autorrota: la que baja pierde más y baja más). Es «la avioneta cae poco y
   * el reactor cae más», en un número.
   */
  it("pasada la pérdida, el ala recta sigue amortiguando y la de flecha autorrota", () => {
    for (const ac of MEDIDOS) {
      const a = ac.aero;
      const alfa = a.alphaStall + 3 * GRADO;
      const dp = 1e-4;
      const out = restoEnReposo();
      const vista = semialasEnReposo();
      const brazo = brazoDeLaPerdida(ac);
      semialasDelPaso(out, vista, a, brazo, alfa, 0, dp, a.alphaStall, 0, 1);
      const total = a.clP + out.alabeo / dp;
      if (ac.dondeEmpiezaLaPerdida === "punta") expect(total, ac.id).toBeGreaterThan(0);
      else expect(total, ac.id).toBeLessThan(0);
    }
  });
});

describe("fuera de la pérdida, el vuelo de siempre", () => {
  /*
   * Mientras `cuenta` es falso el paso no toca nada nuevo: la cuenta de siempre,
   * con el `p̂` de siempre calculado unas líneas antes. Así que basta con ver que
   * no se enciende para saber que el vuelo es el mismo bit a bit (medido además
   * contra el código de antes: ver el ADR 0039).
   */
  const maniobras: [string, number, number, (t: number) => Partial<ControlInputs>][] = [
    ["alabeos a fondo a 1,4 veces la pérdida", 1.4, 0, (t) => ({ throttle: 0.6, aileron: Math.sign(Math.sin(t * 1.2)) })],
    ["alabeos a fondo con todos los flaps a 1,3", 1.3, 1, (t) => ({ throttle: 0.7, flaps: 1, aileron: Math.sign(Math.sin(t * 1.2)) })],
    ["viraje de 30° sostenido", 1.5, 0, (t) => ({ throttle: 0.75, aileron: t < 1 ? 0.5 : 0, elevator: t < 1 ? 0 : 0.12 })],
    ["con pie a medias y alabeo", 1.5, 0, (t) => ({ throttle: 0.7, aileron: 0.5 * Math.sign(Math.sin(t)), rudder: 0.3 * Math.sign(Math.sin(t)) })],
  ];
  for (const [peldano, ayudas] of [["sin ayudas", undefined], ["Taguató", TAGUATO.assists], ["Tukã", TUKA.assists]] as const)
    for (const [nombre, veces, flaps, guion] of maniobras)
      it(`${nombre}, ${peldano}: la pérdida por semiala no suma nunca`, () => {
        for (const ac of AIRCRAFT) {
          const m = colocado(ac, veces, flaps, ayudas);
          let cuenta = 0;
          for (let i = 0; i < 20 / DT; i++) {
            const t = i * DT;
            m.ponerRacha(0.5 * Math.sin(t * 1.7), 0.4 * Math.sin(t * 2.3), 0.5 * Math.cos(t * 1.3), 0.03 * Math.sin(t * 3.1));
            m.step(DT, { ...neutralControls(), ...guion(t) });
            if (m.fuerzas().semialas.cuenta) cuenta++;
          }
          expect(cuenta, ac.id).toBe(0);
        }
      });
});

/** Tirando despacio hasta la pérdida, con lo que se pida además. */
function hastaLaPerdida(
  ac: AircraftConfig,
  extra: (t: number, m: CoefficientFlightModel) => Partial<ControlInputs>,
  segundos: number,
) {
  const m = colocado(ac, 1.3);
  let maxAlabeo = 0;
  let primera: "izquierda" | "derecha" | null = null;
  let cuandoPrimera = -1;
  for (let i = 0; i < segundos / DT; i++) {
    const t = i * DT;
    m.step(DT, { ...neutralControls(), throttle: 0, elevator: Math.min(1, t / 8), ...extra(t, m) });
    const s = m.fuerzas().semialas;
    if (primera === null && s.izquierda.enPerdida !== s.derecha.enPerdida) {
      primera = s.izquierda.enPerdida ? "izquierda" : "derecha";
      cuandoPrimera = t;
    }
    if (Math.abs(alabeo(m)) > Math.abs(maxAlabeo)) maxAlabeo = alabeo(m);
  }
  return { m, maxAlabeo, primera, cuandoPrimera };
}

describe("en la pérdida", () => {
  it("simétrica, sin mandos de lado: las alas no se mueven", () => {
    for (const ac of AIRCRAFT) {
      const { m, maxAlabeo } = hastaLaPerdida(ac, () => ({}), 14);
      expect(m.state.stalled || m.fuerzas().semialas.cuenta, ac.id).toBe(true);
      expect(Math.abs(maxAlabeo) / GRADO, ac.id).toBeLessThan(0.5);
    }
  });
});

/**
 * **Una pérdida resbalando**: con pie a la derecha y el alerón sosteniendo el ala
 * izquierda un poco baja —un resbale hacia la izquierda, con el aire llegando por
 * ese lado—, tirando despacio. Cuando la primera semiala pasa su pérdida, los
 * mandos se quedan donde estaban, que es lo que hace quien no se lo espera.
 *
 * Y luego, si se pide, **la recuperación de manual**, un segundo y medio después:
 * los alerones al centro, el morro abajo hasta que el ala vuelve a volar, y el
 * pie contrario al ala que cae —el timón de dirección es el que levanta el ala en
 * la pérdida—; volando otra vez, gas y las alas niveladas con el mismo pie.
 */
function resbalando(ac: AircraftConfig, recuperar: boolean) {
  const m = colocado(ac, 1.3);
  const ixx = m.inerciasAhora().xx;
  let alerón = 0;
  let primera: "izquierda" | "derecha" | null = null;
  let tPrimera = -1;
  let giroDeLaPerdida = 0;
  const final = { cuenta: 0, alabeo: 0, giro: 0 };
  let volando = false;
  const total = recuperar ? 40 : 12;
  for (let i = 0; i < total / DT; i++) {
    const t = i * DT;
    const s = m.state;
    const b = alabeo(m);
    const semialas = m.fuerzas().semialas;
    const desde = tPrimera < 0 ? -1 : t - tPrimera;
    let c: Partial<ControlInputs>;
    if (desde < 0) {
      alerón = Math.max(-1, Math.min(1, 3 * (-8 * GRADO - b) - 1.5 * s.rollRate));
      c = { throttle: 0, rudder: t < 0.5 ? 0 : 0.5, aileron: alerón, elevator: Math.min(1, t / 8) };
    } else if (!recuperar || desde < 1.5) {
      c = { throttle: 0, rudder: 0.5, aileron: alerón, elevator: Math.min(1, t / 8) };
    } else {
      // El ala vuelve a volar cuando ninguna semiala está en pérdida y el ángulo
      // ha bajado de la pérdida con margen.
      if (!volando && !semialas.cuenta && s.alpha < semialas.anguloDePerdida - 3 * GRADO) volando = true;
      // Volando, el pie lleva el ala a nivel y frena la guiñada, que si no, al
      // levantar el ala con el timón se mete un balanceo holandés.
      const pie = volando
        ? -0.6 * b - 0.5 * s.rollRate - s.yawRate
        : -0.8 * s.rollRate;
      c = {
        aileron: 0,
        elevator: volando ? 0 : -0.6,
        throttle: volando ? 0.8 : 0,
        rudder: Math.max(-0.4, Math.min(0.4, pie)),
      };
    }
    m.step(DT, { ...neutralControls(), ...c });
    const f = m.fuerzas().semialas;
    if (primera === null && f.izquierda.enPerdida !== f.derecha.enPerdida) {
      primera = f.izquierda.enPerdida ? "izquierda" : "derecha";
      tPrimera = t;
    }
    // Lo que gira el avión por la pérdida por semiala sola en el segundo y medio de después.
    if (tPrimera >= 0 && t - tPrimera <= 1.5) giroDeLaPerdida += (f.alabeo / ixx) * DT;
    if (t > total - 3) {
      if (f.cuenta) final.cuenta++;
      final.alabeo = Math.max(final.alabeo, Math.abs(alabeo(m)));
      final.giro = Math.max(final.giro, Math.abs(m.state.rollRate));
    }
  }
  return { primera, tPrimera, giroDeLaPerdida, final, m };
}

describe("resbalando", () => {
  it("cae la semiala de dentro: la de barlovento entra antes en pérdida y el ala cae hacia ella", () => {
    for (const ac of AIRCRAFT) {
      const r = resbalando(ac, false);
      expect(r.primera, ac.id).toBe("izquierda");
      expect(r.giroDeLaPerdida, ac.id).toBeLessThan(0);
    }
  });

  it("la recuperación de manual la saca: morro abajo y las alas niveladas con el timón", () => {
    for (const ac of AIRCRAFT) {
      const r = resbalando(ac, true);
      expect(r.final.cuenta, ac.id).toBe(0);
      expect(r.final.alabeo / GRADO, ac.id).toBeLessThan(5);
      expect(r.final.giro / GRADO, ac.id).toBeLessThan(1);
    }
  });
});

/**
 * **Un empujón de alabeo dentro de la pérdida**: tirando hasta pasarla dos grados
 * por todo el ala, sin mandos de lado, y medio segundo de ráfaga de alabeo. En el
 * ala recta el giro se apaga y el ala apenas se mueve; en la de flecha, la que
 * baja pierde más y sigue bajando. Lo mismo que dice el amortiguamiento de arriba,
 * volado.
 */
function empujonEnLaPerdida(ac: AircraftConfig): number {
  const m = colocado(ac, 1.3);
  const perdida = anguloDePerdida(ac, 0);
  let desde = -1;
  let maxAlabeo = 0;
  for (let i = 0; i < 16 / DT; i++) {
    const t = i * DT;
    if (desde < 0 && m.state.alpha > perdida + 2 * GRADO) desde = t;
    m.ponerRacha(0, 0, 0, desde >= 0 && t - desde < 0.5 ? 0.15 : 0);
    m.step(DT, { ...neutralControls(), throttle: 0, elevator: Math.min(1, t / 8) });
    if (desde >= 0 && t - desde < 4) maxAlabeo = Math.max(maxAlabeo, Math.abs(alabeo(m)));
  }
  expect(desde, ac.id).toBeGreaterThan(0);
  return maxAlabeo / GRADO;
}

describe("la avioneta cae poco y el reactor de flecha, más", () => {
  it("con un empujón de alabeo en la pérdida, el ala recta se queda y la de flecha sigue cayendo", () => {
    const caida = Object.fromEntries(AIRCRAFT.map((ac) => [ac.id, empujonEnLaPerdida(ac)]));
    // Por su nombre y no por la ficha: sin la ficha dicha, la lista de flechas
    // saldría vacía y la prueba pasaría sin mirar nada.
    for (const id of ["jaz-20", "jaz-25", "jaz-40", "jaz-50", "jaz-60"]) expect(caida[id]!, id).toBeLessThan(8);
    for (const id of ["jaz-90", "jaz-110", "jaz-120"]) expect(caida[id]!, id).toBeGreaterThan(8);
  });
});
