/**
 * **El hangar no ofrece un avión visual donde ese día no puede ir en visual**
 * (ADR 0019, H328): en Los Rodeos, con el biplano, la ficha de La Palma sale
 * apagada, con las nubes sobre el monte, «NO VFR» y el avión que sí iría; con
 * la avioneta, La Palma se elige como siempre.
 *
 *     OGA_PUERTO=5695 OGA_GPU=1 node scripts/ver-hangar-sin-visual.mjs [carpeta]
 *
 * Con `OGA_SITIO`, `OGA_DESTINO` y `OGA_AVION` se mira otra ruta.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const SALIDA = process.argv[2] ?? "capturas-hangar-sin-visual";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5695);
const SITIO = process.env.OGA_SITIO ?? "tenerife-norte";
const DESTINO = process.env.OGA_DESTINO ?? "la-palma";
const SIN = process.env.OGA_AVION ?? "jaz-25";
const CON = "jaz-20";
const CON_GPU = process.env.OGA_GPU === "1";
mkdirSync(SALIDA, { recursive: true });

const server = await createServer({ root: process.cwd(), server: { port: PUERTO, hmr: false, watch: null }, logLevel: "error" });
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: CON_GPU
    ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
    : ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const resultados = [];
const comprobar = (nombre, ok, detalle = "") => {
  resultados.push(ok);
  console.log(`  ${ok ? "✓" : "✗"} ${nombre}${detalle ? `  —  ${detalle}` : ""}`);
};
const errores = [];
try {
  // `OGA_ORDEN=jaz-20,jaz-25` cambia el orden, para ver si lo que sale depende de él.
  const orden = process.env.OGA_ORDEN ? process.env.OGA_ORDEN.split(",") : [SIN, CON];
  for (const avion of orden) {
    const contexto = await navegador.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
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
    const alInicio = async () => {
      if (await hangar.$('.paso--volver[data-pantalla="inicio"]')) await hangar.click('.paso--volver[data-pantalla="inicio"]');
    };
    await hangar.click('[data-pantalla="donde"]');
    await hangar.click(`[data-sitio="${SITIO}"]`);
    await alInicio();
    await hangar.click('[data-pantalla="conque"]');
    await hangar.click(`[data-avion="${avion}"]`);
    await alInicio();
    await hangar.click('[data-pantalla="adonde"]');
    await hangar.waitForSelector(".ficha--destino", { timeout: 10000 });
    await new Promise((r) => setTimeout(r, 600));
    const tarjeta = await hangar.evaluate(() => {
      const g = document.createElement("canvas").getContext("webgl");
      const i = g?.getExtension("WEBGL_debug_renderer_info");
      return i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : "sin WebGL";
    });
    console.log(`    ${avion}, tarjeta: ${tarjeta}`);
    // Cómo quedó la carta del país: si la ficha del aeródromo se abrió sola al
    // lado (`ponerElMargen` en `ui/mapa-del-pais.ts`) y dónde está la tira.
    const estado = await hangar.evaluate(() => {
      const pais = document.querySelector(".pais");
      const abierta = document.querySelector(".ficha-carta:not([hidden])");
      const tira = document.querySelector(".ficha--destino");
      const r = tira?.getBoundingClientRect();
      const l = document.querySelector(".pais__lienzo")?.getBoundingClientRect();
      return `margen ${pais?.dataset.margen ?? "-"} · ceñida ${pais?.classList.contains("pais--cenida")} · ficha abierta ${abierta?.getAttribute("data-ficha-de") ?? "ninguna"}${abierta?.dataset.sola ? " (sola)" : ""} · lienzo ${l ? `${Math.round(l.width)}×${Math.round(l.height)}` : "-"} · tira ${r ? `${Math.round(r.top)}–${Math.round(r.bottom)} de ${innerHeight}` : "-"}`;
    });
    console.log(`    ${avion}, carta: ${estado}`);
    const ofrecida = await hangar.$(`button.ficha--destino[data-destino="${DESTINO}"]`);
    const apagada = await hangar.$(`button.ficha--lejos[data-destino-lejos="${DESTINO}"], button.ficha--lejos[aria-label^="${DESTINO}"]`);
    const lejos = await hangar.$$eval("button.ficha--lejos", (bs) => bs.map((b) => `${b.getAttribute("aria-label")}`));
    const deLaPalma = lejos.find((l) => /NO VFR|nubes|clouds/i.test(l)) ?? null;
    if (avion === SIN) {
      comprobar(`con el ${avion}, ${DESTINO} no se ofrece`, ofrecida === null);
      comprobar(`y sale apagada, con su porqué de las nubes`, deLaPalma !== null || apagada !== null, deLaPalma ?? lejos.join(" | "));
    } else {
      comprobar(`con el ${avion}, ${DESTINO} se ofrece`, ofrecida !== null);
    }
    const foto = `${SALIDA}/hangar-${SITIO}-${avion}.png`;
    await hangar.screenshot({ path: foto, fullPage: true });
    console.log(`    foto: ${foto}`);
    // Y la ficha apagada de cerca: el dibujo de las nubes y su «NO VFR».
    if (avion === SIN) {
      const fichas = hangar.locator("button.ficha--lejos");
      for (let i = 0; i < (await fichas.count()); i++) {
        const f = fichas.nth(i);
        if (!/NO VFR/.test((await f.getAttribute("aria-label")) ?? "")) continue;
        await f.scrollIntoViewIfNeeded();
        // Lo que tape la ficha, si algo la tapa: se dice y se cierra.
        const encima = await f.evaluate((b) => {
          const r = b.getBoundingClientRect();
          const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          return e && !b.contains(e) ? `${e.tagName}.${e.className}` : null;
        });
        if (encima) {
          // La ficha del aeródromo del plano se abre encima de la tira de
          // destinos; para la foto de cerca se esconde, sin tocar nada más.
          console.log(`    la tapa: ${encima}; se esconde para la foto de cerca`);
          await hangar.evaluate(() => {
            for (const e of document.querySelectorAll(".ficha-carta")) e.style.visibility = "hidden";
          });
        }
        const cerca = `${SALIDA}/hangar-${SITIO}-${avion}-ficha.png`;
        await f.screenshot({ path: cerca });
        console.log(`    foto: ${cerca}  —  «${((await f.textContent()) ?? "").replace(/\s+/g, " ").trim()}»`);
      }
    }
    await contexto.close();
  }
  comprobar("sin errores en la página", errores.length === 0, errores.join(" · "));
} finally {
  await navegador.close();
  await server.close();
}
console.log(`\n  ${resultados.filter(Boolean).length} de ${resultados.length}`);
process.exit(resultados.every(Boolean) ? 0 : 1);
