/**
 * **«¿A dónde vas?», las tres cosas a la vez**, en cada campo con cada avión
 * de la flota y en los tamaños de las tres comprobaciones que vigilan esa
 * pantalla (H328, H331).
 *
 * Tres bancos miraban la misma pantalla, cada uno en sus tamaños, y cada
 * arreglo que dejaba en verde a uno tumbaba a otro: `verificar-carteles`, el
 * papel en blanco con la ficha cerrada; `firefox-98`, los destinos enteros y
 * sin desplazar en la pantalla apaisada de ordenador; y este, ninguna ficha de
 * destino tapada. Juntos no se habían cumplido nunca, y para saberlo hacía
 * falta una ronda de una hora. Aquí se mira todo en cada caso, y en decenas de
 * segundos por tamaño:
 *
 * - **Ninguna ficha de destino tapada.** El centro de cada una, ofrecida o
 *   apagada, es de la propia ficha (`elementFromPoint`), con la ficha del
 *   aeródromo como se abre sola, que era la que tapaba la columna entera.
 * - **Enteras y sin desplazar donde el diseño lo pide**: en la pantalla
 *   apaisada de ordenador, la de la media de «"¿A dónde vas?", entera y sin
 *   desplazar» en `style.css`, la lista no rueda y la carta y cada ficha
 *   quedan dentro de la pantalla y por encima de la barra de abajo. Quien
 *   tiene cuatro años no sabe que debajo hay más. En los demás tamaños —el
 *   teléfono tumbado, la columna que se recorre con el dedo— solo se cuentan.
 * - **Sin papel en blanco con la ficha cerrada**: al lado de la región no
 *   quedan `MARGEN_PARA_LA_FICHA` (300) píxeles de papel que no sirven a
 *   nadie, la misma cuenta que `verificar-carteles`.
 *
 *     OGA_PUERTO=5695 OGA_GPU=1 node scripts/verificar-destinos-a-la-vista.mjs [carpeta]
 *
 * `OGA_VISTAS=1280x800,1024x600-dedo` elige las pantallas (`-dedo`, con
 * pantalla táctil, que es otro reparto); `OGA_SITIOS` y `OGA_AVIONES`,
 * separados por comas, acotan; `OGA_CALCOS=guyrami,taguato-ruvicha` mira
 * también con esos peldaños —la ficha de un destino lejano dice más o menos
 * según el peldaño—, y sin decirlo se queda con el que abre el hangar; y
 * `OGA_FOTOS=tenerife-norte,lanzarote`, una foto de esos campos como se abren.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { baseDe } from "./servidor.mjs";

const SALIDA = process.argv[2] ?? "capturas-destinos-a-la-vista";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5695);
const CON_GPU = process.env.OGA_GPU === "1";
/*
 * Los tamaños de las tres comprobaciones, todos: los de la carta en
 * `verificar-carteles` (su lista `PANTALLAS`), los de `firefox-98` y los del
 * bloque de destinos de `verificar-carteles` —con el dedo y sin él—, y los dos
 * de este banco desde H328.
 */
const DE_SIEMPRE = [
  "565x641-dedo",
  "900x600",
  "400x780-dedo",
  "1280x800",
  "1280x800-dedo",
  "1024x600-dedo",
  "915x412-dedo",
  "800x360-dedo",
  "780x360-dedo",
  "864x330-dedo",
  "600x900",
  "500x800",
  "680x960",
  "1280x600",
  "1280x600-dedo",
  "960x540",
  "960x540-dedo",
  "1366x768",
  "873x393",
];
const VISTAS = (process.env.OGA_VISTAS?.split(",") ?? DE_SIEMPRE).map((v) => {
  const m = /^(\d+)x(\d+)(-dedo)?$/.exec(v.trim());
  if (!m) throw new Error(`vista sin entender: ${v}`);
  return { ancho: Number(m[1]), alto: Number(m[2]), dedo: !!m[3] };
});
const SOLO_SITIOS = process.env.OGA_SITIOS?.split(",") ?? null;
const SOLO_AVIONES = process.env.OGA_AVIONES?.split(",") ?? null;
const CALCOS = process.env.OGA_CALCOS?.split(",") ?? [null];
/** `OGA_FOTOS=tenerife-norte,lanzarote`: una foto de esos campos, con el primer avión, como se abren. */
const FOTOS = process.env.OGA_FOTOS?.split(",") ?? [];
/** Cuántas pantallas a la vez, cada una en su pestaña del mismo navegador. */
const A_LA_VEZ = Number(process.env.OGA_A_LA_VEZ ?? 3);
/** `MARGEN_PARA_LA_FICHA` en `ui/mapa-del-pais.ts`, y el umbral de `verificar-carteles`. */
const PAPEL = 300;
/** La media de «"¿A dónde vas?", entera y sin desplazar» en `style.css`. */
const SIN_DESPLAZAR = "(min-width: 950px) and (min-height: 461px) and (max-height: 820px)";
mkdirSync(SALIDA, { recursive: true });

