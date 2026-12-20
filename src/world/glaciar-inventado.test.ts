/**
 * **El glaciar inventado y su cordillera** (#14): que está en el juego como los
 * demás, bajo su cielo y no el de Asunción; que su pista lleva el número de su
 * rumbo con la declinación de su sitio; que está lo que hace leerse un glaciar
 * de valle —circo, aristas y horns, la lengua con la nieve arriba y el hielo
 * abajo, las morrenas, el lago, el valle en U y el sandur—; y que la semilla
 * da siempre la misma cordillera.
 */

import { describe, expect, it } from "vitest";
import { DEL_HANGAR, GLACIAR_ROYRUPA, oaciDe, SCENARIOS, scenarioById } from "./scenarios";
import { buildHeightfield, Terrain } from "./terrain";
import { designador } from "../ui/hangar";
import { DE_CADA_CAMPO } from "../ui/sellos";
import { PAISAJES } from "../ui/paisajes";
import { floraDe } from "./vegetation";
import { regionDe } from "./aves";
import { delante } from "./rumbo";
import { sitioDelCielo } from "./cielo-de-noche";
import {
  bosqueEn,
  faseDeLaOjiva,
  piezasDelGlaciar,
  pintarGlaciar,
  prepararGlaciar,
  tabla,
} from "./glaciar-inventado";
import { Color } from "three";
import { AIRCRAFT } from "../flight/aircraft";
import { cabeEn, campoDe } from "../flight/cabe";
import { t } from "../i18n";

const G = GLACIAR_ROYRUPA;
const GLACIAR = G.glaciar!;
const P = prepararGlaciar(GLACIAR, G.seed);
const cota = (x: number, z: number): number => piezasDelGlaciar(P, x, z).altura;
/** Un punto del eje del valle a `s` metros de la cabecera, y su través hacia el sur. */
function enElEje(s: number): { x: number; z: number; tx: number; tz: number } {
  const eje = GLACIAR.eje;
  let antes = 0;
  for (let i = 0; i + 1 < eje.length; i++) {
    const [ax, az] = eje[i]!;
    const [bx, bz] = eje[i + 1]!;
    const largo = Math.hypot(bx - ax, bz - az);
    if (s <= antes + largo || i + 2 === eje.length) {
      const k = (s - antes) / largo;
      return {
        x: ax + (bx - ax) * k,
        z: az + (bz - az) * k,
        tx: -(bz - az) / largo,
        tz: (bx - ax) / largo,
      };
    }
    antes += largo;
  }
  throw new Error("fuera del eje");
}

describe("el glaciar inventado entra por la misma puerta", () => {
  it("está en la lista y en el hangar, en el grupo de los inventados", () => {
    expect(SCENARIOS).toContain(G);
    expect(DEL_HANGAR).toContain(G);
    expect(scenarioById("glaciar-royrupa")).toBe(G);
    expect(G.pais).toBe("inventado");
  });

  it("sin indicativo OACI ni aeródromo: no se inventa el de nadie", () => {
    expect(G.aerodrome).toBeUndefined();
    expect(oaciDe(G)).toBeNull();
  });

  it("con su nombre, su sello y su flora: la lenga, y sin aves de otro sitio", () => {
    expect(t(G.nameKey as never)).toBe("Glaciar Ro'yrupa");
    expect(DE_CADA_CAMPO[G.id]).toEqual({ tinta: "inventado", paisaje: "glaciar" });
    expect(PAISAJES.glaciar).toContain("estampa__tinte");
    expect(floraDe(G).map((s) => s.name)).toEqual(["lenga"]);
    expect(regionDe(G)).toBeNull();
  });

  it("bajo el cielo de la cordillera Darwin, y no el de Asunción: a veinticinco grados sur no hay glaciares de valle", () => {
    expect(sitioDelCielo(G)).toEqual({ lat: -54.6, lon: -69.5 });
  });
});

describe("la pista lleva el número de su rumbo, con la declinación de su sitio", () => {
  it("260° verdaderos y doce de declinación este: 248° magnéticos, la 25/07", () => {
    expect(G.runway.heading).toBe(260);
    expect(G.magneticVariation).toBe(-12);
    expect(designador(G)).toBe("25/07");
  });

  it("y se opera de cara al viento de siempre, los oestes que encauza el valle", () => {
    const viento = G.vientoDominante?.vientoDe ?? 0;
    const diferencia = Math.abs(((viento - G.runway.heading + 540) % 360) - 180);
    expect(diferencia).toBeLessThan(20);
  });

  it("caben la avioneta, el biplano, el bimotor de pistón y el Twin Otter, y ninguno más", () => {
    const caben = AIRCRAFT.filter((a) => cabeEn(a, campoDe(G)).cabe).map((a) => a.id);
    expect(caben).toEqual(["jaz-20", "jaz-25", "jaz-40", "jaz-50"]);
  });
});

