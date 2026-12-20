/**
 * **El glaciar inventado desde el aire** (#14): fotos con la tarjeta de verdad
 * para juzgar el relieve y la paleta, y lo que cuesta dibujarlo. Es el del
 * desierto (`ver-el-desierto.mjs`) con los sitios del glaciar.
 *
 * Se vuela a donde se lee un glaciar de valle —valle arriba desde el fiordo,
 * la lengua de lado con sus morrenas, el circo y el horn, el lago y la morrena
 * frontal desde arriba, y la cordillera entera de lejos— y en final de la 25, a
 * dos y a un kilómetro, desde fuera y desde la cabina. En las dos pantallas que
 * hacen falta: la del portátil y la del teléfono apaisado.
 *
 * Uso: `OGA_PUERTO=5693 OGA_FOTOS=carpeta node scripts/ver-el-glaciar.mjs`
 * Con `OGA_PANTALLAS=1280x800` solo esa; por defecto, 1280×800 y 915×412.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const FOTOS = process.env.OGA_FOTOS ?? "fotos-glaciar";
const ESCENARIO = "glaciar-royrupa";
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
  let page = await contexto.newPage();
  const errores = [];
  const tam = `${ancho}x${alto}`;
  page.on("pageerror", (e) => errores.push(e.message.slice(0, 200)));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(`${BASE}/?escenario=${ESCENARIO}&avion=jaz-20&hora=12&meteo=&viento=250/14`);
  await page.waitForFunction(() => globalThis.__oga?.sueloDeVuelo != null, null, { timeout: 180_000 });
  await pausa(4000);
  const tarjeta = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "¿?";
  });
  console.log(`  ${tam} — tarjeta: ${tarjeta}`);

  const pista = await page.evaluate(() => globalThis.__oga.pista?.() ?? null);
  const p = pista ?? { x: 3400, z: -350, heading: 260, length: 1100 };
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

  // Los sitios, en coordenadas del mundo: ver `GLACIAR_ROYRUPA`.
  const centro = { x: 0, z: 0 };
  const lengua = { x: -1800, z: 380 };
  const lago = { x: 0, z: 150 };
  const horn = { x: -5100, z: -1200 };

  // Con `OGA_SOLO_TARJETAS=1`, solo las tarjetas: las vistas ya están hechas.
  if (!process.env.OGA_SOLO_TARJETAS) {
    // Valle arriba desde el fiordo: el sandur, la morrena, el lago, la lengua y
    // el circo con su horn al fondo. Es la vista que dice «glaciar de valle».
    await ponerEn({ x: 7200, z: -1300 }, 1100, { x: -2500, z: 400 }, 3000);
    await foto("valle-arriba-desde-el-fiordo");
    console.log(`  coste valle arriba: ${JSON.stringify(await medir())}`);
    // La lengua de lado, desde el sur: la nieve arriba, el hielo gris abajo, la
    // cascada y las morrenas laterales más altas que el hielo.
    await ponerEn({ x: -900, z: 3000 }, 2300, lengua, 2500);
    await foto("lengua-de-lado");
    // El circo de la cabecera y el horn, desde encima de la lengua.
    await ponerEn({ x: -500, z: 300 }, 1700, horn, 2500);
    await foto("circo-y-horn");
    console.log(`  coste frente al horn: ${JSON.stringify(await medir())}`);
    // El lago y la morrena frontal, desde arriba y algo de lado.
    await ponerEn({ x: 1800, z: 2200 }, 900, lago, 2500);
    await foto("lago-y-morrenas");
    // Y la cordillera entera de lejos, desde el sudeste, por encima del mar.
    await ponerEn(desde(11000, 135, centro), 2600, centro, 3000);
    await foto("lejos-sudeste");


    /*
     * **En final de la 25, a dos y a un kilómetro, desde fuera y desde la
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
            umbral25: px(o.enElCuadro(umbral.x, cotaPista, umbral.z)),
            umbral07: px(o.enElCuadro(enfrente.x, cotaPista, enfrente.z)),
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
      await foto(`final-25-a-${km}-km`);
      await dondeCae(q);
      await foto(`final-25-a-${km}-km-cabina`, "cockpit");
      await dondeCae(q);
      if (km === 2) console.log(`  coste en final: ${JSON.stringify(await medir())}`);
    }
  }

  /*
   * **La tarjeta del glaciar y la de las morrenas, saliendo de verdad** (#14):
   * el avión quieto en su sitio y volando, como en `ver-umbria.mjs`, hasta
   * que la instructora cuenta cada cosa. Primero el glaciar, valle arriba
   * desde la boca del fiordo; luego las morrenas, desde encima de la lengua.
   * Ver `world/lo-que-cuenta-el-glaciar.ts`.
   */
  const hastaQueSeCuente = async (que, sitios, nombre) => {
    let visto = null;
    // Cada sitio, un rato: si en uno no sale, el siguiente, más alto y fuera
    // de la senda de la 25, que es donde la lección del aire más habla.
    for (const { q, alto, hacia, segundos } of sitios) {
      await ponerEn(q, alto, hacia, 1200);
      await page.evaluate(
        ({ q, alto }) => {
          const o = globalThis.__oga;
          o.pilotar((c) => {
            o.estado().position.set(q.x, alto, q.z);
            c.throttle = 0.6;
          });
        },
        { q, alto },
      );
      for (let i = 0; i < segundos; i++) {
        await pausa(1000);
        visto = await page.evaluate(() => {
          const o = globalThis.__oga;
          return { glaciar: o.glaciar(), tarjeta: o.tarjeta() };
        });
        if (visto.glaciar[que]) break;
        // Y cada quince segundos, cómo está el momento: la fase, la altura
        // sobre el campo, si habla alguien y si se ve cada cosa.
        if (i % 15 === 14) {
          const ultimos = await page.evaluate(() => globalThis.__oga.cantados().slice(-4));
          console.log(`    … ${que} en ${q.x},${q.z} a ${alto} m, ${i + 1} s: ${JSON.stringify(visto.glaciar)} · ${JSON.stringify(ultimos)}`);
        }
      }
      if (visto.glaciar[que]) break;
    }
    const cantos = await page.evaluate(() => globalThis.__oga.cantados().filter((c) => String(c).startsWith("glaciar")));
    console.log(`    ${que}: ${JSON.stringify(visto)} · ${cantos.join(" · ") || "sin canto"}`);
    await pausa(600);
    await foto(nombre);
    await foto(`${nombre}-cabina`, "cockpit");
    await page.evaluate(() => globalThis.__oga.pilotar(null));
    await page.evaluate(() => globalThis.__oga.ponerVista("chase"));
  };
  // Con una lección en el aire, como `ver-umbria.mjs`: sin ella el vuelo no
  // está en ninguna fase —ni siquiera «en vuelo»— y la instructora no cuenta
  // nada. En el peldaño de Enrique, el del dibujo.
  await page.close();
  page = await contexto.newPage();
  page.on("pageerror", (e) => errores.push(e.message.slice(0, 200)));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(
    `${BASE}/?escenario=${ESCENARIO}&avion=jaz-20&hora=12&meteo=&viento=250/14&leccion=aterrizaje&tramo=${process.env.OGA_TRAMO ?? "guyrami"}`,
  );
  await page.waitForFunction(() => globalThis.__oga?.sueloDeVuelo != null && !!globalThis.__oga?.glaciar, null, {
    timeout: 180_000,
  });
  await pausa(4000);
  // Y si ya salió al arrancar, se olvida: aquí se fotografía saliendo.
  await page.evaluate(() => globalThis.__oga.glaciarDeNuevo());
  const lenguaArriba = { x: -1860, z: 380 };
  await hastaQueSeCuente(
    "glaciar",
    [
      { q: { x: 6000, z: -1100 }, alto: 1100, hacia: lenguaArriba, segundos: 45 },
      { q: { x: 2600, z: -2300 }, alto: 1700, hacia: lenguaArriba, segundos: 60 },
    ],
    "tarjeta-del-glaciar",
  );
  await hastaQueSeCuente(
    "morrenas",
    [
      { q: { x: 1500, z: 100 }, alto: 1200, hacia: { x: -580, z: 220 }, segundos: 45 },
      { q: { x: 800, z: -1200 }, alto: 1500, hacia: { x: -580, z: 220 }, segundos: 60 },
    ],
    "tarjeta-de-las-morrenas",
  );
  await contexto.close();
  if (errores.length) {
    console.log(`  ✗ errores en la página: ${errores.join(" | ")}`);
    return false;
  }
  return true;
}
