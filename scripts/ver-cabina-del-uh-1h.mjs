/**
 * **Lo que se ve desde el asiento del UH-1H**, en estacionario delante de su
 * helipuerto: si el helipuerto se ve por encima de la visera, por la ventana
 * del suelo o no se ve. Ver la enmienda H335 del ADR 0026.
 *
 * Con `?avion=uh-1h` en el servidor de desarrollo, a 1280×800 y con la vista
 * de cabina, en tres momentos: posado, como empieza; y quieto a quince metros
 * sobre el suelo con el helipuerto a 31 m por delante de los ojos —26° por
 * debajo del horizonte, el caso del #199— y a 12 m, que cae por la ventana del
 * suelo. Cada foto sale con su renderer y con dónde cae el centro del
 * helipuerto en la pantalla, a cuántos grados por debajo de los ojos y con qué
 * cabeceo: la foto se mira, pero lo que se juzga es eso.
 *
 * Y posado, **con la cabeza girada a la izquierda**, hacia el panel del
 * copiloto (enmienda H338): 50° a la izquierda, que es donde cae su fila de
 * relojes desde el asiento del comandante. Con su giro y su caída en el
 * informe.
 *
 * Saca las fotos con la tarjeta de verdad; `OGA_GPU=0` para el dibujo por
 * programa, que sirve para medir y no para mirar.
 *
 * Uso: `OGA_PUERTO=5694 node scripts/ver-cabina-del-uh-1h.mjs carpeta`
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5694);
const FOTOS = process.argv[2] ?? "fotos-cabina-uh-1h";
const TRAMO = process.env.OGA_TRAMO ?? "taguato-ruvicha";
mkdirSync(FOTOS, { recursive: true });

/**
 * Quieto a quince metros sobre el suelo, con el helipuerto a tantos metros por
 * delante de los ojos: a 31 m, el del #199; a 15 m, por la ventana del suelo;
 * y a 90 m, por encima del morro.
 */
const MOMENTOS = [
  { nombre: "posado", delante: null },
  { nombre: "estacionario-31m", delante: 31, alto: 15 },
  { nombre: "estacionario-15m", delante: 15, alto: 15 },
  { nombre: "estacionario-90m", delante: 90, alto: 15 },
];

const server = await createServer({ root: process.cwd(), server: { port: PUERTO, hmr: false }, logLevel: "warn" });
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args:
    process.env.OGA_GPU === "0"
      ? ["--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader"]
      : ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"],
});

