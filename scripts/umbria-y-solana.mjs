#!/usr/bin/env node
/**
 * **La umbría y la solana, medidas** (#87).
 *
 * Fuera de los trópicos el sol de mediodía va siempre hacia el ecuador: al sur
 * en Canarias, al norte en Paraguay. La ladera que mira hacia él —la solana—
 * recibe más sol, se calienta y pierde antes el agua; la que le da la espalda
 * —la umbría— guarda la humedad y tiene más planta. Desde el aire se ve como
 * una raya en la cresta: de un lado más verde y del otro más pelado. Para que
 * la instructora la señale hace falta saber **dónde se ve de verdad**, y eso
 * sale de los mismos dos datos que la raya del alisio
 * (`scripts/lado-verde-y-seco.mjs`):
 *
 * - **El relieve**: el mapa lejano de cada escenario (Copernicus GLO-30) y,
 *   donde el juego tiene uno, el parche de relieve fino. Se cruza la zona con
 *   rectas de sur a norte —la dirección del sol de mediodía—, una cada
 *   kilómetro, y en cada una se buscan **las crestas locales**: un alto con
 *   ladera de bajada a los dos lados. De cada ladera solo cuenta lo que de
 *   verdad mira al norte o al sur (la orientación, del mismo relieve) y está a
 *   **la misma altura** que la otra, para que no se cuele la vegetación que
 *   cambia con la cota.
 * - **La ortofoto**: el verde, con el índice de exceso de verde
 *   (`2G − R − B` entre `R + G + B`; Woebbecke et al., 1995). Es una razón y
 *   no un brillo, así que la sombra de la propia foto no la hace más verde: la
 *   sombra tira a azul, y eso juega **en contra** de encontrar la umbría, no a
 *   favor.
 *
 * **Qué lado es la solana no se escribe a mano**: sale de la latitud del
 * sitio. Por encima del ecuador la solana mira al sur y por debajo al norte.
 *
 * **Y lo del alisio, aparte.** En Canarias la cara norte de una cresta es
 * también la que recibe el alisio, que llega del primer cuadrante: a
 * barlovento de la isla las dos cosas se suman y no se pueden separar con una
 * foto. Así que cada cresta se clasifica con los mismos alisios que usa
 * `lado-verde-y-seco.mjs` (del norte al nordeste): **a sotavento** si, con
 * todos ellos, queda detrás de la cresta principal de la isla —ahí el aire ya
 * llegó seco y lo que cambia de una ladera a otra es el sol—; **a barlovento**
 * o **en medio** si no. Solo las de sotavento van al juego; las otras se
 * cuentan en el resumen, que es donde se dice que se mezclan. En Paraguay no
 * hay alisio que suba montañas, y no se aparta nada.
 *
 * **Y la prueba de control**: si las laderas cambiaran de verde por azar, la
 * mitad de las crestas saldrían con la solana más verde. Se cuentan las dos
 * cosas por región —las islas, Madrid, Paraguay: un mismo sol y un mismo
 * clima—, y una región solo da raya si la umbría gana claramente: una prueba
 * de signos con p < 0,05 repartido entre las regiones que se prueban (la
 * corrección de Bonferroni: con tres pruebas, una saldría por azar una vez de
 * cada siete). Si no, aunque alguna cresta salga, no se pone.
 *
 * **Y no son solo las islas y Paraguay**: Madrid es un escenario del juego, y
 * la rampa de la sierra de Guadarrama cae en el mapa lejano de Cuatro Vientos.
 * Lo que dice qué lado es la solana es la latitud de cada sitio, no una regla
 * escrita para un archipiélago.
 *
 * Sale `data/hitos/umbria-y-solana.json`, en latitud y longitud, con el
 * resumen de cada zona y de cada región. Hace falta `ffmpeg` para leer la
 * ortofoto. Con `OGA_DETALLE=1` saca además cada cresta medida.
 *
 *   node scripts/umbria-y-solana.mjs
 */

import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = new URL('..', import.meta.url).pathname;
const R = 6_371_000;

/**
 * Las zonas. `relieve` es el mapa lejano de un escenario o un parche;
 * `ortofoto`, el encuadre que la cubre. `cumbre`, desde dónde se busca la isla
 * —la de `data/hitos/destacados.json`, de OpenStreetMap—. `alisio`, si hay que
 * apartar lo que hace el alisio.
 */
