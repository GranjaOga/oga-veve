/**
 * **Las dos semialas en las gafas de física** (#40; ADR 0039, enmienda H306).
 *
 * Como las flechas, no calcula nada: recibe lo que el modelo acaba de contar
 * de cada semiala, ya leído (`lecturaDeLasSemialas` en
 * `flight/gafas-de-fisica.ts`), y lo coloca sobre el avión. Tres cosas:
 *
 * - **Cada semiala pintada encima del ala**, con los colores de la cuña sobre
 *   su propio ángulo: ámbar con menos margen que el de una final, roja desde
 *   1,1 veces la pérdida. Lejos de la pérdida, nada: verde no se pinta, que el
 *   dibujo de siempre no lleve una marca en cada ala.
 * - **La que ha pasado su pérdida, rayada**: roja con franjas oscuras de borde
 *   a borde, el ala rota. Así se distingue la que está cerca de la que ya cae,
 *   que las dos son rojas.
 * - **El par de alabeo** que suma esa pérdida, como una flecha curva alrededor
 *   del fuselaje, la que se ve de frente desde la cámara de detrás: sale de
 *   arriba y baja hacia el ala que cae. Celeste, como la sustentación, que es
 *   la que falta de un lado.
 *
 * Y desde el peldaño de las cifras, el ángulo de cada semiala encima de ella,
 * en grados.
 *
 * **Nada se rehace en cada imagen.** La planta de cada semiala se mide una
 * vez, del modelo del avión, y se hace una malla de cuatro puntos; el color
 * cambia solo cuando cambia el estado; el arco se corta con `drawRange`, como
 * los de cabeceo; y la cifra se reescribe cuando cambia el grado, cuatro veces
 * por segundo como mucho. Lejos de la pérdida el grupo entero está escondido y
 * no cuesta ni un dibujo.
 */

import {
  BufferAttribute,
  BufferGeometry,
  type Camera,
  CanvasTexture,
  ConeGeometry,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Vector3,
  BackSide,
  type Object3D,
} from "three";
import {
  ARCO_EN_ENVERGADURAS,
  semialasALaVista,
  type EstadoDeLaSemiala,
  type LecturaDeLasSemialas,
} from "../flight/gafas-de-fisica";
import { COLORES, CONTORNO, TUBO, TUBO_BORDE, tuboDelArco, UnArco } from "./flechas-de-fisica";
import { UNA_PASADA } from "./una-pasada";

/** Los colores de la cabina, los mismos de la cuña (`--cabina-precaucion` y `--cabina-limite`). */
export const COLOR_DE_LA_SEMIALA: Readonly<Record<Exclude<EstadoDeLaSemiala, "normal">, number>> = {
  precaucion: 0xffb02e,
  limite: 0xff3b30,
  perdida: 0xff3b30,
};

/** Lo que tapa el color: deja ver el ala debajo, que se sepa qué ala es. */
const OPACIDAD = 0.62;
/** Las franjas de la semiala que ha pasado su pérdida, de la raíz a la punta. */
const FRANJAS = 6;
/** Lo que se levanta la marca sobre el ala, en envergaduras: que no se meta en la chapa. */
const SOBRE_EL_ALA = 0.006;

/**
 * **La planta de una semiala**, en los ejes del avión (x a la derecha, y
 * arriba, z hacia la cola), m: de la raíz a la punta, con el borde de ataque y
 * el de salida en cada una. La de la izquierda es la misma con x cambiada de
 * signo.
 */
export interface PlantaDeLaSemiala {
  readonly raiz: number;
  readonly punta: number;
  readonly yRaiz: number;
  readonly yPunta: number;
  readonly ataqueRaiz: number;
  readonly salidaRaiz: number;
  readonly ataquePunta: number;
  readonly salidaPunta: number;
}

/**
 * **La planta sin modelo**: un rectángulo de la envergadura y la cuerda media,
 * a la altura del ala de la ficha, con un cuarto de cuerda por delante del
 * centro de gravedad y el resto por detrás. Es la de las cajas, mientras llega
 * el modelo de verdad.
 */
