/**
 * **«La yerba al mercado», volada en el juego** (#29, ADR 0037, enmienda H323).
 *
 *     OGA_PUERTO=5696 OGA_GPU=1 node scripts/ver-la-yerba-al-mercado.mjs [carpeta]
 *
 * De Coronel Oviedo a Villarrica mirando afuera. El banco mira en tierra la
 * tarjeta de la presentación y lo que pesa el 172 con la yerba; coloca el
 * avión encima del campo a mil quinientos pies sobre él, con el morro en la
 * recta, pone el automático y deja correr el reloj —por cuatro, `OGA_VECES`:
 * las frases duran lo que duran— hasta cinco kilómetros de Villarrica. Apunta,
 * kilómetro a kilómetro, dónde ve la sierra desde el morro y lo que dice la
 * misión, y saca la vista de la cabina al salir y al llegar. Después **posa
 * el avión en la pista de Villarrica**, parado: el aterrizaje lo vuela el
 * banco del vuelo entero (`OGA_MISION=la-yerba-al-mercado`); aquí solo se
 * mira que la misión se cierra al posarse.
 *
 * Con `OGA_DESVIO=1`, a los ocho kilómetros se va derecho a la punta norte de
 * la sierra hasta ponerse a nueve de ella, y de ahí a Villarrica: es irse
 * hacia la sierra y volver. `OGA_TRAMO` (taguato).
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync } from "node:fs";
import { baseDe } from "./servidor.mjs";

const SALIDA = process.argv[2] ?? "capturas-yerba";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5696);
const TRAMO = process.env.OGA_TRAMO ?? "taguato";
const VECES = Number(process.env.OGA_VECES ?? 4);
const DESVIO = process.env.OGA_DESVIO === "1";
const CON_GPU = process.env.OGA_GPU === "1";
const NOMBRE = `yerba-${TRAMO}${DESVIO ? "-desvio" : ""}`;

mkdirSync(SALIDA, { recursive: true });
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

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

const resultados = [];
const comprobar = (nombre, ok, detalle = "") => {
  resultados.push({ nombre, ok: !!ok });
  console.log(`  ${ok ? "✓" : "✗"} ${nombre}${detalle ? `  —  ${detalle}` : ""}`);
};
const GRADO = Math.PI / 180;
/** La cresta del Ybytyruzú y Villarrica, en el mundo de Coronel Oviedo: los de `content/missions.ts`. */
const SIERRA = [
  { x: 13656, z: 25977 },
  { x: 11550, z: 30837 },
  { x: 13592, z: 33717 },
  { x: 12718, z: 38997 },
  { x: 24765, z: 42867 },
];
const VILLARRICA = { x: -3887, z: 24908 };
const RUMBO = Math.atan2(VILLARRICA.x, -VILLARRICA.z);
const LARGO = Math.hypot(VILLARRICA.x, VILLARRICA.z);

/** El punto de la cresta más cercano, como `puntoMasCercano` de `missions/pilotaje.ts`. */
function cresta(p) {
  let mejor = SIERRA[0];
  let d2 = Infinity;
  for (let i = 0; i + 1 < SIERRA.length; i++) {
    const a = SIERRA[i];
    const b = SIERRA[i + 1];
    const ux = b.x - a.x;
    const uz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * ux + (p.z - a.z) * uz) / (ux * ux + uz * uz)));
    const q = { x: a.x + t * ux, z: a.z + t * uz };
    const e = (q.x - p.x) ** 2 + (q.z - p.z) ** 2;
    if (e < d2) {
      d2 = e;
      mejor = q;
    }
  }
  return mejor;
}
const marcacion = (rumbo, p, q) => {
  const g = (Math.atan2(q.x - p.x, -(q.z - p.z)) - rumbo) / GRADO;
  return ((((g + 180) % 360) + 360) % 360) - 180;
};