const ISLAS = [
  { isla: 'tenerife', lejos: 'tenerife-norte', cerca: ['tenerife-norte', 'tenerife-sur'], cumbre: [28.27269, -16.64227] },
  { isla: 'gran-canaria', lejos: 'gran-canaria', cerca: ['gran-canaria'], cumbre: [27.96193, -15.57177] },
  { isla: 'la-palma', lejos: 'la-palma', cerca: ['la-palma'], cumbre: [28.75423, -17.88489] },
  { isla: 'la-gomera', lejos: 'la-gomera', cerca: ['la-gomera'], cumbre: [28.10974, -17.24834] },
  { isla: 'el-hierro', lejos: 'el-hierro', cerca: ['el-hierro'], cumbre: [27.7293, -18.04047] },
  { isla: 'lanzarote', lejos: 'lanzarote', cerca: ['lanzarote'], cumbre: [28.99807, -13.74494] },
  { isla: 'fuerteventura', lejos: 'fuerteventura', cerca: ['fuerteventura'], cumbre: [28.10184, -14.35554] },
];
/*
 * Cada isla, a dos escalas: la isla entera en el mapa lejano, a unos
 * trescientos metros por muestra, con la foto del encuadre horizonte —lo que
 * usa la raya del alisio—; y lo que rodea a cada campo en su mapa cercano, a
 * unos cuarenta, con la foto del encuadre lejos, a ocho y medio. Las paredes
 * de un barranco caben en tres muestras del lejano, y en el cercano en
 * treinta. El alisio se mira siempre en el lejano, que es donde está la isla
 * entera.
 */
const ZONAS = [
  ...ISLAS.flatMap((i) => [
    { zona: i.isla, region: 'canarias', escala: 'isla', relieve: { lejos: i.lejos }, ortofoto: `${i.lejos}-horizonte`, isla: i, entre: 1000 },
    ...i.cerca.map((e) => ({ zona: i.isla, region: 'canarias', escala: e, relieve: { cerca: e }, ortofoto: `${e}-lejos`, isla: i, entre: 500 })),
  ]),
  // Madrid: la rampa de la sierra de Guadarrama y las sierras del oeste, en el mapa lejano de Cuatro Vientos.
  { zona: 'madrid', region: 'madrid', escala: 'cuatro-vientos', relieve: { lejos: 'cuatro-vientos' }, ortofoto: 'cuatro-vientos-horizonte', isla: null, entre: 1000 },
  // La cordillera de los Altos, sobre el lago: el parche fino, a treinta metros, y la foto de Asunción.
  { zona: 'cordillera-de-los-altos', region: 'paraguay', escala: 'parche', relieve: { parche: 'ypacarai' }, ortofoto: 'pettirossi-medio', isla: null, entre: 500 },
  // El Ybytyruzú, en el mapa lejano de Yvytu Rape: a casi ochocientos metros por muestra.
  {
    zona: 'ybytyruzu',
    region: 'paraguay',
    escala: 'yvytu-rape',
    relieve: { lejos: 'yvytu-rape' },
    ortofoto: 'yvytu-rape-horizonte',
    isla: null,
    centro: [-25.89691, -56.16943],
    radioM: 25_000,
    entre: 1000,
  },
];

/** Los alisios con que se mide la raya del alisio, grados: los mismos de `lado-verde-y-seco.mjs`. */
const ALISIOS = [0, 15, 30, 45];
/** A cuánto de la cresta principal deja una cresta de ser «detrás»: la del alisio misma, m. */
const LEJOS_DE_LA_PRINCIPAL = 1500;

/** Lo que tiene que dominar un alto a cada lado para ser cresta, m. */
const VENTANA = 1500;
/** Hasta dónde se sigue cada ladera desde la cresta, m. */
const CARA = 4000;
/**
 * **Cuánto tiene que bajar cada ladera**, m. Por debajo no es una ladera que
 * se vea desde el aire: es una loma, y de lejos las dos caras son la misma.
 */
const DESNIVEL = 120;
/** Lo que puede volver a subir el suelo antes de dar la ladera por acabada: el fondo del valle, m. */
const FONDO = 25;
/**
 * **Cuánto se aparta de su norte o su sur lo que se cuenta de cada ladera**,
 * grados. Una ladera que mira al este no es umbría ni solana, aunque esté al
 * norte de la cresta.
 */
