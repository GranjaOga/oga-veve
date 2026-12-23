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
 * Uso: `OGA_PUERTO=5694 node scripts/verificar-perdida-por-semiala.mjs [escenario] [aviones] [tramo]`,
 * con los aviones separados por comas (`jaz-20,jaz-90`).
 *
 * **Y mirándolo con las gafas de física** (H306): se pone las gafas y mira
 * desde detrás, en las pantallas de `OGA_PANTALLA`, separadas por comas
 * (`1280x800`, o `915x412-dedo` para el teléfono apaisado con el dedo; sin
 * decir nada, la de siempre). Con `OGA_CAPTURAS=<carpeta>` saca además tres
 * capturas: cerca de la pérdida, en cuanto pasa la primera semiala y medio
 * segundo después.
 *
 * **Y que el cartel no tape el ala que cae** (H337). Desde que el aviso sale
 * hasta que el ala vuelve a volar, en cada imagen con las semialas pintadas,
 * la caja del cartel de la pérdida no pisa ni la de cada semiala ni la de la
 * flecha curva del par, medidas en píxeles de pantalla con lo que de verdad
 * se dibuja: los cuatro puntos de la marca de cada semiala y los del tubo y la
 * punta de la flecha que se pintan, proyectados con la cámara de esa imagen.
 * No con la caja que el juego le da al reparto, que es la cuenta que se
 * comprueba: un instrumento que mide con la misma regla que lo medido no ve
 * su fallo. Las dos semialas, pintadas o no: es el ala, y lo que se mira es
 * cuál de las dos cae. Todas las imágenes, también la primera.
 *
 * Y en el peldaño de cabina, tampoco los arcos de alabeo y de guiñada (H340):
 * lo que se pinta de cada uno, en una caja.
 *
 * **Y el orden que ponía la tarjeta de las teclas encima del cartel** (H339).
 * Con `OGA_ORDEN_FORZADO=<n>`, mientras el cartel está puesto, cada n imágenes
 * cambia la tecla de la tarjeta y reparte el HUD en esa misma imagen, después
 * del paso del juego y antes de que la tarjeta se coloque: el reparto que la
 * contaba a medio colocar, que sin forzar pasaba en una tirada de cuatro. Falla
 * si no ha llegado a forzarlo ninguna vez.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const ESCENARIO = process.argv[2] ?? "tenerife-norte";
const AVIONES = (process.argv[3] ?? "jaz-20").split(",").filter(Boolean);
const TRAMO = process.argv[4] ?? "taguato";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5694);
const SALIDA = process.env.OGA_SALIDA ?? null;
const CAPTURAS = process.env.OGA_CAPTURAS ?? null;
const ORDEN_FORZADO = Number(process.env.OGA_ORDEN_FORZADO ?? 0);
const PANTALLAS = (process.env.OGA_PANTALLA ?? "1024x600").split(",").filter(Boolean).map((p) => {
  const m = /^(\d+)x(\d+)(-dedo)?$/.exec(p);
  if (!m) throw new Error(`OGA_PANTALLA no se entiende: ${p}`);
  return [Number(m[1]), Number(m[2]), !!m[3]];
});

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
const resumenes = [];
try {
  for (const [ANCHO, ALTO, DEDO] of PANTALLAS)
    for (const AVION of AVIONES) {
      const r = await volar(AVION, ANCHO, ALTO, DEDO);
      resumenes.push(r);
      if (!r.bien) salida = 1;
    }
} finally {
  await navegador.close();
  await server.close();
}
if (resumenes.length > 1) {
  console.log("\nEn resumen:");
  for (const r of resumenes)
    console.log(
      `  ${r.bien ? "✓" : "✗"} ${r.avion} ${r.pantalla}: cae la ${r.primera ?? "—"}; el cartel, ${r.cartel.muestras} imágenes con las semialas, pisa ${r.cartel.pisaSemiala} una semiala, ${r.cartel.pisaFlecha} la flecha y ${r.cartel.pisaGiros} de ${r.cartel.conGiros} los arcos de alabeo y guiñada, tapado ${r.cartel.tapadoPorLaTarjeta}${r.ordenForzado ? `, forzado ${r.ordenForzado.veces} veces` : ""}${r.errores.length ? `, ${r.errores.length} errores` : ""}`,
    );
}
if (SALIDA) writeFileSync(SALIDA, JSON.stringify(resumenes, null, 1));
process.exit(salida);

