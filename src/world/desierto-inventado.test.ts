/**
 * **El desierto inventado** (#14): que está en el juego como los demás, que su
 * pista lleva el número de su rumbo, que las dunas tienen su forma y miran al
 * viento del parte, que está lo que hace leerse un desierto —erg, reg, meseta
 * con escarpe, uadi y hoya— y que la semilla da siempre el mismo.
 */

import { describe, expect, it } from "vitest";
import {
  DEL_HANGAR,
  DESIERTO_YVYKUITY,
  ISLA_YVYTY,
  oaciDe,
  SCENARIOS,
  scenarioById,
} from "./scenarios";
import { buildHeightfield, Terrain } from "./terrain";
import { designador } from "../ui/hangar";
import { DE_CADA_CAMPO } from "../ui/sellos";
import { PAISAJES } from "../ui/paisajes";
import { floraDe } from "./vegetation";
import { regionDe } from "./aves";
import { delante } from "./rumbo";
import { piezasDelDesierto, prepararDesierto } from "./desierto-inventado";
import { vientoDeCasa } from "./meteo";
import { calorDelSuelo } from "../flight/turbulencia";
import { nivelDeCondensacion } from "../flight/termicas";
import { t } from "../i18n";

const D = DESIERTO_YVYKUITY;
const DESIERTO = D.desierto!;
const P = prepararDesierto(DESIERTO, D.seed);
const cota = (x: number, z: number): number => piezasDelDesierto(P, x, z).altura;

describe("el desierto inventado entra por la misma puerta", () => {
  it("está en la lista y en el hangar, en el grupo de los inventados", () => {
    expect(SCENARIOS).toContain(D);
    expect(DEL_HANGAR).toContain(D);
    expect(scenarioById("desierto-yvykuity")).toBe(D);
    expect(D.pais).toBe("inventado");
  });

  it("sin indicativo OACI ni aeródromo: no se inventa el de nadie", () => {
    expect(D.aerodrome).toBeUndefined();
    expect(oaciDe(D)).toBeNull();
  });

  it("con su nombre, su sello y su flora: la acacia de los cauces, y sin aves de otro sitio", () => {
    expect(t(D.nameKey as never)).toBe("Desierto Yvyku'ity");
    expect(DE_CADA_CAMPO[D.id]).toEqual({ tinta: "inventado", paisaje: "erg" });
    expect(PAISAJES.erg).toContain("estampa__tinte");
    expect(floraDe(D).map((s) => s.name)).toEqual(["acacia-de-camello"]);
    expect(regionDe(D)).toBeNull();
  });
});

describe("la pista lleva el número de su rumbo", () => {
  it("200° verdaderos y trece de declinación oeste: 213° magnéticos, la 21/03", () => {
    expect(D.runway.heading).toBe(200);
    expect(D.magneticVariation).toBe(13);
    expect(designador(D)).toBe("21/03");
  });

  it("y se opera de cara al viento del parte, que es el mismo que formó las dunas", () => {
    const viento = D.vientoDominante?.vientoDe ?? 0;
    expect(viento).toBe(DESIERTO.vientoDeLasDunas);
    const diferencia = Math.abs(((viento - D.runway.heading + 540) % 360) - 180);
    expect(diferencia).toBeLessThan(20);
  });
});

