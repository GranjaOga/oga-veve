/**
 * **La ladera del sol y la de la sombra** (#87): que la raya sale de los datos
 * y solo donde pasa la prueba de control, que el lado de la sombra sale de la
 * latitud, que solo se señala con las dos laderas a la vista y más cerca que
 * la raya del alisio, y que la tarjeta y las frases están.
 */
import { describe, expect, it } from "vitest";
import { relieveDe } from "./relieve-en-disco";
import { ALCANCE_DE_LA_RAYA, LaRayaDelAlisio, seVenLasDosCaras, type TramoDeLaRaya } from "./lado-verde-y-seco";
import { ALCANCE_DE_LA_UMBRIA, REGIONES_MEDIDAS, ZONAS_MEDIDAS, umbriaDesde } from "./umbria-y-solana";
import { CUATRO_VIENTOS, GRAN_CANARIA, PETTIROSSI, TENERIFE_NORTE } from "./scenarios";
import { DIBUJOS } from "../ui/senal";
import { ES_PY } from "../i18n/es-PY";
import { EN } from "../i18n/en";

/** Lo que tiene que ser más verde la umbría: lo mismo que en `scripts/umbria-y-solana.mjs`. */
const CONTRASTE = 0.035;

describe("la raya sale de los datos, y solo donde pasa la prueba", () => {
  it("se midieron las islas, Madrid y Paraguay, y solo Madrid pasa la prueba de control", () => {
    expect(Object.keys(REGIONES_MEDIDAS).sort()).toEqual(["canarias", "madrid", "paraguay"]);
    expect(REGIONES_MEDIDAS.madrid!.pasa).toBe(true);
    expect(REGIONES_MEDIDAS.canarias!.pasa).toBe(false);
    expect(REGIONES_MEDIDAS.paraguay!.pasa).toBe(false);
  });

  it("una región que no pasa no pone ni un tramo; la que pasa, solo los de contraste claro", () => {
    for (const z of ZONAS_MEDIDAS) {
      if (!REGIONES_MEDIDAS[z.region]!.pasa) expect(z.tramos, z.zona).toEqual([]);
      for (const t of z.tramos) expect(t.indice[0]! - t.indice[1]!, z.zona).toBeGreaterThanOrEqual(CONTRASTE);
    }
    expect(ZONAS_MEDIDAS.find((z) => z.zona === "madrid")!.tramos.length).toBeGreaterThan(10);
  });

  it("el lado del sol sale de la latitud: al sur en las islas y en Madrid, al norte en Paraguay", () => {
    for (const z of ZONAS_MEDIDAS) {
      const paraguay = z.region === "paraguay";
      expect(z.solanaMiraAl, z.zona).toBe(paraguay ? "norte" : "sur");
      // Y en cada tramo, la umbría cae del lado del polo y la solana del ecuador.
      for (const t of z.tramos) {
        expect(Math.sign(t.umbria[0]! - t.cresta[0]!), z.zona).toBe(paraguay ? -1 : 1);
        expect(Math.sign(t.solana[0]! - t.cresta[0]!), z.zona).toBe(paraguay ? 1 : -1);
      }
    }
  });

  it("desde Cuatro Vientos, la cresta es lo alto entre las dos laderas y las dos bajan de ella", () => {
    const origen = CUATRO_VIENTOS.aerodrome!.origin;
    const suelo = relieveDe(["cuatro-vientos"], origen);
    const tramos = umbriaDesde(origen);
    expect(tramos.length).toBeGreaterThan(10);
    for (const t of tramos) {
      let max = -Infinity;
      for (const [a, b] of [
        [t.verde, t.cresta],
        [t.cresta, t.seco],
      ] as const)
        for (let i = 0; i <= 40; i++)
          max = Math.max(max, suelo(a.x + ((b.x - a.x) * i) / 40, a.z + ((b.z - a.z) * i) / 40) ?? 0);
      // El mapa lejano de Cuatro Vientos va a unos doscientos veinte metros por muestra.
      expect(max - t.cresta.ele).toBeLessThan(60);
      expect(t.cresta.ele).toBeGreaterThan(t.verde.ele);
      expect(t.cresta.ele).toBeGreaterThan(t.seco.ele);
      // En el marco del juego la Z apunta al sur: la umbría, al norte de la cresta.
      expect(t.verde.z).toBeLessThan(t.cresta.z);
    }
  });

  it("desde las islas y desde Asunción no hay raya que señalar", () => {
    for (const e of [TENERIFE_NORTE, GRAN_CANARIA, PETTIROSSI]) expect(umbriaDesde(e.aerodrome!.origin), e.id).toEqual([]);
  });
});

/*
 * Una loma de mentira a lo largo del eje X: 900 m en la cresta, en z = 0, y
 * bajando hasta 600 a kilómetro y medio a cada lado. La umbría al norte (z
 * negativa), como en Madrid.
 */
const loma = (_x: number, z: number): number => 600 + Math.max(0, 300 * (1 - Math.abs(z) / 1500));
const TRAMO: TramoDeLaRaya = {
  isla: "prueba",
  cresta: { x: 0, z: 0, ele: 900 },
  verde: { x: 0, z: -750, ele: 750 },
  seco: { x: 0, z: 750, ele: 750 },
};