const ORIENTADA = 60;
/** Lo que tiene que caer un suelo para contar como ladera en la cuenta ladera a ladera: un 15 %, unos ocho grados. */
const PENDIENTE_DE_LADERA = 0.15;
/** Lo mínimo de cada ladera que tiene que quedar medido, en muestras. */
const MINIMO = 3;
/**
 * **Cuánto más verde tiene que ser la umbría**, en el índice: lo mismo que
 * la raya del alisio (`CONTRASTE` en `lado-verde-y-seco.mjs`), una décima
 * parte del recorrido de −1 a 1.
 */
const CONTRASTE = 0.035;
/** A cuánto se juntan dos crestas de rectas vecinas, m. */
const JUNTOS = 1200;
/** El p de la prueba de signos, para todas las regiones juntas: se reparte entre ellas. */
const P_MAXIMA = 0.05;

const ffmpegRgb = (ruta) =>
  new Promise((listo, falla) => {
    const p = spawn('ffmpeg', ['-v', 'error', '-i', ruta, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], {
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    const trozos = [];
    p.stdout.on('data', (t) => trozos.push(t));
    p.on('close', (code) => (code === 0 ? listo(Buffer.concat(trozos)) : falla(new Error(`ffmpeg salió con ${code}`))));
  });

const medidas = (ruta) =>
  new Promise((listo, falla) => {
    const p = spawn('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', ruta]);
    let salida = '';
    p.stdout.on('data', (t) => (salida += t));
    p.on('close', (code) => (code === 0 ? listo(salida.trim().split(',').map(Number)) : falla(new Error(`ffprobe salió con ${code}`))));
  });

/** Un relieve con su marco local: x al este, y al norte, en metros. */
function marco(lat0, lon0) {
  const k = Math.cos((lat0 * Math.PI) / 180);
  return {
    aXY: (lat, lon) => [((lon - lon0) * R * Math.PI * k) / 180, ((lat - lat0) * R * Math.PI) / 180],
    aLatLon: (x, y) => [lat0 + (y * 180) / (R * Math.PI), lon0 + (x * 180) / (R * Math.PI * k)],
  };
}

/** Una rejilla de cotas con su lectura bilineal: con el mapa lejano a trescientos metros, a saltos no hay orientación. */
function rejilla(alturas, columnas, filas, colDe, filaDe) {
  return (x, y) => {
    const c = colDe(x, y);
    const f = filaDe(x, y);
    if (c < 0 || f < 0 || c > columnas - 1 || f > filas - 1) return null;
    const c0 = Math.min(Math.floor(c), columnas - 2);
    const f0 = Math.min(Math.floor(f), filas - 2);
    const a = c - c0;
    const b = f - f0;
    const v = (ff, cc) => alturas[ff * columnas + cc];
    return (
      v(f0, c0) * (1 - a) * (1 - b) + v(f0, c0 + 1) * a * (1 - b) + v(f0 + 1, c0) * (1 - a) * b + v(f0 + 1, c0 + 1) * a * b
    );
  };
}

const relieveLejos = (escenario) => relieveDeMapa(escenario, '-lejos');

function relieveDeMapa(escenario, sufijo) {
  const meta = JSON.parse(readFileSync(join(RAIZ, 'data', 'terrain', `${escenario}${sufijo}.json`), 'utf8'));
  const b = readFileSync(join(RAIZ, 'data', 'terrain', `${escenario}${sufijo}.bin`));
  const alturas = new Int16Array(b.buffer, b.byteOffset, b.length / 2);
  const res = meta.resolucion;
  const paso = meta.tamanoM / (res - 1);
  const mitad = meta.tamanoM / 2;
  const { lat, lon } = meta.origen;
  // La misma proyección que `copernicus-a-relieve.mjs`.
  const cota = rejilla(alturas, res, res, (x) => (x + mitad) / paso, (_x, y) => (-y + mitad) / paso);
  return { paso, mitad, cota, ...marco(lat, lon), fuente: `${escenario}${sufijo || ' (cercano)'}` };
}

function relieveDeParche(id) {
  const meta = JSON.parse(readFileSync(join(RAIZ, 'data', 'terrain', 'parches', `${id}.json`), 'utf8'));
  const b = readFileSync(join(RAIZ, 'data', 'terrain', 'parches', `${id}.bin`));
  const alturas = new Int16Array(b.buffer, b.byteOffset, b.length / 2);
  const lat0 = (meta.sur + meta.norte) / 2;
  const lon0 = (meta.oeste + meta.este) / 2;
  const m = marco(lat0, lon0);
  // Filas de norte a sur, como las deja `relieve-fino.mjs`.
  const colDe = (x, y) => ((m.aLatLon(x, y)[1] - meta.oeste) / (meta.este - meta.oeste)) * (meta.columnas - 1);
  const filaDe = (x, y) => ((meta.norte - m.aLatLon(x, y)[0]) / (meta.norte - meta.sur)) * (meta.filas - 1);
  const cota = rejilla(alturas, meta.columnas, meta.filas, colDe, filaDe);
  const paso = ((meta.norte - meta.sur) * R * Math.PI) / 180 / (meta.filas - 1);
  const mitad = Math.max(((meta.norte - meta.sur) * R * Math.PI) / 360, ((meta.este - meta.oeste) * R * Math.PI * Math.cos((lat0 * Math.PI) / 180)) / 360);
  return { paso, mitad, cota, ...m, fuente: `parche ${id}` };
}

/** El verde de la ortofoto en un punto, con un cuadro de alrededor del tamaño de una muestra del relieve. */
async function ortofoto(encuadre, radioM) {
  const meta = JSON.parse(readFileSync(join(RAIZ, 'data', 'ortho', `${encuadre}.json`), 'utf8'));
  const ruta = join(RAIZ, 'data', 'ortho', `${encuadre}.jpg`);
  const rgb = await ffmpegRgb(ruta);
  /*
   * **Y con el tamaño que tiene la foto, no el que dice su ficha**: la de
   * Yvytu Rape se guardó reducida a dos tercios, y leída con el de la ficha
   * cada punto caía fuera.
   */
  const [ancho, alto] = await medidas(ruta);
  const escala = ancho / meta.pixeles.ancho;
  const n = 256 * 2 ** meta.zoom * escala;
  const x0 = meta.esquina.col * 256 * escala;
  const y0 = meta.esquina.fila * 256 * escala;
  const r = Math.max(1, Math.round((radioM * escala) / meta.metrosPorPixel));
  const verde = (lat, lon) => {
    const rad = (lat * Math.PI) / 180;
    const px = Math.round(((lon + 180) / 360) * n - x0);
    const py = Math.round(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n - y0);
    let suma = 0;
    let cuantos = 0;
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const x = px + dx;
        const y = py + dy;
        if (x < 0 || y < 0 || x >= ancho || y >= alto) continue;
        const i = (y * ancho + x) * 3;
        const rr = rgb[i];
        const g = rgb[i + 1];
        const bb = rgb[i + 2];
        suma += (2 * g - rr - bb) / (rr + g + bb + 1);
        cuantos++;
      }
    return cuantos ? suma / cuantos : null;
  };
  return { verde, metrosPorPixel: meta.metrosPorPixel / escala, fuente: meta.fuente };
}