describe("las dunas tienen su forma y miran a su viento", () => {
  /*
   * Se recorre el erg a lo largo del viento, en tramos de la malla, y se mira
   * cada cuesta: las suaves suben hacia donde va el viento —la cara de
   * barlovento— y las empinadas bajan —la de caída—. Si las dunas estuvieran
   * al revés, o fueran lomas simétricas, las dos cuentas saldrían parejas.
   */
  const [vx, vz] = delante(DESIERTO.vientoDeLasDunas + 180);
  const paso = D.size / D.segments;
  let caidas = 0;
  let subidasEmpinadas = 0;
  let subidaMasEmpinada = 0;
  let caidaMasEmpinada = 0;
  for (let i = 0; i < 40; i++) {
    const x0 = -4000 + (i % 8) * 600;
    const z0 = -4500 + Math.floor(i / 8) * 700;
    let antes = cota(x0, z0);
    for (let s = paso; s < 1500; s += paso) {
      const x = x0 + vx * s;
      const z = z0 + vz * s;
      if (piezasDelDesierto(P, x, z).erg < 0.9) {
        antes = cota(x, z);
        continue;
      }
      const h = cota(x, z);
      const grados = (Math.atan((h - antes) / paso) * 180) / Math.PI;
      if (grados < -15) caidas++;
      if (grados > 15) subidasEmpinadas++;
      subidaMasEmpinada = Math.max(subidaMasEmpinada, grados);
      caidaMasEmpinada = Math.max(caidaMasEmpinada, -grados);
      antes = h;
    }
  }

  it("la cara de caída, a sotavento y empinada; la de barlovento, tendida", () => {
    expect(caidas).toBeGreaterThan(40);
    expect(subidasEmpinadas).toBeLessThan(caidas / 10);
    // Bagnold: la de barlovento, de cinco a doce grados; la de caída, cerca del
    // ángulo de reposo, que la malla de treinta y seis metros no alcanza.
    expect(subidaMasEmpinada).toBeLessThan(16);
    expect(caidaMasEmpinada).toBeGreaterThan(20);
  });

  it("y altas como las de una costa, no como montañas: de veinte a setenta metros sobre el reg", () => {
    let mas = 0;
    for (let x = -4500; x < 1000; x += 50)
      for (let z = -5500; z < -1500; z += 50) {
        const q = piezasDelDesierto(P, x, z);
        if (q.erg > 0.95) mas = Math.max(mas, q.altura - 60);
      }
    expect(mas).toBeGreaterThan(20);
    expect(mas).toBeLessThan(90);
  });
});

describe("es un desierto, y el mismo en cada partida", () => {
  const alturas = buildHeightfield(D);
  const n = D.segments + 1;
  const nivel = D.waterLevel;

  it("la semilla da el mismo desierto, nudo a nudo", () => {
    expect(buildHeightfield(D)).toEqual(alturas);
    // Y el de hoy, no otro: si cambia el generador, cambia el desierto que
    // todos conocen, y eso tiene que ser a propósito. El mar al norte, el erg,
    // el reg y el mar al sur, por el meridiano del centro.
    const huella = [0, 0.25, 0.5, 0.75].map((f) =>
      Math.round(alturas[Math.floor(f * n) * n + Math.floor(n / 2)]!),
    );
    expect(huella).toEqual(HUELLA);
  });

  it("con el mar alrededor, como los demás inventados, y la mayor parte en seco", () => {
    for (let i = 0; i < n; i++) {
      expect(alturas[i]!).toBeLessThan(nivel);
      expect(alturas[(n - 1) * n + i]!).toBeLessThan(nivel);
    }
    let seco = 0;
    for (const h of alturas) if (h > nivel) seco++;
    expect(seco / alturas.length).toBeGreaterThan(0.45);
  });

  it("la meseta, ciento y pico metros sobre el reg, con su escarpe", () => {
    const [mx, mz] = DESIERTO.meseta.centro;
    let tapa = 0;
    for (let x = mx - 800; x <= mx + 800; x += 100)
      for (let z = mz - 800; z <= mz + 800; z += 100) tapa = Math.max(tapa, cota(x, z));
    expect(tapa - cota(1500, 3000)).toBeGreaterThan(110);
    // La pared: en algún sitio del borde, más de cuarenta grados en un tramo de malla.
    const paso = D.size / D.segments;
    let pared = 0;
    for (let a = 0; a < 360; a += 3) {
      const ux = Math.cos((a * Math.PI) / 180);
      const uz = Math.sin((a * Math.PI) / 180);
      for (let r = 600; r < 2600; r += paso) {
        const h1 = cota(mx + ux * r, mz + uz * r);
        const h2 = cota(mx + ux * (r + paso), mz + uz * (r + paso));
        pared = Math.max(pared, (Math.atan((h1 - h2) / paso) * 180) / Math.PI);
      }
    }
    expect(pared).toBeGreaterThan(40);
  });

  it("el uadi va por debajo de sus orillas y siempre cuesta abajo, y acaba en una hoya plana cerrada por dunas", () => {
    const u = DESIERTO.uadi;
    let antes = Infinity;
    for (let i = 2; i + 1 < u.length; i++) {
      const [ax, az] = u[i]!;
      const [bx, bz] = u[i + 1]!;
      const largo = Math.hypot(bx - ax, bz - az);
      const [tx, tz] = [-(bz - az) / largo, (bx - ax) / largo];
      for (const k of [0.25, 0.5, 0.75]) {
        const [x, z] = [ax + (bx - ax) * k, az + (bz - az) * k];
        // El cauce culebrea: se busca de través, a doscientos por cada lado,
        // por donde más cauce hay.
        let lecho = Infinity;
        let cauce = 0;
        for (let d = -200; d <= 200; d += 5) {
          const q = piezasDelDesierto(P, x + tx * d, z + tz * d);
          if (q.uadi > cauce) [cauce, lecho] = [q.uadi, q.altura];
        }
        expect(cauce).toBeGreaterThan(0.99);
        // Más bajo que el reg de las dos orillas, a cuatrocientos metros…
        expect(lecho).toBeLessThan(cota(x + tx * 400, z + tz * 400));
        expect(lecho).toBeLessThan(cota(x - tx * 400, z - tz * 400));
        // …y nunca más alto que aguas arriba: el agua no sube.
        expect(lecho).toBeLessThanOrEqual(antes + 0.01);
        antes = lecho;
      }
    }
    const { x, z, radio } = DESIERTO.vlei;
    const fondo = [0, 1, 2, 3].map((k) =>
      cota(x + Math.cos(k * 1.57) * radio * 0.4, z + Math.sin(k * 1.57) * radio * 0.4),
    );
    expect(Math.max(...fondo) - Math.min(...fondo)).toBeLessThan(1);
    // Al norte, dunas: son las que le cierran el paso al agua.
    expect(piezasDelDesierto(P, x, z - radio - 700).erg).toBeGreaterThan(0.8);
  });
});