describe("solo se señala con las dos laderas a la vista, y de cerca", () => {
  it("de frente y por encima, a ocho kilómetros, se ven las dos", () => {
    const ojo = { x: 0, y: 2400, z: -8000, rumbo: 180 };
    const vista = seVenLasDosCaras([TRAMO], ojo, loma, null, undefined, ALCANCE_DE_LA_UMBRIA);
    expect(vista?.tramo).toBe(TRAMO);
  });

  it("a quince kilómetros ya no: es una loma, no una isla; la raya del alisio sí llegaría", () => {
    const ojo = { x: 0, y: 3000, z: -15_000, rumbo: 180 };
    expect(ALCANCE_DE_LA_UMBRIA).toBeLessThan(15_000);
    expect(ALCANCE_DE_LA_RAYA).toBeGreaterThan(15_000);
    expect(seVenLasDosCaras([TRAMO], ojo, loma, null, undefined, ALCANCE_DE_LA_UMBRIA)).toBeNull();
    expect(seVenLasDosCaras([TRAMO], ojo, loma, null)).not.toBeNull();
  });

  it("por debajo de la cresta, la ladera de detrás no se ve, y no se dice", () => {
    expect(seVenLasDosCaras([TRAMO], { x: 0, y: 1000, z: -6000, rumbo: 180 }, loma, null, undefined, ALCANCE_DE_LA_UMBRIA)).toBeNull();
  });

  it("de frente, la tarjeta pone la sombra a la izquierda; a lo largo de la cresta, del lado en que se ve", () => {
    const deFrente = seVenLasDosCaras([TRAMO], { x: 0, y: 2400, z: 8000, rumbo: 0 }, loma, null, undefined, ALCANCE_DE_LA_UMBRIA);
    expect(deFrente?.verdeA).toBe("izquierda");
    // Volando hacia el oeste a lo largo de la cresta, el norte —la sombra— queda a la derecha.
    const aLoLargo = seVenLasDosCaras([TRAMO], { x: 3000, y: 2400, z: 0, rumbo: 270 }, loma, null, undefined, ALCANCE_DE_LA_UMBRIA);
    expect(aLoLargo?.verdeA).toBe("derecha");
  });

  it("con la verdadera de Madrid: a seis kilómetros por el lado de la sombra, por encima y con el morro hacia ella", () => {
    const origen = CUATRO_VIENTOS.aerodrome!.origin;
    const suelo = relieveDe(["cuatro-vientos"], origen);
    const tramos = umbriaDesde(origen);
    let vistas = 0;
    for (const t of tramos) {
      // Del punto de sombra hacia fuera, a seis kilómetros de la cresta.
      const dx = t.verde.x - t.cresta.x;
      const dz = t.verde.z - t.cresta.z;
      const k = 6000 / Math.hypot(dx, dz);
      const ojo = { x: t.cresta.x + dx * k, y: t.cresta.ele + 1200, z: t.cresta.z + dz * k, rumbo: 180 };
      const vista = seVenLasDosCaras([t], ojo, suelo, null, undefined, ALCANCE_DE_LA_UMBRIA);
      if (vista) vistas++;
    }
    // Casi todas: alguna queda tapada por la sierra de detrás, y eso es lo que debe pasar.
    expect(vistas).toBeGreaterThan(tramos.length / 2);
  });
});

describe("se señala una vez por vuelo, aparte de la raya del alisio", () => {
  it("cada raya con su reloj: decir una no gasta la otra", () => {
    const alisio = new LaRayaDelAlisio();
    const umbria = new LaRayaDelAlisio();
    alisio.ponerTramos([TRAMO]);
    umbria.ponerTramos([TRAMO]);
    const vista = () => seVenLasDosCaras([TRAMO], { x: 0, y: 2400, z: -8000, rumbo: 180 }, loma, null, undefined, ALCANCE_DE_LA_UMBRIA);
    let dichas = 0;
    for (let i = 0; i < 100; i++) if (umbria.paso(0.5, true, vista)) dichas++;
    expect(dichas).toBe(1);
    expect(alisio.yaDicha).toBe(false);
  });
});

describe("se entiende sin leer", () => {
  it("la tarjeta lleva el sol, la ladera seca y la de la sombra, de cada lado", () => {
    for (const lado of ["izquierda", "derecha"]) {
      const dibujo = (DIBUJOS as Record<string, string>)[`umbria-${lado}`];
      expect(dibujo, lado).toContain("senal__monte-verde");
      expect(dibujo, lado).toContain("senal__monte-seco");
      expect(dibujo, lado).toContain("<circle");
    }
    // Y no es la del alisio: allí la nube, aquí el sol.
    expect((DIBUJOS as Record<string, string>)["umbria-izquierda"]).not.toBe(
      (DIBUJOS as Record<string, string>)["lado-verde-izquierda"],
    );
  });

  it("las frases y los rótulos, en castellano paraguayo y en inglés, sin «umbría» ni «solana»", () => {
    const tablas = [ES_PY as Record<string, string>, EN as Record<string, string>];
    for (const clave of ["vuelo.umbria.porque", "vuelo.umbria.otraVez", "palabra.umbria", "hud.umbria"])
      for (const tabla of tablas) expect(tabla[clave], clave).toBeTruthy();
    for (const clave of ["vuelo.umbria.porque", "vuelo.umbria.otraVez"])
      expect((ES_PY as Record<string, string>)[clave]).not.toMatch(/umbr[ií]a|solana/i);
  });
});