/** La isla: lo que está sobre el mar y se toca con la cumbre, en una rejilla de `paso`. */
function laIsla(rel, cumbre, radioM) {
  const paso = rel.paso;
  const n = Math.ceil((2 * rel.mitad) / paso) + 1;
  const dentro = new Uint8Array(n * n);
  const aCelda = (x, y) => [Math.round((x + rel.mitad) / paso), Math.round((rel.mitad - y) / paso)];
  const [cx, cy] = rel.aXY(cumbre[0], cumbre[1]);
  const [c0, f0] = aCelda(cx, cy);
  const cola = [[c0, f0]];
  dentro[f0 * n + c0] = 1;
  while (cola.length) {
    const [c, f] = cola.pop();
    for (const [dc, df] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const cc = c + dc;
      const ff = f + df;
      if (cc < 0 || ff < 0 || cc >= n || ff >= n || dentro[ff * n + cc]) continue;
      const x = cc * paso - rel.mitad;
      const y = rel.mitad - ff * paso;
      if (radioM && Math.hypot(x - cx, y - cy) > radioM) continue;
      const z = rel.cota(x, y);
      if (z === null || z <= 0) continue;
      dentro[ff * n + cc] = 1;
      cola.push([cc, ff]);
    }
  }
  return (x, y) => {
    const [c, f] = aCelda(x, y);
    return c >= 0 && f >= 0 && c < n && f < n && dentro[f * n + c] === 1;
  };
}