const leer = (page) =>
  page.evaluate(() => {
    const o = globalThis.__oga;
    const j = o.juegoParaTrazas();
    const s = o.estado();
    return {
      x: s.position.x,
      y: s.position.y,
      z: s.position.z,
      rumbo: s.heading,
      enElSuelo: s.onGround,
      sobreElSuelo: s.heightAboveGround,
      verdadera: s.airspeed,
      mision: o.mision(),
      pilotaje: o.pilotaje(),
      dibujo: o.tarjeta?.()?.dibujo ?? null,
      tarjeta: document.querySelector(".senal")?.textContent?.replace(/\s+/g, " ").trim() ?? "",
      masa: j.masaDeAhora(),
      combustible: j.depositoParaBanco?.kilos ?? null,
      centrado: o.centrado?.().juego ?? null,
      viento: j.vientoAqui?.aire ?? { x: 0, z: 0 },
      reloj: j.clock?.elapsedTime ?? 0,
    };
  });

let codigo = 0;
try {
  console.log(`\n${NOMBRE}`);
  // En castellano paraguayo, el idioma del producto: la tarjeta se lee como la lee quien juega.
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, hasTouch: false, locale: "es-PY" });
  const page = await contexto.newPage();
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message.slice(0, 200)));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(
    `${BASE}/?escenario=coronel-oviedo&destino=villarrica&hora=12&tramo=${TRAMO}&avion=jaz-20&mision=la-yerba-al-mercado`,
  );
  await page.waitForFunction(() => globalThis.__oga?.mision?.()?.id === "la-yerba-al-mercado", null, { timeout: 180000 });
  const tarjetaGrafica = await page.evaluate(() => {
    const g = document.createElement("canvas").getContext("webgl");
    const i = g?.getExtension("WEBGL_debug_renderer_info");
    return i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : "sin WebGL";
  });
  console.log(`    tarjeta: ${tarjetaGrafica}`);
  const foto = async (n) => {
    const ruta = `${SALIDA}/${NOMBRE}-${n}.png`;
    await page.screenshot({ path: ruta });
    console.log(`    foto: ${ruta}`);
  };

  // **La presentación, en tierra**: la tarjeta del camino, mientras dura su frase.
  let r = await leer(page);
  for (let i = 0; i < 40 && r.dibujo !== "yerba-camino"; i++) {
    await pausa(250);
    r = await leer(page);
  }
  comprobar("en tierra, la tarjeta de la presentación: los dos campos, el camino y la sierra", r.enElSuelo && r.dibujo === "yerba-camino", `${r.dibujo} «${r.tarjeta.slice(0, 90)}»`);
  await foto("01-tarjeta-en-tierra");
  const dichoAlEmpezar = (r.mision?.dicho ?? []).map((d) => d.que);
  comprobar("y la presentación dicha por quien la dice en este peldaño", dichoAlEmpezar.some((d) => /mission\.yerba\.(tripulacion\.)?presenta/.test(d)), dichoAlEmpezar.join(" · "));
  /*
   * Espera a que el campo de destino esté montado: sin él, la misión no sabe
   * adónde mirar. El sitio de la misión no sirve para saberlo: en tierra, la
   * aguja de un avión busca su cabecera y no mira por delante. Lo que sí sale
   * es la sierra, que se arma en cuanto hay destino.
   */
  await page.waitForFunction(() => globalThis.__oga.pilotaje() != null, null, { timeout: 120000 });
  r = await leer(page);
  const sinCombustible = r.masa - (r.combustible ?? 0);
  console.log(`    en tierra: ${Math.round(r.masa)} kg, ${Math.round(r.combustible ?? 0)} de combustible, centrado ${((r.centrado ?? 0) * 100).toFixed(1)} cm hacia la cola del de su ficha`);
  comprobar("el 172 pesa con la yerba lo que su ficha sin combustible, a unos kilos", Math.abs(sinCombustible - 961) < 2, `${sinCombustible.toFixed(1)} kg sin combustible (911 de avión y gente y 50 de yerba)`);
  comprobar("y la yerba en la bodega corre el centro hacia la cola", (r.centrado ?? 0) > 0.005, `${((r.centrado ?? 0) * 100).toFixed(1)} cm`);

  // **El camino, colocado**: encima del campo, a mil quinientos pies sobre él y con el morro en la recta.
  const suelo = await page.evaluate(() => globalThis.__oga.juegoParaTrazas().terrain.sampleSurface(0, 0));
  const alto = suelo + 1500 * 0.3048;
  await page.evaluate(([y, rumbo]) => {
    const o = globalThis.__oga;
    const c = o.controles();
    c.engineOn = true;
    c.brakes = 0;
    c.flaps = 0;
    c.throttle = 0.75;
    o.colocar(0, y, 0, 52, rumbo);
  }, [alto, RUMBO]);
  await page.evaluate(() => globalThis.__oga.pilotoAutomatico(true));
  const alAutomatico = (rumbo) =>
    page.evaluate((h) => {
      const j = globalThis.__oga.juegoParaTrazas();
      if (j.objetivos) j.objetivos.rumbo = h;
    }, rumbo);
  await alAutomatico(RUMBO);
  // Desde la cabina, que es lo que se aprende a leer: la sierra al salir, a 37° del morro, en el borde izquierdo.
  const vista = await page.evaluate(() => globalThis.__oga.ponerVista("cockpit"));
  console.log(`    vista: ${vista}`);
  await pausa(1500);
  await foto("02-al-salir");
  const puestas = await page.evaluate((v) => globalThis.__oga.acelerar(v), VECES);
  console.log(`    reloj por ${puestas}, a ${Math.round(alto)} m (el campo a ${Math.round(suelo)})`);

  /*
   * **Por dónde**: la recta, o con el desvío, a los ocho kilómetros derecho a
   * la punta norte de la sierra hasta nueve kilómetros de ella, y de ahí a
   * Villarrica. El morro se va poniendo hacia el punto de cada tramo.
   */
  const punta = SIERRA[0];
  const ocho = { x: (VILLARRICA.x * 8000) / LARGO, z: (VILLARRICA.z * 8000) / LARGO };
  let tramo = DESVIO ? "a-ocho" : "recta";
  const muestras = [];
  let fotoIzquierda = false;
  let masApartado = 0;
  const fin = Date.now() + 15 * 60000;
  while (Date.now() < fin) {
    await pausa(500);
    r = await leer(page);
    const aqui = { x: r.x, z: r.z };
    const aVillarrica = Math.hypot(VILLARRICA.x - r.x, VILLARRICA.z - r.z);
    if (tramo === "a-ocho" && Math.hypot(ocho.x - r.x, ocho.z - r.z) < 400) tramo = "a-la-sierra";
    if (tramo === "a-la-sierra" && Math.hypot(punta.x - r.x, punta.z - r.z) < 9000) tramo = "a-villarrica";
    const hacia = tramo === "a-ocho" ? ocho : tramo === "a-la-sierra" ? punta : VILLARRICA;
    const morro = tramo === "recta" ? RUMBO : Math.atan2(hacia.x - r.x, -(hacia.z - r.z));
    await alAutomatico(morro);
    const q = cresta(aqui);
    const lado = (r.x * -VILLARRICA.z + r.z * VILLARRICA.x) / LARGO;
    masApartado = Math.max(masApartado, Math.abs(lado));
    muestras.push({
      km: ((r.x * VILLARRICA.x + r.z * VILLARRICA.z) / LARGO) / 1000,
      lado,
      sierra: Math.hypot(q.x - r.x, q.z - r.z),
      marc: marcacion(r.rumbo, aqui, q),
      dest: marcacion(r.rumbo, aqui, VILLARRICA),
      y: r.y,
      v: r.verdadera,
      tramo,
    });
    if (!fotoIzquierda && (r.pilotaje ?? []).some((s) => s.que === "izquierda")) {
      fotoIzquierda = true;
      // Y girando la cabeza a la izquierda, que es donde está: un arrastre a la derecha gira la cabeza a la izquierda.
      await page.evaluate(() => globalThis.__oga.juegoParaTrazas().mirada?.arrastrar?.(1.1, 0));
      await pausa(700);
      await foto("03-la-sierra-a-la-izquierda");
      await page.evaluate(() => globalThis.__oga.juegoParaTrazas().mirada?.soltar?.());
    }
    if (aVillarrica < 4500 || r.enElSuelo) break;
  }
  await page.evaluate(() => globalThis.__oga.acelerar(1));
  await pausa(800);
  r = await leer(page);
  await foto("04-llegando");
  // Kilómetro a kilómetro, lo que se vio.
  let ultimoKm = -1;
  for (const m of muestras) {
    const km = Math.floor(m.km);
    if (km === ultimoKm) continue;
    ultimoKm = km;
    console.log(
      `    km ${m.km.toFixed(1).padStart(4)} (${m.tramo}): de la recta ${(m.lado / 1000).toFixed(2)} km; la sierra a ${(m.sierra / 1000).toFixed(1)} km, ${m.marc.toFixed(0)}° del morro; Villarrica ${m.dest.toFixed(0)}°; ${Math.round(m.y)} m, ${(m.v / 0.514444).toFixed(0)} kt`,
    );
  }
  const vistos = (r.pilotaje ?? []).map((s) => `${s.que} (sierra a ${(s.distancia / 1000).toFixed(1)} km y ${s.marcacion.toFixed(0)}°, Villarrica ${s.destino.toFixed(0)}°)`);
  console.log(`    cuadros dichos: ${vistos.join(" · ") || "ninguno"}`);
  const dicho = (r.mision?.dicho ?? []).map((d) => `${d.cuando}s ${d.quien}:${d.que}`);
  console.log(`    lo dicho: ${dicho.join(" · ")}`);
  const ques = (r.pilotaje ?? []).map((s) => s.que);
  if (DESVIO) {
    comprobar("yéndose a la sierra: adelante al salir, delante al irse y a la izquierda al volver", ques.join(",") === "adelante,delante,izquierda", ques.join(", "));
  } else {
    comprobar("por la recta: la sierra adelante a la izquierda al salir y a la izquierda al llegar, y nada más", ques.join(",") === "adelante,izquierda", ques.join(", "));
    comprobar("y el automático no se aparta de la recta", masApartado < 1500, `${(masApartado / 1000).toFixed(2)} km como mucho`);
  }
  comprobar(
    "cada cuadro, dicho por quien lo dice en este peldaño",
    ques.every((q) => dicho.some((d) => new RegExp(`mission\\.yerba\\.(tripulacion\\.)?${q}$`).test(d))),
    dicho.filter((d) => /yerba/.test(d)).join(" · "),
  );

  // **Y posado en Villarrica**, parado en el centro de la pista: la misión se cierra.
  await page.evaluate(([x, z]) => {
    const o = globalThis.__oga;
    const j = o.juegoParaTrazas();
    const y = j.terrain.sampleSurface(x, z);
    // Con el morro por la pista: la 35 de Villarrica corre a 333° verdaderos.
    o.colocar(x, y + 0.1, z, 0, (333 * Math.PI) / 180);
    o.pilotoAutomatico(false);
  }, [VILLARRICA.x, VILLARRICA.z]);
  const hasta = Date.now() + 30000;
  while (Date.now() < hasta) {
    await pausa(500);
    r = await leer(page);
    if (r.mision?.terminada) break;
  }
  await pausa(2500);
  r = await leer(page);
  const dichoFin = (r.mision?.dicho ?? []).map((d) => `${d.quien}:${d.que}`);
  comprobar("posado en Villarrica, la misión se cumple y se cierra", r.mision?.terminada === true && dichoFin.some((d) => /mission\.yerba\.(tripulacion\.)?cierre/.test(d)), dichoFin.slice(-3).join(" · "));
  await foto("05-villarrica");
  if (errores.length) console.log(`    errores de la página: ${errores.slice(0, 3).join(" | ")}`);
  comprobar("sin errores en la página", errores.length === 0);
  await contexto.close();
} catch (e) {
  console.log(`  ✗ ${e.message}`);
  codigo = 1;
} finally {
  await navegador.close();
  await server.close();
}
const mal = resultados.filter((x) => !x.ok).length;
console.log(`\n  ${resultados.length - mal} de ${resultados.length}\n`);
process.exit(codigo || (mal ? 1 : 0));
