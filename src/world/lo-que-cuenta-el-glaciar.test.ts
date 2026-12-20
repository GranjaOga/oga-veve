/**
 * **Lo que cuenta la instructora del glaciar** (#14): que los puntos salen de
 * las piezas del glaciar, que el glaciar se cuenta delante y las morrenas
 * desde arriba y después, que se puede contar donde está el glaciar —a cinco
 * kilómetros de su campo— pero no en el circuito, que cada cosa sale una vez
 * por vuelo y en voz las dos primeras veces, y que la tarjeta y las frases
 * están.
 */
import { describe, expect, it } from "vitest";
import { GLACIAR_ROYRUPA } from "./scenarios";
import { piezasDelGlaciar, prepararGlaciar } from "./glaciar-inventado";
import {
  ALCANCE_DEL_GLACIAR,
  enElTrabajoDelValle,
  LoQueCuentaElGlaciar,
  loQueSeCuentaDelGlaciar,
  puedeContarse,
  seCuentaEnVoz,
  seVeDelGlaciar,
  type LoQueSeCuentaDelGlaciar,
} from "./lo-que-cuenta-el-glaciar";
import { enFaseDeTrabajo, type MomentoDeMirar } from "../flight/lo-que-se-ve";
import { DIBUJOS } from "../ui/senal";
import { ES_PY } from "../i18n/es-PY";
import { EN } from "../i18n/en";

const G = GLACIAR_ROYRUPA;
const GLACIAR = G.glaciar!;
const P = prepararGlaciar(GLACIAR, G.seed);
const COSAS = loQueSeCuentaDelGlaciar(P);
const DEL_GLACIAR = COSAS.find((c) => c.que === "glaciar")!;
const MORRENAS = COSAS.find((c) => c.que === "morrenas")!;
const suelo = (x: number, z: number): number => piezasDelGlaciar(P, x, z).altura;

/** Los ojos en `o`, con el morro hacia lo que se cuenta, o `giro` grados más allá. */
function ojo(o: { x: number; y: number; z: number }, cosa: LoQueSeCuentaDelGlaciar, giro = 0) {
  const rumbo = (Math.atan2(cosa.centro.x - o.x, -(cosa.centro.z - o.z)) * 180) / Math.PI + giro;
  return { ...o, rumbo };
}

/** Un momento de ir volando, con lo que se cambie encima. */
function momento(m: Partial<MomentoDeMirar>): MomentoDeMirar {
  return {
    fase: "en-vuelo",
    x: 0,
    z: 0,
    rumbo: 260,
    altitud: 1100,
    sobreElCampo: 1070,
    alCampo: 5000,
    conPasaje: false,
    alguienHabla: false,
    ...m,
  };
}

describe("lo que se cuenta sale de las piezas del glaciar", () => {
  it("del glaciar, un punto de la neviza de la cuenca y otro del hielo desnudo de abajo", () => {
    const [nieve, hielo] = DEL_GLACIAR.puntos;
    for (const p of [nieve!, hielo!]) expect(piezasDelGlaciar(P, p.x, p.z).hielo).toBe(1);
    expect(nieve!.ele).toBeGreaterThan(GLACIAR.lineaDeEquilibrio + 150);
    expect(hielo!.ele).toBeLessThan(GLACIAR.lineaDeEquilibrio - 300);
  });

  it("de las morrenas, la cresta de cada lateral, una a cada lado y por encima del hielo de en medio", () => {
    const [norte, medio, sur] = MORRENAS.puntos;
    expect(piezasDelGlaciar(P, norte!.x, norte!.z).lado).toBeLessThan(0);
    expect(piezasDelGlaciar(P, sur!.x, sur!.z).lado).toBeGreaterThan(0);
    for (const p of [norte!, sur!]) {
      expect(piezasDelGlaciar(P, p.x, p.z).morrena).toBeGreaterThan(0.8);
      expect(p.ele - medio!.ele).toBeGreaterThan(30);
    }
    expect(piezasDelGlaciar(P, medio!.x, medio!.z).hielo).toBe(1);
  });
});

