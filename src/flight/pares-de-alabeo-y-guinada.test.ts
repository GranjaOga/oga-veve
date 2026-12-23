/**
 * **Los pares de alabeo y de guiñada de las gafas** (#40; ADR 0039, enmienda
 * H340), sin navegador.
 *
 * Lo que se fija aquí es la regla dura del issue: lo dibujado es lo que el
 * modelo acaba de sumar. El par entero es el que cambia el giro en el paso; el
 * del mando, su término; y en los casos donde enseñan algo, dicen lo que el
 * avión hace:
 *
 * - **coordinado frente a resbalando**: virando sin pie no hay par de guiñada
 *   que dibujar; resbalando, el timón empuja y la deriva, como una veleta, le
 *   contesta igual y al revés, y el diedro contra los alerones;
 * - **con un motor parado**: el par de los motores tira del morro hacia el
 *   parado, y en la Vmc mide justo el timón entero;
 * - **en la pérdida por semiala**: el par que tumba el ala va hacia la que cae.
 */

import { Mesh, Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { AIRCRAFT, MEDIDOS, type AircraftConfig } from "./aircraft";
import { NO_ASSISTS } from "./assists";
import { CoefficientFlightModel } from "./fdm";
import {
  arcosDelGiro,
  arcosDelGiroEnReposo,
  ARCO_HASTA,
  MANDO_A_FONDO,
  type ArcosDelGiro,
} from "./gafas-de-fisica";
import { neutralControls, type ControlInputs } from "./model";
import { motorCritico } from "./motores";
import { vmc, perdidaCon } from "./velocidades-de-despegue";
import { bankAngleOf } from "../ui/actitud";
import { FlechasDeFisica, GIROS, ORDEN_DE_LOS_GIROS } from "../world/flechas-de-fisica";

const AVIONES = AIRCRAFT.filter((a) => !a.helicoptero);
const GRADO = Math.PI / 180;
const DT = 1 / 120;

function colocado(a: AircraftConfig, velocidad: number, altura = 1500): CoefficientFlightModel {
  const m = new CoefficientFlightModel({ aircraft: a, ground: () => 0, assist: NO_ASSISTS });
  m.reset({ position: new Vector3(0, altura, 0), heading: 0, airspeed: velocidad, equilibrado: true });
  return m;
}

function mandos(a: AircraftConfig, m: CoefficientFlightModel): ControlInputs {
  const c = { ...neutralControls(), tren: a.trenRetractil ? 0 : 1, engineOn: true };
  c.trim = m.timonDeEquilibrio(0);
  c.throttle = Math.min(1, m.gasPara(m.state.airspeed, c));
  return c;
}

const arcos = (m: CoefficientFlightModel): ArcosDelGiro =>
  arcosDelGiro(arcosDelGiroEnReposo(), m.fuerzas(), 3, m.state.onGround)!;

const alabeo = (m: CoefficientFlightModel) => bankAngleOf(m.state.orientation);

/** Lo de dos números grandes que no es redondeo. */
const casiIgual = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

describe("los pares de alabeo y de guiñada, del modelo", () => {
  it("el par dibujado es el que cambia el giro en el paso, con su signo", () => {
    for (const a of AVIONES) {
      const m = colocado(a, a.rotationSpeed * 1.6);
      const c = mandos(a, m);
      const { xx, zz } = m.inerciasAhora();
      const p0 = m.state.rollRate;
      const r0 = m.state.yawRate;
      const h = 1 / 240;
      // Recién colocado no gira: los términos cruzados de Euler son cero.
      m.step(h, { ...c, aileron: 0.3, rudder: 0.2 });
      const f = m.fuerzas();
      expect(casiIgual(m.state.rollRate - p0, (h * f.alabeo) / xx), a.id).toBe(true);
      expect(casiIgual(m.state.yawRate - r0, (h * f.guinada) / zz), a.id).toBe(true);
      // Alerón a la derecha, el ala derecha abajo; pie derecho, el morro a la derecha.
      expect(f.alabeo, a.id).toBeGreaterThan(0);
      expect(f.guinada, a.id).toBeGreaterThan(0);
    }
  });

  it("el del mando es el término del mando: lo que cambia el par al moverlo", () => {
    for (const a of AVIONES) {
      const uno = colocado(a, a.rotationSpeed * 1.6);
      const otro = colocado(a, a.rotationSpeed * 1.6);
      const c = mandos(a, uno);
      uno.step(1 / 240, c);
      otro.step(1 / 240, { ...c, aileron: 0.4, rudder: -0.3 });
      const f1 = uno.fuerzas();
      const f2 = otro.fuerzas();
      // Los alerones también guiñan (la adversa), y eso es del resto, no del timón.
      expect(casiIgual(f2.alabeo - f1.alabeo, f2.alabeoDeLosAlerones - f1.alabeoDeLosAlerones), a.id).toBe(true);
      const adversa = (f2.guinada - f1.guinada) - (f2.guinadaDelTimon - f1.guinadaDelTimon);
      expect(Math.abs(adversa), a.id).toBeLessThan(Math.abs(f2.guinadaDelTimon - f1.guinadaDelTimon));
      expect(Math.sign(adversa) || -1, `${a.id}: la adversa va contra el alerón`).toBe(-1);
      expect(f2.alabeoDeLosAlerones, a.id).toBeGreaterThan(0);
      expect(f2.guinadaDelTimon, a.id).toBeLessThan(0);
    }
  });

  it("a escala del mando: a fondo, media vuelta; y el resto, en esas mismas veces", () => {
    for (const a of AVIONES) {
      const m = colocado(a, a.rotationSpeed * 1.6);
      m.step(1 / 240, { ...mandos(a, m), aileron: 1, rudder: -1 });
      const f = m.fuerzas();
      const g = arcos(m);
      expect(g.alabeo.mando, a.id).toBeCloseTo(MANDO_A_FONDO, 9);
      expect(g.guinada.mando, a.id).toBeCloseTo(-MANDO_A_FONDO, 9);
      const resto = (MANDO_A_FONDO * (f.alabeo - f.alabeoDeLosAlerones)) / f.alabeoAFondo;
      expect(g.alabeo.resto, a.id).toBeCloseTo(Math.max(-ARCO_HASTA, Math.min(ARCO_HASTA, resto)), 9);
      expect(g.radio).toBe(3);
    }
  });

  it("en tierra no salen: ahí giran también las ruedas, que el modelo no suma como par", () => {
    const a = AVIONES[0]!;
    const m = new CoefficientFlightModel({ aircraft: a, ground: () => 0, assist: NO_ASSISTS });
    m.reset({ position: new Vector3(0, a.gearHeight, 0), heading: 0, airspeed: 0 });
    m.setOnRunway(true);
    m.step(DT, { ...neutralControls(), rudder: 1 });
    expect(m.state.onGround).toBe(true);
    expect(arcosDelGiro(arcosDelGiroEnReposo(), m.fuerzas(), 3, m.state.onGround)).toBeNull();
  });
});

/**
 * **Un viraje**: el alerón lleva el ala a `inclinacion` y la sostiene, la
 * palanca sostiene la altura y el pie hace lo que se le pida. Devuelve los
 * arcos y el derrape de los dos últimos segundos, de media.
 */
function virando(a: AircraftConfig, inclinacion: number, pie: number, segundos = 14) {
  const m = colocado(a, a.rotationSpeed * 1.6);
  const c = mandos(a, m);
  const media = { alabeo: { mando: 0, resto: 0 }, guinada: { mando: 0, resto: 0 }, beta: 0, veleta: 0, diedro: 0, n: 0 };
  for (let i = 0; i < segundos / DT; i++) {
    const t = i * DT;
    const s = m.state;
    const aileron = Math.max(-1, Math.min(1, 3 * (inclinacion - alabeo(m)) - 1.5 * s.rollRate));
    const elevator = Math.max(-1, Math.min(1, -0.02 * s.verticalSpeed - 0.5 * s.pitchRate));
    m.step(DT, { ...c, aileron, elevator, rudder: t < 1 ? 0 : pie });
    if (t > segundos - 2) {
      const g = arcos(m);
      const f = m.fuerzas();
      media.alabeo.mando += g.alabeo.mando;
      media.alabeo.resto += g.alabeo.resto;
      media.guinada.mando += g.guinada.mando;
      media.guinada.resto += g.guinada.resto;
      media.beta += m.state.beta;
      media.veleta += (MANDO_A_FONDO * f.guinadaDeLaVeleta) / f.guinadaAFondo;
      media.diedro += (MANDO_A_FONDO * f.alabeoDelDiedro) / f.alabeoAFondo;
      media.n++;
    }
  }
  const n = media.n;
  return {
    alabeo: { mando: media.alabeo.mando / n, resto: media.alabeo.resto / n },
    guinada: { mando: media.guinada.mando / n, resto: media.guinada.resto / n },
    beta: media.beta / n,
    veleta: media.veleta / n,
    diedro: media.diedro / n,
  };
}

describe("coordinado frente a resbalando", () => {
  it("virando a 30° sin pie, el avión va coordinado y no hay par de guiñada que dibujar", () => {
    for (const a of AVIONES) {
      const v = virando(a, 30 * GRADO, 0);
      expect(Math.abs(v.beta) / GRADO, a.id).toBeLessThan(2);
      expect(v.guinada.mando, a.id).toBe(0);
      // Lo que queda, por debajo de lo que se dibuja o casi.
      expect(Math.abs(v.guinada.resto), a.id).toBeLessThan(4);
    }
  });

  it("resbalando con las alas a nivel, el timón contra la veleta y los alerones contra el diedro", () => {
    for (const a of AVIONES) {
      const v = virando(a, 0, 0.4);
      // El timón, el 40 % de media vuelta, y la deriva le contesta igual y al revés.
      expect(v.guinada.mando, a.id).toBeCloseTo(0.4 * MANDO_A_FONDO, 6);
      expect(Math.abs(v.guinada.mando + v.guinada.resto), a.id).toBeLessThan(0.1 * v.guinada.mando);
      // Y lo que le contesta es la veleta: el derrape que el pie ha metido.
      expect(v.beta, `${a.id}: el aire llega por la izquierda`).toBeLessThan(-2 * GRADO);
      expect(v.veleta / v.guinada.resto, a.id).toBeGreaterThan(0.8);
      // El diedro levanta el ala de barlovento y los alerones la sostienen nivelada.
      expect(v.diedro, a.id).toBeGreaterThan(5);
      expect(v.alabeo.mando, a.id).toBeLessThan(-5);
      expect(Math.abs(v.alabeo.mando + v.alabeo.resto), a.id).toBeLessThan(0.15 * Math.abs(v.alabeo.mando));
    }
  });
});

const BIMOTORES = MEDIDOS.filter((a) => a.motores > 1);

describe("con un motor parado", () => {
  it("el par de los motores tira hacia el parado, y en la Vmc mide el timón entero", () => {
    for (const a of BIMOTORES) {
      const v = vmc(a)!;
      const k = motorCritico(a);
      const lado = Math.sign(a.motoresA[k]!);
      for (const veces of [0.9, 1, 1.3]) {
        const m = colocado(a, v * veces, 40);
        m.pararMotor(k);
        if (a.motorParado.autoBandera) m.asegurarMotor(k);
        m.step(DT, { ...neutralControls(), throttle: 1, tren: 0, engineOn: true });
        const f = m.fuerzas();
        const motores = (MANDO_A_FONDO * f.guinadaDeLosMotores) / f.guinadaAFondo;
        // Hacia el motor parado: el de la izquierda lleva el morro a la izquierda.
        expect(Math.sign(motores), a.id).toBe(lado);
        const enMandos = Math.abs(motores) / MANDO_A_FONDO;
        if (veces === 1) {
          expect(enMandos, a.id).toBeGreaterThan(0.97);
          expect(enMandos, a.id).toBeLessThan(1.03);
        } else if (veces < 1) expect(enMandos, a.id).toBeGreaterThan(1.03);
        else expect(enMandos, a.id).toBeLessThan(0.97);
      }
    }
  });

  it("volando con uno, el timón sostiene el morro contra los motores, y le sobra", () => {
    for (const a of BIMOTORES) {
      const k = motorCritico(a);
      const lado = Math.sign(a.motoresA[k]!);
      const m = colocado(a, vmc(a)! * 1.3, 600);
      const c = { ...mandos(a, m), throttle: 1 };
      m.pararMotor(k);
      if (a.motorParado.autoBandera) m.asegurarMotor(k);
      let integral = 0;
      // De media en los cuatro últimos segundos: el cuatrimotor se mece despacio, como el de verdad.
      const media = { mando: 0, resto: 0, motores: 0, n: 0 };
      const segundos = 30;
      for (let i = 0; i < segundos / DT; i++) {
        const s = m.state;
        // El pie sin derrape, y las alas a nivel: lo del manual, con el timón contra el parado.
        // El derrape positivo es el aire por la derecha, y el pie derecho lo quita.
        integral = Math.max(-1, Math.min(1, integral + DT * 2 * s.beta));
        const pie = Math.max(-1, Math.min(1, integral + 2 * s.beta - 1.5 * s.yawRate));
        const aileron = Math.max(-1, Math.min(1, -3 * alabeo(m) - 1.5 * s.rollRate));
        const elevator = Math.max(-1, Math.min(1, -0.02 * s.verticalSpeed - 0.5 * s.pitchRate));
        m.step(DT, { ...c, rudder: pie, aileron, elevator });
        if (i * DT > segundos - 4) {
          const g = arcos(m);
          const f = m.fuerzas();
          media.mando += g.guinada.mando;
          media.resto += g.guinada.resto;
          media.motores += (MANDO_A_FONDO * f.guinadaDeLosMotores) / f.guinadaAFondo;
          media.n++;
        }
      }
      const g = { guinada: { mando: media.mando / media.n, resto: media.resto / media.n } };
      const motores = media.motores / media.n;
      // El pie, hacia el motor que tira; los motores, hacia el parado; y casi iguales.
      expect(Math.sign(g.guinada.mando), a.id).toBe(-lado);
      expect(Math.sign(g.guinada.resto), a.id).toBe(lado);
      expect(Math.abs(g.guinada.mando), a.id).toBeLessThan(MANDO_A_FONDO);
      expect(Math.abs(g.guinada.mando + g.guinada.resto), a.id).toBeLessThan(0.15 * Math.abs(g.guinada.mando));
      // Y lo que el timón sostiene son los motores, casi entero.
      expect(motores / g.guinada.resto, a.id).toBeGreaterThan(0.8);
    }
  });
});

describe("en la pérdida por semiala", () => {
  /**
   * El resbale de las pruebas de la pérdida por semiala (`semialas.test.ts`):
   * pie a la derecha, el alerón sosteniendo el ala izquierda un poco baja y
   * tirando despacio; pasada la primera semiala, los mandos se quedan.
   *
   * Antes, el resto —sobre todo el diedro, con el aire entrando por la
   * izquierda— levanta el ala izquierda y los alerones la sostienen baja. Al
   * pasar la pérdida de la izquierda, lo que ella deja de sostener se suma al
   * resto hacia su lado: el arco del resto encoge o se da la vuelta, el de los
   * alerones gana y el avión cae hacia la izquierda.
   */
  it("el par que la tumba va hacia el ala que cae, y es lo que el avión hace", () => {
    for (const a of AIRCRAFT) {
      const m = new CoefficientFlightModel({ aircraft: a, ground: () => 0, assist: 0 });
      m.reset({ position: new Vector3(0, 1500, 0), heading: 0.3, airspeed: perdidaCon(a, 0) * 1.3, equilibrado: true });
      let aleron = 0;
      let tPrimera = -1;
      let restoDibujado = 0;
      let restoAntes = 0;
      let totalDibujado = 0;
      let haciaLaQueCae = 0;
      let imagenes = 0;
      for (let i = 0; i < 12 / DT; i++) {
        const t = i * DT;
        const s = m.state;
        if (tPrimera < 0) aleron = Math.max(-1, Math.min(1, 3 * (-8 * GRADO - alabeo(m)) - 1.5 * s.rollRate));
        m.step(DT, {
          ...neutralControls(),
          throttle: 0,
          rudder: t < 0.5 ? 0 : 0.5,
          aileron: aleron,
          elevator: Math.min(1, t / 8),
        });
        const f = m.fuerzas();
        if (tPrimera < 0 && f.semialas.izquierda.enPerdida !== f.semialas.derecha.enPerdida) {
          expect(f.semialas.izquierda.enPerdida, a.id).toBe(true);
          tPrimera = t;
        }
        if (tPrimera < 0) restoAntes = arcos(m).alabeo.resto;
        if (tPrimera >= 0 && t - tPrimera <= 1.5) {
          const g = arcos(m);
          restoDibujado += g.alabeo.resto;
          totalDibujado += g.alabeo.mando + g.alabeo.resto;
          // Lo que suma la pérdida por semiala, en el resto y del mismo lado.
          const semialas = (MANDO_A_FONDO * f.semialas.alabeo) / f.alabeoAFondo;
          if (semialas < 0) haciaLaQueCae++;
          imagenes++;
        }
      }
      expect(tPrimera, a.id).toBeGreaterThan(0);
      // Hacia la izquierda, la que cae: el resto se va hacia ella y el par entero la tumba.
      expect(restoDibujado / imagenes, a.id).toBeLessThan(restoAntes);
      expect(totalDibujado / imagenes, a.id).toBeLessThan(0);
      expect(haciaLaQueCae / imagenes, a.id).toBeGreaterThan(0.5);
    }
  });
});

describe("el dibujo", () => {
  it("cada arco en su plano, hacia su lado, y lejos de lo que se mira no se ve", () => {
    const flechas = new FlechasDeFisica();
    const cero = { sustentacion: { x: 0, y: 1, z: 0 }, resistencia: { x: 0, y: 0, z: 0 }, empuje: { x: 0, y: 0, z: 0 }, peso: 1 };
    const g = arcosDelGiroEnReposo();
    g.radio = 3;
    g.alabeo.mando = 40;
    g.alabeo.resto = -1;
    g.guinada.mando = -90;
    g.guinada.resto = 85;
    flechas.poner(new Vector3(), new Quaternion(), cero, 0.1, 4, null, g);
    const v = flechas.vistaDeLosGiros;
    expect(v.alabeo.mando.visible).toBe(true);
    // Por debajo de dos grados de arco, no se dibuja.
    expect(v.alabeo.resto.visible).toBe(false);
    expect(v.alabeo.mando.giro.equals(GIROS.alabeo.positivo)).toBe(true);
    expect(v.guinada.mando.giro.equals(GIROS.guinada.negativo)).toBe(true);
    expect(v.guinada.resto.giro.equals(GIROS.guinada.positivo)).toBe(true);
    // El arco de alabeo sale del ala que empuja hacia abajo y baja; el de guiñada, del morro hacia su lado.
    const ala = new Vector3(0, 0, -1).applyQuaternion(GIROS.alabeo.positivo);
    const crece = new Vector3(0, 1, 0).applyQuaternion(GIROS.alabeo.positivo);
    expect(ala.distanceTo(new Vector3(1, 0, 0))).toBeLessThan(1e-9);
    expect(crece.distanceTo(new Vector3(0, -1, 0))).toBeLessThan(1e-9);
    const izquierda = new Vector3(0, 0, -1).applyQuaternion(GIROS.alabeo.negativo);
    expect(izquierda.distanceTo(new Vector3(-1, 0, 0))).toBeLessThan(1e-9);
    expect(new Vector3(0, 1, 0).applyQuaternion(GIROS.alabeo.negativo).distanceTo(new Vector3(0, -1, 0))).toBeLessThan(1e-9);
    const morro = new Vector3(0, 0, -1).applyQuaternion(GIROS.guinada.positivo);
    const hacia = new Vector3(0, 1, 0).applyQuaternion(GIROS.guinada.positivo);
    expect(morro.distanceTo(new Vector3(0, 0, -1))).toBeLessThan(1e-9);
    expect(hacia.distanceTo(new Vector3(1, 0, 0))).toBeLessThan(1e-9);
    // Sin pares, nada; y fuera del peldaño o en tierra, el grupo entero escondido.
    flechas.poner(new Vector3(), new Quaternion(), cero, 0.1, 4, null, arcosDelGiroEnReposo());
    const quieto = flechas.vistaDeLosGiros;
    for (const eje of [quieto.alabeo, quieto.guinada]) {
      expect(eje.mando.visible).toBe(false);
      expect(eje.resto.visible).toBe(false);
    }
    flechas.poner(new Vector3(), new Quaternion(), cero, 0.1, 4, null, null);
    expect(flechas.vistaDeLosGiros.alabeo.mando.visible).toBe(false);
    // Por debajo de las marcas de las semialas, que se pintan en 16 y 17.
    let ordenes = 0;
    flechas.grupo.getObjectByName("gafas-giros")!.traverse((o) => {
      if (o instanceof Mesh) {
        expect(o.renderOrder).toBeLessThan(16);
        expect(o.renderOrder).toBeGreaterThanOrEqual(ORDEN_DE_LOS_GIROS);
        ordenes++;
      }
    });
    expect(ordenes).toBe(16);
    flechas.dispose();
  });
});
