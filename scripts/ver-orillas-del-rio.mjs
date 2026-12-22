/**
 * **La orilla de la lámina en los campos de río**, mirada desde el aire: desde
 * la final y desde el tramo base del circuito de Bahía Negra, Vallemí, Fuerte
 * Olimpo, Pilar y Concepción, a la misma hora y desde el mismo sitio, para
 * comparar dos versiones del agua con la misma cámara.
 *
 * Copia de `ver-bahia-negra.mjs` con los cinco campos: la cabecera que se mira
 * en Bahía Negra, Vallemí y Fuerte Olimpo es la de la final que cruza el río o
 * cae encima de él, que es donde se vieron los escalones de la orilla. Las
 * capturas van con el renderer escrito al lado: una de SwiftShader no vale
 * para juzgar el borde del agua.
 *
 * Uso: `OGA_GPU=1 OGA_FOTOS=carpeta node scripts/ver-orillas-del-rio.mjs`.
 * `OGA_PUERTO` para otro puerto.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { ponerEnMarcha } from "./motor-del-banco.mjs";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5694);
const CON_GPU = process.env.OGA_GPU === "1";
const FOTOS = process.env.OGA_FOTOS ?? "fotos-orillas-del-rio";
mkdirSync(FOTOS, { recursive: true });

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
    : ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader"],
});

// La 20 de Bahía Negra, la 17 de Vallemí y la 23 de Fuerte Olimpo, con el
// viento del sur; Pilar y Concepción, con el del norte.
const CAMPOS = [
  { escenario: "bahia-negra", destino: "concepcion", viento: "&viento=200/8" },
  { escenario: "vallemi", destino: "concepcion", viento: "&viento=160/8" },
  { escenario: "fuerte-olimpo", destino: "vallemi", viento: "&viento=210/8" },
  { escenario: "pilar", destino: "pettirossi", viento: "&viento=020/8" },
  { escenario: "concepcion", destino: "pettirossi", viento: "&viento=020/8" },
];
const salida = [];

try {
  for (const { escenario, destino, viento } of CAMPOS) {
    const page = await navegador.newPage({ viewport: { width: 1280, height: 720 }, locale: "es-PY" });
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
    await page.goto(`${BASE}/?escenario=${escenario}&hora=11&avion=jaz-20&tramo=guyrami&destino=${destino}${viento}`);
    await page.waitForFunction(() => !!globalThis.__oga?.estado, null, { timeout: 120000 });
    await page.waitForTimeout(10000);
    await ponerEnMarcha(page);
    await page.waitForTimeout(1500);
    const renderer = await page.evaluate(() => {
      const gl = document.createElement("canvas").getContext("webgl2");
      const e = gl?.getExtension("WEBGL_debug_renderer_info");
      return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : "?";
    });
    for (const vista of ["final", "circuito"]) {
      const v = await page.evaluate(async (vista) => {
        const o = globalThis.__oga;
        const espera = (ms) => new Promise((r) => setTimeout(r, ms));
        const umbral = o.puntoDeFinalDe(0);
        const lejos = o.puntoDeFinalDe(1000);
        const cota = o.cotaDePistaDeAhora(umbral.x, umbral.z);
        // Del umbral hacia dentro de la pista, en x y z del mundo.
        const l = Math.hypot(umbral.x - lejos.x, umbral.z - lejos.z);
        const ux = (umbral.x - lejos.x) / l;
        const uz = (umbral.z - lejos.z) / l;
        let x, z, y, rumbo;
        if (vista === "final") {
          // Tres kilómetros fuera, en la senda de tres grados.
          const p = o.puntoDeFinalDe(3000);
          x = p.x;
          z = p.z;
          y = cota + 3000 * Math.tan((3 * Math.PI) / 180) + 15;
          rumbo = p.h;
        } else {
          // El tramo base del circuito por la izquierda: kilómetro y medio antes
          // del umbral, a uno del eje y a mil pies, mirando al umbral. Desde el
          // viento en cola la pista queda de lado y la cámara de detrás no la ve.
          const izquierda = [uz, -ux];
          x = umbral.x - ux * 1500 + izquierda[0] * 1000;
          z = umbral.z - uz * 1500 + izquierda[1] * 1000;
          y = cota + 300;
          rumbo = (Math.atan2(umbral.x - x, -(umbral.z - z)) + 2 * Math.PI) % (2 * Math.PI);
        }
        o.colocar(x, y, z, 50, rumbo);
        o.controles().engineOn = true;
        o.pilotar((c) => {
          const s = o.estado();
          c.aileron = 0;
          c.rudder = 0;
          c.elevator = Math.max(-0.3, Math.min(0.3, -s.verticalSpeed * 0.06));
          c.throttle = Math.max(0, Math.min(1, 0.5 + (50 - s.airspeed) * 0.05));
        });
        await espera(2500);
        const s = o.estado();
        return {
          cabecera: umbral.cabecera,
          cotaDePista: Math.round(cota),
          // En la final, el suelo bajo el punto de los tres kilómetros.
          sueloEnLaFinal: vista === "final" ? Math.round(o.puntoDeFinalDe(3000).suelo) : null,
          altura: Math.round(s.position?.y ?? s.y ?? y),
        };
      }, vista);
      const foto = `${FOTOS}/${escenario}-${vista}.png`;
      await page.screenshot({ path: foto });
      await page.evaluate(() => globalThis.__oga.pilotar(null));
      salida.push({ escenario, vista, renderer, foto, ...v, errores: [...errores] });
      console.log(`  ${escenario} · ${vista} · ${renderer} · ${JSON.stringify(v)}`);
    }
    await page.close();
  }
} finally {
  writeFileSync(`${FOTOS}/capturas.json`, JSON.stringify(salida, null, 2));
  await navegador.close();
  await server.close();
}
const malas = salida.filter((s) => /swiftshader/i.test(s.renderer) || s.errores.length);
console.log(malas.length ? `\n  ✗ ${malas.length} capturas sin la tarjeta o con errores` : "\n  ✓ las capturas, con la tarjeta");
process.exit(malas.length ? 1 : 0);