describe("la cordillera, seria y dentada", () => {
  it("horns de más de dos mil metros, y ninguno de tres mil, como en la cordillera Darwin", () => {
    let alto = 0;
    for (let x = -6500; x <= 6500; x += 50)
      for (let z = -6500; z <= 6500; z += 50) alto = Math.max(alto, cota(x, z));
    expect(alto).toBeGreaterThan(2000);
    expect(alto).toBeLessThan(2500);
  });

  it("el horn tiene caras de pared, no laderas de loma", () => {
    for (const [hx, hz] of GLACIAR.horns) {
      // La cumbre de verdad, que la arista se tuerce con un ruido y no cae
      // justo donde se escribió.
      let cima = { x: hx, z: hz, h: -Infinity };
      for (let x = hx - 700; x <= hx + 700; x += 20)
        for (let z = hz - 700; z <= hz + 700; z += 20) {
          const h = cota(x, z);
          if (h > cima.h) cima = { x, z, h };
        }
      // A trescientos metros, en todas direcciones, ya ha caído más de ciento
      // cincuenta —por las aristas es por donde menos cae—, y de media más de
      // doscientos cincuenta: cuarenta grados.
      let suma = 0;
      for (let a = 0; a < 360; a += 30) {
        const r = (a * Math.PI) / 180;
        const cae = cima.h - cota(cima.x + Math.sin(r) * 300, cima.z - Math.cos(r) * 300);
        expect(cae).toBeGreaterThan(150);
        suma += cae;
      }
      expect(suma / 12).toBeGreaterThan(250);
    }
  });
});

describe("la lengua, como se lee desde el aire", () => {
  const { lengua, lineaDeEquilibrio } = GLACIAR;

  it("hay hielo del circo al frente, y por encima de la línea de equilibrio arriba y por debajo abajo", () => {
    for (let s = 200; s <= lengua.frente - 100; s += 300) {
      const { x, z } = enElEje(s);
      expect(piezasDelGlaciar(P, x, z).hielo).toBe(1);
    }
    const arriba = enElEje(300);
    const abajo = enElEje(lengua.frente - 200);
    expect(cota(arriba.x, arriba.z)).toBeGreaterThan(lineaDeEquilibrio + 150);
    expect(cota(abajo.x, abajo.z)).toBeLessThan(lineaDeEquilibrio - 400);
  });

  it("el hielo baja siempre, y el frente se acaba en el lago, que está a su cota y no a la del mar", () => {
    let antes = Infinity;
    for (let s = 0; s <= lengua.frente; s += 100) {
      const ahora = tabla(lengua.superficie, s);
      expect(ahora).toBeLessThan(antes);
      antes = ahora;
    }
    const lago = enElEje(lengua.frente + 450);
    expect(cota(lago.x, lago.z)).toBeLessThan(GLACIAR.lago - 10);
    expect(GLACIAR.lago).toBeGreaterThan(G.waterLevel + 20);
  });

  it("las morrenas laterales quedan por encima del hielo de hoy: el glaciar ha adelgazado", () => {
    for (const s of [2700, 3000, 3200]) {
      const { x, z, tx, tz } = enElEje(s);
      const hielo = cota(x, z);
      for (const lado of [-1, 1]) {
        let cresta = -Infinity;
        let morrena = 0;
        for (let d = 300; d <= 1400; d += 20) {
          const q = piezasDelGlaciar(P, x + tx * d * lado, z + tz * d * lado);
          if (q.morrena > 0.5) {
            morrena = 1;
            cresta = Math.max(cresta, q.altura);
          }
        }
        expect(morrena).toBe(1);
        expect(cresta - hielo).toBeGreaterThan(30);
      }
    }
  });

  it("la morrena frontal cierra el lago, con un portillo por donde sale el río", () => {
    const { frontal, altoDeLaFrontal } = GLACIAR.morrenas;
    const base = tabla(GLACIAR.fondo, frontal);
    // De través al valle, cada cuarenta metros, lo más alto que hay al cruzar
    // la morrena: eso es su cresta en ese punto. El valle se tuerce con un
    // ruido, así que se cuenta por las piezas —metros de eje y de través— y
    // no por la línea del eje escrita.
    const cresta = new Map<number, number>();
    for (let x = -1500; x <= 2500; x += 20)
      for (let z = -2000; z <= 2000; z += 20) {
        const q = piezasDelGlaciar(P, x, z);
        if (Math.abs(q.eje - (frontal + 150)) > 450 || Math.abs(q.lado) > 600) continue;
        const k = Math.round(q.lado / 40);
        cresta.set(k, Math.max(cresta.get(k) ?? -Infinity, q.altura));
      }
    const crestas = [...cresta.values()];
    // Cierra el lago: casi toda la cresta queda por encima de su lámina.
    expect(Math.max(...crestas)).toBeGreaterThan(base + altoDeLaFrontal * 0.6);
    expect(crestas.filter((h) => h > GLACIAR.lago + 10).length).toBeGreaterThan(crestas.length * 0.7);
    // Y el portillo, a ras del agua o por debajo: por ahí se vacía el lago, y
    // el río no sube para salir. El sandur de después, más bajo todavía.
    expect(Math.min(...crestas)).toBeLessThanOrEqual(GLACIAR.lago);
    expect(tabla(GLACIAR.fondo, frontal + 400)).toBeLessThan(GLACIAR.lago);
  });
});