/**
 * Corre en la página, en «¿A dónde vas?» tal como se abre: lo que rueda y lo
 * que queda fuera, las fichas tapadas y, cerrada la ficha del aeródromo, el
 * papel en blanco. De una vez, que es lo que lo hace rápido: desplazar y medir
 * son síncronos.
 */
function medir(media) {
  const rejilla = document.querySelector(".hangar__rejilla--destinos");
  const pais = rejilla?.querySelector(":scope > .pais");
  if (!rejilla || !pais) return null;
  const nombre = (el) =>
    el.classList.contains("pais")
      ? "la carta"
      : (el.getAttribute("data-destino") ?? el.getAttribute("data-destino-lejos") ?? "?") || "aquí";
  const barra = document.querySelector(".hangar__barra")?.getBoundingClientRect().top ?? innerHeight;
  // Lo que queda fuera de la pantalla o debajo de la barra, tal como se abre.
  const fuera = [];
  for (const el of rejilla.querySelectorAll(":scope > .pais, :scope > .ficha")) {
    const r = el.getBoundingClientRect();
    if (r.top < -0.5 || r.left < -0.5 || r.right > innerWidth + 0.5 || r.bottom > barra + 0.5)
      fuera.push(`${nombre(el)} ${Math.round(r.top)}–${Math.round(r.bottom)}`);
  }
  const rueda = rejilla.scrollHeight - rejilla.clientHeight;
  // Las tapadas: cada ficha a la vista, y lo que hay en su centro.
  const tapadas = [];
  for (const b of rejilla.querySelectorAll("button.ficha--destino, button.ficha--lejos")) {
    b.scrollIntoView({ block: "nearest", inline: "nearest" });
    const r = b.getBoundingClientRect();
    const cx = r.x + r.width / 2;
    const cy = r.y + r.height / 2;
    if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) {
      tapadas.push(
        `${nombre(b)}: fuera de la pantalla, ${Math.round(r.top)}–${Math.round(r.bottom)} de ${innerHeight}`,
      );
      continue;
    }
    const e = document.elementFromPoint(cx, cy);
    if (!e || b.contains(e)) continue;
    const cadena = [];
    for (let x = e; x && cadena.length < 3; x = x.parentElement)
      cadena.push(
        `${x.tagName.toLowerCase()}${x.getAttribute("class") ? `.${x.getAttribute("class").split(" ")[0]}` : ""}`,
      );
    tapadas.push(`${nombre(b)}: ${cadena.join(" < ")}`);
  }
  rejilla.scrollTop = 0;
  const cenida = pais.classList.contains("pais--cenida");
  const margen = pais.classList.contains("pais--margen");
  const abiertaSola = !!pais.querySelector(".ficha-carta:not([hidden])");
  // Y cerrada la ficha, como en `verificar-carteles`.
  pais.querySelector(".ficha-carta:not([hidden]) .ficha-carta__cerrar")?.click();
  const p = pais.getBoundingClientRect();
  const l = pais.querySelector(".pais__lienzo")?.getBoundingClientRect();
  const fichas = rejilla.querySelectorAll(":scope > .ficha");
  const piden = [...fichas].filter((f) => {
    const r = f.getBoundingClientRect();
    return r.top < 0 || r.bottom > Math.min(innerHeight, barra) || r.left < 0 || r.right > innerWidth;
  }).length;
  return {
    sinDesplazar: matchMedia(media).matches,
    rueda,
    fuera,
    tapadas,
    piden,
    fichas: fichas.length,
    cenida,
    margen,
    abiertaSola,
    papel: l ? Math.round(p.width - l.width - 16) : null,
    region: l ? Math.round(l.width) : 0,
    carta: `${Math.round(p.width)}×${Math.round(p.height)}`,
    sigueAbierta: !!pais.querySelector(".ficha-carta:not([hidden])"),
  };
}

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
const fallos = { tapadas: [], fuera: [], papel: [] };
const errores = [];
let casos = 0;
// Por pantalla, en el orden de la lista y no en el que acaban.
const resumen = new Map();
/** Una pantalla entera: cada campo con cada avión, y su línea de resumen. */
async function mirarLaVista({ ancho, alto, dedo }) {
  const vista = `${ancho}×${alto}${dedo ? " con el dedo" : ""}`;
  const arranque = Date.now();
  const cuenta = {
    casos: 0,
    cenidas: 0,
    margen: 0,
    tapadas: 0,
    fuera: 0,
    papel: 0,
    piden: 0,
    sinDesplazar: false,
    papelMax: 0,
  };
  const contexto = await navegador.newContext({
    viewport: { width: ancho, height: alto },
    deviceScaleFactor: 1,
    hasTouch: dedo,
    isMobile: dedo,
  });
  const hangar = await contexto.newPage();
  hangar.on("pageerror", (e) => errores.push(`${vista}: ${e.message.slice(0, 200)}`));
  await hangar.addInitScript(() => {
    localStorage.setItem("oga-veve:teclas-vistas", "1");
    if (localStorage.getItem("oga-veve:guardado") === null)
      localStorage.setItem("oga-veve:cuaderno", JSON.stringify({ despegues: 1, segundos: 600 }));
  });
  await hangar.goto(`${BASE}/`);
  await hangar.waitForSelector(".piloto__boton", { timeout: 90000 });
  await hangar.click(".piloto__boton");
  await hangar.waitForSelector(".ficha--sitio", { timeout: 90000 });
  const tarjeta = await hangar.evaluate(() => {
    const g = document.createElement("canvas").getContext("webgl");
    const i = g?.getExtension("WEBGL_debug_renderer_info");
    return i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : "sin WebGL";
  });
  /*
   * Con el clic de la página y no con el del ratón: el ratón espera a que el
   * botón se esté quieto, y una ficha que sube al pasar por encima se aparta
   * del puntero, baja, vuelve a subir y no se está quieta nunca (le pasó a
   * Yvytu Rape, treinta segundos). Y así es más rápido.
   */
  const tocar = async (sel) => {
    await hangar.waitForSelector(sel, { state: "attached", timeout: 10000 });
    await hangar.$eval(sel, (b) => b.click());
  };
  const alInicio = async () => {
    if (await hangar.$('.paso--volver[data-pantalla="inicio"]')) await tocar('.paso--volver[data-pantalla="inicio"]');
  };
  await tocar('[data-pantalla="donde"]');
  const sitios = (
    await hangar.$$eval("[data-sitio]", (es) => [...new Set(es.map((e) => e.getAttribute("data-sitio")))])
  ).filter((s) => !SOLO_SITIOS || SOLO_SITIOS.includes(s));
  await alInicio();
  for (const calco of CALCOS) {
    if (calco) {
      await tocar('[data-pantalla="quien"]');
      await tocar(`[data-tramo="${calco}"]`);
      await alInicio();
    }
    for (const sitio of sitios) {
      await tocar('[data-pantalla="donde"]');
      await tocar(`[data-sitio="${sitio}"]`);
      await alInicio();
      await tocar('[data-pantalla="conque"]');
      const aviones = (
        await hangar.$$eval("button[data-avion]:not([disabled])", (es) => es.map((e) => e.getAttribute("data-avion")))
      ).filter((a) => !SOLO_AVIONES || SOLO_AVIONES.includes(a));
      await alInicio();
      for (const avion of aviones) {
        await tocar('[data-pantalla="conque"]');
        const boton = await hangar.$(`button[data-avion="${avion}"]:not([disabled])`);
        if (!boton) {
          await alInicio();
          continue;
        }
        await boton.evaluate((b) => b.click());
        await alInicio();
        if (!(await hangar.$('[data-pantalla="adonde"]'))) continue;
        await tocar('[data-pantalla="adonde"]');
        await hangar.waitForSelector(".pais__lienzo", { timeout: 10000 }).catch(() => {});
        // El aviso de tamaño, la recolocación al cuadro siguiente y las letras.
        await hangar.evaluate(() => document.fonts.ready);
        await hangar.waitForTimeout(150);
        if (FOTOS.includes(sitio) && avion === aviones[0])
          await hangar.screenshot({
            path: `${SALIDA}/foto-${ancho}x${alto}${dedo ? "-dedo" : ""}-${sitio}-${avion}${calco ? `-${calco}` : ""}.png`,
          });
        const m = await hangar.evaluate(medir, SIN_DESPLAZAR);
        const caso = `${vista} ${sitio} ${avion}${calco ? ` en ${calco}` : ""}`;
        casos++;
        cuenta.casos++;
        if (!m) {
          fallos.fuera.push(`${caso}: no hay carta`);
          cuenta.fuera++;
          await alInicio();
          continue;
        }
        cuenta.sinDesplazar = m.sinDesplazar;
        if (m.cenida) cuenta.cenidas++;
        if (m.margen) cuenta.margen++;
        cuenta.piden += m.piden;
        cuenta.papelMax = Math.max(cuenta.papelMax, m.papel ?? 0);
        const malos = [];
        if (m.tapadas.length) {
          cuenta.tapadas += m.tapadas.length;
          fallos.tapadas.push(`${caso}: ${m.tapadas.join(" · ")}`);
          malos.push("tapada");
        }
        if (m.sinDesplazar && (m.rueda > 1 || m.fuera.length)) {
          cuenta.fuera++;
          fallos.fuera.push(
            `${caso}: ${[m.rueda > 1 ? `la lista rueda ${m.rueda} px` : "", ...m.fuera].filter(Boolean).join(" · ")} (carta ${m.carta}${m.cenida ? ", ceñida" : ""})`,
          );
          malos.push("fuera");
        }
        if (m.papel === null || m.papel >= PAPEL || m.sigueAbierta) {
          cuenta.papel++;
          fallos.papel.push(
            `${caso}: ${m.papel} px de papel al lado de ${m.region} de región${m.sigueAbierta ? ", y la ficha sigue abierta" : ""}`,
          );
          malos.push("papel");
        }
        if (malos.length)
          await hangar.screenshot({
            path: `${SALIDA}/${malos.join("-")}-${ancho}x${alto}${dedo ? "-dedo" : ""}-${sitio}-${avion}${calco ? `-${calco}` : ""}.png`,
          });
        await alInicio();
      }
    }
  }
  await contexto.close();
  const s = Math.round((Date.now() - arranque) / 1000);
  const linea =
    `${vista}: ${cuenta.casos} casos, ${cuenta.cenidas} ceñida, ${cuenta.margen} con margen · ` +
    `tapadas ${cuenta.tapadas} · ${cuenta.sinDesplazar ? `fuera o rodando ${cuenta.fuera}` : `${cuenta.piden} fichas piden desplazar (aquí se puede)`} · ` +
    `papel ${cuenta.papel} (como mucho ${cuenta.papelMax} px) · ${s} s · ${tarjeta}`;
  resumen.set(`${ancho}x${alto}${dedo}`, linea);
  console.log(`  ${linea}`);
}

