/**
 * **Los pares de alabeo y de guiñada de las gafas, volados** (#40; ADR 0039,
 * enmienda H340).
 *
 * Vuela en el peldaño de cabina, con las gafas puestas y desde detrás, los casos
 * donde los pares enseñan algo, y mira que digan lo que el avión hace:
 *
 * - `viraje`: un viraje a 30° sin pie, que el avión hace coordinado;
 * - `resbale`: las alas a nivel con el pie a la derecha, un resbale;
 * - `motor`: un bimotor con el motor de la izquierda parado, el pie sin
 *   derrape y las alas a nivel;
 * - `despegue`: la subida de una avioneta a todo gas recién despegada, que es
 *   donde un avión de hélice pide pie por el par motor (y el modelo no lo tiene).
 *
 * Lo que se lee sale del último paso del modelo (`fuerzas()`) y de lo que las
 * gafas tienen a la vista (`vistaDeLosGiros`). La pérdida por semiala tiene su
 * banco (`verificar-perdida-por-semiala.mjs`), que se pone las mismas gafas.
 *
 * Uso: `OGA_PUERTO=5694 OGA_CAPTURAS=<carpeta> node scripts/verificar-pares-de-giro.mjs [casos] [vista]`,
 * con los casos separados por comas; sin decir nada, todos, desde detrás.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const CASOS = (process.argv[2] ?? "viraje,resbale,motor,despegue").split(",").filter(Boolean);
const VISTA = process.argv[3] ?? "chase";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5694);
const CAPTURAS = process.env.OGA_CAPTURAS ?? null;
const SALIDA = process.env.OGA_SALIDA ?? null;
const [ANCHO, ALTO] = (process.env.OGA_PANTALLA ?? "1280x800").split("x").map(Number);

/** El avión de cada caso, y cuándo se saca la captura, s desde que empieza. */
const DE = {
  viraje: { avion: "jaz-20", captura: 14 },
  resbale: { avion: "jaz-20", captura: 12 },
  motor: { avion: process.env.OGA_BIMOTOR ?? "jaz-40", captura: 16 },
  despegue: { avion: "jaz-20", captura: 8 },
};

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

const resultados = [];
let salida = 0;
try {
  for (const caso of CASOS) {
    const r = await volar(caso);
    resultados.push(r);
    console.log(JSON.stringify(r, null, 1));
    if (!r.bien) salida = 1;
  }
} finally {
  await navegador.close();
  await server.close();
}
if (SALIDA) writeFileSync(SALIDA, JSON.stringify(resultados, null, 1));
console.log("\nEn resumen:");
for (const r of resultados) console.log(`  ${r.bien ? "✓" : "✗"} ${r.caso} (${r.avion}): ${r.dice}`);
process.exit(salida);

