/**
 * **La orilla dibujada, sin escalones**, y sin tocar lo que se pisa. Ver
 * `orilla-alisada.ts` y el ADR 0010, enmienda H332.
 *
 * La orilla de la lámina es la raya en la que la malla cruza la cota del
 * agua, triángulo a triángulo. Aquí se mide esa raya —su largo, que es lo que
 * crece con los escalones— con las cotas del mapa y con las que se dibujan,
 * en una orilla inventada y en los cinco campos de río.
 */
import { describe, expect, it } from "vitest";
import { Mesh, ShaderMaterial } from "three";
import {
  orillaAlisada,
  TOPE_DE_LA_ORILLA,
} from "./orilla-alisada";
import { OPACIDAD_DEL_MAR } from "./agua-de-casa";
import { scenarioById } from "./scenarios";
import { uniformesDeOrillas } from "./sky";
import { Terrain } from "./terrain";

// Sin tipos de Node en el juego: el `fs` de la prueba, como en `bahia-negra.test.ts`.
const fs = (
  globalThis as unknown as {
    process: { getBuiltinModule(nombre: string): unknown };
  }
).process.getBuiltinModule("node:fs") as {
  readFileSync(ruta: string, cod?: string): Uint8Array & string;
};

/**
 * El largo de la raya en la que la malla cruza el agua, en cuadros: en los
 * dos triángulos de cada cuadro, partidos por la diagonal de (1, 0) a (0, 1),
 * como `buildTerrainMesh`.
 */
function largoDeLaOrilla(cota: ArrayLike<number>, n: number, nivel: number): number {
  let largo = 0;
  const tramo = (p: number[][]): void => {
    const cortes: number[][] = [];
    for (let k = 0; k < 3; k++) {
      const a = p[k]!;
      const b = p[(k + 1) % 3]!;
      const sa = a[2]! - nivel;
      const sb = b[2]! - nivel;
      if (sa > 0 === sb > 0) continue;
      const t = sa / (sa - sb);
      cortes.push([a[0]! + (b[0]! - a[0]!) * t, a[1]! + (b[1]! - a[1]!) * t]);
    }
    if (cortes.length === 2)
      largo += Math.hypot(cortes[0]![0]! - cortes[1]![0]!, cortes[0]![1]! - cortes[1]![1]!);
  };
  for (let f = 0; f < n - 1; f++)
    for (let c = 0; c < n - 1; c++) {
      const h = (cc: number, ff: number): number[] => [cc, ff, cota[ff * n + cc]!];
      tramo([h(c, f), h(c, f + 1), h(c + 1, f)]);
      tramo([h(c + 1, f), h(c, f + 1), h(c + 1, f + 1)]);
    }
  return largo;
}

/** El agua que dibuja la malla, en cuadros: muestreada a cuatro por lado. */
function aguaDibujada(cota: ArrayLike<number>, n: number, nivel: number): number {
  let agua = 0;
  const pasos = [0.125, 0.375, 0.625, 0.875];
  for (let f = 0; f < n - 1; f++)
    for (let c = 0; c < n - 1; c++) {
      const a = cota[f * n + c]!;
      const b = cota[f * n + c + 1]!;
      const d = cota[(f + 1) * n + c]!;
      const e = cota[(f + 1) * n + c + 1]!;
      for (const u of pasos)
        for (const v of pasos) {
          const h = u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
          if (h <= nivel) agua++;
        }
    }
  return agua / 16;
}