describe("se cuenta cuando se ve, y como dice la frase", () => {
  it("valle arriba desde la boca del fiordo, por encima, se ve el glaciar delante", () => {
    const desde = { x: 6000, y: 1100, z: -1100 };
    const vista = seVeDelGlaciar(DEL_GLACIAR, ojo(desde, DEL_GLACIAR), suelo, null);
    expect(vista?.cosa.que).toBe("glaciar");
    expect(vista!.distancia).toBeLessThan(ALCANCE_DEL_GLACIAR);
  });

  it("de espaldas, o con el glaciar a un lado, no: la frase dice «mirá adelante»", () => {
    const desde = { x: 6000, y: 1100, z: -1100 };
    expect(seVeDelGlaciar(DEL_GLACIAR, ojo(desde, DEL_GLACIAR, 180), suelo, null)).toBeNull();
    expect(seVeDelGlaciar(DEL_GLACIAR, ojo(desde, DEL_GLACIAR, 90), suelo, null)).toBeNull();
  });

  it("y desde el mar, a diez kilómetros y pico, tampoco: es una raya blanca, no el río de la frase", () => {
    const desde = { x: 6900, y: 1100, z: -6000 };
    expect(seVeDelGlaciar(DEL_GLACIAR, ojo(desde, DEL_GLACIAR), suelo, null)).toBeNull();
  });

  it("las morrenas, desde encima de la lengua y valle abajo; rasantes no, que son una ladera más", () => {
    const desde = { x: 1500, y: 1200, z: 100 };
    expect(seVeDelGlaciar(MORRENAS, ojo(desde, MORRENAS), suelo, null)?.cosa.que).toBe("morrenas");
    const rasante = { x: 3000, y: 450, z: -300 };
    expect(seVeDelGlaciar(MORRENAS, ojo(rasante, MORRENAS), suelo, null)).toBeNull();
  });
});

describe("se puede contar donde está el glaciar, pero no en el circuito", () => {
  it("a mil metros sobre el campo y a cinco kilómetros de él, sí; con la regla de la ventanilla, nunca", () => {
    const viendolo = momento({ sobreElCampo: 1070, alCampo: 5000 });
    expect(puedeContarse(viendolo)).toBe(true);
    // Lo que se arregla: la regla de la ventanilla calla a la avioneta a
    // menos de ocho kilómetros del campo, y el glaciar está a cinco.
    expect(enFaseDeTrabajo(viendolo)).toBe(true);
  });

  it("y la tarjeta puesta se queda mientras la instructora habla, y se va al bajar al circuito", () => {
    // Con la regla de la ventanilla se iba en el fotograma siguiente de salir.
    expect(enElTrabajoDelValle(momento({ alguienHabla: true }))).toBe(false);
    expect(enFaseDeTrabajo(momento({ alguienHabla: true }))).toBe(true);
    expect(enElTrabajoDelValle(momento({ sobreElCampo: 250 }))).toBe(true);
    expect(enElTrabajoDelValle(momento({ fase: "final" }))).toBe(true);
  });

  it("y sin plan de vuelo, que los inventados no tienen aeródromo y la fase llega vacía, cuenta la altura", () => {
    const sinFase = (m: Partial<MomentoDeMirar>) => momento({ ...m, fase: "" as MomentoDeMirar["fase"] });
    expect(puedeContarse(sinFase({ sobreElCampo: 1070 }))).toBe(true);
    expect(puedeContarse(sinFase({ sobreElCampo: 0 }))).toBe(false);
    expect(puedeContarse(sinFase({ sobreElCampo: 250 }))).toBe(false);
  });

  it("en el circuito, en la final, en tierra o con alguien hablando, no", () => {
    expect(puedeContarse(momento({ sobreElCampo: 250 }))).toBe(false);
    expect(puedeContarse(momento({ fase: "final" }))).toBe(false);
    expect(puedeContarse(momento({ fase: "rodando", sobreElCampo: 0 }))).toBe(false);
    expect(puedeContarse(momento({ alguienHabla: true }))).toBe(false);
  });
});

