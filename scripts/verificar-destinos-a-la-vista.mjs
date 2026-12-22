/**
 * **Ninguna ficha de destino tapada**, en cada campo con cada avión de la
 * flota (H328).
 *
 * Con la carta del país ceñida, la ficha del aeródromo se abría sola encima de
 * la columna de destinos —el JAZ 120 en Los Rodeos desde `8b7217f20`, el
 * biplano desde que La Palma le sale apagada— y quien elegía destino no veía
 * ninguno. Esto entra en «¿A dónde vas?» con cada avión en cada campo y mira
 * el centro de cada ficha de destino, ofrecida o apagada: lo que hay ahí
 * (`elementFromPoint`) tiene que ser la propia ficha.
 *
 *     OGA_PUERTO=5695 OGA_GPU=1 node scripts/verificar-destinos-a-la-vista.mjs [carpeta]
 *
 * `OGA_VISTAS=1280x800,873x393` elige las pantallas; `OGA_SITIOS` y
 * `OGA_AVIONES`, separados por comas, acotan.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const SALIDA = process.argv[2] ?? "capturas-destinos-a-la-vista";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5695);
const CON_GPU = process.env.OGA_GPU === "1";
const VISTAS = (process.env.OGA_VISTAS ?? "1280x800,873x393").split(",").map((v) => v.split("x").map(Number));
const SOLO_SITIOS = process.env.OGA_SITIOS?.split(",") ?? null;
const SOLO_AVIONES = process.env.OGA_AVIONES?.split(",") ?? null;
mkdirSync(SALIDA, { recursive: true });

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false, watch: null },
  logLevel: "error",
});
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: CON_GPU
    ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
    : ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const tapadas = [];
const errores = [];
let miradas = 0;
let casos = 0;
let cenidas = 0;
/** Fichas que no se ven enteras sin desplazar, por pantalla. */
const piden = new Map();
try {
  for (const [ancho, alto] of VISTAS) {
    const contexto = await navegador.newContext({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 1 });
    const hangar = await contexto.newPage();
    hangar.on("pageerror", (e) => errores.push(e.message.slice(0, 200)));
    await hangar.addInitScript(() => {
      localStorage.setItem("oga-veve:teclas-vistas", "1");
      if (localStorage.getItem("oga-veve:guardado") === null)
        localStorage.setItem("oga-veve:cuaderno", JSON.stringify({ despegues: 1, segundos: 600 }));
    });
    await hangar.goto(`${BASE}/`);
    await hangar.waitForSelector(".piloto__boton", { timeout: 90000 });
    await hangar.click(".piloto__boton");
    await hangar.waitForSelector(".ficha--sitio", { timeout: 90000 });
    const tarjeta = await hangar.evaluate(() => {
      const g = document.createElement("canvas").getContext("webgl");
      const i = g?.getExtension("WEBGL_debug_renderer_info");
      return i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : "sin WebGL";
    });
    console.log(`  ${ancho}×${alto}, tarjeta: ${tarjeta}`);
    const alInicio = async () => {
      if (await hangar.$('.paso--volver[data-pantalla="inicio"]'))
        await hangar.click('.paso--volver[data-pantalla="inicio"]');
    };
    await hangar.click('[data-pantalla="donde"]');
    const sitios = (
      await hangar.$$eval("[data-sitio]", (es) => [...new Set(es.map((e) => e.getAttribute("data-sitio")))])
    ).filter((s) => !SOLO_SITIOS || SOLO_SITIOS.includes(s));
    await alInicio();
    for (const sitio of sitios) {
      await hangar.click('[data-pantalla="donde"]');
      await hangar.click(`[data-sitio="${sitio}"]`);
      await alInicio();
      await hangar.click('[data-pantalla="conque"]');
      const aviones = (
        await hangar.$$eval("button[data-avion]:not([disabled])", (es) => es.map((e) => e.getAttribute("data-avion")))
      ).filter((a) => !SOLO_AVIONES || SOLO_AVIONES.includes(a));
      await alInicio();
      for (const avion of aviones) {
        await hangar.click('[data-pantalla="conque"]');
        const boton = await hangar.$(`button[data-avion="${avion}"]:not([disabled])`);
        if (!boton) {
          await alInicio();
          continue;
        }
        await boton.click();
        await alInicio();
        if (!(await hangar.$('[data-pantalla="adonde"]'))) continue;
        await hangar.click('[data-pantalla="adonde"]');
        await hangar.waitForSelector(".ficha--destino, .ficha--lejos", { timeout: 10000 }).catch(() => {});
        await hangar.waitForTimeout(250);
        casos++;
        if (await hangar.$(".pais--cenida")) cenidas++;
        const fichas = await hangar.$$("button.ficha--destino, button.ficha--lejos");
        let tapadaAqui = false;
        for (const f of fichas) {
          // Lo que pide desplazar para verse: quien tiene cuatro años no sabe que debajo hay más.
          const sinDesplazar = await f.evaluate((b) => {
            const r = b.getBoundingClientRect();
            return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth;
          });
          if (!sinDesplazar) piden.set(`${ancho}×${alto}`, (piden.get(`${ancho}×${alto}`) ?? 0) + 1);
          await f.scrollIntoViewIfNeeded().catch(() => {});
          const encima = await f.evaluate((b) => {
            const r = b.getBoundingClientRect();
            const cx = r.x + r.width / 2;
            const cy = r.y + r.height / 2;
            // Fuera de la pantalla `elementFromPoint` da `null`, y eso no es «a la vista».
            if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight)
              return `fuera de la pantalla · ficha ${Math.round(r.top)}–${Math.round(r.bottom)} de ${innerHeight}`;
            const e = document.elementFromPoint(cx, cy);
            if (!e || b.contains(e)) return null;
            // Quién tapa, con sus tres de arriba: un `svg` suelto no dice nada.
            const nombre = (x) => `${x.tagName.toLowerCase()}${x.getAttribute("class") ? `.${x.getAttribute("class").split(" ")[0]}` : ""}`;
            const cadena = [];
            for (let x = e; x && cadena.length < 4; x = x.parentElement) cadena.push(nombre(x));
            return `${cadena.join(" < ")} · ficha ${Math.round(r.top)}–${Math.round(r.bottom)} de ${innerHeight}, página en ${Math.round(scrollY)}`;
          });
          miradas++;
          if (encima) {
            const quien = (await f.getAttribute("data-destino")) ?? (await f.getAttribute("data-destino-lejos")) ?? "?";
            tapadas.push(`${ancho}×${alto} ${sitio} ${avion} → ${quien}: ${encima}`);
            tapadaAqui = true;
          }
        }
        if (tapadaAqui) {
          await hangar.screenshot({ path: `${SALIDA}/tapada-${ancho}x${alto}-${sitio}-${avion}.png` });
          // Y cómo está la rejilla: sus columnas, sus filas y dónde cae cada ficha.
          const rejilla = await hangar.evaluate(() => {
            const g = document.querySelector(".hangar__rejilla--destinos");
            if (!g) return "sin rejilla";
            const cs = getComputedStyle(g);
            const hijos = [...g.children].map((c) => {
              const r = c.getBoundingClientRect();
              return `${c.getAttribute("data-destino") ?? c.getAttribute("data-destino-lejos") ?? c.className.split(" ")[0]} ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)}`;
            });
            return `columnas «${cs.gridTemplateColumns}» filas ${g.style.getPropertyValue("--filas-de-la-carta")} · ${hijos.join(" | ")}`;
          });
          console.log(`    rejilla en ${sitio} con ${avion}: ${rejilla}`);
        }
        await alInicio();
      }
    }
    await contexto.close();
  }
} finally {
  await navegador.close();
  await server.close();
}
console.log(`  ${casos} casos (campo, avión y pantalla), ${cenidas} con la carta ceñida, ${miradas} fichas de destino miradas`);
for (const [vista, n] of piden) console.log(`  · ${vista}: ${n} fichas de destino piden desplazar para verse enteras`);
for (const t of tapadas) console.log(`  ✗ tapada: ${t}`);
console.log(`  ${tapadas.length === 0 ? "✓" : "✗"} ninguna ficha de destino tapada  —  ${tapadas.length} tapadas`);
console.log(
  `  ${errores.length === 0 ? "✓" : "✗"} sin errores en la página${errores.length ? `  —  ${errores.slice(0, 3).join(" · ")}` : ""}`,
);
process.exit(tapadas.length === 0 && errores.length === 0 ? 0 : 1);