async function volar(AVION, ANCHO, ALTO, DEDO) {
  const pantalla = `${ANCHO}x${ALTO}${DEDO ? "-dedo" : ""}`;
  const contexto = await navegador.newContext({
    viewport: { width: ANCHO, height: ALTO },
    hasTouch: DEDO,
    isMobile: DEDO,
  });
  try {
  const page = await contexto.newPage();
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
   * Las gafas puestas y desde detrás, que es la vista desde la que se ve de
   * frente el plano de las alas y la flecha curva del alabeo, y la de las
   * capturas del #40.
   */
  const hay = await page.evaluate(() => {
    globalThis.__oga.ponerVista("chase");
    return globalThis.__oga.gafasDeFisica(true);
  });
  if (!hay) throw new Error("no hay gafas de física con este avión");

  /*
   * El piloto corre en la página, en cada fotograma, después del teclado: ver
   * `pilotar` en `dev/sondas.ts`. Apunta una muestra por fotograma con el reloj
   * del juego.
   */
  await page.evaluate((forzado) => {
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
      cartel: {
        muestras: 0,
        pisaSemiala: 0,
        pisaFlecha: 0,
        pisaCifra: 0,
        // Los arcos de alabeo y guiñada, en el peldaño de cabina (H340): en cuántas se ven y en cuántas los pisa.
        conGiros: 0,
        pisaGiros: 0,
        tapadoPorLaTarjeta: 0,
        // La primera imagen con la tarjeta encima, con las dos cajas: dónde y cuándo.
        tapado: null,
        seguidas: 0,
        masSeguidas: 0,
        primera: null,
        peor: null,
        enLaPrimera: null,
      },
      // El orden forzado (H339): cada cuántas imágenes y cuántas veces se ha forzado.
      forzado: { cada: forzado, cuadros: 0, veces: 0, soltado: false },
    };
    globalThis.__semialasDelBanco = m;

    /*
     * **Dónde cae en la pantalla lo que pintan las gafas** (H337), con lo que
     * de verdad se dibuja y la cámara de la imagen que se acaba de pintar: las
     * matrices de las mallas y de la cámara son las de esa imagen, que el
     * piloto corre antes del paso siguiente. Cajas en píxeles de pantalla.
     */
    const camara = o.camaraViva();
    const v = camara.position.clone();
    const caja = () => ({ izq: Infinity, arr: Infinity, der: -Infinity, aba: -Infinity });
    const meter = (c, malla, i) => {
      const p = malla.geometry.attributes.position;
      v.set(p.getX(i), p.getY(i), p.getZ(i));
      malla.localToWorld(v);
      v.project(camara);
      const px = ((v.x + 1) / 2) * innerWidth;
      const py = ((1 - v.y) / 2) * innerHeight;
      c.izq = Math.min(c.izq, px);
      c.der = Math.max(c.der, px);
      c.arr = Math.min(c.arr, py);
      c.aba = Math.max(c.aba, py);
    };
    const mallaDe = (g) => g?.children.find((h) => h.isMesh) ?? null;
    const visibleEnLaEscena = (obj) => {
      for (let x = obj; x; x = x.parent) if (!x.visible) return false;
      return true;
    };
    const redondea = (c) =>
      c && Number.isFinite(c.izq)
        ? { izq: Math.round(c.izq), arr: Math.round(c.arr), der: Math.round(c.der), aba: Math.round(c.aba) }
        : null;
    const pisa = (a, b) =>
      !!a && !!b && Math.min(a.der, b.der) - Math.max(a.izq, b.izq) > 1 && Math.min(a.aba, b.aba) - Math.max(a.arr, b.arr) > 1;
    const loDeLasGafas = () => {
      const g = o.escena().getObjectByName("gafas-semialas");
      if (!g || !visibleEnLaEscena(g)) return null;
      const semiala = (lado) => {
        const malla = mallaDe(g.getObjectByName(`gafas-semiala-${lado}`));
        if (!malla) return null;
        const c = caja();
        for (let i = 0; i < malla.geometry.attributes.position.count; i++) meter(c, malla, i);
        return redondea(c);
      };
      const cifra = (lado) => {
        const s = g.getObjectByName(`gafas-semiala-${lado}`)?.children.find((h) => h.isSprite);
        if (!s || !s.visible) return null;
        // El sprite mira a la cámara: su centro y su medida, vistos de frente.
        const c = caja();
        s.getWorldPosition(v);
        const centro = v.clone().project(camara);
        const derecha = v.clone().addScaledVector(camara.up.clone().cross(camara.getWorldDirection(v.clone())).negate().normalize(), s.scale.x / 2).project(camara);
        const arriba = s.getWorldPosition(v.clone()).addScaledVector(camara.up, s.scale.y / 2).project(camara);
        const cx = ((centro.x + 1) / 2) * innerWidth;
        const cy = ((1 - centro.y) / 2) * innerHeight;
        const mx = Math.abs(((derecha.x + 1) / 2) * innerWidth - cx);
        const my = Math.abs(((1 - arriba.y) / 2) * innerHeight - cy);
        c.izq = cx - mx;
        c.der = cx + mx;
        c.arr = cy - my;
        c.aba = cy + my;
        return redondea(c);
      };
      // La flecha: lo que se pinta del tubo (`drawRange`) y la punta.
      let flecha = null;
      const arco = g.getObjectByName("gafas-semialas-arco");
      if (arco && visibleEnLaEscena(arco)) {
        const c = caja();
        for (const malla of arco.children.filter((h) => h.isMesh && h.visible)) {
          const geo = malla.geometry;
          if (geo.index) {
            const desde = geo.drawRange.start;
            const hasta = Math.min(geo.index.count, desde + geo.drawRange.count);
            for (let k = desde; k < hasta; k++) meter(c, malla, geo.index.getX(k));
          } else for (let i = 0; i < geo.attributes.position.count; i++) meter(c, malla, i);
        }
        flecha = redondea(c);
      }
      /*
       * Y los arcos de alabeo y de guiñada del peldaño de cabina (H340): lo que
       * se pinta de cada tubo y su punta, todos en una caja.
       */
      let giros = null;
      const grupoDeLosGiros = o.escena().getObjectByName("gafas-giros");
      if (grupoDeLosGiros && visibleEnLaEscena(grupoDeLosGiros)) {
        const c = caja();
        grupoDeLosGiros.traverse((malla) => {
          if (!malla.isMesh || !visibleEnLaEscena(malla)) return;
          const geo = malla.geometry;
          if (geo.index) {
            const desde = geo.drawRange.start;
            const hasta = Math.min(geo.index.count, desde + geo.drawRange.count);
            for (let k = desde; k < hasta; k++) meter(c, malla, geo.index.getX(k));
          } else for (let i = 0; i < geo.attributes.position.count; i++) meter(c, malla, i);
        });
        giros = redondea(c);
      }
      return {
        izquierda: semiala("izquierda"),
        derecha: semiala("derecha"),
        flecha,
        giros,
        cifraIzquierda: cifra("izquierda"),
        cifraDerecha: cifra("derecha"),
      };
    };
    const cartelDeLaPerdida = () => {
      const el = document.querySelector('[data-hud="warning"]');
      if (!el || !el.classList.contains("aviso-hud--visible")) return null;
      const r = el.getBoundingClientRect();
      return { izq: Math.round(r.left), arr: Math.round(r.top), der: Math.round(r.right), aba: Math.round(r.bottom), reparto: el.dataset.reparto ?? null };
    };
    const vigilar = (dt) => {
      const k = m.cartel;
      // Desde que suena hasta que el ala vuelve a volar: el cartel de la pérdida.
      if (m.volando) return;
      const cartel = cartelDeLaPerdida();
      if (!cartel) {
        k.seguidas = 0;
        return;
      }
      /*
       * Todas las imágenes, también la primera: el cartel que parpadea sale a
       * opacidad entera, sin fundido, y el HUD lo coloca en la imagen en que
       * se enciende (`Hud.setWarning`). Con el reparto de la imagen siguiente,
       * que es como se colocaba, era una imagen encima del ala en cada pérdida.
       */
      const gafas = loDeLasGafas();
      if (!gafas) return;
      const semiala = pisa(cartel, gafas.izquierda) || pisa(cartel, gafas.derecha);
      const flecha = pisa(cartel, gafas.flecha);
      const cifra = pisa(cartel, gafas.cifraIzquierda) || pisa(cartel, gafas.cifraDerecha);
      k.muestras++;
      /*
       * Y que lo que va por delante del HUD no se le ponga encima: la tarjeta
       * de las teclas que tocan, en el lado izquierdo, que le tapaba la flecha
       * y «Stall!» cuando el cartel se iba a ese lado del avión.
       */
      const tarjeta = document.querySelector('[data-hud="teclas-que-tocan"]');
      if (tarjeta && !tarjeta.closest("[hidden]")) {
        const r = tarjeta.getBoundingClientRect();
        const caja = { izq: Math.round(r.left), arr: Math.round(r.top), der: Math.round(r.right), aba: Math.round(r.bottom) };
        if (pisa(cartel, caja)) {
          k.tapadoPorLaTarjeta++;
          k.tapado ??= { t: +dt.toFixed(3), cartel, tarjeta: caja };
        }
      }
      if (gafas.giros) k.conGiros++;
      if (pisa(cartel, gafas.giros)) k.pisaGiros++;
      if (semiala) k.pisaSemiala++;
      if (flecha) k.pisaFlecha++;
      if (cifra) k.pisaCifra++;
      k.seguidas = semiala || flecha ? k.seguidas + 1 : 0;
      k.masSeguidas = Math.max(k.masSeguidas, k.seguidas);
      const foto = { t: +dt.toFixed(3), cartel, ...gafas, pisaSemiala: semiala, pisaFlecha: flecha, pisaCifra: cifra };
      if (!k.primera) k.primera = foto;
      if (m.tPrimera !== null && !k.enLaPrimera) k.enLaPrimera = foto;
      if ((semiala || flecha) && !k.peor) k.peor = foto;
    };

    o.pilotar((c) => {
      /*
       * El orden forzado (H339): la tecla cambia en el paso de esta imagen, y
       * el reparto corre en cuanto acaba el paso —la microtarea—, antes de que
       * la tarjeta se coloque, que es después de maquetar.
       */
      const f = m.forzado;
      const aviso = document.querySelector('[data-hud="warning"]')?.classList.contains("aviso-hud--visible");
      if (forzado && !m.volando && aviso && ++f.cuadros % forzado === 0) {
        f.veces++;
        o.forzarTecla(f.veces % 2 ? "masGas" : "subir");
        queueMicrotask(() => o.juegoParaTrazas()?.hud?.repartirAhora?.());
      }
      if (f.veces && m.volando && !f.soltado) {
        f.soltado = true;
        o.forzarTecla(null);
      }
      const s = o.estado();
      const t = o.reloj();
      if (m.t0 === null) m.t0 = t;
      const dt = t - m.t0;
      const b = alabeoDe(s.orientation);
      const sa = o.semialas();
      c.engineOn = true;
      vigilar(dt);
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
  }, ORDEN_FORZADO);

  /*
   * Las capturas. Se piden desde aquí cuando la página dice que ha llegado el
   * momento: el juego sigue volando mientras se saca, unas décimas.
   */
  const capturas = [];
  if (CAPTURAS) {
    mkdirSync(CAPTURAS, { recursive: true });
    const nombre = `${AVION}-${TRAMO}-${pantalla}`;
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
  const { seguidas: _s, ...cartel } = m.cartel;
  const resumen = {
    escenario: ESCENARIO,
    avion: AVION,
    tramo: TRAMO,
    pantalla,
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
    // El cartel de la pérdida y lo que pintan las gafas (H337).
    cartel,
    ordenForzado: ORDEN_FORZADO ? { cada: ORDEN_FORZADO, veces: m.forzado.veces } : null,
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
  const cae =
    resumen.primera === "izquierda" &&
    (resumen.parMedioEnElSegundoYMedio ?? 0) < 0 &&
    resumen.alFinal !== null &&
    resumen.alFinal.cuenta === 0 &&
    resumen.alFinal.alabeoMax < 10;
  console.log(cae ? "✓ cae la semiala de dentro y la recuperación la saca" : "✗ no sale lo que dice el modelo");
  /*
   * Ninguna imagen con el cartel encima de una semiala o de la flecha, y que
   * se haya mirado alguna: un cartel que no sale no tapa nada, pero tampoco
   * prueba nada.
   */
  const noTapa =
    cartel.muestras > 0 &&
    cartel.pisaSemiala === 0 &&
    cartel.pisaFlecha === 0 &&
    cartel.pisaGiros === 0 &&
    cartel.tapadoPorLaTarjeta === 0;
  // Forzado y sin forzar nada, no se ha probado el orden que se pedía.
  const forzo = !ORDEN_FORZADO || m.forzado.veces > 0;
  if (!forzo) console.log("✗ se pidió forzar el orden y no se forzó ninguna vez: el cartel no salió con el avión volando");
  console.log(
    noTapa
      ? `✓ el cartel no pisa las semialas ni la flecha en ${cartel.muestras} imágenes, ni los arcos de alabeo y guiñada en ${cartel.conGiros}, y nada se le pone encima`
      : `✗ el cartel pisa una semiala en ${cartel.pisaSemiala}, la flecha en ${cartel.pisaFlecha} y los arcos de alabeo y guiñada en ${cartel.pisaGiros} de ${cartel.muestras} imágenes (${cartel.masSeguidas} seguidas como mucho), y la tarjeta de las teclas se le pone encima en ${cartel.tapadoPorLaTarjeta}`,
  );
  return { ...resumen, bien: cae && noTapa && forzo };
  } finally {
    await contexto.close();
  }
}
