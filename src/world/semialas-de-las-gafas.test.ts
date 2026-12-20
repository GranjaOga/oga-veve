/**
 * **Las gafas pintan cada semiala con lo suyo** (#40; ADR 0039, enmienda H306),
 * sin navegador.
 *
 * Lo que decide qué se pinta, volado con el modelo de coeficientes como en
 * `flight/semialas.test.ts`:
 *
 * - **en pérdida simétrica, las dos igual** y sin flecha de alabeo;
 * - **con resbale, la que entra antes se marca**: la de barlovento va por
 *   delante en el color, se raya la primera y la flecha curva baja hacia ella;
 * - **recuperada, se apaga**: lejos de la pérdida no queda nada pintado.
 *
 * Y el dibujo: lo que se enseña en cada estado, y que no rehace ninguna malla
 * de una imagen a otra.
 */

import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, Quaternion, Raycaster, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { AIRCRAFT, type AircraftConfig } from "../flight/aircraft";
import type { AssistLayers } from "../flight/assists";
import { CoefficientFlightModel } from "../flight/fdm";
import {
  lecturaDeLasSemialas,
  lecturaEnReposo,
  semialasALaVista,
  umbralesDeLaCuna,
  type EstadoDeLaSemiala,
  type LecturaDeLasSemialas,
} from "../flight/gafas-de-fisica";
import { neutralControls, type ControlInputs } from "../flight/model";
import { TAGUATO, TUKA } from "../flight/tiers";
import { perdidaCon } from "../flight/velocidades-de-despegue";
import { bankAngleOf } from "../ui/actitud";
import { COLOR_DE_LA_SEMIALA, plantaDeLaFicha, plantaDelModelo, SemialasDeLasGafas } from "./semialas-de-las-gafas";

const GRADO = Math.PI / 180;
const DT = 1 / 120;
const AVIONES = AIRCRAFT.filter((a) => !a.helicoptero);
const ORDEN: Readonly<Record<EstadoDeLaSemiala, number>> = { normal: 0, precaucion: 1, limite: 2, perdida: 3 };

function colocado(ac: AircraftConfig, ayudas?: AssistLayers): CoefficientFlightModel {
  const m = new CoefficientFlightModel({ aircraft: ac, ground: () => 0, assist: 0 });
  if (ayudas) m.setAssists(ayudas);
  m.reset({ position: new Vector3(0, 1500, 0), heading: 0.3, airspeed: perdidaCon(ac, 0) * 1.3, equilibrado: true });
  return m;
}

/** Lo que pintan las gafas después de este paso: lo mismo que `Game.ponerLasSemialas`. */
function lectura(m: CoefficientFlightModel, ac: AircraftConfig, out: LecturaDeLasSemialas): LecturaDeLasSemialas {
  const f = m.fuerzas();
  return lecturaDeLasSemialas(out, f, umbralesDeLaCuna(ac, f.flaps), ac.wingSpan);
}

