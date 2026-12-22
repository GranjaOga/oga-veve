/**
 * **«El Chaco a estima», volado en el juego** (#29, ADR 0037, enmiendas H317 y
 * H325).
 *
 *     OGA_PUERTO=5695 OGA_GPU=1 node scripts/ver-el-chaco-a-estima.mjs [carpeta]
 *
 * De Mariscal Estigarribia a Bahía Negra con el rumbo del cronómetro: el banco
 * mira lo que se esconde en tierra, despega colocando el avión encima del
 * campo a la altura del plan, pone el automático en el rumbo de la tarjeta y
 * deja correr el reloj —por dieciséis, `OGA_VECES`— hasta que se ve el río.
 * Mide lo que se separa de la recta con el viento del modelo, dónde queda
 * Bahía Negra al ver el río y si el GPS vuelve. Después **posa el avión en la
 * pista de Bahía Negra**, parado: el aterrizaje lo vuela el banco del vuelo
 * entero (`OGA_MISION=el-chaco-a-estima`); aquí solo se mira que la misión se
 * cierra al posarse.
 *
 * Con `OGA_SIN_CORREGIR=1`, el morro en la recta, sin corregir: es lo que
 * empuja el viento, que con el del sitio lleva al Paraguay al sur del pueblo.
 * Con `OGA_AL_OTRO_LADO=1`, la misma deriva hacia el otro lado: el morro
 * apartado de la recta el doble de la corrección, y del lado contrario, que
 * deja el avión al norte lo mismo que el viento lo deja al sur; lo primero es
 * el río Negro, la frontera con Bolivia (H325). `OGA_AVION` (jaz-20 o jaz-25,
 * los dos que llevan el plan desde la H327), `OGA_TRAMO` (taguato).
 *
 * Y antes de volar, **el plan que enseña el juego** (H327): en el hangar, la
 * ficha de Bahía Negra con su alternativo, Fuerte Olimpo, y su carga; y en el
 * vuelo, el alternativo montado y el depósito lleno para ese plan.
 */
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync } from "node:fs";
import { baseDe } from "./servidor.mjs";

const SALIDA = process.argv[2] ?? "capturas-chaco";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5695);
const AVION = process.env.OGA_AVION ?? "jaz-20";
const TRAMO = process.env.OGA_TRAMO ?? "taguato";
const VECES = Number(process.env.OGA_VECES ?? 16);
const SIN_CORREGIR = process.env.OGA_SIN_CORREGIR === "1";
const AL_OTRO_LADO = process.env.OGA_AL_OTRO_LADO === "1";
const CON_GPU = process.env.OGA_GPU === "1";
const NOMBRE = `chaco-${AVION}-${TRAMO}${SIN_CORREGIR ? "-sin-corregir" : AL_OTRO_LADO ? "-al-otro-lado" : ""}`;
/** Lo que se espera ver primero: el Paraguay, o el río Negro si el avión se fue al norte. */
const RIO_ESPERADO = AL_OTRO_LADO ? "rioNegro" : "rio";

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
const NUDO = 0.514444;
const grados = (r) => ((r / GRADO) % 360 + 360) % 360;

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
      verdadera: s.airspeed,
      e: o.estimaDeLaMision(),
      mision: o.mision(),
      viento: j.vientoAqui?.aire ?? { x: 0, z: 0 },
      reloj: j.clock?.elapsedTime ?? 0,
      tarjeta: document.querySelector(".senal")?.textContent?.replace(/\s+/g, " ").trim() ?? "",
      // La barra del trayecto de la tarjeta de casa, y lo que dice debajo: sin GPS, ni barra ni millas.
      trayecto: (() => {
        const b = document.querySelector('[data-hud="trayecto"]');
        return !!b && !b.hidden && getComputedStyle(b).visibility !== "hidden";
      })(),
      glosa: document.querySelector('[data-hud="home-gloss"]')?.textContent ?? "",
      // La posición del tren, de 0 dentro a 1 fuera: la que vuela el modelo.
      tren: o.controles().tren,
      // La GS del cuadro: la cifra y si se ve. Ver `loQueDaElGps`.
      gs: (() => {
        const g = document.querySelector('[data-cristal="gs"]');
        const barra = document.querySelector('[data-cristal="rodaje"]');
        return g
          ? { texto: g.textContent ?? "", visible: g.getAttribute("visibility") !== "hidden", barra: barra?.getAttribute("visibility") === "visible" }
          : null;
      })(),
      dibujo: o.tarjeta?.()?.dibujo ?? null,
    };
  });

