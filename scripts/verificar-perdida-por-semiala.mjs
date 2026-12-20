/**
 * **Una pérdida resbalando, volada en el juego** (#40, ADR 0039).
 *
 * Coloca el avión a mil quinientos metros sobre el campo, en el peldaño que se
 * pida (Taguató sin decir nada), y lo vuela como `semialas.test.ts`: pie a la
 * derecha y el alerón sosteniendo el ala izquierda un poco baja —un resbale
 * hacia la izquierda—, tirando despacio hasta que la primera semiala pasa su
 * pérdida. Entonces los mandos se quedan donde estaban un segundo y medio, y
 * después la recuperación de manual: alerones al centro, morro abajo hasta que
 * el ala vuelve a volar, y el pie contrario al ala que cae; volando otra vez,
 * gas y las alas niveladas con el mismo pie.
 *
 * Lo que mide sale de `__oga.semialas()`, lo mismo que leerán las gafas, y del
 * estado del modelo, a reloj normal (sin acelerar: lo que pasa en un segundo
 * hay que verlo en más de una muestra).
 *
 * Uso: `OGA_PUERTO=5694 node scripts/verificar-perdida-por-semiala.mjs [escenario] [avión] [tramo]`
 *
 * **Y mirándolo con las gafas de física** (H306): con `OGA_CAPTURAS=<carpeta>`
 * se pone las gafas, mira desde detrás y saca tres capturas —cerca de la
 * pérdida, en cuanto pasa la primera semiala y medio segundo después—, en la
 * pantalla de `OGA_PANTALLA` (`1280x800`, o `915x412-dedo` para el teléfono
 * apaisado con el dedo; sin decir nada, la de siempre).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const ESCENARIO = process.argv[2] ?? "tenerife-norte";
const AVION = process.argv[3] ?? "jaz-20";
const TRAMO = process.argv[4] ?? "taguato";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5694);
const SALIDA = process.env.OGA_SALIDA ?? null;
const CAPTURAS = process.env.OGA_CAPTURAS ?? null;
const PANTALLA = /^(\d+)x(\d+)(-dedo)?$/.exec(process.env.OGA_PANTALLA ?? "1024x600");
if (!PANTALLA) throw new Error(`OGA_PANTALLA no se entiende: ${process.env.OGA_PANTALLA}`);
const [ANCHO, ALTO, DEDO] = [Number(PANTALLA[1]), Number(PANTALLA[2]), !!PANTALLA[3]];

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false, watch: null, strictPort: !!process.env.OGA_PUERTO },
  logLevel: "warn",
});
await server.listen();
const BASE = baseDe(server, PUERTO);
const navegador = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl"],
});

let salida = 0;
try {
  const page = await navegador.newPage({
    viewport: { width: ANCHO, height: ALTO },
    hasTouch: DEDO,
    isMobile: DEDO,
  });
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message.slice(0, 160)));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(
    `${BASE}/?escenario=${ESCENARIO}&hora=16&leccion=despegue&tramo=${TRAMO}&avion=${AVION}&meteo=`,
  );
  await page.waitForFunction(() => !!globalThis.__oga?.estado?.() && !!globalThis.__oga?.semialas, null, {
    timeout: 120000,
  });
  await page.waitForTimeout(4000);

  /*
   * El piloto corre en la página, en cada fotograma, después del teclado: ver
   * `pilotar` en `dev/sondas.ts`. Apunta una muestra por fotograma con el reloj
   * del juego.
   */
  await page.evaluate(() => {
    const o = globalThis.__oga;
    const GRADO = Math.PI / 180;
    const acota = (v, a, b) => Math.max(a, Math.min(b, v));
    const alabeoDe = (q) => Math.asin(acota(-2 * (q.x * q.y + q.w * q.z), -1, 1));
    const { x, z } = o.estado().position;
    const a = o.avion();
    const lenta = (a.aproximacion ?? 40) / 1.3;
    const m = {
      muestras: [],
      t0: null,
      tCerca: null,
      tPrimera: null,
      primera: null,
      alerón: 0,
      volando: false,
      tVolando: null,
      fase: "colocado",
    };
    globalThis.__semialasDelBanco = m;
    o.pilotar((c) => {
      const s = o.estado();
      const t = o.reloj();
      if (m.t0 === null) m.t0 = t;
      const dt = t - m.t0;
      const b = alabeoDe(s.orientation);
      const sa = o.semialas();
      c.engineOn = true;
      if (dt < 3) {
        // Tres segundos para asentarse, nivelado.
        m.fase = "asentando";
        c.throttle = 0.5;
        c.elevator = 0;
        c.rudder = 0;
        c.aileron = acota(-3 * b - 1.5 * s.rollRate, -1, 1);
      } else if (m.tPrimera === null) {
        m.fase = "resbalando";
        const t1 = dt - 3;
        m.alerón = acota(3 * (-8 * GRADO - b) - 1.5 * s.rollRate, -1, 1);
        c.throttle = 0;
        c.rudder = t1 < 0.5 ? 0 : 0.5;
        c.aileron = m.alerón;
        c.elevator = Math.min(1, t1 / 8);
        // Cerca: la de barlovento a dos grados de la pérdida de la ficha, para la primera captura.
        if (m.tCerca === null && sa && sa.izquierda.alpha > sa.perdidaDeLaFicha - 2 * GRADO) m.tCerca = dt;
        if (sa && sa.izquierda.enPerdida !== sa.derecha.enPerdida) {
          m.tPrimera = dt;
          m.primera = sa.izquierda.enPerdida ? "izquierda" : "derecha";
        }
      } else if (dt - m.tPrimera < 1.5) {
        m.fase = "quieto";
        c.throttle = 0;
        c.rudder = 0.5;
        c.aileron = m.alerón;
        c.elevator = Math.min(1, (dt - 3) / 8);
      } else {
        m.fase = "recuperando";
        if (!m.volando && sa && !sa.cuenta && s.alpha < sa.anguloDePerdida - 3 * GRADO) {
          m.volando = true;
          m.tVolando = dt;
        }
        c.aileron = 0;
        c.elevator = m.volando ? 0 : -0.6;
        c.throttle = m.volando ? 0.8 : 0;
        const pie = m.volando ? -0.6 * b - 0.5 * s.rollRate - s.yawRate : -0.8 * s.rollRate;
        c.rudder = acota(pie, -0.4, 0.4);
      }
      m.muestras.push({
        t: +dt.toFixed(3),
        // El reloj de pared, para lo que tarda cada imagen: con las semialas pintadas y sin ellas.
        pared: performance.now(),
        fase: m.fase,
        alabeo: +(b / GRADO).toFixed(2),
        p: +(s.rollRate / GRADO).toFixed(2),
        alfa: +(s.alpha / GRADO).toFixed(2),
        beta: +(s.beta / GRADO).toFixed(2),
        v: +s.airspeed.toFixed(2),
        y: +s.position.y.toFixed(1),
        perdida: s.stalled,
        avisador: s.stallWarning,
        izq: sa ? +(sa.izquierda.alpha / GRADO).toFixed(2) : null,
        der: sa ? +(sa.derecha.alpha / GRADO).toFixed(2) : null,
        izqEnPerdida: sa?.izquierda.enPerdida ?? null,
        derEnPerdida: sa?.derecha.enPerdida ?? null,
        cuenta: sa?.cuenta ?? null,
        parDeAlabeo: sa ? +sa.alabeo.toFixed(1) : null,
        angulo: sa ? +(sa.anguloDePerdida / GRADO).toFixed(2) : null,
        mandos: { a: +c.aileron.toFixed(3), r: +c.rudder.toFixed(3), e: +c.elevator.toFixed(3), g: +c.throttle.toFixed(2) },
      });
    });
    o.colocar(x, o.suelo(x, z) + 1500, z, lenta * 1.3);
  });

  /*
   * Las capturas, con las gafas puestas y desde detrás, que es la vista desde
   * la que se ve de frente el plano de las alas y la flecha curva del alabeo.
   * Se piden desde aquí cuando la página dice que ha llegado el momento: el
   * juego sigue volando mientras se saca, unas décimas.
   */
  const capturas = [];
  if (CAPTURAS) {
    mkdirSync(CAPTURAS, { recursive: true });
    const hay = await page.evaluate(() => {
      globalThis.__oga.ponerVista("chase");
      return globalThis.__oga.gafasDeFisica(true);
    });
    if (!hay) throw new Error("no hay gafas de física con este avión");
    const nombre = `${AVION}-${TRAMO}-${ANCHO}x${ALTO}${DEDO ? "-dedo" : ""}`;
    for (const [momento, cuando] of [
      ["cerca", "m.tCerca !== null"],
      ["primera", "m.tPrimera !== null"],
      ["despues", "m.tPrimera !== null && (m.muestras.at(-1)?.t ?? 0) >= m.tPrimera + 0.5"],
    ]) {
      const llego = await page
        .waitForFunction(`(() => { const m = globalThis.__semialasDelBanco; return ${cuando}; })()`, null, {
          timeout: 60000,
          polling: "raf",
        })
        .then(() => true)
        .catch(() => false);
      if (!llego) continue;
      const ruta = `${CAPTURAS}/${nombre}-${momento}.png`;
      await page.screenshot({ path: ruta });
      const u = await page.evaluate(() => globalThis.__semialasDelBanco.muestras.at(-1));
      capturas.push({ momento, ruta, t: u?.t, izq: u?.izq, der: u?.der, alabeo: u?.alabeo, izqEnPerdida: u?.izqEnPerdida, derEnPerdida: u?.derEnPerdida });
    }
  }

  // Hasta que lleve quince segundos volando otra vez, o dos minutos como mucho.
  await page
    .waitForFunction(
      () => {
        const m = globalThis.__semialasDelBanco;
        const u = m.muestras.at(-1);
        return m.tVolando !== null && u && u.t - m.tVolando > 15;
      },
      null,
      { timeout: 120000, polling: 500 },
    )
    .catch(() => {});
  const m = await page.evaluate(() => {
    globalThis.__oga.pilotar(null);
    return globalThis.__semialasDelBanco;
  });
  const tarjeta = await page.evaluate(() => {
    const gl = globalThis.__oga.pintor?.()?.getContext?.();
    const dbg = gl?.getExtension("WEBGL_debug_renderer_info");
    return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "sin nombre";
  });

  const ms = m.muestras;
  const medianaDeImagen = (xs) => {
    const d = xs.slice(1).map((x, i) => x.pared - xs[i].pared).sort((a, b) => a - b);
    return d.length ? +d[Math.floor(d.length / 2)].toFixed(2) : null;
  };
  const en = (d) => ms.find((x) => m.tPrimera !== null && x.t >= m.tPrimera + d);
  const primera = ms.find((x) => m.tPrimera !== null && x.t >= m.tPrimera);
  const tras = ms.filter((x) => m.tPrimera !== null && x.t >= m.tPrimera && x.t <= m.tPrimera + 1.5);
  const cola = ms.filter((x) => m.tVolando !== null && x.t >= m.tVolando + 12);
  const resumen = {
    escenario: ESCENARIO,
    avion: AVION,
    tramo: TRAMO,
    tarjeta,
    muestras: ms.length,
    primera: m.primera,
    tPrimera: m.tPrimera,
    enLaPrimera: primera ?? null,
    alabeoA: Object.fromEntries([0.5, 1, 1.5].map((d) => [d, en(d)?.alabeo ?? null])),
    parMedioEnElSegundoYMedio: tras.length ? tras.reduce((s, x) => s + (x.parDeAlabeo ?? 0), 0) / tras.length : null,
    muestrasEnElSegundoYMedio: tras.length,
    avisadorAntes: ms.some((x) => x.fase === "resbalando" && x.avisador),
    banderaDePerdida: ms.some((x) => x.perdida),
    tVolando: m.tVolando,
    alturaPerdida: m.tPrimera !== null ? +((primera?.y ?? 0) - Math.min(...ms.filter((x) => x.t >= m.tPrimera).map((x) => x.y))).toFixed(0) : null,
    capturas,
    imagen: {
      // La mediana de lo que tarda una imagen, ms: nivelado y lejos de la pérdida, y con una semiala pasada.
      asentando: medianaDeImagen(ms.filter((x) => x.fase === "asentando")),
      quieto: medianaDeImagen(ms.filter((x) => x.fase === "quieto")),
    },
    alFinal: cola.length
      ? {
          cuenta: cola.filter((x) => x.cuenta).length,
          alabeoMax: Math.max(...cola.map((x) => Math.abs(x.alabeo))),
          giroMax: Math.max(...cola.map((x) => Math.abs(x.p))),
        }
      : null,
    errores,
  };
  console.log(JSON.stringify(resumen, null, 2));
  if (SALIDA) writeFileSync(SALIDA, JSON.stringify({ resumen, muestras: ms }, null, 1));
  const bien =
    resumen.primera === "izquierda" &&
    (resumen.parMedioEnElSegundoYMedio ?? 0) < 0 &&
    resumen.alFinal !== null &&
    resumen.alFinal.cuenta === 0 &&
    resumen.alFinal.alabeoMax < 10;
  console.log(bien ? "✓ cae la semiala de dentro y la recuperación la saca" : "✗ no sale lo que dice el modelo");
  salida = bien ? 0 : 1;
} finally {
  await navegador.close();
  await server.close();
}
process.exit(salida);