try {
  const pendientes = [...VISTAS];
  await Promise.all(
    Array.from({ length: Math.min(A_LA_VEZ, pendientes.length) }, async () => {
      for (let v = pendientes.shift(); v; v = pendientes.shift())
        // Una pantalla que se atasca no se lleva a las demás: cuenta como error y se sigue.
        await mirarLaVista(v).catch((e) =>
          errores.push(
            `${v.ancho}×${v.alto}${v.dedo ? " con el dedo" : ""}: ${String(e).split("\n")[0].slice(0, 200)}`,
          ),
        );
    }),
  );
} finally {
  await navegador.close();
  await server.close();
}
console.log(`\n  ${casos} casos (campo, avión, peldaño y pantalla)`);
for (const { ancho, alto, dedo } of VISTAS)
  console.log(`  · ${resumen.get(`${ancho}x${alto}${dedo}`) ?? `${ancho}×${alto}: sin mirar`}`);
for (const t of fallos.tapadas) console.log(`  ✗ tapada: ${t}`);
for (const t of fallos.fuera) console.log(`  ✗ fuera: ${t}`);
for (const t of fallos.papel) console.log(`  ✗ papel: ${t}`);
console.log(
  `  ${fallos.tapadas.length === 0 ? "✓" : "✗"} ninguna ficha de destino tapada  —  ${fallos.tapadas.length} casos con tapadas`,
);
console.log(
  `  ${fallos.fuera.length === 0 ? "✓" : "✗"} enteras y sin desplazar en la pantalla apaisada de ordenador  —  ${fallos.fuera.length} casos con algo fuera`,
);
console.log(
  `  ${fallos.papel.length === 0 ? "✓" : "✗"} sin papel en blanco con la ficha cerrada  —  ${fallos.papel.length} casos con papel`,
);
console.log(
  `  ${errores.length === 0 ? "✓" : "✗"} sin errores en la página${errores.length ? `  —  ${errores.slice(0, 3).join(" · ")}` : ""}`,
);
const bien = !fallos.tapadas.length && !fallos.fuera.length && !fallos.papel.length && !errores.length;
process.exit(bien ? 0 : 1);