/** Lo claro que sale pintado un punto, con el sol de media mañana y sin pista cerca. */
function claridadPintada(x: number, z: number): number {
  const q = piezasDelGlaciar(P, x, z);
  const c = new Color();
  pintarGlaciar(P, q, x, z, 0.6, 0.5, 0.7, 0, 0, c);
  return c.r + c.g + c.b;
}

/** Hacia dónde baja el hielo en un punto: por donde crecen los metros de eje de las piezas. */
function flujoEn(x: number, z: number): [number, number] {
  const gx = piezasDelGlaciar(P, x + 5, z).eje - piezasDelGlaciar(P, x - 5, z).eje;
  const gz = piezasDelGlaciar(P, x, z + 5).eje - piezasDelGlaciar(P, x, z - 5).eje;
  const n = Math.hypot(gx, gz);
  return [gx / n, gz / n];
}

/** Cuántas veces se pasa de claro a oscuro y al revés por una línea, con la mediana de la línea como raya. */
function cambiosDeClaro(valores: readonly number[]): number {
  const mediana = [...valores].sort((a, b) => a - b)[Math.floor(valores.length / 2)]!;
  let cambios = 0;
  for (let i = 1; i < valores.length; i++)
    if (valores[i - 1]! < mediana !== valores[i]! < mediana) cambios++;
  return cambios;
}

describe("la cascada de seracs baja rota, y no como el muro de una presa", () => {
  const { cascada } = GLACIAR.lengua;

  it("baja en filas: losas tendidas y caídas de pared, y no una rampa de cuesta lisa", () => {
    // Por el eje, de doce en doce metros, la cuesta de cada veinticuatro: una
    // rampa lisa de la misma caída daba siempre entre veinticinco y cuarenta
    // grados, sin una losa ni una pared.
    let losas = 0;
    let paredes = 0;
    let antes: "losa" | "pared" | null = null;
    for (let s = cascada[0] + 60; s < cascada[1] - 60; s += 12) {
      const a = enElEje(s);
      const b = enElEje(s + 24);
      const cae = cota(a.x, a.z) - cota(b.x, b.z);
      const grados = (Math.atan(cae / 24) * 180) / Math.PI;
      const ahora = grados < 22 ? "losa" : grados > 45 ? "pared" : null;
      if (ahora && ahora !== antes) {
        if (ahora === "losa") losas++;
        else paredes++;
        antes = ahora;
      }
    }
    expect(losas).toBeGreaterThanOrEqual(3);
    expect(paredes).toBeGreaterThanOrEqual(3);
  });

  it("y las grietas van de través: el color cambia mucho más a lo largo del flujo que de lado a lado", () => {
    // Por toda la cascada, cuánto cambia lo claro doce metros aguas abajo y
    // doce metros de lado. Con grietas de través, mucho más lo primero; con
    // las manchas de un ruido redondo, que en la cuesta salían en rayas
    // verticales, lo mismo en las dos direcciones.
    let aLoLargo = 0;
    let deLado = 0;
    for (let s = cascada[0] + 80; s <= cascada[1] - 80; s += 20) {
      const { x: ex, z: ez, tx, tz } = enElEje(s);
      for (let d = -200; d <= 200; d += 40) {
        const x = ex + tx * d;
        const z = ez + tz * d;
        const [fx, fz] = flujoEn(x, z);
        const aqui = claridadPintada(x, z);
        aLoLargo += Math.abs(claridadPintada(x + fx * 12, z + fz * 12) - aqui);
        deLado += Math.abs(claridadPintada(x - fz * 12, z + fx * 12) - aqui);
      }
    }
    // Con las filas desfasadas a lo ancho hasta media fila, los bloques también
    // cambian de lado: medido, 1,7 veces más a lo largo; con el ruido redondo,
    // 0,38.
    expect(aLoLargo / deLado).toBeGreaterThan(1.5);
  });

  it("las ojivas se curvan aguas abajo: el centro, que corre más, va por delante de los bordes", () => {
    const [, fin] = cascada;
    const ancho = tabla(GLACIAR.anchoDelFondo, fin + 400);
    for (const s0 of [fin + 200, fin + 400, fin + 600]) {
      const enElCentro = faseDeLaOjiva(fin, s0, 0, ancho);
      // Dónde cae la misma ojiva a ochenta centésimas del medio ancho.
      let a = s0 - 300;
      let b = s0 + 300;
      for (let i = 0; i < 40; i++) {
        const m = (a + b) / 2;
        if (faseDeLaOjiva(fin, m, 0.8 * ancho, ancho) < enElCentro) a = m;
        else b = m;
      }
      expect(a).toBeLessThan(s0 - 30);
    }
  });
});