describe("la pista, en el reg y con la final despejada", () => {
  const terreno = new Terrain(D);
  const { x, z, heading, length } = D.runway;

  it("en el llano de grava, lejos de la arena", () => {
    expect(terreno.runwayElevation).toBeGreaterThan(40);
    expect(terreno.runwayElevation).toBeLessThan(100);
    for (const s of [-1, 0, 1]) {
      const [dx, dz] = delante(heading);
      expect(piezasDelDesierto(P, x + dx * s * (length / 2), z + dz * s * (length / 2)).erg).toBe(0);
    }
  });

  it("la final de la 21, de tres kilómetros al umbral, por encima de las dunas y con sitio", () => {
    // La 21 se aterriza hacia el 200: se llega desde el 020, por encima de la
    // punta de las dunas y de la hoya.
    const [ax, az] = delante(heading + 180);
    const ux = x + ax * (length / 2);
    const uz = z + az * (length / 2);
    for (let d = 300; d <= 3000; d += 50) {
      const senda = terreno.runwayElevation + 15 + d * Math.tan((3 * Math.PI) / 180);
      expect(terreno.sampleHeight(ux + ax * d, uz + az * d)).toBeLessThan(senda - 25);
    }
  });

  it("la costa acaba en espuma también aquí: es la del Namib", () => {
    expect(terreno.group.getObjectByName("rompiente")).toBeDefined();
  });
});

describe("el calor del desierto, en las térmicas que ya había", () => {
  it("a mediodía el suelo calienta con todo, más que en la isla, y sin cúmulo que lo diga", () => {
    const aqui = vientoDeCasa(D.vientoDominante);
    const isla = vientoDeCasa(ISLA_YVYTY.vientoDominante);
    const enElDesierto = calorDelSuelo(13.5, aqui.temp, 0, false);
    expect(enElDesierto).toBeCloseTo(1, 5);
    expect(enElDesierto).toBeGreaterThan(calorDelSuelo(13.5, isla.temp, 0, false));
    // Con el rocío a tres, el nivel de condensación queda a cuatro kilómetros:
    // las térmicas no llegan, y son azules.
    expect(nivelDeCondensacion(aqui.temp, aqui.rocio, null)).toBeGreaterThan(3500);
  });
});

/** Ver «la semilla da el mismo desierto». */
const HUELLA = [0, 96, 97, 61];