/** Hacia dónde baja la ladera en un punto, grados desde el norte; y cuánto, en tanto por uno. */
function orientacion(rel, x, y) {
  const h = rel.paso;
  const e = rel.cota(x + h, y);
  const o = rel.cota(x - h, y);
  const nn = rel.cota(x, y + h);
  const s = rel.cota(x, y - h);
  if (e === null || o === null || nn === null || s === null) return null;
  const gx = (e - o) / (2 * h);
  const gy = (nn - s) / (2 * h);
  return { haciaDonde: ((Math.atan2(-gx, -gy) * 180) / Math.PI + 360) % 360, pendiente: Math.hypot(gx, gy) };
}

const media = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN);
const separacion = (a, b) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);

/** La probabilidad de sacar `k` o más de `n` a cara o cruz: la prueba de signos, de una cola. */
function pruebaDeSignos(k, n) {
  let p = 0;
  let comb = 1;
  for (let i = 0; i <= n; i++) {
    if (i > 0) comb = (comb * (n - i + 1)) / i;
    if (i >= k) p += comb / 2 ** n;
  }
  return p;
}

/**
 * Si una cresta queda detrás de la cresta principal de la isla con todos los
 * alisios: `sotavento`; delante con todos, `barlovento`; si no, `en-medio`.
 */
function respectoAlAlisio(rel, enLaZona, x, y) {
  let detras = 0;
  let delante = 0;
  for (const vientoDe of ALISIOS) {
    const va = ((vientoDe + 180) * Math.PI) / 180;
    const w = [Math.sin(va), Math.cos(va)];
    let tMax = null;
    let eMax = -Infinity;
    for (let t = -80_000; t <= 80_000; t += 150) {
      const px = x + w[0] * t;
      const py = y + w[1] * t;
      if (!enLaZona(px, py)) continue;
      const z = rel.cota(px, py);
      if (z !== null && z > eMax) {
        eMax = z;
        tMax = t;
      }
    }
    if (tMax === null) continue;
    // La cresta está en t = 0: detrás es que la principal le queda antes, viento arriba.
    if (tMax < -LEJOS_DE_LA_PRINCIPAL) detras++;
    else if (tMax > LEJOS_DE_LA_PRINCIPAL) delante++;
    // Y si con algún alisio es ella la principal, es la raya del alisio misma.
    else return 'cresta-del-alisio';
  }
  if (detras === ALISIOS.length) return 'sotavento';
  if (delante === ALISIOS.length) return 'barlovento';
  return 'en-medio';
}

/** El mapa lejano de cada isla y la isla en él, una vez: con él se mira el alisio. */
const islasLeidas = new Map();
function laIslaEntera(i) {
  if (!islasLeidas.has(i.isla)) {
    const rel = relieveLejos(i.lejos);
    islasLeidas.set(i.isla, { rel, dentro: laIsla(rel, i.cumbre) });
  }
  return islasLeidas.get(i.isla);
}