describe("la cuenca, con forma y no una sábana", () => {
  it("cada nunatak asoma más de treinta metros de la nieve, y la nieve lo rodea", () => {
    expect(GLACIAR.nunataks.length).toBeGreaterThanOrEqual(1);
    for (const [ns, nl, radio] of GLACIAR.nunataks) {
      // Por las piezas, que el valle se tuerce con un ruido.
      let roca = -Infinity;
      let alrededor = 0;
      let conHielo = 0;
      let suma = 0;
      for (let x = -5000; x <= 0; x += 30)
        for (let z = -1500; z <= 2000; z += 30) {
          const q = piezasDelGlaciar(P, x, z);
          const r = Math.hypot(q.eje - ns, q.lado - nl);
          if (r < radio * 0.3 && q.hielo === 0) roca = Math.max(roca, q.altura);
          if (r > radio * 1.15 && r < radio * 1.5) {
            alrededor++;
            if (q.hielo === 1) {
              conHielo++;
              suma += q.altura;
            }
          }
        }
      expect(roca - suma / conHielo).toBeGreaterThan(30);
      expect(conHielo / alrededor).toBeGreaterThan(0.9);
    }
  });

  it("y donde se estira hacia la cascada se agrieta de través, como la cascada pero más espaciado", () => {
    const [ini] = GLACIAR.lengua.cascada;
    const { x, z } = enElEje(ini - 300);
    const [fx, fz] = flujoEn(x, z);
    const largo: number[] = [];
    for (let d = -200; d <= 200; d += 12) largo.push(claridadPintada(x + fx * d, z + fz * d));
    expect(cambiosDeClaro(largo)).toBeGreaterThanOrEqual(4);
  });
});

describe("el valle en U, el sandur y el fiordo", () => {
  it("de fondo llano y paredes empinadas donde va la pista", () => {
    const { x, z, tx, tz } = enElEje(6500);
    const fondo = [-1200, -600, 0, 600, 1200].map((d) => cota(x + tx * d, z + tz * d));
    expect(Math.max(...fondo) - Math.min(...fondo)).toBeLessThan(12);
    // Y a los lados la pared: más de treinta grados en algún tramo de cien metros.
    let pared = 0;
    for (const lado of [-1, 1])
      for (let d = 1800; d < 3400; d += 100) {
        const h1 = cota(x + tx * d * lado, z + tz * d * lado);
        const h2 = cota(x + tx * (d + 100) * lado, z + tz * (d + 100) * lado);
        pared = Math.max(pared, (Math.atan((h2 - h1) / 100) * 180) / Math.PI);
      }
    expect(pared).toBeGreaterThan(30);
  });

  it("el sandur baja siempre hasta el fiordo, y el fiordo es el valle inundado", () => {
    let antes = Infinity;
    for (let s = GLACIAR.morrenas.frontal + 300; s < 11000; s += 250) {
      const ahora = tabla(GLACIAR.fondo, s);
      expect(ahora).toBeLessThanOrEqual(antes);
      antes = ahora;
    }
    const fiordo = enElEje(10500);
    expect(cota(fiordo.x, fiordo.z)).toBeLessThan(0);
  });

  it("la lenga llega hasta su límite, y no crece en el hielo ni en lo que el hielo acaba de dejar", () => {
    let arriba = 0;
    let enElHielo = 0;
    let enElRecorte = 0;
    let abajo = 0;
    for (let x = -6000; x <= 6000; x += 100)
      for (let z = -6000; z <= 6000; z += 100) {
        const q = piezasDelGlaciar(P, x, z);
        const b = bosqueEn(P, q, x, z);
        if (q.altura > GLACIAR.limiteDelBosque + 120) arriba = Math.max(arriba, b);
        if (q.hielo > 0) enElHielo = Math.max(enElHielo, b);
        if (q.recorte > 0.9) enElRecorte = Math.max(enElRecorte, b);
        if (q.altura > 20 && q.altura < 300 && b > 0.5) abajo++;
      }
    expect(arriba).toBe(0);
    expect(enElHielo).toBe(0);
    expect(enElRecorte).toBeLessThan(0.15);
    expect(abajo).toBeGreaterThan(500);
  });
});