/** Lo apartado de la recta, m: positivo a la derecha mirando por ella. */
const deLado = (p, plan) => {
  const rx = Math.sin(plan.curso);
  const rz = -Math.cos(plan.curso);
  return (p.x - plan.x) * -rz + (p.z - plan.z) * rx;
};

let codigo = 0;
try {
  console.log(`\n${NOMBRE}`);
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, hasTouch: false });
  const errores = [];

  /*
   * **El plan en el hangar** (H327): Estigarribia, este avión y la pantalla de
   * a dónde se va. La ficha de Bahía Negra lleva el alternativo como en un
   * plan de vuelo, «ALTN» y el indicativo, y la carga del plan entero.
   */
  {
    // En su propio contexto: lo que el hangar recuerda no se cuela en el vuelo, que va por la dirección.
    const delHangar = await navegador.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, hasTouch: false });
    const hangar = await delHangar.newPage();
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
    await hangar.click('[data-sitio="estigarribia"]');
    await alInicio();
    await hangar.click('[data-pantalla="conque"]');
    await hangar.click(`[data-avion="${AVION}"]`);
    await alInicio();
    await hangar.click('[data-pantalla="adonde"]');
    const ficha = 'button.ficha--destino[data-destino="bahia-negra"]';
    // Se lee y se fotografía sin tocarla: al elegirla, la pantalla vuelve al inicio.
    await hangar.waitForSelector(ficha, { timeout: 10000 });
    await pausa(600);
    const dice = (await hangar.locator(ficha).first().textContent())?.replace(/\s+/g, " ").trim() ?? "";
    const tarjetaDelHangar = await hangar.evaluate(() => {
      const g = document.createElement("canvas").getContext("webgl");
      const i = g?.getExtension("WEBGL_debug_renderer_info");
      return i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : "sin WebGL";
    });
    console.log(`    hangar, tarjeta: ${tarjetaDelHangar}`);
    comprobar("en el hangar, la ficha de Bahía Negra lleva de alternativo Fuerte Olimpo", /ALTN SGOL/.test(dice), `«${dice}»`);
    const ruta = `${SALIDA}/${NOMBRE}-00-hangar-el-plan.png`;
    await hangar.locator(ficha).first().scrollIntoViewIfNeeded();
    await hangar.screenshot({ path: ruta });
    console.log(`    foto: ${ruta}`);
    await delHangar.close();
  }

  const page = await contexto.newPage();
  page.on("pageerror", (e) => errores.push(e.message.slice(0, 200)));
  await page.addInitScript(() => localStorage.setItem("oga-veve:teclas-vistas", "1"));
  await page.goto(
    `${BASE}/?escenario=estigarribia&destino=bahia-negra&hora=12&tramo=${TRAMO}&avion=${AVION}&mision=el-chaco-a-estima`,
  );
  await page.waitForFunction(() => globalThis.__oga?.estimaDeLaMision?.()?.plan != null, null, { timeout: 180000 });
  await pausa(4000);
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

  let r = await leer(page);
  const plan = r.e.plan;
  console.log(
    `    plan: HDG ${plan.rumboMagnetico} (verdadero ${grados(plan.rumbo).toFixed(1)}°, curso ${grados(plan.curso).toFixed(1)}°, corrección ${plan.correccion.toFixed(1)}°), ` +
      `${(plan.lejos / 1000).toFixed(1)} km, ${(plan.tiempo / 60).toFixed(1)} min, verdadera ${(plan.velocidad / NUDO).toFixed(0)} kt a ${Math.round(r.e.crucero)} m, ` +
      `sobre el suelo ${(plan.suelo / NUDO).toFixed(0)} kt; sin corregir se iría ${(plan.sinCorregir / 1000).toFixed(1)} km`,
  );
  // **Y en el vuelo, el mismo plan**: Fuerte Olimpo montado y de alternativo, y el depósito con lo que pide.
  const enRuta = await page.evaluate(() => {
    const o = globalThis.__oga;
    return { ruta: o.rutaDelVuelo(), campos: o.destinosDelVuelo().campos, carga: o.cargaDelTramo(), deposito: o.combustible() };
  });
  comprobar(
    "en el vuelo, el alternativo es Fuerte Olimpo y está montado",
    enRuta.ruta.alterno === "fuerte-olimpo" && enRuta.campos.includes("fuerte-olimpo"),
    `alternativo ${enRuta.ruta.alterno}; campos ${enRuta.campos.join(", ")}`,
  );
  comprobar(
    "y sale con el plan entero en el depósito",
    enRuta.deposito.kilos >= enRuta.carga - 0.5 && enRuta.carga <= enRuta.deposito.cabe,
    `${enRuta.deposito.kilos.toFixed(1)} kg a bordo, el plan ${enRuta.carga.toFixed(1)}, caben ${enRuta.deposito.cabe.toFixed(0)}`,
  );
  comprobar("la misión es «El Chaco a estima», en tierra y sin empezar el reloj", r.mision?.id === "el-chaco-a-estima" && r.enElSuelo && r.e.fase === "enTierra", `${r.mision?.id} · ${r.e.fase}`);
  comprobar(
    "en tierra, sin GPS: la tarjeta de casa sin aguja, sin señal del objetivo y la marca en el rumbo del plan",
    r.e.sinGps && r.e.casaSinGps && r.e.sitio === null && r.mision.sitio === null && r.e.marca && Math.abs(r.e.marca.rumbo - plan.rumbo) < 1e-6,
    `casa ${r.e.casaSinGps}, sitio ${JSON.stringify(r.e.sitio)}, marca ${r.e.marca ? grados(r.e.marca.rumbo).toFixed(1) : "—"}°`,
  );
  comprobar(
    "y en el cuadro, ni la GS ni la barra de rodar",
    r.gs !== null && r.gs.texto === "" && !r.gs.visible && !r.gs.barra,
    `GS «${r.gs?.texto}», ${r.gs?.visible ? "a la vista" : "escondida"}, barra ${r.gs?.barra ? "a la vista" : "escondida"}`,
  );
  comprobar(
    "el cronómetro enseña el plan entero, con el disco lleno",
    r.e.cronometro?.includes(`HDG ${String(plan.rumboMagnetico).padStart(3, "0")}°`) && r.e.cronometro.includes("Bahía Negra") && Math.abs(r.e.queda - plan.tiempo) < 1,
    `«${r.e.cronometro}»${r.e.cronometroSinCifras ? " (sin cifras)" : ""}`,
  );
  await foto("01-en-tierra");

  // **El despegue, colocado**: encima del campo, a la altura del plan y con el morro en el rumbo.
  const morro = SIN_CORREGIR ? plan.curso : AL_OTRO_LADO ? 2 * plan.rumbo - plan.curso : plan.rumbo;
  /*
   * **Con el motor en marcha, el tren dentro y los flaps arriba**: el avión
   * sale apagado en su puesto, y colocado en el aire así planea hasta el
   * suelo y el juego vuelve a empezar. Lo vio la primera tirada.
   *
   * **Y el tren, pedido, y ya en el aire**: `controles().tren` es la
   * posición, no la orden, y la palanca seguía abajo desde el suelo. El tren
   * volvía a salir en diez segundos y el JAZ 40 cruzaba el Chaco con las
   * patas fuera: 168 nudos ni a fondo, donde la tabla dice 181, y el reloj a
   * cero 4,5 minutos antes que el río (H317). Y pedirlo antes de colocar no
   * vale: con peso en las ruedas la palanca no sube (`alternarTren` en
   * `flight/input.ts`), y el juego no se entera de que ya vuela hasta el
   * fotograma siguiente. Se pide en cada vuelta del camino, que con el tren
   * dentro no hace nada. Ver `pedirTren` en `dev/sondas.ts`.
   */
  await page.evaluate(([y, v, rumbo]) => {
    const o = globalThis.__oga;
    const c = o.controles();
    c.engineOn = true;
    c.brakes = 0;
    c.flaps = 0;
    c.tren = 0;
    c.throttle = 0.75;
    o.colocar(0, y, 0, v, rumbo);
  }, [r.e.crucero, plan.velocidad, morro]);
  await page.evaluate(() => globalThis.__oga.pilotoAutomatico(true));
  /*
   * **El rumbo y la altura del plan, a la mano del banco** (H327). El JAZ 25
   * es el fumigador, de radial, y no lleva automático (`llevaPilotoAutomatico`):
   * el botón no engancha, y el banco, que escribía solo el rumbo en los
   * objetivos, lo volaba con rumbo y sin altura. Con el gas a fondo buscando la
   * verdadera del plan subió de 2.286 a 6.076 m, a 103 nudos, y el río salió
   * cuatro minutos tarde. Así que el banco sostiene también la altura del plan,
   * como la sostiene a mano quien vuela; en la avioneta, que sí lo lleva, es la
   * que ya tenía el automático.
   */
  const alAutomatico = (rumbo) =>
    page.evaluate(([h, y]) => {
      const j = globalThis.__oga.juegoParaTrazas();
      if (!j.objetivos) return;
      j.objetivos.rumbo = h;
      if (j.objetivos.altitud === null) j.objetivos.altitud = y;
    }, [rumbo, r.e.crucero]);
  await alAutomatico(morro);
  await pausa(1500);
  r = await leer(page);
  comprobar("al despegar arranca el reloj y sigue sin GPS", r.e.fase === "volando" && r.e.sinGps && r.e.casaSinGps && r.e.sitio === null, `${r.e.fase}, queda ${(r.e.queda / 60).toFixed(1)} min`);
  comprobar(
    "y vuela con el motor, a la verdadera del plan",
    !r.enElSuelo && Math.abs(r.verdadera - plan.velocidad) < 0.1 * plan.velocidad,
    `${(r.verdadera / NUDO).toFixed(0)} kt (el plan ${(plan.velocidad / NUDO).toFixed(0)}), a ${Math.round(r.y)} m`,
  );
  const puestas = await page.evaluate((v) => globalThis.__oga.acelerar(v), VECES);
  console.log(`    reloj por ${puestas}`);

  let masApartado = 0;
  const muestras = [];
  const gases = [];
  let fotoMitad = false;
  let fotoCasi = false;
  let fotoPasado = false;
  const fin = Date.now() + 30 * 60000;
  while (Date.now() < fin && r.e.fase === "volando") {
    await pausa(500);
    await alAutomatico(morro);
    /*
     * **El gas, a la verdadera del plan**: el JAZ 40 no lleva gases
     * automáticos y la velocidad es la de la palanca. Con tres cuartos de gas
     * volaba a 146 nudos y no a los 181 del plan, y a cero el río no había
     * salido. Lo que se mide aquí es el viento, no el motor: el gas se mueve
     * para sostener la del plan, como lo haría quien la tiene escrita.
     */
    gases.push(
      await page.evaluate((objetivo) => {
        const o = globalThis.__oga;
        o.pedirTren(false);
        const c = o.controles();
        c.throttle = Math.max(0.2, Math.min(1, c.throttle + 0.004 * (objetivo - o.estado().airspeed)));
        return c.throttle;
      }, plan.velocidad),
    );
    r = await leer(page);
    masApartado = Math.max(masApartado, Math.abs(deLado(r, plan)));
    muestras.push({ v: r.verdadera, y: r.y, tren: r.tren, gs: r.gs, trayecto: r.trayecto, glosa: r.glosa, sinGps: r.e.sinGps });
    if (!fotoMitad && r.e.transcurrido > plan.tiempo / 2) {
      fotoMitad = true;
      comprobar("a mitad, sin GPS y con el cronómetro bajando", r.e.sinGps && r.e.casaSinGps && r.e.cronometro !== null, `«${r.e.cronometro}», ${(deLado(r, plan) / 1000).toFixed(2)} km de la recta`);
      comprobar(
        "y sin la velocidad sobre el suelo en el cuadro",
        r.gs !== null && r.gs.texto === "" && !r.gs.visible,
        `GS «${r.gs?.texto}», ${r.gs?.visible ? "a la vista" : "escondida"}`,
      );
      await foto("02-mitad");
    }
    /*
     * **Y el río antes de que el juego lo dé por visto** (H325): a dos o tres
     * kilómetros de la orilla el río queda a cincuenta grados por debajo del
     * horizonte, detrás del cuadro, y la foto del momento no lo enseña. Dos
     * minutos antes del cero se mira lo que hay delante, y dos minutos después,
     * que es cuando el que se fue al norte se acerca al río Negro.
     */
    if (!fotoCasi && r.e.queda <= 120) {
      fotoCasi = true;
      await foto("02b-dos-minutos-antes-del-cero");
    }
    if (!fotoPasado && r.e.transcurrido >= plan.tiempo + 120) {
      fotoPasado = true;
      await foto("02c-dos-minutos-pasado-el-cero");
    }
  }
  await page.evaluate(() => globalThis.__oga.acelerar(1));
  await pausa(600);
  r = await leer(page);
  const v = r.e.alVerla;
  const kt = Math.hypot(r.viento.x, r.viento.z) / NUDO;
  console.log(
    `    viento en el modelo: ${kt.toFixed(1)} kt hacia ${grados(Math.atan2(r.viento.x, -r.viento.z)).toFixed(0)}°; verdadera ${(r.verdadera / NUDO).toFixed(0)} kt; a ${Math.round(r.y)} m`,
  );
  comprobar("se ve el río y el GPS vuelve", r.e.fase === "vista" && !r.e.sinGps && !r.e.casaSinGps && r.e.sitio !== null && r.e.cronometro === null, `${r.e.fase}, a los ${(r.e.transcurrido / 60).toFixed(1)} min (el plan ${(plan.tiempo / 60).toFixed(1)}), quedaban ${(r.e.queda / 60).toFixed(1)} min`);
  comprobar("y con el GPS, la GS del cuadro", r.gs !== null && /^GS \d+$/.test(r.gs.texto) && r.gs.visible, `«${r.gs?.texto}», ${r.gs?.visible ? "a la vista" : "escondida"}`);
  const media = (f) => muestras.reduce((a, m) => a + f(m), 0) / Math.max(1, muestras.length);
  console.log(
    `    en el camino: verdadera media ${(media((m) => m.v) / NUDO).toFixed(0)} kt, altura media ${Math.round(media((m) => m.y))} m, gas medio ${(gases.reduce((a, g) => a + g, 0) / Math.max(1, gases.length)).toFixed(2)}`,
  );
  console.log(
    `    al ver el río (${v?.cual === 1 ? "el Negro" : "el Paraguay"}): Bahía Negra ${v?.donde} a ${((v?.distancia ?? 0) / 1000).toFixed(2)} km; de la recta ${((v?.lateral ?? 0) / 1000).toFixed(2)} km; ` +
      `desde la pista ${((r.x - plan.destino.x) / 1000).toFixed(1)} km al este y ${(-(r.z - plan.destino.z) / 1000).toFixed(1)} al norte; lo más apartado en el camino ${(masApartado / 1000).toFixed(2)} km`,
  );
  // Las diez primeras, lo que tarda en meterse: se pide ya volando.
  // El de tren fijo no tiene tren que meter: la avioneta cruza con las ruedas fuera, como la de verdad.
  const retractil = await page.evaluate(() => globalThis.__oga.juegoParaTrazas().aircraft?.trenRetractil === true);
  const conPatas = muestras.slice(10).filter((m) => m.tren > 0.01).length;
  if (retractil)
    comprobar("el tren, dentro todo el camino", conPatas === 0, `${conPatas} de ${muestras.length - 10} muestras con el tren fuera, pasadas las diez primeras`);
  else console.log("    tren fijo: no hay tren que meter");
  // Mientras dura la estima: la última es la del río, con el GPS ya de vuelta.
  const sinGps = muestras.filter((m) => m.sinGps);
  const conGs = sinGps.filter((m) => m.gs && (m.gs.texto !== "" || m.gs.visible)).length;
  comprobar("la GS, escondida todo el camino", conGs === 0, `${conGs} de ${sinGps.length} muestras sin GPS con la GS`);
  const conTrayecto = sinGps.filter((m) => m.trayecto || /NM/.test(m.glosa)).length;
  comprobar(
    "y la tarjeta de casa, sin el trayecto ni las millas que quedan",
    conTrayecto === 0,
    `${conTrayecto} de ${sinGps.length} muestras con la barra o las millas; dice «${sinGps.at(-1)?.glosa ?? ""}»`,
  );
  // Volando el plan, el río queda a un minuto de la pista; apartado, el Negro sale unos minutos después del cero.
  const margen = (SIN_CORREGIR || AL_OTRO_LADO ? 5 : 1.5) * 60;
  comprobar(
    `el río sale cuando dice el reloj, con ${margen / 60} min de margen`,
    Math.abs(r.e.transcurrido - plan.tiempo) < margen,
    `a los ${(r.e.transcurrido / 60).toFixed(1)} min, el plan ${(plan.tiempo / 60).toFixed(1)}`,
  );
  if (SIN_CORREGIR)
    comprobar(
      "sin corregir, el viento lo lleva al Paraguay al sur y Bahía Negra queda a la izquierda",
      v && v.cual === 0 && v.lateral > 0.5 * plan.sinCorregir && v.donde === "izquierda",
      `${v?.donde}, ${(v?.lateral / 1000).toFixed(1)} km, la cuenta ${(plan.sinCorregir / 1000).toFixed(1)} km`,
    );
  else if (AL_OTRO_LADO)
    comprobar(
      "al otro lado, lo primero es el río Negro y Bahía Negra queda a la derecha, río abajo",
      v && v.cual === 1 && v.lateral < -0.5 * plan.sinCorregir && v.donde === "derecha",
      `${v?.donde}, ${(v?.lateral / 1000).toFixed(1)} km, la cuenta ${(-plan.sinCorregir / 1000).toFixed(1)} km`,
    );
  else
    /*
     * **Delante o debajo**: el pueblo está en la orilla, a trescientos metros
     * del agua, así que a tres kilómetros del río la pista queda a dos o tres.
     * Con lo que se va el giróscopo y el medio grado del redondeo, la primera
     * tirada lo vio a 1,83 km, dentro de la milla de «debajo» (H325).
     */
    comprobar(
      "con el rumbo del plan, el Paraguay, con Bahía Negra delante o debajo y cerca de la recta",
      v && v.cual === 0 && (v.donde === "delante" || v.donde === "debajo") && Math.abs(v.lateral) < 0.5 * GRADO * plan.lejos + 1000,
      `${v?.donde} a ${((v?.distancia ?? 0) / 1000).toFixed(2)} km, ${(v?.lateral / 1000).toFixed(2)} km de lado`,
    );
  const dicho = (r.mision?.dicho ?? []).map((d) => `${d.cuando}s ${d.quien}:${d.que}`);
  const loDeEseRio = new RegExp(`mission\\.chaco\\.(tripulacion\\.)?${RIO_ESPERADO}$`);
  comprobar("lo dijo quien lo dice en este peldaño", dicho.some((d) => loDeEseRio.test(d)), dicho.join(" · "));
  comprobar("y la tarjeta enseña dónde quedó, con lo lejos escrito", /estima-/.test(r.dibujo ?? "") , `${r.dibujo} «${r.tarjeta.slice(0, 120)}»`);
  await foto("03-el-rio");

  // **Y posado en Bahía Negra**, parado en el centro de la pista: la misión se cierra.
  await page.evaluate(([x, z]) => {
    const o = globalThis.__oga;
    const j = o.juegoParaTrazas();
    // El suelo del modelo de vuelo, y unos centímetros encima: posado, no dejado caer.
    const y = j.terrain.sampleSurface(x, z);
    // Con el morro por la pista: la 02 de Bahía Negra corre a 12° verdaderos.
    o.colocar(x, y + 0.1, z, 0, (12 * Math.PI) / 180);
    o.pilotoAutomatico(false);
  }, [plan.destino.x, plan.destino.z]);
  const hasta = Date.now() + 30000;
  while (Date.now() < hasta) {
    await pausa(500);
    r = await leer(page);
    if (r.mision?.terminada) break;
  }
  await pausa(2500);
  r = await leer(page);
  const dichoFin = (r.mision?.dicho ?? []).map((d) => `${d.quien}:${d.que}`);
  comprobar("posado en Bahía Negra, la misión se cumple y se cierra", r.mision?.terminada === true && dichoFin.some((d) => /mission\.chaco\.(tripulacion\.)?cierre/.test(d)), dichoFin.slice(-3).join(" · "));
  await foto("04-bahia-negra");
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