export function plantaDeLaFicha(a: {
  readonly wingSpan: number;
  readonly chord: number;
  readonly alturaDelAla: number;
}): PlantaDeLaSemiala {
  const semi = a.wingSpan / 2;
  return {
    raiz: 0.1 * semi,
    punta: semi,
    yRaiz: a.alturaDelAla,
    yPunta: a.alturaDelAla,
    ataqueRaiz: -0.25 * a.chord,
    salidaRaiz: 0.75 * a.chord,
    ataquePunta: -0.25 * a.chord,
    salidaPunta: 0.75 * a.chord,
  };
}

/**
 * **La planta medida en el modelo**: la chapa del ala (`ala`, el contrato de
 * `modelos/exterior.py`) pasada a los ejes del avión, y de sus puntos, los de
 * la raíz —junto al fuselaje— y los de la punta. Con flecha, el borde de ataque
 * de la punta va más atrás que el de la raíz, y la marca sigue al ala. `null`
 * si el modelo no trae ala.
 */
export function plantaDelModelo(grupo: Object3D): PlantaDeLaSemiala | null {
  const chapa = grupo.getObjectByName("ala");
  if (!chapa) return null;
  grupo.updateWorldMatrix(true, true);
  const alAvion = new Matrix4().compose(
    grupo.getWorldPosition(new Vector3()),
    grupo.getWorldQuaternion(new Quaternion()),
    new Vector3(1, 1, 1),
  );
  alAvion.invert();
  const fuselaje = grupo.getObjectByName("fuselaje");
  const v = new Vector3();
  let anchoDelFuselaje = 0;
  if (fuselaje)
    fuselaje.traverse((o) => {
      const g = (o as Mesh).isMesh ? (o as Mesh).geometry.getAttribute("position") : null;
      if (!g) return;
      for (let i = 0; i < g.count; i++) {
        v.fromBufferAttribute(g, i).applyMatrix4(o.matrixWorld).applyMatrix4(alAvion);
        anchoDelFuselaje = Math.max(anchoDelFuselaje, Math.abs(v.x));
      }
    });
  /*
   * Con bucles y no con `Math.max(...)`: la chapa de un reactor pasa de cien
   * mil puntos, y repartidos como argumentos revientan la pila.
   */
  const xs: number[] = [];
  const ys: number[] = [];
  const zs: number[] = [];
  let punta = 0;
  chapa.traverse((o) => {
    const g = (o as Mesh).isMesh ? (o as Mesh).geometry.getAttribute("position") : null;
    if (!g) return;
    for (let i = 0; i < g.count; i++) {
      v.fromBufferAttribute(g, i).applyMatrix4(o.matrixWorld).applyMatrix4(alAvion);
      xs.push(Math.abs(v.x));
      ys.push(v.y);
      zs.push(v.z);
      if (Math.abs(v.x) > punta) punta = Math.abs(v.x);
    }
  });
  if (xs.length < 4) return null;
  const raiz = Math.min(anchoDelFuselaje, 0.5 * punta);
  const largo = punta - raiz;
  if (!(largo > 0.5)) return null;
  // Los puntos de cada extremo: el décimo de la semiala junto al fuselaje y el de la punta.
  const seccion = (desde: number, hasta: number) => {
    let ataque = Infinity;
    let salida = -Infinity;
    let y = 0;
    let n = 0;
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i]!;
      if (x < desde || x > hasta) continue;
      ataque = Math.min(ataque, zs[i]!);
      salida = Math.max(salida, zs[i]!);
      y += ys[i]!;
      n++;
    }
    return n ? { ataque, salida, y: y / n } : null;
  };
  const enLaRaiz = seccion(raiz, raiz + 0.1 * largo);
  const enLaPunta = seccion(punta - 0.1 * largo, punta);
  if (!enLaRaiz || !enLaPunta) return null;
  return {
    raiz,
    punta,
    yRaiz: enLaRaiz.y,
    yPunta: enLaPunta.y,
    ataqueRaiz: enLaRaiz.ataque,
    salidaRaiz: enLaRaiz.salida,
    ataquePunta: enLaPunta.ataque,
    salidaPunta: enLaPunta.salida,
  };
}

/** Un punto de la semiala derecha: `s` de la raíz (0) a la punta (1), `c` del borde de ataque (0) al de salida (1). */
function enLaPlanta(p: PlantaDeLaSemiala, s: number, c: number, alto: number, lado: 1 | -1): [number, number, number] {
  const x = p.raiz + (p.punta - p.raiz) * s;
  const ataque = p.ataqueRaiz + (p.ataquePunta - p.ataqueRaiz) * s;
  const salida = p.salidaRaiz + (p.salidaPunta - p.salidaRaiz) * s;
  const y = p.yRaiz + (p.yPunta - p.yRaiz) * s + alto;
  return [lado * x, y, ataque + (salida - ataque) * c];
}