async function medirLaZona(z) {
  const rel = z.relieve.lejos
    ? relieveLejos(z.relieve.lejos)
    : z.relieve.cerca
      ? relieveDeMapa(z.relieve.cerca, '')
      : relieveDeParche(z.relieve.parche);
  const foto = await ortofoto(z.ortofoto, rel.paso / 2);
  const paso = Math.max(rel.paso / 2, foto.metrosPorPixel);
  const isla = z.isla ? laIslaEntera(z.isla) : null;
  // De un marco a otro, por latitud y longitud.
  const enLaIsla = (x, y) => isla.dentro(...isla.rel.aXY(...rel.aLatLon(x, y)));
  const [ox, oy] = z.centro ? rel.aXY(z.centro[0], z.centro[1]) : [0, 0];
  const enLaZona = (x, y) => {
    if (z.radioM && Math.hypot(x - ox, y - oy) > z.radioM) return false;
    const c = rel.cota(x, y);
    if (c === null || c <= 0) return false;
    return isla ? enLaIsla(x, y) : true;
  };
  const [latC] = rel.aLatLon(ox, oy);
  /*
   * **Dónde está el sol a mediodía**: hacia el ecuador. `polo` es hacia dónde
   * mira la umbría, en el sentido de la recta: +1 al norte, −1 al sur.
   */
  const polo = latC >= 0 ? 1 : -1;
  const alcance = Math.min(rel.mitad, z.radioM ?? Infinity);
  const crestas = [];
  for (let sx = -alcance; sx <= alcance; sx += z.entre) {
    const x = ox + sx;
    // De sur a norte.
    const m = [];
    for (let ty = -alcance; ty <= alcance; ty += paso) {
      const y = oy + ty;
      if (!enLaZona(x, y)) {
        m.push(null);
        continue;
      }
      const ele = rel.cota(x, y);
      m.push(ele === null ? null : { x, y, ele });
    }
    const w = Math.round(VENTANA / paso);
    const maxPasos = Math.round(CARA / paso);
    for (let i = 0; i < m.length; i++) {
      const c = m[i];
      if (!c) continue;
      let esAlto = true;
      for (let j = Math.max(0, i - w); j <= Math.min(m.length - 1, i + w) && esAlto; j++)
        if (j !== i && m[j] && (m[j].ele > c.ele || (m[j].ele === c.ele && j < i))) esAlto = false;
      if (!esAlto) continue;
      // Cada ladera, de la cresta hasta el fondo del valle o hasta donde acaba lo medido.
      const ladera = (sentido) => {
        const lista = [];
        let minimo = c.ele;
        for (let k = 1; k <= maxPasos; k++) {
          const p = m[i + sentido * k];
          if (!p) break;
          if (p.ele > minimo + FONDO) break;
          minimo = Math.min(minimo, p.ele);
          lista.push({ ...p, d: k * paso });
        }
        // Lo que queda por encima del fondo: lo que vuelve a subir no es de esta ladera.
        const hasta = lista.findIndex((p) => p.ele === minimo);
        return { puntos: lista.slice(0, hasta + 1), minimo };
      };
      const norte = ladera(1);
      const sur = ladera(-1);
      if (c.ele - norte.minimo < DESNIVEL || c.ele - sur.minimo < DESNIVEL) continue;
      // A la misma altura: entre el fondo más alto de los dos y la cresta, sin los dos extremos.
      const base = Math.max(norte.minimo, sur.minimo);
      const margen = 0.15 * (c.ele - base);
      const deLaCara = (ladera, mira) =>
        ladera.puntos.filter((p) => {
          if (p.ele < base + margen || p.ele > c.ele - margen) return false;
          const o = orientacion(rel, p.x, p.y);
          return o !== null && separacion(o.haciaDonde, mira) <= ORIENTADA;
        });
      const caraN = deLaCara(norte, 0);
      const caraS = deLaCara(sur, 180);
      if (caraN.length < MINIMO || caraS.length < MINIMO) continue;
      const verdeDe = (cara) => {
        const v = cara.map((p) => foto.verde(...rel.aLatLon(p.x, p.y))).filter((v) => v !== null);
        return v.length >= MINIMO ? media(v) : null;
      };
      const vN = verdeDe(caraN);
      const vS = verdeDe(caraS);
      if (vN === null || vS === null) continue;
      const [umbria, solana, vU, vSol] = polo > 0 ? [caraN, caraS, vN, vS] : [caraS, caraN, vS, vN];
      crestas.push({
        c,
        umbria,
        solana,
        vU,
        vSol,
        contraste: vU - vSol,
        alisio: isla ? respectoAlAlisio(isla.rel, isla.dentro, ...isla.rel.aXY(...rel.aLatLon(c.x, c.y))) : 'sin-alisio',
      });
    }
  }
  // Una cresta sale en varias rectas vecinas: se cuenta una vez, la más alta.
  crestas.sort((a, b) => b.c.ele - a.c.ele);
  const unicas = [];
  for (const k of crestas) if (!unicas.some((o) => Math.hypot(o.c.x - k.c.x, o.c.y - k.c.y) < JUNTOS)) unicas.push(k);

  const resumen = {};
  for (const clase of ['sotavento', 'barlovento', 'en-medio', 'cresta-del-alisio', 'sin-alisio']) {
    const de = unicas.filter((k) => k.alisio === clase);
    if (!de.length) continue;
    const derecho = de.filter((k) => k.contraste >= CONTRASTE).length;
    const alReves = de.filter((k) => k.contraste <= -CONTRASTE).length;
    resumen[clase] = {
      crestas: de.length,
      umbriaMasVerde: derecho,
      solanaMasVerde: alReves,
      contrasteMedio: Number(media(de.map((k) => k.contraste)).toFixed(3)),
      p: derecho + alReves ? Number(pruebaDeSignos(derecho, derecho + alReves).toFixed(4)) : null,
    };
  }
  /*
   * **Y ladera a ladera, sin buscar crestas**: todo lo que mira al norte
   * contra todo lo que mira al sur, con pendiente de ladera y por bandas de
   * cien metros de cota, para que pesen igual las dos a cada altura. Es la
   * cuenta de si la umbría es más verde **en general** aquí; la de las
   * crestas dice además **dónde se ve como una raya**.
   */
  const laderas = {};
  const claseCache = new Map();
  const claseDe = (x, y) => {
    if (!isla) return 'sin-alisio';
    const k = `${Math.round(x / 2000)},${Math.round(y / 2000)}`;
    if (!claseCache.has(k)) claseCache.set(k, respectoAlAlisio(isla.rel, isla.dentro, ...isla.rel.aXY(...rel.aLatLon(x, y))));
    return claseCache.get(k);
  };
  const pasoL = Math.max(rel.paso, 100);
  for (let x = ox - alcance; x <= ox + alcance; x += pasoL)
    for (let y = oy - alcance; y <= oy + alcance; y += pasoL) {
      if (!enLaZona(x, y)) continue;
      const o = orientacion(rel, x, y);
      if (!o || o.pendiente < PENDIENTE_DE_LADERA) continue;
      const mira = separacion(o.haciaDonde, polo > 0 ? 0 : 180) <= 45 ? 'umbria' : separacion(o.haciaDonde, polo > 0 ? 180 : 0) <= 45 ? 'solana' : null;
      if (!mira) continue;
      const v = foto.verde(...rel.aLatLon(x, y));
      if (v === null) continue;
      const clase = claseDe(x, y);
      const banda = Math.floor(rel.cota(x, y) / 100);
      const c = ((laderas[clase] ??= {})[banda] ??= { umbria: [], solana: [] });
      c[mira].push(v);
    }
  const porLaderas = {};
  for (const [clase, bandas] of Object.entries(laderas)) {
    let peso = 0;
    let dif = 0;
    let nU = 0;
    let nS = 0;
    for (const b of Object.values(bandas)) {
      if (b.umbria.length < 3 || b.solana.length < 3) continue;
      const w = Math.min(b.umbria.length, b.solana.length);
      dif += w * (media(b.umbria) - media(b.solana));
      peso += w;
      nU += b.umbria.length;
      nS += b.solana.length;
    }
    if (peso) porLaderas[clase] = { umbria: nU, solana: nS, diferencia: Number((dif / peso).toFixed(3)) };
  }
  console.log(`\n${z.zona} (${z.escala}) · ${rel.fuente}, ${Math.round(rel.paso)} m por muestra · ${z.ortofoto}, ${foto.metrosPorPixel.toFixed(1)} m por píxel`);
  console.log(`  la solana mira al ${polo > 0 ? 'sur' : 'norte'} (latitud ${latC.toFixed(2)}°)`);
  for (const [clase, v] of Object.entries(porLaderas))
    console.log(`  laderas ${clase}: ${v.umbria} a la umbría y ${v.solana} a la solana · umbría más verde en ${v.diferencia}`);
  for (const [clase, v] of Object.entries(resumen))
    console.log(
      `  ${clase}: ${v.crestas} crestas · umbría más verde en ${v.umbriaMasVerde}, solana más verde en ${v.solanaMasVerde} · contraste medio ${v.contrasteMedio} · p ${v.p}`,
    );
  const punto = (p) => [...rel.aLatLon(p.x, p.y).map((g) => Number(g.toFixed(5))), Math.round(p.ele)];
  const enMedio = (cara) => [...cara].sort((a, b) => a.d - b.d)[Math.floor(cara.length / 2)];
  // Fuera del alisio: a sotavento en Canarias; en Paraguay, todo.
  const limpias = unicas
    .filter((k) => k.alisio === (isla ? 'sotavento' : 'sin-alisio'))
    .map((k) => ({
      cresta: punto(k.c),
      umbria: punto(enMedio(k.umbria)),
      solana: punto(enMedio(k.solana)),
      indice: [Number(k.vU.toFixed(3)), Number(k.vSol.toFixed(3))],
      contraste: k.contraste,
    }));
  if (process.env.OGA_DETALLE)
    for (const k of unicas)
      console.log(
        `    ${k.alisio.padEnd(17)} ${punto(k.c).join(', ')} · umbría ${k.vU.toFixed(3)} solana ${k.vSol.toFixed(3)} · ${k.contraste.toFixed(3)} · caras ${k.umbria.length}/${k.solana.length}`,
      );
  return {
    zona: z.zona,
    region: z.region,
    escala: z.escala,
    relieve: rel.fuente,
    metrosPorMuestra: Math.round(rel.paso),
    ortofoto: z.ortofoto,
    solanaMiraAl: polo > 0 ? 'sur' : 'norte',
    laderas: porLaderas,
    resumen,
    limpias,
  };
}

