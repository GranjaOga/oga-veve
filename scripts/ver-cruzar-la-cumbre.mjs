/**
 * **Cruzar la cumbre**, los tres caminos volados en el juego con el día de la
 * misión (#29, ADR 0037, enmienda H320): de Los Rodeos a Tenerife Sur con el
 * alisio de diciembre, por arriba, por la costa y bajo por la ladera de abajo
 * del viento. De cada uno, lo que da el aire: lo que sube y baja la onda y la
 * ladera, el meneo, lo que sacuden el salto de la capa de abajo y el rotor, las
 * ges, y dónde; y lo que dijo la misión, por dónde cruzó la raya y si explicó
 * el meneo.
 *
 * Cada camino, en su página y con la misión puesta, para que lo que se
 * explica una vez por vuelo se mida en cada uno. El avión se coloca al
 * principio de cada tramo, a su altura y con el morro en su rumbo, con el
 * automático puesto, el tren dentro y el gas que sostiene; el reloj, a ×4.
 *
 * - **Por arriba**: la recta, a 6500 pies.
 * - **Por el lado**: sale hacia el este por encima de Santa Cruz a 1000 m, y
 *   baja por la costa este sobre el mar a 1500 pies hasta frente a la 07.
 * - **Bajo**: la recta por tramos de dos kilómetros, cada uno a mil pies sobre
 *   lo más alto de su suelo; y al acabar, sube a 6500 pies, que es lo que se
 *   hace para salir del meneo.
 *
 * Las ges, sin los diez primeros segundos de cada tramo: colocar el avión da
 * un tirón que el automático recoge, y no es del aire.
 *
 * Uso:
 *     OGA_PUERTO=5693 OGA_GPU=1 node scripts/ver-cruzar-la-cumbre.mjs [carpeta]
 *
 * `OGA_CAMINOS=arriba,bajo` vuela solo esos.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";
import { gasQueSostiene } from "./motor-del-banco.mjs";

const PUERTO = Number(process.env.OGA_PUERTO ?? 5693);
const AVION = process.env.OGA_AVION ?? "jaz-40";
const VECES = Number(process.env.OGA_VECES ?? 4);
const CON_GPU = process.env.OGA_GPU === "1";
const SALIDA = process.argv[2] ?? null;
const CAMINOS = (process.env.OGA_CAMINOS ?? "arriba,lado,bajo").split(",");
if (SALIDA) mkdirSync(SALIDA, { recursive: true });
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const PIE = 0.3048;
const NUDO = 0.514444;
/** Tenerife Sur en el mundo de Los Rodeos: ver `TENERIFE_SUR_DESDE_LOS_RODEOS`. */
const SUR = { x: -22599, z: 48737 };

const resultados = [];
const comprobar = (nombre, ok, detalle = "") => {
  resultados.push({ nombre, ok: !!ok });
  console.log(`  ${ok ? "✓" : "✗"} ${nombre}${detalle ? `  —  ${detalle}` : ""}`);
};

/** Los tramos de cada camino: de dónde a dónde y a qué altura sobre el agua (o sobre lo más alto del suelo). */
const recta = (desde, hasta) => ({
  a: { x: SUR.x * desde, z: SUR.z * desde },
  b: { x: SUR.x * hasta, z: SUR.z * hasta },
});
const CAMINO = {
  arriba: [{ ...recta(0.05, 0.9), alto: 6500 * PIE }],
  lado: [
    { a: { x: 2000, z: 500 }, b: { x: 9000, z: 2000 }, alto: 1000 },
    { a: { x: 9000, z: 2000 }, b: { x: 12000, z: 8000 }, alto: 1500 * PIE },
    { a: { x: 12000, z: 8000 }, b: { x: 2000, z: 24000 }, alto: 1500 * PIE },
    { a: { x: 2000, z: 24000 }, b: { x: -8000, z: 40000 }, alto: 1500 * PIE },
    { a: { x: -8000, z: 40000 }, b: { x: -13000, z: 43200 }, alto: 1500 * PIE },
  ],
  bajo: Array.from({ length: 22 }, (_, i) => ({ ...recta(0.05 + i * 0.037, 0.05 + (i + 1) * 0.037), sobre: 1000 * PIE })),
};

