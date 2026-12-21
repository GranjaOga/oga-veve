/**
 * **Lo que se publica lo firma Granja Óga, y nadie más.**
 *
 * El juego llevaba el nombre de la firma de antes en los créditos, en el pie,
 * en el JSON-LD, en el panel de accesibilidad y en comentarios que acaban
 * dentro del paquete —los de las plantillas de HTML se copian tal cual—.
 * Desde el 21-12-2026 lo hace y lo publica la granja, y una mención que
 * vuelva se cuela sin que nada la pare: un comentario copiado de otro
 * proyecto, una cadena nueva, un fichero de fuera.
 *
 * Así que se mira todo lo que sale a la web —`src/`, `public/` e
 * `index.html`—, byte a byte y también en los ficheros binarios, que un
 * modelo o una imagen pueden llevar su autor en los metadatos.
 */
import { describe, expect, it } from "vitest";

/*
 * El `fs` de Node pedido en marcha, como en `compilacion.test.ts`: importarlo
 * por su nombre obligaría a meter los tipos de Node en el `tsconfig`.
 */
const nodo = (
  globalThis as unknown as {
    process: { getBuiltinModule(nombre: string): unknown };
  }
).process;
const fs = nodo.getBuiltinModule("node:fs") as {
  readdirSync(ruta: string, o: { recursive: true }): string[];
  readFileSync(ruta: string): { toString(codificacion: string): string };
  statSync(ruta: string): { isFile(): boolean };
};

/*
 * **El nombre va partido**, para que este fichero no sea el primero en
 * nombrarlo: lo vigila también `git grep`, y una prueba que lo escribe
 * entero se encontraría a sí misma.
 */
const NOMBRE = ["ok", "sig", "enia"].join("");

/** Todo lo que se publica: lo que copia Vite de `public/` y lo que compila. */
function loQueSePublica(): string[] {
  const ficheros = ["index.html"];
  for (const carpeta of ["src", "public"]) {
    for (const ruta of fs.readdirSync(carpeta, { recursive: true })) {
      const camino = `${carpeta}/${ruta}`;
      if (fs.statSync(camino).isFile()) ficheros.push(camino);
    }
  }
  return ficheros;
}

describe("lo que se publica", () => {
  it("no nombra a la firma de antes en ningún fichero", () => {
    const ficheros = loQueSePublica();
    // Que la búsqueda ha mirado de verdad, y no una carpeta vacía.
    expect(ficheros.length).toBeGreaterThan(1000);
    expect(ficheros).toContain("src/ui/pie-de-los-creditos.ts");
    expect(ficheros).toContain("public/oga-access-panel.js");
    // En latin1 cada byte es una letra: sirve igual para el texto y para lo binario.
    const conElNombre = ficheros.filter((f) =>
      fs.readFileSync(f).toString("latin1").toLowerCase().includes(NOMBRE),
    );
    expect(conElNombre).toEqual([]);
  });
});