const medidas_ = [];
for (const z of ZONAS) medidas_.push(await medirLaZona(z));

/*
 * **La prueba de control, por clima**: todas las crestas fuera del alisio de
 * una misma región —las islas, o Paraguay— juntas, que es donde el sol y el
 * agua son los mismos. Una isla sola da tan pocas crestas a sotavento que ni
 * un efecto de verdad pasaría la prueba; y juntarlas por clima, y no todas,
 * es no mezclar una ladera de Fuerteventura con una de Itá.
 */
const regiones = {};
for (const m of medidas_) {
  const r = (regiones[m.region] ??= { crestas: 0, umbriaMasVerde: 0, solanaMasVerde: 0, contrastes: [] });
  for (const k of m.limpias) {
    r.crestas++;
    r.contrastes.push(k.contraste);
    if (k.contraste >= CONTRASTE) r.umbriaMasVerde++;
    if (k.contraste <= -CONTRASTE) r.solanaMasVerde++;
  }
}
const P_POR_REGION = P_MAXIMA / Object.keys(regiones).length;
for (const [nombre, r] of Object.entries(regiones)) {
  const n = r.umbriaMasVerde + r.solanaMasVerde;
  r.contrasteMedio = Number(media(r.contrastes).toFixed(3));
  delete r.contrastes;
  r.p = n ? Number(pruebaDeSignos(r.umbriaMasVerde, n).toFixed(4)) : null;
  r.pasa = r.umbriaMasVerde >= MINIMO && r.p !== null && r.p < P_POR_REGION;
  console.log(
    `\n${nombre}, fuera del alisio: ${r.crestas} crestas · umbría más verde en ${r.umbriaMasVerde}, solana en ${r.solanaMasVerde} · contraste medio ${r.contrasteMedio} · p ${r.p} (hace falta < ${P_POR_REGION.toFixed(4)}) → ${r.pasa ? 'hay raya' : 'no hay raya que enseñar'}`,
  );
}

