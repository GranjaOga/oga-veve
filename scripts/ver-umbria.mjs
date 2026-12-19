/**
 * **La ladera del sol y la de la sombra, en el juego** (#87): se pone el avión
 * a seis kilómetros de una cresta de la rampa de Guadarrama, por el lado de la
 * sombra, por encima de ella y con el morro hacia ella, y se espera a que la
 * instructora la señale. Captura desde fuera, desde la cabina y tocando la
 * tarjeta, con el nombre de la tarjeta gráfica en cada una: lo visual se juzga
 * con la de verdad. Es `ver-lado-verde.mjs` con la otra raya.
 *
 * Uso:
 *     OGA_PUERTO=5694 OGA_GPU=1 node scripts/ver-umbria.mjs [carpeta] [peldaño]
 *
 * La cresta y dónde poner el avión salen del mismo fichero que usa el juego,
 * `data/hitos/umbria-y-solana.json`, pasado al marco del escenario con la
 * cuenta de `dondeCae`.
 */
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const D = process.argv[2] ?? "/tmp";
const TRAMO = process.argv[3] ?? "taguato";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5694);
const CON_GPU = process.env.OGA_GPU === "1";
mkdirSync(D, { recursive: true });

const R = 6371008;
const rad = (g) => (g * Math.PI) / 180;
const dondeCae = (o, p) => ({
  x: R * rad(p[1] - o.lon) * Math.cos(rad((o.lat + p[0]) / 2)),
  z: -R * rad(p[0] - o.lat),
});
const FICHA = JSON.parse(readFileSync("data/hitos/umbria-y-solana.json", "utf8"));
const origenDe = (icao) => JSON.parse(readFileSync(`data/aerodromes/${icao}.aero.json`, "utf8")).origin;

/** Dónde se mira: la cresta de más contraste, junto a Abantos, y una de la sierra de Hoyo de Manzanares. */
const SITIOS = [
  { nombre: "abantos", escenario: "cuatro-vientos", icao: "lecu", zona: "madrid", cresta: [40.61661, -4.19828] },
  { nombre: "hoyo", escenario: "cuatro-vientos", icao: "lecu", zona: "madrid", cresta: [40.65005, -3.9504] },
];
const METAR = "METAR LECU 181100Z 24006KT CAVOK 14/02 Q1024";

const server = await createServer({ root: process.cwd(), server: { port: PUERTO, hmr: false, strictPort: true } });
let navegador;
try {
  await server.listen();
  const BASE = baseDe(server, PUERTO);
  navegador = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: CON_GPU
      ? ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"]
      : ["--headless=new"],
  });
  for (const sitio of SITIOS) {
    const tramo = FICHA.zonas
      .find((z) => z.zona === sitio.zona)
      .tramos.find((t) => Math.abs(t.cresta[0] - sitio.cresta[0]) < 1e-4 && Math.abs(t.cresta[1] - sitio.cresta[1]) < 1e-4);
    const o = origenDe(sitio.icao);
    const c = dondeCae(o, tramo.cresta);
    const u = dondeCae(o, tramo.umbria);
    // A seis kilómetros de la cresta, por el lado de la sombra.
    const k = 6000 / Math.hypot(u.x - c.x, u.z - c.z);
    const avion = { x: c.x + (u.x - c.x) * k, z: c.z + (u.z - c.z) * k };
    const y = tramo.cresta[2] + 1300;
    // El rumbo hacia la cresta, desde el norte —la Z negativa— hacia el este, en radianes.
    const rumbo = Math.atan2(c.x - avion.x, -(c.z - avion.z));

    const page = await navegador.newPage({ viewport: { width: 1280, height: 720 }, locale: "es-PY" });
    page.on("pageerror", (e) => console.log("  ERROR:", e.message.slice(0, 200)));
    await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
    await page.goto(
      `${BASE}/?escenario=${sitio.escenario}&hora=11&leccion=aterrizaje&tramo=${TRAMO}&avion=jaz-20` +
        `&metar=${encodeURIComponent(METAR)}`,
    );
    await page.waitForFunction(() => !!globalThis.__oga?.estado && !!globalThis.__oga?.umbria, null, { timeout: 240000 });
    await page.waitForTimeout(6000);
    const tarjeta = await page.evaluate(() => {
      const gl = globalThis.__oga.pintor().getContext();
      const dbg = gl.getExtension("WEBGL_debug_renderer_info");
      return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "sin nombre";
    });
    console.log(`\n  ${sitio.nombre} · ${tarjeta}`);
    console.log(
      `    cresta ${tramo.cresta.join(", ")} · avión a ${Math.round(Math.hypot(c.x - avion.x, c.z - avion.z))} m, a ${y} m`,
    );
    await page.evaluate(
      ({ avion, y, rumbo }) => {
        const o = globalThis.__oga;
        o.colocar(avion.x, y, avion.z, 55, rumbo);
        // Quieto en su sitio y volando de verdad: parado en el aire saltarían los avisos.
        o.pilotar((c) => {
          o.estado().position.set(avion.x, y, avion.z);
          c.throttle = 0.6;
        });
        o.ponerVista("chase");
      },
      { avion, y, rumbo },
    );
    let visto = null;
    for (let i = 0; i < 90; i++) {
      await page.waitForTimeout(1000);
      visto = await page.evaluate(() => {
        const o = globalThis.__oga;
        return { umbria: o.umbria(), tarjeta: o.tarjeta(), fase: o.fase() };
      });
      if (visto.umbria.dicha) break;
    }
    console.log(`    fase ${visto.fase} · umbría ${JSON.stringify(visto.umbria)} · tarjeta ${JSON.stringify(visto.tarjeta)}`);
    const cantos = await page.evaluate(() => globalThis.__oga.cantados().filter((c) => String(c).includes("umbría")));
    console.log(`    ${cantos.join(" · ") || "sin canto"}`);
    if (!visto.umbria.dicha) {
      await page.screenshot({ path: `${D}/${sitio.nombre}-sin-umbria.png` });
      await page.close();
      continue;
    }
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${D}/${sitio.nombre}-${TRAMO}-fuera.png` });
    await page.evaluate(() => globalThis.__oga.ponerVista("cockpit"));
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${D}/${sitio.nombre}-${TRAMO}-cabina.png` });
    // Y lo que se ve tocando la tarjeta: la cabeza se gira hacia la cresta.
    const giro = await page.evaluate(() => globalThis.__oga.mirarHaciaLoSenalado());
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${D}/${sitio.nombre}-${TRAMO}-cabina-mirando.png` });
    console.log(`    tocando la tarjeta: ${giro ? "la cabeza se gira hacia la cresta" : "no gira"}`);
    console.log(`    → ${D}/${sitio.nombre}-${TRAMO}-fuera.png y -cabina.png`);
    await page.close();
  }
} finally {
  await navegador?.close();
  await server.close();
}
