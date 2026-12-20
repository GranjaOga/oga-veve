/**
 * **De pie y con ratón, en el Firefox 98 de verdad** (ADR 0030, enmienda
 * H307, la línea de H311).
 *
 * De 600 a 699 de ancho, de pie y con ratón, el HUD se dibuja a 0,95 (H309).
 * Firefox 98 no entiende `zoom`, y ahí se quedaba a 1: en 600 × 900 con el
 * JAZ 90 y la radio, la barra en cinco pisos y la columna de mandos llenaban
 * lo que hay encima del cuadro, y el aviso, que no espera, caía encima de las
 * esferas. Ahora se dibuja pequeño con `transform` (`style.css`, `ui/escala.ts`),
 * y esto lo mira donde pasaba, que `npm run carteles` no puede: su Chrome sí
 * tiene `zoom`.
 *
 * Mide lo mismo que `carteles` en las cuatro maneras en que coinciden lo que
 * se lee —con su propia `medirLoQueSeLee`, leída de allí para que no haya dos—
 * y, además, que el aviso no caiga encima del cuadro, que allí no se mira
 * porque en Chrome no pasa. Para encender lo que se lee hace falta la ventana
 * de pruebas del juego (`__oga`), que solo va en un build de desarrollo: el
 * banco lo construye él, con `NODE_ENV=development`, en una carpeta temporal.
 *
 * Sin ventana Firefox no dice que haya ratón —ni `pointer: fine` ni
 * `hover`—, y de pie sin ratón es otro reparto: el ratón se le da con
 * `ui.primaryPointerCapabilities`. Uso: `npm run firefox-98-de-pie`, con
 * `OGA_FOTOS=<dir>` para las capturas y `OGA_PUERTO` para el servidor. El
 * Firefox 98 es el de `npm run firefox-98`, que lo baja la primera vez.
 */
import { createServer } from "node:http";
import { connect } from "node:net";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { tmpdir } from "node:os";

const FOTOS = process.env.OGA_FOTOS ?? "";
const PUERTO = Number(process.env.OGA_PUERTO ?? 5299);
const MARIONETTE = PUERTO + 23000;
const FIREFOX = resolve(".firefox-98", "firefox", "firefox");
const PANTALLAS = [
  [600, 900],
  [680, 960],
];
const MANERAS = ["los tres", "el aviso y el subtítulo", "la lámpara y el subtítulo", "el subtítulo solo"];
if (FOTOS) mkdirSync(FOTOS, { recursive: true });
if (!existsSync(FIREFOX)) {
  console.log("No hay Firefox 98 en .firefox-98/: primero `npm run firefox-98`, que lo baja.");
  process.exit(1);
}

// ── Lo que mide `carteles`, sin copiarlo ──────────────────────────────────
const CARTELES = readFileSync("scripts/verificar-carteles.mjs", "utf8");
const desde = CARTELES.indexOf("async function medirLoQueSeLee(");
const hasta = CARTELES.indexOf("\nasync function ", desde + 1);
if (desde < 0 || hasta < 0) {
  console.log("No se encuentra `medirLoQueSeLee` en verificar-carteles.mjs.");
  process.exit(1);
}
const MEDIR = CARTELES.slice(desde, hasta).replace(/^async function medirLoQueSeLee/, "async function");
// La orden más larga del juego, como la busca `carteles`.
const LA_ORDEN_MAS_LARGA = (() => {
  const juego = readFileSync("src/game.ts", "utf8");
  const dic = readFileSync("src/i18n/es-PY.ts", "utf8");
  let larga = "";
  for (const m of juego.matchAll(/(?:rotulo|claveDelAviso)\(([^)]*)\)/g))
    for (const k of m[1].matchAll(/"([a-zA-Z0-9_.]+)"/g)) {
      const clave = k[1].replace(/\./g, "\\.");
      const re = new RegExp(`^\\s*"${clave}":\\s*\\n?\\s*"((?:[^"\\\\]|\\\\.)*)"`, "m");
      const texto = re.exec(dic)?.[1] ?? "";
      if (texto.length > larga.length) larga = texto;
    }
  return larga;
})();

