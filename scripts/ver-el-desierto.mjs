/**
 * **El desierto inventado desde el aire** (#14): fotos con la tarjeta de verdad
 * para juzgar el relieve y la paleta, y lo que cuesta dibujarlo. Es el de la
 * isla (`ver-la-isla.mjs`) con los sitios del desierto.
 *
 * Se vuela a donde se lee un desierto —de lejos y entero, de cerca sobre las
 * dunas, frente al escarpe, sobre el uadi y la hoya— y en final de la 21, a dos
 * y a un kilómetro, desde fuera y desde la cabina. En las dos pantallas que
 * hacen falta: la del portátil y la del teléfono apaisado.
 *
 * Uso: `OGA_PUERTO=5693 OGA_FOTOS=carpeta node scripts/ver-el-desierto.mjs`
 * Con `OGA_PANTALLAS=1280x800` solo esa; por defecto, 1280×800 y 915×412.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const FOTOS = process.env.OGA_FOTOS ?? "fotos-desierto";
const ESCENARIO = "desierto-yvykuity";
const PANTALLAS = (process.env.OGA_PANTALLAS ?? "1280x800,915x412")
  .split(",")
  .map((p) => p.split("x").map(Number));
mkdirSync(FOTOS, { recursive: true });

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false, strictPort: true },
  logLevel: "warn",
});
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"],
});

let codigo = 0;
try {
  for (const [ancho, alto] of PANTALLAS) {
    if (!(await unaPantalla(ancho, alto))) codigo = 1;
  }
} finally {
  await navegador.close();
  await server.close();
}
process.exit(codigo);

async function unaPantalla(ancho, alto) {
  const contexto = await navegador.newContext({ viewport: { width: ancho, height: alto }, locale: "es-PY" });
  const page = await contexto.newPage();
  const errores = [];
  const tam = `${ancho}x${alto}`;
  page.on("pageerror", (e) => errores.push(e.message.slice(0, 200)));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(`${BASE}/?escenario=${ESCENARIO}&avion=jaz-20&hora=11&meteo=&viento=200/14`);
  await page.waitForFunction(() => globalThis.__oga?.sueloDeVuelo != null, null, { timeout: 180_000 });
  await pausa(4000);
  const tarjeta = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "¿?";
  });
  console.log(`  ${tam} — tarjeta: ${tarjeta}`);

  const pista = await page.evaluate(() => globalThis.__oga.pista?.() ?? null);
  const p = pista ?? { x: 500, z: 2400, heading: 200, length: 1200 };
  console.log(`  pista: ${JSON.stringify(p)}`);
  const rad = (g) => (g * Math.PI) / 180;
  /** Un punto a `m` metros de `o` hacia el rumbo `g`. */
  const desde = (m, g, o = p) => ({ x: o.x + m * Math.sin(rad(g)), z: o.z - m * Math.cos(rad(g)) });

  const ponerEn = async (q, alto, hacia, ms = 1500, velocidad = 45) => {
    const fin = Date.now() + ms;
    do {
      await page.evaluate(
        ({ q, alto, hacia, velocidad }) => {
          const o = globalThis.__oga;
          const rumbo = Math.atan2(hacia.x - q.x, -(hacia.z - q.z));
          o.colocar(q.x, alto, q.z, velocidad, rumbo);
        },
        { q, alto, hacia, velocidad },
      );
      await pausa(120);
    } while (Date.now() < fin);
  };
  const foto = async (nombre, vista = "chase") => {
    await page.evaluate((v) => globalThis.__oga.ponerVista(v), vista);
    await pausa(700);
    const ruta = `${FOTOS}/${tam}-${nombre}.png`;
    await page.screenshot({ path: ruta });
    console.log(`    foto: ${ruta}`);
  };
  const medir = (cuadros = 120) =>
    page.evaluate(
      (n) =>
        new Promise((listo) => {
          const t = [];
          let antes = performance.now();
          const uno = (ahora) => {
            t.push(ahora - antes);
            antes = ahora;
            if (t.length < n) requestAnimationFrame(uno);
            else {
              t.shift();
              t.sort((a, b) => a - b);
              const c = globalThis.__oga.coste();
              listo({ mediana: t[Math.floor(t.length / 2)], p95: t[Math.floor(t.length * 0.95)], ...c });
            }
          };
          requestAnimationFrame(uno);
        }),
      cuadros,
    );

  // Los sitios, en coordenadas del mundo: ver `DESIERTO_YVYKUITY`.
  const centro = { x: 0, z: 0 };
  const erg = { x: -2000, z: -2500 };
  const meseta = { x: 3700, z: 3900 };
  const vlei = { x: 1550, z: -1000 };

  // De lejos y entero, desde el sudoeste, por encima del mar.
  await ponerEn(desde(11000, 225, centro), 1600, centro, 3000);
  await foto("lejos-sudoeste");
  console.log(`  coste de lejos: ${JSON.stringify(await medir())}`);
  // Desde el nordeste, con el sol de mediodía detrás.
  await ponerEn(desde(10000, 30, centro), 1400, centro, 2500);
  await foto("lejos-nordeste");
  // Sobre las dunas, de cerca, mirando a donde va el viento: se ven las caras
  // de caída de espaldas al sol y las de barlovento de frente.
  await ponerEn(desde(1500, 200, erg), 220, erg, 2500);
  await foto("dunas-a-favor-del-viento");
  // Y de través, que es como se ve la forma de cada duna: la cuesta y la caída.
  await ponerEn(desde(1500, 290, erg), 160, erg, 2500);
  await foto("dunas-de-traves");
  console.log(`  coste sobre las dunas: ${JSON.stringify(await medir())}`);
  // El escarpe de la meseta, desde el reg.
  await ponerEn(desde(3200, 310, meseta), 260, meseta, 2500);
  await foto("escarpe");
  // El uadi y la hoya, desde arriba y algo de lado.
  await ponerEn(desde(2600, 160, vlei), 700, vlei, 2500);
  await foto("uadi-y-hoya");

  /*
   * **En final de la 21, a dos y a un kilómetro, desde fuera y desde la
   * cabina**, con dónde cae en pantalla cada umbral: es donde la isla no dejaba
   * ver la pista en la primera pasada.
   */
  const umbral = desde(p.length / 2, p.heading + 180);
  const enfrente = desde(p.length / 2, p.heading);
  const cotaPista = await page.evaluate(({ x, z }) => globalThis.__oga.sueloDeVuelo(x, z), umbral);
  const dondeCae = async (q) => {
    const datos = await page.evaluate(
      ({ umbral, enfrente, cotaPista, q }) => {
        const o = globalThis.__oga;
        const px = (r) => ({ x: Math.round(((r.x + 1) / 2) * innerWidth), y: Math.round(((1 - r.y) / 2) * innerHeight), delante: r.delante });
        return {
          umbral21: px(o.enElCuadro(umbral.x, cotaPista, umbral.z)),
          umbral03: px(o.enElCuadro(enfrente.x, cotaPista, enfrente.z)),
          sueloDebajo: Math.round(o.sueloDeVuelo(q.x, q.z)),
          avion: Math.round(o.estado().position.y),
        };
      },
      { umbral, enfrente, cotaPista, q },
    );
    console.log(`    dónde cae: ${JSON.stringify(datos)}`);
  };
  for (const km of [2, 1]) {
    const q = desde(km * 1000, p.heading + 180, umbral);
    await ponerEn(q, cotaPista + 15 + km * 1000 * Math.tan(rad(3)), umbral, 3000, 33);
    await foto(`final-21-a-${km}-km`);
    await dondeCae(q);
    await foto(`final-21-a-${km}-km-cabina`, "cockpit");
    await dondeCae(q);
    if (km === 2) console.log(`  coste en final: ${JSON.stringify(await medir())}`);
  }
  await contexto.close();
  if (errores.length) {
    console.log(`  ✗ errores en la página: ${errores.join(" | ")}`);
    return false;
  }
  return true;
}