describe("una vez por vuelo cada una, y las morrenas después del glaciar", () => {
  const siempre = (cosa: LoQueSeCuentaDelGlaciar) => ({
    cosa,
    distancia: 1000,
    desdeElMorro: 0,
    lado: "izquierda" as const,
  });
  const soloMorrenas = (cosa: LoQueSeCuentaDelGlaciar) => (cosa.que === "morrenas" ? siempre(cosa) : null);

  it("con las morrenas a la vista y el glaciar sin contar, no se cuentan: no se sabe todavía qué es un glaciar", () => {
    const c = new LoQueCuentaElGlaciar();
    c.poner(COSAS);
    for (let i = 0; i < 5; i++) expect(c.paso(1, true, soloMorrenas)).toBeNull();
    expect(c.yaContado("morrenas")).toBe(false);
  });

  it("el glaciar primero, luego las morrenas, y luego nada más en ese vuelo; en el siguiente, otra vez", () => {
    const c = new LoQueCuentaElGlaciar();
    c.poner(COSAS);
    expect(c.hay).toBe(true);
    expect(c.paso(1, true, siempre)?.cosa.que).toBe("glaciar");
    expect(c.paso(1, true, siempre)?.cosa.que).toBe("morrenas");
    for (let i = 0; i < 5; i++) expect(c.paso(1, true, siempre)).toBeNull();
    c.reiniciar();
    expect(c.paso(1, true, siempre)?.cosa.que).toBe("glaciar");
  });

  it("si no se puede, no se mira: lo que se vio en la final no se guarda para después", () => {
    const c = new LoQueCuentaElGlaciar();
    c.poner(COSAS);
    expect(c.paso(0.6, true, siempre)).toBeNull();
    expect(c.paso(0.6, false, siempre)).toBeNull();
    expect(c.paso(0.6, true, siempre)).toBeNull();
    expect(c.paso(0.6, true, siempre)?.cosa.que).toBe("glaciar");
  });

  it("sin glaciar en el escenario no hay nada que contar", () => {
    const c = new LoQueCuentaElGlaciar();
    c.poner([]);
    expect(c.hay).toBe(false);
    expect(c.paso(5, true, siempre)).toBeNull();
  });

  it("en voz las dos primeras veces del perfil; desde la tercera, la tarjeta sola", () => {
    expect([1, 2, 3, 4].map(seCuentaEnVoz)).toEqual([true, true, false, false]);
  });
});

describe("se entiende sin leer", () => {
  it("la tarjeta del glaciar lleva la nieve arriba y el hielo abajo entre las montañas; la de las morrenas, sus dos lomas y por dónde iba el hielo", () => {
    expect(DIBUJOS.glaciar).toContain("senal__nieve");
    expect(DIBUJOS.glaciar).toContain("senal__hielo");
    expect(DIBUJOS.glaciar!.match(/senal__roca/g)).toHaveLength(3);
    expect(DIBUJOS.morrenas!.match(/senal__morrena/g)).toHaveLength(2);
    expect(DIBUJOS.morrenas).toContain("senal__hielo");
    expect(DIBUJOS.morrenas).toContain("stroke-dasharray");
  });

  it("las frases y los rótulos, en castellano paraguayo con voseo y en inglés", () => {
    expect(ES_PY["vuelo.glaciar.queEs"]).toMatch(/^Mirá adelante/);
    expect(ES_PY["vuelo.glaciar.queEs"]).toContain("nieve de todo el año");
    expect(ES_PY["vuelo.glaciar.morrenas"]).toContain("Hasta ahí llegaba");
    for (const clave of [
      "vuelo.glaciar.queEs",
      "vuelo.glaciar.morrenas",
      "palabra.glaciar",
      "hud.glaciar",
      "palabra.morrenas",
      "hud.morrenas",
    ] as const) {
      expect(ES_PY[clave], clave).toBeTruthy();
      expect(EN[clave], clave).toBeTruthy();
    }
    expect(EN["vuelo.glaciar.queEs"]).toMatch(/^Look ahead/);
  });
});