describe("es un glaciar, y el mismo en cada partida", () => {
  const alturas = buildHeightfield(G);
  const n = G.segments + 1;

  it("la semilla da la misma cordillera, nudo a nudo", () => {
    expect(buildHeightfield(G)).toEqual(alturas);
    // Y la de hoy, no otra: si cambia el generador, cambia la cordillera que
    // todos conocen, y eso tiene que ser a propósito. El mar al norte, la
    // ladera norte, el fondo del lago y la arista del sur, por el meridiano
    // del centro.
    const huella = [0, 0.25, 0.5, 0.75].map((f) =>
      Math.round(alturas[Math.floor(f * n) * n + Math.floor(n / 2)]!),
    );
    expect(huella).toEqual(HUELLA);
    // Y la cascada, por el eje cada cincuenta metros: sus filas de seracs
    // salen de la semilla como lo demás.
    const [ini, fin] = GLACIAR.lengua.cascada;
    const cascada: number[] = [];
    for (let s = ini; s <= fin; s += 50) {
      const { x, z } = enElEje(s);
      cascada.push(Math.round(cota(x, z)));
    }
    expect(cascada).toEqual(HUELLA_DE_LA_CASCADA);
  });

  it("con el mar alrededor, como los demás inventados", () => {
    for (let i = 0; i < n; i++) {
      expect(alturas[i]!).toBeLessThan(G.waterLevel);
      expect(alturas[(n - 1) * n + i]!).toBeLessThan(G.waterLevel);
      expect(alturas[i * n]!).toBeLessThan(G.waterLevel);
      expect(alturas[i * n + n - 1]!).toBeLessThan(G.waterLevel);
    }
  });
});

describe("la pista, en el sandur y con la final despejada", () => {
  const terreno = new Terrain(G);
  const { x, z, heading, length } = G.runway;

  it("en el sandur, a treinta metros, fuera del lecho del río", () => {
    expect(terreno.runwayElevation).toBeGreaterThan(G.waterLevel + 20);
    expect(terreno.runwayElevation).toBeLessThan(60);
    const [dx, dz] = delante(heading);
    for (const s of [-1, 0, 1]) {
      const q = piezasDelGlaciar(P, x + dx * s * (length / 2), z + dz * s * (length / 2));
      expect(q.cauce).toBe(0);
      expect(q.hielo).toBe(0);
    }
  });

  it("con el lago dibujado a su cota, entre el frente y la morrena", () => {
    expect(terreno.lagoDelHielo?.cota).toBe(GLACIAR.lago);
    expect(terreno.group.getObjectByName("lago:lagunas")).toBeDefined();
    // Y dentro de su orilla el fondo queda bajo la lámina.
    const { exterior } = terreno.lagoDelHielo!;
    let cx = 0;
    let cz = 0;
    for (let i = 0; i < exterior.length; i += 2) {
      cx += exterior[i]!;
      cz += exterior[i + 1]!;
    }
    cx /= exterior.length / 2;
    cz /= exterior.length / 2;
    expect(terreno.sampleHeight(cx, cz)).toBeLessThan(GLACIAR.lago);
  });

  it("la final de la 25, de tres kilómetros al umbral, por encima del sandur y del fiordo", () => {
    // La 25 se aterriza hacia el 260: se llega desde el 080, del lado del mar.
    const [ax, az] = delante(heading + 180);
    const ux = x + ax * (length / 2);
    const uz = z + az * (length / 2);
    for (let d = 300; d <= 3000; d += 50) {
      const senda = terreno.runwayElevation + 15 + d * Math.tan((3 * Math.PI) / 180);
      expect(terreno.sampleHeight(ux + ax * d, uz + az * d)).toBeLessThan(senda - 25);
    }
  });
});

/** Ver «la semilla da la misma cordillera». */
const HUELLA = [0, 684, 16, 995];
const HUELLA_DE_LA_CASCADA = [695, 655, 639, 620, 579, 567, 524, 517, 485, 475, 435];