/*
 * Lo que va al juego: de las regiones que pasan, cada cresta donde la umbría
 * sale claramente más verde. Medida a dos escalas, la misma cresta sale dos
 * veces: se queda la de más contraste.
 */
const zonas = [];
for (const m of medidas_) {
  const { limpias, ...resto } = m;
  const tramos = regiones[m.region].pasa
    ? limpias.filter((k) => k.contraste >= CONTRASTE).map(({ contraste: _c, ...t }) => ({ ...t, contraste: Number(_c.toFixed(3)) }))
    : [];
  zonas.push({ ...resto, tramos });
}
const todos = zonas.flatMap((z) => z.tramos.map((t) => ({ z, t }))).sort((a, b) => b.t.contraste - a.t.contraste);
const puestos = [];
const metros = (a, b) =>
  Math.hypot(((a[1] - b[1]) * Math.PI * R * Math.cos((a[0] * Math.PI) / 180)) / 180, ((a[0] - b[0]) * Math.PI * R) / 180);
for (const { z, t } of todos) {
  if (puestos.some((o) => metros(o.cresta, t.cresta) < JUNTOS)) z.tramos.splice(z.tramos.indexOf(t), 1);
  else puestos.push(t);
}
for (const z of zonas) if (z.tramos.length) console.log(`${z.zona} (${z.escala}): ${z.tramos.length} tramos`);

writeFileSync(
  join(RAIZ, 'data', 'hitos', 'umbria-y-solana.json'),
  `${JSON.stringify(
    {
      fuente:
        'Relieve: Copernicus DEM GLO-30 (mapa lejano de cada escenario y parche del lago Ypacaraí). Verde: ortofoto PNOA del IGN en Canarias y Sentinel-2 cloudless de EOX en Paraguay. Medido con scripts/umbria-y-solana.mjs.',
      licencia:
        'Copernicus DEM: licencia de uso libre de Copernicus · PNOA: CC BY 4.0 scne.es · Sentinel-2 cloudless: CC BY-NC-SA 4.0 EOX IT Services',
      pPorRegion: Number(P_POR_REGION.toFixed(4)),
      regiones,
      zonas,
    },
    null,
    1,
  )}\n`,
);