// ── El juego, construido con la ventana de pruebas ────────────────────────
const DIST = mkdtempSync(join(tmpdir(), "oga-ff98-de-pie-"));
process.env.NODE_ENV = "development";
const { build } = await import("vite");
await build({ logLevel: "warn", build: { outDir: DIST, emptyOutDir: true } });

const TIPOS = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml",
  ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".opus": "audio/ogg", ".ogg": "audio/ogg",
  ".mp3": "audio/mpeg", ".bin": "application/octet-stream",
};
const servidor = createServer((pide, responde) => {
  let ruta = decodeURIComponent(new URL(pide.url, "http://x").pathname);
  if (ruta === "/__en-blanco") {
    responde.writeHead(200, { "content-type": "text/html" });
    responde.end("<!doctype html><title>.</title>");
    return;
  }
  if (ruta.endsWith("/")) ruta += "index.html";
  const fichero = join(DIST, ruta);
  // Sin trabajador de servicio: entre una tirada y otra serviría lo de antes.
  if (ruta === "/sw.js" || !fichero.startsWith(DIST) || !existsSync(fichero) || statSync(fichero).isDirectory()) {
    responde.writeHead(404);
    responde.end();
    return;
  }
  responde.writeHead(200, { "content-type": TIPOS[extname(fichero)] ?? "application/octet-stream" });
  responde.end(readFileSync(fichero));
});
await new Promise((r) => servidor.listen(PUERTO, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${PUERTO}`;

const perfil = mkdtempSync(join(tmpdir(), "oga-ff98-de-pie-perfil-"));
writeFileSync(
  join(perfil, "user.js"),
  [
    `user_pref("marionette.port", ${MARIONETTE});`,
    `user_pref("browser.shell.checkDefaultBrowser", false);`,
    `user_pref("datareporting.policy.dataSubmissionEnabled", false);`,
    `user_pref("toolkit.telemetry.reportingpolicy.firstRun", false);`,
    `user_pref("browser.startup.homepage_override.mstone", "ignore");`,
    `user_pref("app.update.disabledForTesting", true);`,
    `user_pref("browser.aboutwelcome.enabled", false);`,
    `user_pref("media.autoplay.default", 0);`,
    `user_pref("webgl.force-enabled", true);`,
    `user_pref("intl.accept_languages", "es-PY, es");`,
    // El ratón: puntero fino y que pasa por encima (2 | 4).
    `user_pref("ui.primaryPointerCapabilities", 6);`,
    `user_pref("ui.allPointerCapabilities", 6);`,
  ].join("\n"),
);
const firefox = spawn(FIREFOX, ["--headless", "--marionette", "--no-remote", "--profile", perfil, "about:blank"], {
  env: { ...process.env, MOZ_HEADLESS: "1" },
  stdio: "ignore",
});

function cerrar() {
  firefox.kill();
  servidor.close();
  rmSync(perfil, { recursive: true, force: true });
  rmSync(DIST, { recursive: true, force: true });
}

// ── Marionette: «largo:json» en los dos sentidos ──────────────────────────
let socket = null;
for (let i = 0; i < 60 && !socket; i++) {
  await new Promise((r) => setTimeout(r, 500));
  socket = await new Promise((r) => {
    const s = connect(MARIONETTE, "127.0.0.1", () => r(s));
    s.on("error", () => r(null));
  });
}
if (!socket) {
  console.log("Firefox 98 no abre Marionette.");
  cerrar();
  process.exit(1);
}
let llegado = Buffer.alloc(0);
const esperando = new Map();
let saludar;
const saludo = new Promise((r) => (saludar = r));
socket.on("data", (trozo) => {
  llegado = Buffer.concat([llegado, trozo]);
  for (;;) {
    const dos = llegado.indexOf(":");
    if (dos < 0) return;
    const largo = Number(llegado.subarray(0, dos).toString());
    if (llegado.length < dos + 1 + largo) return;
    const mensaje = JSON.parse(llegado.subarray(dos + 1, dos + 1 + largo).toString("utf8"));
    llegado = llegado.subarray(dos + 1 + largo);
    if (!Array.isArray(mensaje)) {
      saludar();
      continue;
    }
    const [, id, error, resultado] = mensaje;
    esperando.get(id)?.({ error, resultado });
    esperando.delete(id);
  }
});
await saludo;
let ultimo = 0;
async function orden(nombre, parametros = {}) {
  const texto = JSON.stringify([0, ++ultimo, nombre, parametros]);
  socket.write(`${Buffer.byteLength(texto)}:${texto}`);
  const { error, resultado } = await new Promise((r) => esperando.set(ultimo, r));
  if (error) throw new Error(`${nombre}: ${JSON.stringify(error).slice(0, 300)}`);
  return resultado;
}
const js = async (script, args = []) => (await orden("WebDriver:ExecuteScript", { script, args })).value;
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
async function esperar(condicion, ms) {
  for (const fin = Date.now() + ms; Date.now() < fin; await pausa(500))
    if (await js(`return !!(${condicion})`).catch(() => false)) return true;
  return false;
}
async function foto(nombre) {
  if (!FOTOS) return;
  const { value } = await orden("WebDriver:TakeScreenshot", { full: false });
  writeFileSync(join(FOTOS, `${nombre}.png`), Buffer.from(value, "base64"));
}

const resultados = [];
function comprobar(nombre, ok, detalle = "") {
  resultados.push(!!ok);
  console.log(`  ${ok ? "✓" : "✗"} ${nombre}${detalle ? `  —  ${detalle}` : ""}`);
}

/*
 * `checkVisibility` es de Firefox 106, y `medirLoQueSeLee` lo usa para
 * descartar lo que no se ve: la cuenta a mano, la misma que hace el reparto
 * cuando no lo hay.
 */
const SIN_CHECK_VISIBILITY = `if (!Element.prototype.checkVisibility)
  Element.prototype.checkVisibility = function (o) {
    for (let e = this; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none') return false;
      if (o && o.opacityProperty && Number(cs.opacity) === 0) return false;
    }
    return !(o && o.visibilityProperty && getComputedStyle(this).visibility === 'hidden');
  };`;

/*
 * En la misma llamada que mide, que entre una llamada y otra el juego apaga
 * en su fotograma lo que aquí se enciende a mano: el aviso, contra el cuadro.
 */
const MEDIR_EN_LA_PAGINA = `const hecho = arguments[arguments.length - 1];
  ${SIN_CHECK_VISIBILITY}
  const medir = (${MEDIR});
  medir([arguments[0], arguments[1], "chase", arguments[2]]).then((m) => {
    const caja = (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); };
    const aviso = document.querySelector('[data-hud="warning"]');
    const tablero = document.querySelector('[data-hud="tablero"]');
    const encendido = aviso && aviso.classList.contains('aviso-hud--visible') && getComputedStyle(aviso).visibility !== 'hidden';
    const a = encendido ? caja(aviso) : null;
    const t = tablero ? caja(tablero) : null;
    const encima = !!(a && t && Math.min(a[2], t[2]) - Math.max(a[0], t[0]) > 1 && Math.min(a[3], t[3]) - Math.max(a[1], t[1]) > 1);
    hecho({ m: m, aviso: a, tablero: t, encima: encima });
  }, (e) => hecho({ error: String((e && e.stack) || e) }));`;

try {
  await orden("WebDriver:NewSession", { capabilities: { alwaysMatch: { acceptInsecureCerts: true } } });
  await orden("WebDriver:SetTimeouts", { script: 60000 });
  const version = await js("return navigator.userAgent");
  comprobar("es Firefox 98", /Firefox\/98\./.test(version), version);
  for (const [ancho, alto] of PANTALLAS) {
    const t = `${ancho}×${alto}`;
    console.log(`\n${t}, de pie con ratón, el JAZ 90 en Taguató, de fuera`);
    // La ventana lleva bordes: se ajusta hasta que lo que se ve mida lo pedido.
    await orden("WebDriver:SetWindowRect", { width: ancho, height: alto });
    const [w, h] = await js("return [innerWidth, innerHeight]");
    await orden("WebDriver:SetWindowRect", { width: 2 * ancho - w, height: 2 * alto - h });
    await orden("WebDriver:Navigate", { url: `${BASE}/__en-blanco` });
    await js(`localStorage.clear(); localStorage.setItem("oga-veve:teclas-vistas", "1");`);
    await orden("WebDriver:Navigate", {
      url: `${BASE}/?escenario=tenerife-norte&hora=16&leccion=despegue&tramo=taguato&avion=jaz-90&meteo=`,
    });
    const arranco = await esperar("globalThis.__oga && globalThis.__oga.estado && globalThis.__oga.estado()", 120000);
    comprobar(`${t}: el juego arrancó`, arranco, (await js("return (window.__arranque || []).join(' · ')").catch(() => "")) || "");
    if (!arranco) continue;
    await pausa(4000);
    await js("globalThis.__oga.ponerVista && globalThis.__oga.ponerVista('chase')");
    await pausa(600);
    await foto(`${ancho}x${alto}-puesto`);
    /*
     * Primero que se mira lo que se quiere mirar: sin ratón o sin escala, lo
     * de abajo pasaría o fallaría por otra cosa.
     */
    const como = await js(`const hud = document.querySelector('.hud');
      const m = /^matrix\\(([^,]+),/.exec(getComputedStyle(hud).transform || '');
      return { raton: matchMedia('(pointer: fine) and (hover: hover)').matches,
        dePie: matchMedia('(orientation: portrait)').matches,
        zoom: 'zoom' in document.body.style, escala: m ? Number(m[1]) : 1 };`);
    comprobar(
      `${t}: de pie, con ratón y sin zoom`,
      como.raton && como.dePie && !como.zoom,
      `ratón ${como.raton}, de pie ${como.dePie}, zoom ${como.zoom}`,
    );
    comprobar(
      `${t}: el HUD, a 0,95 con transform`,
      Math.abs(como.escala - 0.95) < 0.005,
      `escala ${como.escala}`,
    );
    for (const manera of MANERAS) {
      const r = await orden("WebDriver:ExecuteAsyncScript", {
        script: MEDIR_EN_LA_PAGINA,
        args: [manera, LA_ORDEN_MAS_LARGA, true],
      }).then((x) => x.value);
      await foto(`${ancho}x${alto}-${manera.replace(/ /g, "-")}`);
      // Y otra vez sin dejarlo puesto, que deja todo como estaba.
      await orden("WebDriver:ExecuteAsyncScript", { script: MEDIR_EN_LA_PAGINA, args: [manera, LA_ORDEN_MAS_LARGA, false] });
      if (r.error) {
        comprobar(`${t}, ${manera}: se mide`, false, r.error.slice(0, 300));
        continue;
      }
      const { malos, perdidos, hundidos, cinturon } = r.m;
      const cinturonTapado = (cinturon ?? []).filter((x) => !x.startsWith("libre"));
      const fallos = [
        ...malos,
        ...perdidos,
        ...hundidos,
        ...cinturonTapado.map((x) => `el cartel del cinturón: ${x}`),
        ...(r.encima ? [`el aviso (${r.aviso.join(",")}) encima del cuadro (${r.tablero.join(",")})`] : []),
      ];
      const conAviso = manera === "los tres" || manera === "el aviso y el subtítulo";
      comprobar(
        `${t}, ${manera}: nada se pisa, nada se pierde, la columna a la vista${conAviso ? " y el aviso fuera del cuadro" : ""}`,
        fallos.length === 0 && (!conAviso || !!r.aviso),
        fallos.join(" · ") ||
          (conAviso ? (r.aviso ? `el aviso en ${r.aviso.join(",")}, el cuadro desde ${r.tablero?.[1]}` : "el aviso no se encendió") : "libre"),
      );
    }
  }
} catch (e) {
  comprobar("el banco termina", false, e.message);
} finally {
  await orden("Marionette:Quit", {}).catch(() => {});
  socket.destroy();
  await pausa(1000);
  cerrar();
}

const bien = resultados.filter(Boolean).length;
console.log(`\n${bien} de ${resultados.length}`);
process.exit(bien === resultados.length ? 0 : 1);
