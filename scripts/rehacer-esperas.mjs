#!/usr/bin/env node
/**
 * Vuelve a deducir los puntos de espera de un `.aero.json` ya extraído, con la
 * regla del extractor (`esperas-deducidas.mjs`) y sin pasar por Overpass.
 *
 *     node scripts/rehacer-esperas.mjs SGVM SGOL
 *     node scripts/rehacer-esperas.mjs --comprobar SGVM SGOL
 *
 * Existe porque la regla cambió (H330: de noventa metros siempre a la tabla
 * 3-2 del Anexo 14) y volver a extraer un campo trae con él todo lo que haya
 * cambiado en OpenStreetMap desde la última vez, que no es lo que se quiere
 * cambiar. Es **el mismo código** que usa el extractor, sobre las pistas y las
 * calles que ya tiene el fichero: no hay una segunda copia de la regla.
 *
 * Solo toca los campos cuyas esperas son todas deducidas: si OpenStreetMap
 * trae alguna, el extractor no deduce ninguna, y aquí tampoco. Las puestas a
 * mano (`manual`) se quedan donde están.
 *
 * Con `--comprobar` no escribe: dice qué cambiaría y sale con 1 si algo
 * cambia.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  aLaLinea,
  esperaDeducida,
  largoDelEje,
  segunLaTabla,
  tipoDePista,
  distanciaDeEspera,
} from "./esperas-deducidas.mjs";

const args = process.argv.slice(2);
const comprobar = args.includes("--comprobar");
const icaos = args.filter((a) => !a.startsWith("--")).map((s) => s.toUpperCase());
if (!icaos.length) {
  console.error("Uso: node scripts/rehacer-esperas.mjs [--comprobar] SGVM SGOL");
  process.exit(2);
}

let cambia = false;
for (const icao of icaos) {
  const ruta = join("data/aerodromes", `${icao.toLowerCase()}.aero.json`);
  const texto = readFileSync(ruta, "utf8");
  const campo = JSON.parse(texto);
  const esperas = campo.holdingPositions ?? [];
  if (esperas.some((h) => h.source === "osm")) {
    console.log(`${icao}: trae esperas de OpenStreetMap; no se deduce ninguna`);
    continue;
  }
  for (const pista of campo.runways)
    console.log(
      `${icao} pista ${pista.ref || "(sin número)"}: ${Math.round(largoDelEje(pista))} m, ` +
        `${tipoDePista(icao, pista)} → ${distanciaDeEspera(largoDelEje(pista), tipoDePista(icao, pista))} m`,
    );
  const nuevas = esperaDeducida(campo.taxiways ?? [], campo.runways ?? [], segunLaTabla(icao));
  const aMano = esperas.filter((h) => h.source !== "derivado");
  const lista = [...nuevas, ...aMano];
  /*
   * Se cambia el bloque de las esperas y nada más. Reescribir el fichero
   * entero con `JSON.stringify` no siempre devuelve el mismo texto —Vallemí y
   * Pedro Juan Caballero no lo hacen—, y un cambio de una línea saldría como
   * uno de cientos.
   */
  const bloque = /\n  "holdingPositions": \[[\s\S]*?\n  \](,?)\n/;
  const hallado = bloque.exec(texto);
  if (!hallado) throw new Error(`${icao}: no se encuentra el bloque de las esperas`);
  const sangrado = JSON.stringify(lista, null, 2).replace(/\n/g, "\n  ");
  const nuevo = texto.replace(bloque, `\n  "holdingPositions": ${sangrado}${hallado[1]}\n`);
  if (JSON.stringify(JSON.parse(nuevo).holdingPositions) !== JSON.stringify(lista))
    throw new Error(`${icao}: el bloque reescrito no dice lo mismo`);
  const distancia = (h) =>
    Math.min(...campo.runways.map((r) => aLaLinea(h.xy, r.centerline))).toFixed(1);
  for (const h of esperas.filter((h) => h.source === "derivado"))
    console.log(`  antes  ${JSON.stringify(h.xy)} ${h.ref ?? "—"} a ${distancia(h)} m del eje`);
  for (const h of nuevas)
    console.log(`  ahora  ${JSON.stringify(h.xy)} ${h.ref ?? "—"} a ${distancia(h)} m del eje`);
  if (nuevo === texto) {
    console.log(`  ${icao}: igual`);
    continue;
  }
  cambia = true;
  if (comprobar) console.log(`  ${icao}: cambiaría`);
  else {
    writeFileSync(ruta, nuevo);
    console.log(`  ${icao}: escrito`);
  }
}
if (comprobar && cambia) process.exit(1);