describe("lo que se pinta de cada semiala, volando", () => {
  for (const [peldano, ayudas] of [
    ["sin ayudas", undefined],
    ["Taguató", TAGUATO.assists],
    ["Tukã", TUKA.assists],
  ] as const)
    it(`en pérdida simétrica, las dos igual y sin flecha de alabeo (${peldano})`, () => {
      for (const ac of AVIONES) {
        const m = colocado(ac, ayudas);
        const l = lecturaEnReposo();
        let distintas = 0;
        let conArco = 0;
        let pintadas = 0;
        let hasta: EstadoDeLaSemiala = "normal";
        for (let i = 0; i < 14 / DT; i++) {
          const t = i * DT;
          m.step(DT, { ...neutralControls(), throttle: 0, elevator: Math.min(1, t / 8) });
          lectura(m, ac, l);
          if (l.izquierda !== l.derecha) distintas++;
          if (Math.abs(l.alabeo) >= 2) conArco++;
          if (semialasALaVista(l)) pintadas++;
          if (ORDEN[l.izquierda] > ORDEN[hasta]) hasta = l.izquierda;
        }
        expect(distintas, ac.id).toBe(0);
        expect(conArco, ac.id).toBe(0);
        // Y se pintan: tirando hasta el fondo, las dos llegan por lo menos al rojo.
        expect(pintadas, ac.id).toBeGreaterThan(0);
        expect(ORDEN[hasta], ac.id).toBeGreaterThanOrEqual(ORDEN.limite);
      }
    });

  /**
   * El resbale de `semialas.test.ts`: pie a la derecha y el alerón sosteniendo
   * el ala izquierda un poco baja, tirando despacio. Entra antes la izquierda,
   * la de barlovento. Con `recuperar`, la recuperación de manual un segundo y
   * medio después.
   */
  function resbalando(ac: AircraftConfig, recuperar: boolean) {
    const m = colocado(ac);
    const l = lecturaEnReposo();
    let alerón = 0;
    let tPrimera = -1;
    let volando = false;
    const r = {
      primera: null as "izquierda" | "derecha" | null,
      enLaPrimera: null as LecturaDeLasSemialas | null,
      derechaPorDelante: 0,
      arcoHaciaLaIzquierda: 0,
      arcoHaciaLaDerecha: 0,
      pintadasAlFinal: 0,
      finales: 0,
    };
    const total = recuperar ? 40 : 6;
    for (let i = 0; i < total / DT; i++) {
      const t = i * DT;
      const s = m.state;
      const b = bankAngleOf(s.orientation);
      const semialas = m.fuerzas().semialas;
      const desde = tPrimera < 0 ? -1 : t - tPrimera;
      let c: Partial<ControlInputs>;
      if (desde < 0) {
        alerón = Math.max(-1, Math.min(1, 3 * (-8 * GRADO - b) - 1.5 * s.rollRate));
        c = { throttle: 0, rudder: t < 0.5 ? 0 : 0.5, aileron: alerón, elevator: Math.min(1, t / 8) };
      } else if (!recuperar || desde < 1.5) {
        c = { throttle: 0, rudder: 0.5, aileron: alerón, elevator: Math.min(1, t / 8) };
      } else {
        if (!volando && !semialas.cuenta && s.alpha < semialas.anguloDePerdida - 3 * GRADO) volando = true;
        const pie = volando ? -0.6 * b - 0.5 * s.rollRate - s.yawRate : -0.8 * s.rollRate;
        c = {
          aileron: 0,
          elevator: volando ? 0 : -0.6,
          throttle: volando ? 0.8 : 0,
          rudder: Math.max(-0.4, Math.min(0.4, pie)),
        };
      }
      m.step(DT, { ...neutralControls(), ...c });
      lectura(m, ac, l);
      const f = m.fuerzas().semialas;
      if (r.primera === null && f.izquierda.enPerdida !== f.derecha.enPerdida) {
        r.primera = f.izquierda.enPerdida ? "izquierda" : "derecha";
        r.enLaPrimera = { ...l };
        tPrimera = t;
      }
      // Antes de la primera: la de barlovento nunca va por detrás en el color.
      if (tPrimera < 0 && ORDEN[l.derecha] > ORDEN[l.izquierda]) r.derechaPorDelante++;
      // El segundo y medio de después, con los mandos quietos: hacia dónde va la flecha curva.
      if (tPrimera >= 0 && t - tPrimera <= 1.5) {
        if (l.alabeo <= -2) r.arcoHaciaLaIzquierda++;
        if (l.alabeo >= 2) r.arcoHaciaLaDerecha++;
      }
      if (t > total - 3) {
        r.finales++;
        if (semialasALaVista(l)) r.pintadasAlFinal++;
      }
    }
    return r;
  }

  it("con resbale, la que entra antes se marca: va por delante, se raya la primera y la flecha baja hacia ella", () => {
    for (const ac of AVIONES) {
      const r = resbalando(ac, false);
      expect(r.primera, ac.id).toBe("izquierda");
      expect(r.enLaPrimera?.izquierda, ac.id).toBe("perdida");
      expect(r.enLaPrimera?.derecha, ac.id).not.toBe("perdida");
      expect(r.derechaPorDelante, ac.id).toBe(0);
      expect(r.arcoHaciaLaIzquierda, ac.id).toBeGreaterThan(0);
      expect(r.arcoHaciaLaDerecha, ac.id).toBe(0);
    }
  });

  it("recuperada, se apaga: lejos de la pérdida no queda nada pintado", () => {
    for (const ac of AVIONES) {
      const r = resbalando(ac, true);
      expect(r.primera, ac.id).toBe("izquierda");
      expect(r.finales, ac.id).toBeGreaterThan(0);
      expect(r.pintadasAlFinal, ac.id).toBe(0);
    }
  });

  it("volando recto y nivelado, nada: el dibujo de siempre", () => {
    for (const ac of AVIONES) {
      const m = colocado(ac);
      m.reset({ position: new Vector3(0, 1500, 0), heading: 0, airspeed: perdidaCon(ac, 0) * 1.6, equilibrado: true });
      const l = lecturaEnReposo();
      const c = { ...neutralControls(), tren: ac.trenRetractil ? 0 : 1, engineOn: true };
      c.trim = m.timonDeEquilibrio(0);
      c.throttle = Math.min(1, m.gasPara(perdidaCon(ac, 0) * 1.6, c));
      for (let i = 0; i < 3 / DT; i++) {
        m.step(DT, c);
        lectura(m, ac, l);
        expect(semialasALaVista(l), ac.id).toBe(false);
      }
    }
  });
});