describe("la orilla alisada", () => {
  it("una orilla recta en diagonal, en metros enteros, deja de salir en escalones", () => {
    /*
     * Un río que cruza el mapa con una pendiente de uno a tres, con la tierra
     * a un metro sobre la lámina y el agua justo a su cota o un metro por
     * debajo, como en el llano de Bahía Negra: la raya que dibuja la malla
     * baja en escalones de un cuadro.
     */
    const n = 64;
    const alturas = new Float32Array(n * n);
    for (let f = 0; f < n; f++)
      for (let c = 0; c < n; c++) {
        const lado = f - (20 + c / 3);
        alturas[f * n + c] = lado < 0 ? 1 : lado < 3 ? 0 : -1;
      }
    const dibujadas = orillaAlisada(alturas, n, 0)!;
    expect(dibujadas).not.toBeNull();
    // La raya de verdad: una recta de 63 cuadros de ancho y 21 de bajada.
    const recta = Math.hypot(n - 1, (n - 1) / 3);
    const antes = largoDeLaOrilla(alturas, n, 0);
    const despues = largoDeLaOrilla(dibujadas, n, 0);
    expect(antes / recta).toBeGreaterThan(1.15);
    expect(despues / recta).toBeLessThan(1.03);
  });

  it("una orilla recta a lo largo de la rejilla se queda donde estaba", () => {
    const n = 32;
    const alturas = new Float32Array(n * n);
    for (let f = 0; f < n; f++)
      for (let c = 0; c < n; c++) alturas[f * n + c] = f < 12 ? 1 : -1;
    const dibujadas = orillaAlisada(alturas, n, 0);
    // Ningún corte se mueve: o no cambia nada, o cambia solo la escala.
    const antes = aguaDibujada(alturas, n, 0);
    const despues = dibujadas ? aguaDibujada(dibujadas, n, 0) : antes;
    expect(Math.abs(despues - antes)).toBeLessThan(0.5);
  });

  it("sin agua, o todo agua, no toca nada", () => {
    expect(orillaAlisada(new Float32Array(16).fill(5), 4, 0)).toBeNull();
    expect(orillaAlisada(new Float32Array(16).fill(-5), 4, 0)).toBeNull();
  });

  /*
   * Los cinco campos de río, con su relieve medido y su lámina: la orilla se
   * acorta —los escalones se van—, el agua dibujada casi no cambia, la tierra
   * alta no se toca y la baja se mueve como mucho metro y medio.
   */
  const CAMPOS = [
    ["bahia-negra", 79],
    ["vallemi", 71],
    ["fuerte-olimpo", 73],
    ["pilar", 51],
    ["concepcion", 67],
  ] as const;
  for (const [id, nivel] of CAMPOS)
    it(`${id}: la orilla se acorta y el agua dibujada casi no cambia`, () => {
      expect(scenarioById(id).waterLevel).toBe(nivel);
      const b = fs.readFileSync(`data/terrain/${id}.bin`);
      const d = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
      const n = Math.round(Math.sqrt(d.length));
      const dibujadas = orillaAlisada(d, n, nivel)!;
      expect(dibujadas).not.toBeNull();

      const antes = largoDeLaOrilla(d, n, nivel);
      const despues = largoDeLaOrilla(dibujadas, n, nivel);
      expect(despues / antes).toBeLessThan(0.85);

      const aguaAntes = aguaDibujada(d, n, nivel);
      const aguaDespues = aguaDibujada(dibujadas, n, nivel);
      expect(Math.abs(aguaDespues / aguaAntes - 1)).toBeLessThan(0.08);

      for (let i = 0; i < d.length; i++) {
        const s = d[i]! - nivel;
        const cambio = Math.abs(dibujadas[i]! - d[i]!);
        if (s > TOPE_DE_LA_ORILLA) expect(cambio).toBe(0);
        else if (s > 0) expect(cambio).toBeLessThanOrEqual(1.75);
      }
    });

  it("en el juego, la malla se aparta del mapa solo en la orilla y lo que se pisa no cambia", () => {
    const escenario = scenarioById("bahia-negra");
    const terreno = new Terrain(escenario);
    const malla = terreno.group.getObjectByName("terreno") as Mesh;
    const pos = malla.geometry.getAttribute("position");
    const nivel = escenario.waterLevel;
    const n = Math.round(Math.sqrt(pos.count));
    const paso = escenario.size / (n - 1);
    let apartados = 0;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      // Lo que se pisa en el nudo, a un centímetro de él para no caer en la arista.
      const suelo = terreno.sampleHeight(x + 0.01, z + 0.01);
      const y = pos.getY(i);
      if (Math.abs(y - suelo) < 0.05) continue;
      apartados++;
      // Solo cerca del agua: la tierra alta, nunca.
      expect(suelo - nivel).toBeLessThanOrEqual(TOPE_DE_LA_ORILLA + 0.05);
    }
    expect(apartados).toBeGreaterThan(1000);
    expect(paso).toBeGreaterThan(50);
  });

  /*
   * Y la lámina de un río no deja ver el fondo: lo que se veía a través de
   * ella era la banda de cuadros mallados de la orilla, en escalones, contra
   * el resto del río sin mallar. La del mar, sí, como siempre.
   */
  it("la lámina de un río tapa entera, y la del mar deja ver el fondo", () => {
    const vestida = (id: string): number => {
      const material = new ShaderMaterial({
        uniforms: {
          ...uniformesDeOrillas(),
          opacidad: { value: OPACIDAD_DEL_MAR },
          radioDelAgua: { value: 0 },
        },
      });
      new Terrain(scenarioById(id)).ponerMaterialDelAgua(material);
      return material.uniforms.opacidad!.value as number;
    };
    expect(vestida("bahia-negra")).toBe(1);
    expect(vestida("pilar")).toBe(1);
    expect(vestida("tenerife-norte")).toBe(OPACIDAD_DEL_MAR);
  });
});