const informe = { momentos: [] };
try {
  const page = await navegador.newPage({ viewport: { width: 1280, height: 800 } });
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message.slice(0, 200)));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(`${BASE}/?avion=uh-1h&tramo=${TRAMO}&hora=12&meteo=&viento=000/0`);
  await page.waitForFunction(() => globalThis.__oga?.helicoptero?.() != null, null, { timeout: 180000 });
  await page.waitForTimeout(15000);
  informe.renderer = await page.evaluate(() => {
    const gl = globalThis.__oga.pintor?.()?.getContext?.();
    const dbg = gl?.getExtension("WEBGL_debug_renderer_info");
    return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "sin nombre";
  });
  const vuela = await page.evaluate(() => globalThis.__oga.helicoptero().ficha);
  if (vuela !== "uh-1h") throw new Error(`se pidió el uh-1h y vuela el ${vuela}`);
  console.log(`dibuja ${informe.renderer}`);
  const vista = await page.evaluate(() => globalThis.__oga.ponerVista("cockpit"));
  if (vista !== "cockpit") throw new Error(`la vista es ${vista}, no la de cabina`);

  for (const m of MOMENTOS) {
    if (m.delante !== null) {
      await page.evaluate(({ delante, alto }) => {
        const o = globalThis.__oga;
        const h = o.helicoptero();
        const p = h.helipuerto;
        const rumbo = o.estado().heading;
        const sx = Math.sin(rumbo);
        const sz = -Math.cos(rumbo);
        // Los ojos van unos dos metros por delante del centro de gravedad: se
        // coloca el centro y luego se mide de verdad desde la cámara.
        const atras = delante + 2.1;
        const x = p.x - sx * atras;
        const z = p.z - sz * atras;
        o.colocar(x, o.sueloDeVuelo(x, z) + alto, z, 0, rumbo);
        const GRADO = Math.PI / 180;
        const b = { colectivo: h.estacionario, aprendido: 2, antes: o.reloj() };
        // Quieto sobre el sitio y con el morro donde está: el cíclico lleva la
        // velocidad a lo que falta hasta el sitio, el colectivo la altura y los
        // pedales el rumbo. Con el piloto de `ver-cuadro-del-uh-1h.mjs`, que solo
        // lleva la velocidad a cero, en seis segundos se iba siete metros.
        const sitio = { x, z };
        o.pilotar((c) => {
          const s = o.estado();
          const hh = o.helicoptero();
          const ahora = o.reloj();
          const dt = Math.min(0.1, Math.max(0, ahora - b.antes));
          b.antes = ahora;
          c.engineOn = true;
          const ex = sitio.x - s.position.x;
          const ez = sitio.z - s.position.z;
          const falta = Math.max(-2, Math.min(2, 0.3 * (ex * sx + ez * sz))) - (s.velocity.x * sx + s.velocity.z * sz);
          b.aprendido = Math.max(-20, Math.min(20, b.aprendido - 0.15 * falta * dt));
          const quiere = Math.max(-20, Math.min(15, b.aprendido - 0.8 * falta)) * GRADO;
          c.elevator = Math.max(-1, Math.min(1, (quiere - hh.actitud.cabeceo) * 3));
          // Y de lado igual: el alabeo, positivo con el ala derecha abajo, lleva
          // la velocidad de costado a lo que falta hasta el sitio.
          const rx = Math.cos(rumbo);
          const rz = Math.sin(rumbo);
          const deLado = Math.max(-2, Math.min(2, 0.3 * (ex * rx + ez * rz))) - (s.velocity.x * rx + s.velocity.z * rz);
          const alabeo = Math.max(-8, Math.min(8, 3 * deLado)) * GRADO;
          c.aileron = Math.max(-1, Math.min(1, (alabeo - hh.actitud.alabeo) * 3));
          const giro = Math.atan2(Math.sin(rumbo - s.heading), Math.cos(rumbo - s.heading));
          c.rudder = Math.max(-0.6, Math.min(0.6, giro * 4));
          const sobra = -s.verticalSpeed;
          b.colectivo = Math.max(0, Math.min(1, b.colectivo + sobra * dt * 0.05));
          c.throttle = Math.max(0, Math.min(1, b.colectivo + 0.05 * sobra));
        });
      }, m);
      await page.waitForTimeout(10000);
    }
    const miradas = m.delante === null ? ["", "izquierda"] : m.delante > 40 ? [""] : ["", "abajo"];
    for (const hacia of miradas) {
    const abajo = hacia === "abajo";
    const ruta = `${FOTOS}/${m.nombre}${hacia ? `-mirando-${hacia}` : ""}.png`;
    // **Mirando abajo**: el paisaje arrastrado hacia arriba, que es como se
    // gira la cabeza en la cabina (`cameras/mirada.ts`), hasta su tope y sin
    // soltar, que al soltar vuelve sola.
    if (abajo) {
      await page.evaluate(() => globalThis.__oga.arrastrarLaMirada(0, -900, false));
      await page.waitForTimeout(1500);
    }
    // **Mirando a la izquierda**: el paisaje arrastrado hacia la derecha, que
    // gira la cabeza a la izquierda, hasta los 50°. Los radianes por píxel
    // dependen del ángulo de la cámara, así que se mide con un primer tirón.
    if (hacia === "izquierda") {
      await page.evaluate(() => globalThis.__oga.arrastrarLaMirada(100, 0, false));
      const giro = await page.evaluate(() => globalThis.__oga.mirada()?.guinada ?? 0);
      const falta = ((50 * Math.PI) / 180 - giro) / (giro / 100);
      await page.evaluate((px) => globalThis.__oga.arrastrarLaMirada(px, 0, false), falta);
      await page.waitForTimeout(1500);
    }
    await page.screenshot({ path: ruta });
    const medida = await page.evaluate(() => {
      const o = globalThis.__oga;
      const h = o.helicoptero();
      const p = h.helipuerto;
      const ojo = o.ojoDeCamara();
      const suelo = o.sueloDeVuelo(p.x, p.z);
      const enCuadro = o.enElCuadro(p.x, suelo, p.z);
      const lejos = Math.hypot(p.x - ojo.x, p.z - ojo.z);
      const rumbo = o.estado().heading;
      const delante = (p.x - ojo.x) * Math.sin(rumbo) - (p.z - ojo.z) * Math.cos(rumbo);
      const derecha = (p.x - ojo.x) * Math.cos(rumbo) + (p.z - ojo.z) * Math.sin(rumbo);
      const visera = o.enPantalla("^visera$").piezas[0] ?? null;
      return {
        vista: o.vista(),
        ojoSobreElHelipuerto: Math.round((ojo.y - suelo) * 10) / 10,
        delanteDeLosOjos: Math.round(lejos * 10) / 10,
        gradosBajoElHorizonte: Math.round(((Math.atan2(ojo.y - suelo, lejos) * 180) / Math.PI) * 10) / 10,
        gradosALaDerecha: Math.round(((Math.atan2(derecha, delante) * 180) / Math.PI) * 10) / 10,
        cabeceo: Math.round(((h.actitud.cabeceo * 180) / Math.PI) * 10) / 10,
        helipuertoEnPantalla: {
          x: Math.round(((enCuadro.x + 1) / 2) * innerWidth),
          y: Math.round(((1 - enCuadro.y) / 2) * innerHeight),
          delante: enCuadro.delante,
        },
        visera,
        fov: Math.round(ojo.fov * 10) / 10,
        cabezaAbajo: Math.round(((-(o.mirada()?.cabeceo ?? 0) * 180) / Math.PI) * 10) / 10,
        cabezaALaIzquierda: Math.round((((o.mirada()?.guinada ?? 0) * 180) / Math.PI) * 10) / 10,
      };
    });
    if (hacia) {
      await page.evaluate(() => globalThis.__oga.arrastrarLaMirada(0, 0, true));
      await page.waitForTimeout(2500);
    }
    informe.momentos.push({ momento: m.nombre, hacia, ruta, ...medida });
    console.log(`${m.nombre}${hacia ? ` mirando ${hacia}` : ""}: ${ruta} — ${JSON.stringify(medida)}`);
    }
  }
  await page.evaluate(() => globalThis.__oga.pilotar(null));
  informe.errores = errores;
  if (errores.length) console.log(`errores de la página: ${errores.join(" | ")}`);
  await page.close();
} finally {
  writeFileSync(`${FOTOS}/informe.json`, JSON.stringify(informe, null, 2));
  await navegador.close();
  await server.close();
}