const PLANTA = plantaDeLaFicha({ wingSpan: 11, chord: 1.5, alturaDelAla: 1.2 });

function con(l: Partial<LecturaDeLasSemialas>): LecturaDeLasSemialas {
  return { ...lecturaEnReposo(), ...l };
}

describe("el dibujo de las semialas", () => {
  const desde = new Vector3(100, 2000, -300);
  const orientacion = new Quaternion();

  it("lejos de la pérdida está escondido, y cada estado se pinta con lo suyo", () => {
    const s = new SemialasDeLasGafas();
    s.medir({}, PLANTA, 11);
    s.poner(desde, orientacion, con({}), false, 0);
    expect(s.vista.grupo).toBe(false);

    s.poner(desde, orientacion, con({ izquierda: "perdida", derecha: "limite", alabeo: -40 }), false, 0);
    expect(s.vista.grupo).toBe(true);
    expect(s.vista.izquierda).toEqual({ marca: true, franjas: true, color: COLOR_DE_LA_SEMIALA.perdida });
    expect(s.vista.derecha).toEqual({ marca: true, franjas: false, color: COLOR_DE_LA_SEMIALA.limite });
    expect(s.vista.arco).toBe(true);
    expect(s.vista.haciaLaDerecha).toBe(false);

    s.poner(desde, orientacion, con({ izquierda: "normal", derecha: "precaucion" }), false, 0);
    expect(s.vista.izquierda.marca).toBe(false);
    expect(s.vista.derecha).toEqual({ marca: true, franjas: false, color: COLOR_DE_LA_SEMIALA.precaucion });
    // Sin par, sin flecha curva.
    expect(s.vista.arco).toBe(false);

    s.poner(desde, orientacion, con({ izquierda: "limite", derecha: "perdida", alabeo: 25 }), false, 0);
    expect(s.vista.haciaLaDerecha).toBe(true);
    s.dispose();
  });

  it("un rayo sin cámara cruza el dibujo sin romperse: lo que se pinta para leer no se toca", () => {
    // El de los bancos que buscan el suelo debajo del avión va contra la
    // escena entera y sin cámara, y un `Sprite` la necesita para medirse:
    // con la cifra de cada semiala dentro, el vuelo entero se caía al empezar.
    const s = new SemialasDeLasGafas();
    s.medir({}, PLANTA, 11);
    s.poner(desde, orientacion, con({ izquierda: "perdida", derecha: "limite", alabeo: -40 }), true, 0);
    const escena = new Group();
    escena.add(s.grupo);
    escena.updateMatrixWorld(true);
    const rayo = new Raycaster(new Vector3(desde.x, desde.y + 30, desde.z), new Vector3(0, -1, 0));
    expect(() => rayo.intersectObject(escena, true)).not.toThrow();
    s.dispose();
  });

  it("no rehace ninguna malla de una imagen a otra, aunque cambie lo que se ve", () => {
    const s = new SemialasDeLasGafas();
    const de = {};
    s.medir(de, PLANTA, 11);
    const antes = s.geometrias();
    const versiones = antes.map((g) => (g.getAttribute("position") as BufferAttribute).version);
    for (let i = 0; i < 200; i++) {
      const estado: EstadoDeLaSemiala = i % 50 < 25 ? "limite" : "perdida";
      s.poner(desde, orientacion, con({ izquierda: estado, derecha: "precaucion", alabeo: -i / 2 }), true, i / 60);
      // Lo que pide quien la pone en cada imagen: medir, que con el mismo avión no hace nada.
      s.medir(de, PLANTA, 11);
    }
    const despues = s.geometrias();
    expect(despues.length).toBe(antes.length);
    despues.forEach((g, i) => {
      expect(g, `malla ${i}`).toBe(antes[i]);
      expect((g.getAttribute("position") as BufferAttribute).version, `malla ${i}`).toBe(versiones[i]);
    });
    s.dispose();
  });

  it("se pinta de una pasada: ningún material transparente de dos caras sin forzarlo", () => {
    /*
     * three pinta lo transparente de dos caras en dos pasadas y le pone
     * `needsUpdate` al material en cada una: dos cambios de versión por imagen,
     * que el banco de rendimiento cuenta como un material que se recompila.
     */
    const s = new SemialasDeLasGafas();
    s.medir({}, PLANTA, 11);
    let materiales = 0;
    s.grupo.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      for (const m of [o.material].flat() as MeshBasicMaterial[]) {
        materiales++;
        if (m.transparent && m.side === DoubleSide) expect(m.forceSinglePass, o.parent?.name).toBe(true);
      }
    });
    expect(materiales).toBeGreaterThan(0);
    s.dispose();
  });
});