/** **La marca de una semiala**: la planta entera, dos triángulos. */
function marcaDeLaSemiala(p: PlantaDeLaSemiala, alto: number, lado: 1 | -1): BufferGeometry {
  const pos = new Float32Array([
    ...enLaPlanta(p, 0, 0, alto, lado),
    ...enLaPlanta(p, 1, 0, alto, lado),
    ...enLaPlanta(p, 1, 1, alto, lado),
    ...enLaPlanta(p, 0, 1, alto, lado),
  ]);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

/**
 * **Las franjas de la semiala que ha pasado su pérdida**: `FRANJAS` tiras de
 * borde a borde, inclinadas un poco, como se raya lo que no vale.
 */
function franjasDeLaSemiala(p: PlantaDeLaSemiala, alto: number, lado: 1 | -1): BufferGeometry {
  const pos: number[] = [];
  const indices: number[] = [];
  const paso = 1 / FRANJAS;
  const ancho = paso * 0.45;
  const inclinada = paso * 0.5;
  for (let i = 0; i < FRANJAS; i++) {
    const s0 = i * paso + paso * 0.1;
    const base = pos.length / 3;
    const esquinas: [number, number][] = [
      [s0, 0],
      [Math.min(1, s0 + ancho), 0],
      [Math.min(1, s0 + ancho + inclinada), 1],
      [Math.min(1, s0 + inclinada), 1],
    ];
    for (const [s, c] of esquinas) pos.push(...enLaPlanta(p, s, c, alto * 1.5, lado));
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(indices);
  return g;
}

/** Una semiala: su marca, sus franjas y su cifra. */
class UnaSemiala {
  readonly grupo = new Group();
  private readonly marca: Mesh;
  private readonly franjas: Mesh;
  private readonly material = new MeshBasicMaterial({
    color: COLOR_DE_LA_SEMIALA.limite,
    transparent: true,
    opacity: OPACIDAD,
    depthTest: false,
    depthWrite: false,
    side: DoubleSide,
    /*
     * De una pasada: three pinta lo transparente de dos caras en dos, la de
     * atrás y la de delante, y en cada una le pone `needsUpdate` al material.
     * Eran dos cambios de versión por imagen, y el banco de rendimiento lo
     * cuenta como un material que se recompila. Una placa plana no necesita
     * ordenar sus dos caras. Ver `una-pasada.ts`.
     */
    ...UNA_PASADA,
  });
  private estado: EstadoDeLaSemiala | null = null;
  readonly cifra: CifraDeLaSemiala;

  constructor(
    private readonly lado: 1 | -1,
    materialDeLasFranjas: MeshBasicMaterial,
  ) {
    this.marca = new Mesh(new BufferGeometry(), this.material);
    this.franjas = new Mesh(new BufferGeometry(), materialDeLasFranjas);
    // Encima del ala y debajo del aire y de las flechas (18 a 21).
    this.marca.renderOrder = 16;
    this.franjas.renderOrder = 17;
    this.cifra = new CifraDeLaSemiala();
    // Con nombre, que el banco de rendimiento dice de quién es cada material por el de su malla o su padre.
    this.grupo.name = `gafas-semiala-${lado > 0 ? "derecha" : "izquierda"}`;
    for (const m of [this.marca, this.franjas, this.cifra.sprite]) {
      m.frustumCulled = false;
      this.grupo.add(m);
    }
  }

  /** Rehace las dos mallas con la planta de este avión: una vez por modelo, no por imagen. */
  medir(p: PlantaDeLaSemiala, envergadura: number): void {
    const alto = SOBRE_EL_ALA * envergadura;
    this.marca.geometry.dispose();
    this.franjas.geometry.dispose();
    this.marca.geometry = marcaDeLaSemiala(p, alto, this.lado);
    this.franjas.geometry = franjasDeLaSemiala(p, alto, this.lado);
    /*
     * La cifra, encima de la semiala y hacia la punta: por dentro la pisaba la
     * flecha curva del alabeo, que baja a 0,6 semienvergaduras del eje. Del
     * tamaño que se lee en el teléfono apaisado, donde el avión es la mitad.
     */
    const [x, y, z] = enLaPlanta(p, 0.8, 0.5, 0.09 * envergadura, this.lado);
    this.cifra.sprite.position.set(x, y, z);
    this.cifra.sprite.scale.set(0.24 * envergadura, 0.12 * envergadura, 1);
  }

  /** Lo pinta como va; solo toca el material si ha cambiado. */
  poner(estado: EstadoDeLaSemiala): void {
    if (estado === this.estado) return;
    this.estado = estado;
    this.marca.visible = estado !== "normal";
    this.franjas.visible = estado === "perdida";
    if (estado !== "normal") this.material.color.setHex(COLOR_DE_LA_SEMIALA[estado]);
  }

  /** Para las pruebas: lo que se ve de ella. */
  get vista(): { readonly marca: boolean; readonly franjas: boolean; readonly color: number } {
    return { marca: this.marca.visible, franjas: this.franjas.visible, color: this.material.color.getHex() };
  }

  geometrias(): readonly BufferGeometry[] {
    return [this.marca.geometry, this.franjas.geometry];
  }

  dispose(): void {
    this.marca.geometry.dispose();
    this.franjas.geometry.dispose();
    this.material.dispose();
    this.cifra.dispose();
  }
}

/**
 * **La cifra de una semiala**, desde el peldaño de las cifras: su ángulo de
 * ataque en grados, sobre ella. Un lienzo pequeño que se reescribe cuando
 * cambia el grado, cuatro veces por segundo como mucho, como la de la cuña.
 */
class CifraDeLaSemiala {
  readonly sprite: Sprite;
  private readonly lienzo: HTMLCanvasElement | null;
  private readonly textura: CanvasTexture | null;
  private grados = Number.NaN;
  private color = -1;
  private cuando = -Infinity;

  constructor() {
    this.lienzo = typeof document === "undefined" ? null : document.createElement("canvas");
    if (this.lienzo) {
      this.lienzo.width = 128;
      this.lienzo.height = 64;
    }
    this.textura = this.lienzo ? new CanvasTexture(this.lienzo) : null;
    // Un lienzo de color va en sRGB, o el negro sale gris.
    if (this.textura) this.textura.colorSpace = SRGBColorSpace;
    this.sprite = new Sprite(
      new SpriteMaterial({ map: this.textura, depthTest: false, depthWrite: false, transparent: true }),
    );
    this.sprite.renderOrder = 22;
    this.sprite.visible = false;
    /*
     * La cifra no se toca. Un `Sprite` necesita la cámara del rayo para
     * medirse, y un rayo lanzado sin ella contra la escena entera —el de los
     * bancos que buscan el suelo debajo del avión— se rompía al cruzarla, con
     * la cifra escondida y todo: el rayo no mira si algo se ve. Lo que se
     * pinta encima para leer no es algo que un rayo tenga que encontrar.
     */
    this.sprite.raycast = () => {};
  }

  poner(alpha: number | null, color: number, ahora: number): void {
    if (alpha === null || !this.lienzo || !this.textura) {
      this.sprite.visible = false;
      return;
    }
    this.sprite.visible = true;
    const grados = Math.round((alpha * 180) / Math.PI);
    if ((grados === this.grados && color === this.color) || ahora - this.cuando < 0.25) return;
    this.grados = grados;
    this.color = color;
    this.cuando = ahora;
    const c = this.lienzo.getContext("2d");
    if (!c) return;
    c.clearRect(0, 0, 128, 64);
    c.font = "700 44px system-ui, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.lineWidth = 9;
    c.strokeStyle = `#${CONTORNO.toString(16).padStart(6, "0")}`;
    c.fillStyle = `#${color.toString(16).padStart(6, "0")}`;
    const texto = `${grados}°`;
    c.strokeText(texto, 64, 34);
    c.fillText(texto, 64, 34);
    this.textura.needsUpdate = true;
  }

  dispose(): void {
    this.textura?.dispose();
    this.sprite.material.dispose();
  }
}

/** Una caja en píxeles de pantalla, la del reparto del HUD (`ui/reparto.ts`). */
export interface CajaEnPantalla {
  readonly izq: number;
  readonly arr: number;
  readonly der: number;
  readonly aba: number;
}

/**
 * **Los puntos que encierran lo que pintan las gafas en el ala** (H337), en
 * los ejes del avión: las cuatro esquinas de cada semiala, el círculo entero
 * de la flecha curva del alabeo —de un lado y del otro, que la flecha crece y
 * cambia de lado— y la cifra de cada una. El círculo entero y no lo que se
 * pinta de él: la flecha crece en décimas de segundo, y una caja que creciera
 * con ella movería el cartel en cada imagen.
 */
export function puntosDeLaCaja(p: PlantaDeLaSemiala, envergadura: number): Vector3[] {
  const puntos: Vector3[] = [];
  for (const lado of [1, -1] as const)
    for (const s of [0, 1])
      for (const c of [0, 1]) puntos.push(new Vector3(...enLaPlanta(p, s, c, SOBRE_EL_ALA * envergadura, lado)));
  // La flecha: el arco de radio `ARCO_EN_ENVERGADURAS`, con lo que su punta sale del círculo.
  const radio = ARCO_EN_ENVERGADURAS * envergadura * (1 + FUERA_DEL_CIRCULO);
  const centro = new Vector3(0, (p.yRaiz + p.yPunta) / 2, p.salidaRaiz);
  for (let i = 0; i < 16; i++) {
    const a = (2 * Math.PI * i) / 16;
    // El polígono de dieciséis lados por fuera del círculo: su radio entre el coseno de medio lado.
    const r = radio / Math.cos(Math.PI / 16);
    puntos.push(centro.clone().add(new Vector3(Math.sin(a) * r, Math.cos(a) * r, 0)));
  }
  // Las cifras, encima de cada semiala (ver `UnaSemiala.medir`), con su medida.
  for (const lado of [1, -1] as const) {
    const [x, y, z] = enLaPlanta(p, 0.8, 0.5, 0.09 * envergadura, lado);
    for (const dx of [-0.12, 0.12]) for (const dy of [-0.06, 0.06]) puntos.push(new Vector3(x + dx * envergadura, y + dy * envergadura, z));
  }
  return puntos;
}

/**
 * Lo que la flecha curva sale de su círculo, en radios: la base de la punta
 * con su borde (`PUNTA_ANCHO`, 0,12, y lo que le suma el borde en
 * `UnArco.poner`), que sale más que el tubo (`TUBO_BORDE`, 0,07).
 */
const FUERA_DEL_CIRCULO = 0.17;

/**
 * **Dónde caen en la pantalla las semialas y su flecha** (H337): la caja de
 * `puntos` sobre el avión en `posicion` con `orientacion`, vista con `camara`
 * en una pantalla de `ancho` × `alto` píxeles, y recortada a ella. `null` si
 * algún punto queda detrás de la cámara —la caja no sería la de lo que se ve—
 * o si cae entera fuera de la pantalla.
 */
export function cajaEnPantallaDe(
  puntos: readonly Vector3[],
  posicion: Vector3,
  orientacion: Quaternion,
  camara: Camera,
  ancho: number,
  alto: number,
  v = new Vector3(),
): CajaEnPantalla | null {
  if (puntos.length === 0) return null;
  let izq = Infinity;
  let der = -Infinity;
  let arr = Infinity;
  let aba = -Infinity;
  for (const p of puntos) {
    v.copy(p).applyQuaternion(orientacion).add(posicion).project(camara);
    if (!(v.z <= 1) || v.z < -1) return null;
    const px = ((v.x + 1) / 2) * ancho;
    const py = ((1 - v.y) / 2) * alto;
    izq = Math.min(izq, px);
    der = Math.max(der, px);
    arr = Math.min(arr, py);
    aba = Math.max(aba, py);
  }
  if (der <= 0 || izq >= ancho || aba <= 0 || arr >= alto) return null;
  return { izq: Math.max(0, izq), arr: Math.max(0, arr), der: Math.min(ancho, der), aba: Math.min(alto, aba) };
}

/**
 * **La caja que se le da al HUD**, con holgura, y solo cuando lo de ahora se
 * sale de la que ya tiene (H337). El avión se mueve en la pantalla en cada
 * imagen —se tumba al caer el ala, la cámara lo sigue con retraso— y cada
 * caja nueva es un reparto del HUD: con la holgura, lo que se mueve dentro de
 * ella no reparte, y el cartel no baila de un lado al otro del avión. La
 * holgura es la separación de uso más grande (16 px) y una décima de lo que
 * mide, que lo que va lejos se mueve menos en la pantalla. Devuelve la misma
 * `publicada` si no hay que cambiarla.
 */
export function cajaQueSePublica(
  publicada: CajaEnPantalla | null,
  ahora: CajaEnPantalla | null,
): CajaEnPantalla | null {
  if (ahora === null) return null;
  if (
    publicada !== null &&
    ahora.izq >= publicada.izq &&
    ahora.der <= publicada.der &&
    ahora.arr >= publicada.arr &&
    ahora.aba <= publicada.aba
  )
    return publicada;
  const hx = HOLGURA_PX + HOLGURA_PARTE * (ahora.der - ahora.izq);
  const hy = HOLGURA_PX + HOLGURA_PARTE * (ahora.aba - ahora.arr);
  return {
    izq: Math.round(ahora.izq - hx),
    arr: Math.round(ahora.arr - hy),
    der: Math.round(ahora.der + hx),
    aba: Math.round(ahora.aba + hy),
  };
}

const HOLGURA_PX = 16;
const HOLGURA_PARTE = 0.1;

/** El blanco de la cifra de una semiala verde: el verde no se pinta en el ala, y la cifra va sin color. */
const CIFRA_SIN_COLOR = 0xf2f5f7;

/** Por debajo de estos grados de arco, el par no se dibuja: el de los arcos de cabeceo. */
const ARCO_DEL_ALABEO_MINIMO = 2;

/**
 * Los dos giros del arco del alabeo. El arco de `UnArco` está en el plano de
 * simetría y sale del morro hacia arriba; éste lo pone en el plano de las alas
 * visto desde detrás, saliendo de arriba hacia el ala derecha (`hacia` 1) o
 * hacia la izquierda (−1).
 */
function giroDelAlabeo(hacia: 1 | -1): Quaternion {
  const m = new Matrix4().makeBasis(new Vector3(0, 0, -hacia), new Vector3(hacia, 0, 0), new Vector3(0, -1, 0));
  return new Quaternion().setFromRotationMatrix(m);
}
const HACIA_LA_DERECHA = giroDelAlabeo(1);
const HACIA_LA_IZQUIERDA = giroDelAlabeo(-1);

export class SemialasDeLasGafas {
  readonly grupo = new Group();
  private readonly izquierda: UnaSemiala;
  private readonly derecha: UnaSemiala;
  private readonly materialDeLasFranjas = new MeshBasicMaterial({
    color: CONTORNO,
    transparent: true,
    opacity: 0.55,
    depthTest: false,
    depthWrite: false,
    side: DoubleSide,
    // De una pasada, como la marca: ver `UnaSemiala`.
    ...UNA_PASADA,
  });
  /** El arco del par de alabeo y el grupo que lo gira al plano de las alas. */
  private readonly alabeo = new Group();
  private readonly arco: UnArco;
  private readonly tuboGeo = tuboDelArco(TUBO);
  private readonly tuboBordeGeo = tuboDelArco(TUBO_BORDE);
  private readonly puntaGeo = new ConeGeometry(1, 1, 12, 1).translate(0, 0.5, 0);
  private readonly borde = new MeshBasicMaterial({
    color: CONTORNO,
    side: BackSide,
    depthTest: false,
    depthWrite: false,
    transparent: true,
  });
  /** De qué se midió la planta: el grupo del modelo, o la ficha mientras no hay modelo. */
  private medidoDe: object | null = null;
  private radio = 0;
  /** Lo que encierra el dibujo, en los ejes del avión: ver `puntosDeLaCaja`. */
  private puntos: readonly Vector3[] = [];
  private readonly proyectado = new Vector3();

  constructor() {
    this.izquierda = new UnaSemiala(-1, this.materialDeLasFranjas);
    this.derecha = new UnaSemiala(1, this.materialDeLasFranjas);
    this.arco = new UnArco(COLORES.sustentacion, this.tuboGeo, this.tuboBordeGeo, this.puntaGeo, this.borde);
    this.alabeo.add(this.arco.grupo);
    this.alabeo.name = "gafas-semialas-alabeo";
    this.arco.grupo.name = "gafas-semialas-arco";
    this.grupo.add(this.izquierda.grupo, this.derecha.grupo, this.alabeo);
    this.grupo.visible = false;
    this.grupo.name = "gafas-semialas";
  }

  /**
   * La planta de las semialas: medida en el modelo si lo trae, o la de la
   * ficha. Solo rehace las mallas si cambia el avión o llega su modelo.
   */
  medir(de: object, planta: PlantaDeLaSemiala, envergadura: number): void {
    if (de === this.medidoDe) return;
    this.medidoDe = de;
    this.izquierda.medir(planta, envergadura);
    this.derecha.medir(planta, envergadura);
    this.radio = ARCO_EN_ENVERGADURAS * envergadura;
    this.puntos = puntosDeLaCaja(planta, envergadura);
    // El arco, en el borde de salida del ala: detrás del fuselaje y delante de la cola.
    this.alabeo.position.set(0, (planta.yRaiz + planta.yPunta) / 2, planta.salidaRaiz);
  }

  /** Si ya hay planta medida de `de`. */
  medidaDe(de: object): boolean {
    return de === this.medidoDe;
  }

  /**
   * Las pone sobre el avión que está en `desde` con la orientación
   * `orientacion`, como dice `l`. `cifras` es si el peldaño enseña números, y
   * `reloj`, s, para no reescribir la cifra más de cuatro veces por segundo.
   */
  poner(
    desde: Vector3,
    orientacion: Quaternion,
    l: Readonly<LecturaDeLasSemialas>,
    cifras: boolean,
    reloj: number,
  ): void {
    if (!semialasALaVista(l) || this.medidoDe === null) {
      this.esconder();
      return;
    }
    this.grupo.visible = true;
    this.grupo.position.copy(desde);
    this.grupo.quaternion.copy(orientacion);
    this.izquierda.poner(l.izquierda);
    this.derecha.poner(l.derecha);
    const colorDe = (e: EstadoDeLaSemiala): number => (e === "normal" ? CIFRA_SIN_COLOR : COLOR_DE_LA_SEMIALA[e]);
    this.izquierda.cifra.poner(cifras ? l.alphaIzquierda : null, colorDe(l.izquierda), reloj);
    this.derecha.cifra.poner(cifras ? l.alphaDerecha : null, colorDe(l.derecha), reloj);
    const g = Math.abs(l.alabeo);
    if (!(g >= ARCO_DEL_ALABEO_MINIMO)) this.alabeo.visible = false;
    else {
      this.alabeo.visible = true;
      this.alabeo.quaternion.copy(l.alabeo > 0 ? HACIA_LA_DERECHA : HACIA_LA_IZQUIERDA);
      this.arco.poner(g, this.radio);
    }
  }

  esconder(): void {
    this.grupo.visible = false;
  }

  /**
   * **Dónde caen en la pantalla**, con lo que acaba de poner `poner`: las dos
   * semialas, el sitio de la flecha curva y las cifras, en píxeles de una
   * pantalla de `ancho` × `alto` vista con `camara`; `null` si no se pintan
   * (H337). Es lo que el cartel de la pérdida no puede tapar: ver
   * `Game.dondeCaenLasSemialas`. Las dos semialas aunque una no lleve marca,
   * que lo que se mira es cuál de las dos cae.
   */
  cajaEnPantalla(camara: Camera, ancho: number, alto: number): CajaEnPantalla | null {
    if (!this.grupo.visible) return null;
    return cajaEnPantallaDe(this.puntos, this.grupo.position, this.grupo.quaternion, camara, ancho, alto, this.proyectado);
  }

  /** Para las pruebas: lo que se ve. */
  get vista() {
    return {
      grupo: this.grupo.visible,
      izquierda: this.izquierda.vista,
      derecha: this.derecha.vista,
      arco: this.grupo.visible && this.alabeo.visible,
      haciaLaDerecha: this.alabeo.quaternion.equals(HACIA_LA_DERECHA),
    };
  }

  /** Para las pruebas: las mallas de las semialas, que no se rehacen en cada imagen. */
  geometrias(): readonly BufferGeometry[] {
    return [...this.izquierda.geometrias(), ...this.derecha.geometrias()];
  }

  dispose(): void {
    this.izquierda.dispose();
    this.derecha.dispose();
    this.arco.dispose();
    this.tuboGeo.dispose();
    this.tuboBordeGeo.dispose();
    this.puntaGeo.dispose();
    this.borde.dispose();
    this.materialDeLasFranjas.dispose();
    this.grupo.traverse((o) => {
      if (o instanceof Mesh && o.material !== this.borde && o.material !== this.materialDeLasFranjas)
        (o.material as MeshBasicMaterial).dispose();
    });
  }
}