async function volar(caso) {
  const { avion, captura } = DE[caso];
  const contexto = await navegador.newContext({ viewport: { width: ANCHO, height: ALTO } });
  try {
    const page = await contexto.newPage();
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message.slice(0, 160)));
    await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
    await page.goto(`${BASE}/?escenario=tenerife-norte&hora=16&leccion=despegue&tramo=taguato-ruvicha&avion=${avion}&meteo=`);
    await page.waitForFunction(() => !!globalThis.__oga?.estado?.() && !!globalThis.__oga?.pilotar, null, {
      timeout: 120000,
    });
    await page.waitForTimeout(4000);
    const hay = await page.evaluate((vista) => {
      globalThis.__oga.ponerVista(vista);
      return globalThis.__oga.gafasDeFisica(true);
    }, VISTA);
    if (!hay) throw new Error("no hay gafas de física con este avión");

    await page.evaluate((caso) => {
      const o = globalThis.__oga;
      const juego = o.juegoParaTrazas();
      const GRADO = Math.PI / 180;
      const acota = (v, a, b) => Math.max(a, Math.min(b, v));
      const alabeoDe = (q) => Math.asin(acota(-2 * (q.x * q.y + q.w * q.z), -1, 1));
      const m = { t0: null, t: 0, integral: 0, parado: false, muestras: [] };
      globalThis.__paresDelBanco = m;
      const a = o.avion();
      const { x, z } = o.estado().position;
      // Bien por encima de la pérdida: lo de un circuito, o 1,3 la Vmc del bimotor; recién despegada, 1,2 la de rotación.
      const v = caso === "motor" ? (a.circuito ?? 60) : caso === "despegue" ? a.rotacion * 1.2 : (a.crucero ?? 55) * 0.8;
      o.colocar(x, o.suelo(x, z) + (caso === "despegue" ? 60 : 1500), z, v);
      o.pilotar((c) => {
        const s = o.estado();
        const t = o.reloj();
        if (m.t0 === null) m.t0 = t;
        const dt = t - m.t0;
        m.t = dt;
        const b = alabeoDe(s.orientation);
        c.engineOn = true;
        const sostenerAltura = () => acota(-0.02 * s.verticalSpeed - 0.5 * s.pitchRate, -1, 1);
        if (caso === "viraje") {
          c.throttle = 0.75;
          c.rudder = 0;
          c.aileron = acota(3 * ((dt < 2 ? 0 : 30 * GRADO) - b) - 1.5 * s.rollRate, -1, 1);
          c.elevator = sostenerAltura();
        } else if (caso === "resbale") {
          c.throttle = 0.75;
          c.rudder = dt < 2 ? 0 : 0.4;
          c.aileron = acota(-3 * b - 1.5 * s.rollRate, -1, 1);
          c.elevator = sostenerAltura();
        } else if (caso === "motor") {
          c.throttle = 1;
          if (dt > 3 && !m.parado) {
            juego.flight.pararMotor(0);
            m.parado = true;
          }
          // El pie sin derrape (el positivo es el aire por la derecha, que el pie derecho quita) y las alas a nivel.
          m.integral = acota(m.integral + (1 / 60) * 2 * s.beta, -1, 1);
          c.rudder = acota(m.integral + 2 * s.beta - 1.5 * s.yawRate, -1, 1);
          c.aileron = acota(-3 * b - 1.5 * s.rollRate, -1, 1);
          c.elevator = sostenerAltura();
        } else {
          // A todo gas, subiendo a 1,2 la de rotación, las alas a nivel y sin tocar el pie.
          c.throttle = 1;
          c.aileron = acota(-3 * b - 1.5 * s.rollRate, -1, 1);
          c.rudder = 0;
          c.elevator = acota(0.05 * (s.airspeed - a.rotacion * 1.2) - 0.5 * s.pitchRate, -1, 1);
        }
        const f = juego.flight.fuerzas();
        const mf = 180;
        m.muestras.push({
          t: +dt.toFixed(2),
          enTierra: s.onGround,
          alabeo: +(b / GRADO).toFixed(1),
          beta: +(s.beta / GRADO).toFixed(2),
          giro: +(s.yawRate / GRADO).toFixed(2),
          v: +s.airspeed.toFixed(1),
          alerones: +((mf * f.alabeoDeLosAlerones) / f.alabeoAFondo).toFixed(1),
          restoAlabeo: +((mf * (f.alabeo - f.alabeoDeLosAlerones)) / f.alabeoAFondo).toFixed(1),
          diedro: +((mf * f.alabeoDelDiedro) / f.alabeoAFondo).toFixed(1),
          timon: +((mf * f.guinadaDelTimon) / f.guinadaAFondo).toFixed(1),
          restoGuinada: +((mf * (f.guinada - f.guinadaDelTimon)) / f.guinadaAFondo).toFixed(1),
          veleta: +((mf * f.guinadaDeLaVeleta) / f.guinadaAFondo).toFixed(1),
          motores: +((mf * f.guinadaDeLosMotores) / f.guinadaAFondo).toFixed(1),
        });
      });
    }, caso);

    const cuando = `globalThis.__paresDelBanco.t >= ${captura}`;
    await page.waitForFunction(cuando, null, { timeout: 120000, polling: "raf" });
    let ruta = null;
    if (CAPTURAS) {
      mkdirSync(CAPTURAS, { recursive: true });
      ruta = `${CAPTURAS}/${caso}-${avion}-${VISTA}-${ANCHO}x${ALTO}.png`;
      await page.screenshot({ path: ruta });
    }
    const leido = await page.evaluate(() => {
      const o = globalThis.__oga;
      const m = globalThis.__paresDelBanco;
      const v = o.juegoParaTrazas().flechasDeFisica.vistaDeLosGiros;
      const u = m.muestras.at(-1);
      // De media en el último segundo: lo que se ve en la captura, sin el temblor de una imagen.
      const ultimas = m.muestras.filter((x) => x.t > u.t - 1);
      const media = (k) => +(ultimas.reduce((s, x) => s + x[k], 0) / ultimas.length).toFixed(1);
      const gl = o.pintor?.()?.getContext?.();
      const dbg = gl?.getExtension("WEBGL_debug_renderer_info");
      o.pilotar(null);
      return {
        ahora: u,
        media: Object.fromEntries(
          ["alerones", "restoAlabeo", "diedro", "timon", "restoGuinada", "veleta", "motores", "beta", "alabeo"].map((k) => [k, media(k)]),
        ),
        aLaVista: {
          alabeo: { mando: v.alabeo.mando.visible, resto: v.alabeo.resto.visible },
          guinada: { mando: v.guinada.mando.visible, resto: v.guinada.resto.visible },
        },
        tarjeta: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "sin nombre",
      };
    });
    const { media: x, aLaVista } = leido;
    let bien = errores.length === 0;
    let dice = "";
    if (caso === "viraje") {
      // Coordinado: sin pie, nada de guiñada que dibujar.
      bien &&= Math.abs(x.restoGuinada) < 4 && !aLaVista.guinada.mando && Math.abs(x.beta) < 2;
      dice = `alabeo ${x.alabeo}°, derrape ${x.beta}°: guiñada del timón ${x.timon}° y del resto ${x.restoGuinada}°; alabeo de los alerones ${x.alerones}° y del resto ${x.restoAlabeo}°`;
    } else if (caso === "resbale") {
      bien &&= x.timon > 60 && x.restoGuinada < -0.85 * x.timon && x.veleta < -0.8 * x.timon && x.alerones < 0 && x.diedro > 0;
      dice = `derrape ${x.beta}°: el timón ${x.timon}° contra el resto ${x.restoGuinada}° (la veleta, ${x.veleta}°); los alerones ${x.alerones}° contra el resto ${x.restoAlabeo}° (el diedro, ${x.diedro}°)`;
    } else if (caso === "motor") {
      bien &&= x.motores < 0 && x.timon > 0 && Math.abs(x.timon + x.restoGuinada) < 0.15 * x.timon && x.motores / x.restoGuinada > 0.8;
      dice = `derrape ${x.beta}°: los motores ${x.motores}° hacia el parado, el resto ${x.restoGuinada}°, y el timón ${x.timon}° contra ellos`;
    } else {
      /*
       * Sin par motor en el modelo, a todo gas no hay guiñada de los motores que
       * pida pie: eso es lo que se mira, motores y timón en cero. El resto de la
       * guiñada es la veleta del derrape que sobra de colocar el avión, y se
       * dice pero no se acota: salió −4,3° en una tirada y 11,8° en otra, con
       * 1,9° de derrape, y un listón puesto ahí mediría la colocación, no el
       * motor.
       */
      bien &&= x.timon === 0 && x.motores === 0;
      dice = `a todo gas, subiendo a ${leido.ahora.v} m/s sin pie: guiñada del resto ${x.restoGuinada}° (los motores, ${x.motores}°), derrape ${x.beta}°`;
    }
    return { caso, avion, vista: VISTA, pantalla: `${ANCHO}x${ALTO}`, ruta, ...leido, errores, bien, dice };
  } finally {
    await contexto.close();
  }
}