const server = await createServer({
  root: process.cwd(),
  server: { port: PUERTO, hmr: false, watch: null, strictPort: true },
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

const todo = {};
let codigo = 0;
try {
  for (const nombre of CAMINOS) {
    console.log(`\n  ── ${nombre} ──`);
    const contexto = await navegador.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    const page = await contexto.newPage();
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message.slice(0, 200)));
    await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
    await page.goto(`${BASE}/?escenario=tenerife-norte&destino=tenerife-sur&hora=12&tramo=taguato&avion=${AVION}&mision=cruzar-la-cumbre`);
    await page.waitForFunction(() => globalThis.__oga?.mision?.()?.id === "cruzar-la-cumbre" && globalThis.__oga?.onda?.()?.listo, null, {
      timeout: 240000,
    });
    await pausa(3000);
    const dia = await page.evaluate(() => {
      const o = globalThis.__oga;
      const onda = o.onda();
      const g = document.createElement("canvas").getContext("webgl");
      const i = g?.getExtension("WEBGL_debug_renderer_info");
      return {
        viento: onda.viento,
        n: onda.n,
        inversion: onda.inversion,
        tarjeta: i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : "sin WebGL",
        dicho: o.juegoParaTrazas().loDeLaMision.map((d) => d.que),
      };
    });
    const kt = Math.hypot(dia.viento.x, dia.viento.z) / NUDO;
    const de = ((Math.atan2(-dia.viento.x, dia.viento.z) * 180) / Math.PI + 360) % 360;
    console.log(`    tarjeta: ${dia.tarjeta}`);
    comprobar(
      "el día de la misión: el alisio del 030 a 17 kt y la inversión de diciembre",
      Math.abs(kt - 17) < 0.6 && Math.abs(de - 30) < 2 && dia.inversion && Math.round(dia.inversion.base) === 1379,
      `del ${de.toFixed(0)} a ${kt.toFixed(1)} kt, N ${dia.n.toFixed(4)}, inversión ${dia.inversion ? `${Math.round(dia.inversion.base)} m + ${Math.round(dia.inversion.grosor)} m` : "ninguna"}`,
    );
    const techo = dia.inversion ? dia.inversion.base + dia.inversion.grosor : 0;

    await page.keyboard.press("Shift");
    const muestras = [];
    const tramos = CAMINO[nombre];
    let largo = 0;
    for (const [i, t] of tramos.entries()) {
      const dx = t.b.x - t.a.x;
      const dz = t.b.z - t.a.z;
      const L = Math.hypot(dx, dz);
      const rumbo = Math.atan2(dx, -dz);
      const alto =
        t.alto ??
        (await page.evaluate(
          ([a, b, sobre]) => {
            const o = globalThis.__oga;
            let max = 0;
            for (let s = 0; s <= 1; s += 0.02) max = Math.max(max, o.suelo(a.x + (b.x - a.x) * s, a.z + (b.z - a.z) * s));
            return max + sobre;
          },
          [t.a, t.b, t.sobre],
        ));
      await page.evaluate(
        ([x, y, z, rumbo, pies]) => {
          const o = globalThis.__oga;
          const c = o.controles();
          c.engineOn = true;
          c.brakes = 0;
          c.flaps = 0;
          c.throttle = 0.75;
          o.colocar(x, y, z, 75, rumbo);
          o.pilotoAutomatico(true);
          o.ponerVentanillaAlt?.(pies);
          const j = o.juegoParaTrazas();
          if (j.objetivos) j.objetivos.rumbo = rumbo;
        },
        [t.a.x, alto, t.a.z, rumbo, alto / PIE],
      );
      await pausa(300);
      await page.evaluate(() => {
        globalThis.__oga.controles().tren = 0;
      });
      if (i === 0) await gasQueSostiene(page);
      const r = await page.evaluate(
        async ([ax, az, dx, dz, L, veces, techo]) => {
          const o = globalThis.__oga;
          o.acelerar(veces);
          const out = [];
          for (let k = 0; k < 4000; k++) {
            await new Promise((res) => setTimeout(res, 250));
            o.controles().tren = 0;
            const e = o.estado();
            const p = e.position;
            const s = ((p.x - ax) * dx + (p.z - az) * dz) / L;
            const onda = o.onda();
            const l = o.sacudeLaLadera();
            out.push({
              x: p.x,
              z: p.z,
              s,
              y: p.y,
              suelo: o.suelo(p.x, p.z),
              salto: l.salto,
              rotor: l.rotor,
              meneo: onda.meneo,
              onda: onda.subeAhora,
              ladera: o.ladera().subeAhora,
              vs: e.velocity.y,
              g: e.loadFactor,
              ias: e.airspeed,
              enElSuelo: e.onGround,
              // Los diez primeros segundos de cada tramo, el automático recogiendo el avión recién colocado.
              asentado: k * 0.25 * veces >= 10,
            });
            if (s >= L || e.onGround) break;
          }
          o.acelerar(1);
          return out;
        },
        [t.a.x, t.a.z, dx, dz, L, VECES, techo],
      );
      for (const m of r) muestras.push({ ...m, km: (largo + m.s) / 1000, tramo: i });
      largo += L;
      if (r.at(-1)?.enElSuelo) {
        comprobar(`${nombre}: el tramo ${i} acaba en el aire`, false, "tocó el suelo");
        break;
      }
    }
    // Bajo: al acabar, sube a 6500 pies, que es lo que se hace para salir del meneo.
    if (nombre === "bajo") {
      await page.evaluate((pies) => globalThis.__oga.ponerVentanillaAlt?.(pies), 6500);
      await page.evaluate(async (veces) => {
        const o = globalThis.__oga;
        o.acelerar(veces);
        for (let k = 0; k < 600; k++) {
          await new Promise((res) => setTimeout(res, 250));
          o.controles().tren = 0;
          if (o.estado().position.y > 6400 * 0.3048) break;
        }
        await new Promise((res) => setTimeout(res, 3000));
        o.acelerar(1);
      }, VECES);
    }
    const fin = await page.evaluate(() => {
      const o = globalThis.__oga;
      return { cruce: o.cruce(), dicho: o.juegoParaTrazas().loDeLaMision.map((d) => `${d.que}@${d.cuando}`) };
    });
    if (SALIDA) await page.screenshot({ path: `${SALIDA}/cruzar-${nombre}.png` });

    // Por kilómetros: lo que da el aire en cada tramo de 2 km del camino.
    const filas = [];
    const km = Math.ceil(Math.max(...muestras.map((m) => m.km)));
    for (let a = 0; a < km; a += 2) {
      const t = muestras.filter((m) => m.km >= a && m.km < a + 2);
      if (!t.length) continue;
      const max = (k) => Math.max(...t.map((m) => m[k]));
      const min = (k) => Math.min(...t.map((m) => m[k]));
      const media = (k) => t.reduce((x, m) => x + m[k], 0) / t.length;
      // Las ges, sin los arranques de cada tramo: colocar el avión da un tirón que no es del aire.
      const g = t.filter((m) => m.asentado).map((m) => m.g);
      filas.push({
        km: a,
        y: Math.round(media("y")),
        sobre: Math.round(media("y") - media("suelo")),
        salto: +max("salto").toFixed(2),
        rotor: +max("rotor").toFixed(2),
        meneo: +max("meneo").toFixed(2),
        ondaMin: +min("onda").toFixed(2),
        ondaMax: +max("onda").toFixed(2),
        laderaMin: +min("ladera").toFixed(2),
        laderaMax: +max("ladera").toFixed(2),
        gMin: g.length ? +Math.min(...g).toFixed(2) : null,
        gMax: g.length ? +Math.max(...g).toFixed(2) : null,
      });
    }
    for (const f of filas)
      console.log(
        `    ${String(f.km).padStart(3)}-${String(f.km + 2).padEnd(3)} km · ${String(f.y).padStart(4)} m (${String(f.sobre).padStart(4)} sobre el suelo) · ` +
          `salto ${f.salto.toFixed(2)} rotor ${f.rotor.toFixed(2)} meneo ${f.meneo.toFixed(2)} · onda ${f.ondaMin} a ${f.ondaMax} · ladera ${f.laderaMin} a ${f.laderaMax} · g ${f.gMin} a ${f.gMax}`,
      );
    const resumen = {
      km: +(largo / 1000).toFixed(1),
      muestras: muestras.length,
      saltoMax: +Math.max(...muestras.map((m) => m.salto)).toFixed(2),
      rotorMax: +Math.max(...muestras.map((m) => m.rotor)).toFixed(2),
      meneoMax: +Math.max(...muestras.map((m) => m.meneo)).toFixed(2),
      ondaMin: +Math.min(...muestras.map((m) => m.onda)).toFixed(2),
      ondaMax: +Math.max(...muestras.map((m) => m.onda)).toFixed(2),
      gMin: +Math.min(...muestras.filter((m) => m.asentado).map((m) => m.g)).toFixed(2),
      gMax: +Math.max(...muestras.filter((m) => m.asentado).map((m) => m.g)).toFixed(2),
      conSalto: muestras.filter((m) => m.salto >= 0.4).length,
      dondeSalto: [...new Set(muestras.filter((m) => m.salto >= 0.4).map((m) => Math.floor(m.km)))],
      cruce: fin.cruce,
      dicho: fin.dicho,
    };
    console.log(`    ${JSON.stringify(resumen)}`);
    todo[nombre] = { resumen, filas };
    const dijo = (q) => fin.dicho.some((d) => d.startsWith(q));
    if (nombre === "arriba") {
      comprobar("por arriba: cruza la raya por arriba y se felicita", fin.cruce?.caminos?.[0] === "arriba" && dijo("cruce:cruce:arriba"), fin.cruce?.caminos?.join(","));
      comprobar("por arriba: ni salto ni rotor", resumen.saltoMax === 0 && resumen.rotorMax === 0, `salto ${resumen.saltoMax}, rotor ${resumen.rotorMax}`);
      comprobar("por arriba: sin explicar meneo", !dijo("cruce:meneo"));
    }
    if (nombre === "lado") {
      comprobar("por el lado: cruza la raya sobre el mar y se felicita", fin.cruce?.caminos?.[0] === "lado" && dijo("cruce:cruce:lado"), fin.cruce?.caminos?.join(","));
      const sobreElMar = muestras.filter((m) => m.tramo >= 2);
      comprobar(
        "por el lado: sobre el mar, sin salto",
        Math.max(...sobreElMar.map((m) => m.salto)) < 0.4,
        `lo más, ${Math.max(...sobreElMar.map((m) => m.salto)).toFixed(2)} sobre el mar; ${Math.max(...muestras.filter((m) => m.tramo < 2).map((m) => m.salto)).toFixed(2)} al salir por Santa Cruz`,
      );
    }
    if (nombre === "bajo") {
      comprobar("bajo: el salto sacude por encima de lo ligero", resumen.saltoMax >= 0.4, `lo más ${resumen.saltoMax} m/s, en ${resumen.conSalto} muestras, km ${resumen.dondeSalto.join(", ")}`);
      comprobar("bajo: la instructora explica el meneo", dijo("cruce:meneo"));
      comprobar("bajo: cruza la raya bajo", fin.cruce?.caminos?.[0] === "bajo", fin.cruce?.caminos?.join(","));
      comprobar("bajo: al subir por encima de la capa, se felicita la salida", dijo("cruce:salio"));
    }
    comprobar(`${nombre}: sin errores en la página`, errores.length === 0, errores.join(" | "));
    await contexto.close();
  }
} catch (e) {
  console.log(`  ✗ ${e instanceof Error ? e.stack : e}`);
  codigo = 1;
} finally {
  await navegador.close();
  await server.close();
}
if (SALIDA) writeFileSync(`${SALIDA}/cruzar-la-cumbre.json`, JSON.stringify(todo, null, 1));
const fallos = resultados.filter((r) => !r.ok).length;
console.log(`\n  ${resultados.length - fallos} de ${resultados.length}${fallos ? `, ${fallos} fallos` : ""}\n`);
process.exit(codigo || fallos ? 1 : 0);