describe("la planta de cada semiala", () => {
  /** Un ala de cuatro puntos con flecha: la punta, cuatro metros más atrás. */
  function modeloConFlecha(): Group {
    const grupo = new Group();
    const g = new BufferGeometry();
    g.setAttribute(
      "position",
      new BufferAttribute(new Float32Array([-15, 0, 4, -15, 0, 6, -2, 0, -1, -2, 0, 3, 2, 0, -1, 2, 0, 3, 15, 0, 4, 15, 0, 6]), 3),
    );
    const ala = new Mesh(g, new MeshBasicMaterial());
    ala.name = "ala";
    // Y el fuselaje, de dos metros de medio ancho: de ahí sale la raíz.
    const cuerpo = new BufferGeometry();
    cuerpo.setAttribute("position", new BufferAttribute(new Float32Array([-2, 0, -6, 2, 0, -6, 0, 1, 10]), 3));
    const fuselaje = new Mesh(cuerpo, new MeshBasicMaterial());
    fuselaje.name = "fuselaje";
    grupo.add(ala, fuselaje);
    grupo.position.set(5000, 800, -2000);
    grupo.quaternion.setFromAxisAngle(new Vector3(0, 1, 0), 1.1);
    return grupo;
  }

  it("se mide en el modelo, en los ejes del avión aunque esté girado: con flecha, la marca sigue al ala", () => {
    const p = plantaDelModelo(modeloConFlecha());
    expect(p).not.toBeNull();
    expect(p!.raiz).toBeCloseTo(2, 5);
    expect(p!.punta).toBeCloseTo(15, 5);
    expect(p!.ataqueRaiz).toBeCloseTo(-1, 5);
    expect(p!.salidaRaiz).toBeCloseTo(3, 5);
    expect(p!.ataquePunta).toBeCloseTo(4, 5);
    expect(p!.salidaPunta).toBeCloseTo(6, 5);
  });

  it("sin ala en el modelo, la de la ficha", () => {
    expect(plantaDelModelo(new Group())).toBeNull();
    const p = plantaDeLaFicha({ wingSpan: 11, chord: 1.5, alturaDelAla: 1.2 });
    expect(p.punta).toBe(5.5);
    expect(p.salidaRaiz - p.ataqueRaiz).toBe(1.5);
  });
});
