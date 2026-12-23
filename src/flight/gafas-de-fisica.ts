/**
 * **Las gafas de física: lo que ya calcula el modelo, a la vista** (#40).
 *
 * La regla del issue es la de todo este módulo: **toda visualización es una
 * lectura del estado real del motor de vuelo, nunca una animación aparte.** Una
 * flecha que no fuera la fuerza calculada sería un fraude. Así que aquí no se
 * calcula ninguna fuerza: se leen las que el modelo acaba de sumar
 * (`FlightModel.fuerzas`) y se ponen a escala. Y donde el modelo no las tiene
 * —el sencillo de Guyrami, que persigue una velocidad, o el helicóptero— no se
 * dibuja nada: no se inventan.
 *
 * Dos piezas, la primera parte del issue:
 *
 * - **La cuña del ángulo de ataque**, entre el eje del avión y el aire que le
 *   llega. «La menos vistosa y la más valiosa»: es lo que decide la pérdida, y
 *   la pérdida no depende de la velocidad sino de este ángulo.
 * - **Las fuerzas**, a escala relativa de verdad: el peso mide siempre lo
 *   mismo y las demás, lo que son a su lado. Volando recto y nivelado la
 *   sustentación iguala al peso; en un viraje crece, porque además de sostener
 *   tiene que torcer la trayectoria.
 *
 * Y una cosa que no se enseña aunque salga en mil libros: la explicación de los
 * tiempos de tránsito iguales. La sustentación sí es una diferencia de presión,
 * y el ángulo de ataque es lo que la manda; por eso la cuña va al lado de las
 * flechas, y no un dibujo de caminos por encima y por debajo del ala.
 *
 * **Y cada semiala con lo suyo** (ADR 0039, enmienda H306). El modelo cuenta
 * la pérdida por semiala (`flight/semialas.ts`): cada una con su ángulo —la que
 * baja y la de barlovento ven más—, si ha pasado su pérdida y el par que suma
 * esa pérdida, en `Fuerzas.semialas`. Las gafas lo leen como la cuña
 * (`lecturaDeLasSemialas`): cada semiala con los colores de la cuña sobre su
 * propio ángulo, la que ha pasado su pérdida rayada, y el par de alabeo que
 * sale de la diferencia como una flecha curva alrededor del fuselaje. Lejos de
 * la pérdida no se pinta nada: con las dos semialas verdes, el dibujo es el de
 * siempre.
 */

import {
  circulacionDeLaEstela,
  dejaEstela,
  edadDeLaEstela,
  giroDelTorbellino,
  nucleoDelTorbellino,
  separacionDeTorbellinos,
} from "./estela";
import { MIN_AIRSPEED } from "./fdm";
import { anguloDePerdida, sustentacionDeLosFlaps } from "./flaps";
import type { Fuerzas } from "./model";
import type { Semiala, Semialas } from "./semialas";

/** Lo que la cuña necesita de la ficha. */
export interface FichaDeLaCuna {
  readonly aero: { readonly cl0: number; readonly clAlpha: number; readonly alphaStall: number };
  readonly flapsLift: number;
  readonly sustentacionPorMuesca?: readonly number[];
  readonly bordeDeAtaque?: { readonly perdidaPorMuesca: readonly number[] };
}

/**
 * **El margen de la aproximación**, en veces la velocidad de pérdida: por
 * debajo de él, la cuña pasa a ámbar.
 *
 * Es el 1,3 clásico de la velocidad de referencia de la final (14 CFR 25.125,
 * antes de la VSR: VREF no menos de 1,3 VS). Volando más deprisa que eso hay
 * más margen que en ninguna final; por debajo, se va con menos que el que se
 * deja para aterrizar.
 */
export const MARGEN_DE_LA_FINAL = 1.3;

/**
 * **El margen de la cuña roja**, en veces la velocidad de pérdida.
 *
 * Por debajo de todas las velocidades que se vuelan a propósito —la más baja,
 * la V2, no baja de 1,13 la de pérdida de referencia ni de 1,2 la de antes— y
 * por encima del avisador, que suena a 1,07 (`MARGEN_DEL_AVISADOR`). Así la
 * cuña está roja **antes** de que suene «stall»: lo que se ve no va detrás de
 * lo que se oye.
 */
export const MARGEN_ROJO = 1.1;

/** Los dos ángulos de ataque donde cambia de color la cuña, rad. */
export interface UmbralesDeLaCuna {
  readonly ambar: number;
  readonly rojo: number;
  /** Y el de la pérdida de la ficha con esos flaps, para dibujar la escala. */
  readonly perdida: number;
}

/**
 * **Dónde cambia de color la cuña, con estos flaps**, rad.
 *
 * Con la pérdida **de la ficha**, la del avión de verdad, y no con la que el
 * modelo alarga en los peldaños de abajo para perdonar el tirón de un crío: lo
 * que se enseña es real, y la red del peldaño es una ayuda, no el avión.
 *
 * Contado como lo cuenta un avisador (`anguloDeAviso`): no como una parte del
 * ángulo, que con los flaps fuera cambia de sentido, sino por la sustentación
 * que da el ala. Volando recto, ir a `veces` la velocidad de pérdida es pedirle
 * al ala `CLmax / veces²`; el ángulo que da eso con los flaps así es el umbral.
 */
export function umbralesDeLaCuna(a: FichaDeLaCuna, flaps: number): UmbralesDeLaCuna {
  const perdida = anguloDePerdida(a, flaps);
  const conLosFlaps = sustentacionDeLosFlaps(a, flaps);
  const clMax = a.aero.cl0 + a.aero.clAlpha * perdida + conLosFlaps;
  const angulo = (veces: number): number =>
    (clMax / (veces * veces) - a.aero.cl0 - conLosFlaps) / a.aero.clAlpha;
  return { ambar: angulo(MARGEN_DE_LA_FINAL), rojo: angulo(MARGEN_ROJO), perdida };
}

/** Los tres colores de la cuña: los de la cabina, normal, cerca del límite y el límite. */
export type ColorDeLaCuna = "normal" | "precaucion" | "limite";

/**
 * **De qué color va la cuña con este ángulo.** Con signo: empujando, el ala no
 * se acerca a la pérdida de la que avisa nadie, igual que el avisador.
 */
export function colorDeLaCuna(alpha: number, u: UmbralesDeLaCuna): ColorDeLaCuna {
  if (alpha >= u.rojo) return "limite";
  if (alpha >= u.ambar) return "precaucion";
  return "normal";
}

/**
 * **Cuánto mide el peso dibujado**, en veces la envergadura.
 *
 * Media envergadura: se ve entera desde la cámara de detrás y el doble —un
 * viraje de sesenta grados— todavía cabe en la pantalla.
 */
export const PESO_EN_ENVERGADURAS = 0.5;

/** Una flecha en los ejes del dibujo del avión: x a la derecha, y arriba, z hacia la cola. */
export interface Flecha {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * **Las fuerzas del paso, a escala y en los ejes del avión**, m.
 *
 * El peso mide `largoDelPeso` y cada una de las otras, lo que es a su lado: la
 * sustentación de un avión que sostiene su peso, lo mismo; la resistencia de un
 * reactor en crucero, la decimoquinta parte. Las direcciones son las de las
 * cuentas del modelo (`step` en `fdm.ts`): la sustentación, perpendicular al
 * aire en el plano de simetría, inclinada hacia delante el ángulo de ataque;
 * la resistencia, a favor del aire; el empuje, por el eje. El peso va hacia
 * abajo del mundo, y por eso no está aquí: lo pone quien sabe hacia dónde
 * está el suelo.
 */
export function flechasDelAvion(
  f: Readonly<Fuerzas>,
  largoDelPeso: number,
): { readonly sustentacion: Flecha; readonly resistencia: Flecha; readonly empuje: Flecha; readonly peso: number } {
  const k = f.peso > 0 ? largoDelPeso / f.peso : 0;
  const sen = Math.sin(f.alpha);
  const cos = Math.cos(f.alpha);
  // El morro es −z y arriba es +y. Ver `FORWARD_LOCAL` en `fdm.ts`.
  return {
    sustentacion: { x: 0, y: f.sustentacion * k * cos, z: -f.sustentacion * k * sen },
    resistencia: { x: 0, y: f.resistencia * k * sen, z: f.resistencia * k * cos },
    empuje: { x: 0, y: 0, z: -f.empuje * k },
    peso: f.peso * k,
  };
}

/** Hasta dónde se dibuja la cuña, en grados a cada lado: más no cabe en su tarjeta. */
export const CUNA_HASTA = 30;

/**
 * **Lo que gira la cuña dibujada**, en grados: el ángulo de ataque tal cual, sin
 * agrandarlo —cinco grados son una cuña fina, y eso también es la lección—,
 * hasta `CUNA_HASTA`. De perfil y con el morro a la derecha, la línea por la
 * que va el avión gira hacia abajo con el ángulo positivo, el del aire que
 * viene de debajo del morro.
 */
export function giroDeLaCuna(alpha: number): number {
  const grados = (alpha * 180) / Math.PI;
  return Math.max(-CUNA_HASTA, Math.min(CUNA_HASTA, grados));
}

/**
 * **Hasta dónde barre un arco de par**, en grados: más ya da la vuelta y se
 * pisa la punta con la cola.
 */
export const ARCO_HASTA = 300;

/** El radio del arco de fuera, el del timón, en veces la envergadura; el de dentro, el 72 % de él. */
export const ARCO_EN_ENVERGADURAS = 0.3;
export const ARCO_DE_DENTRO = 0.72;

/**
 * Los dos pares de cabeceo, en grados de arco con signo (positivo, morro
 * arriba), y el radio del de fuera, m.
 */
export interface ArcosDelCabeceo {
  /** Lo que pone el timón de profundidad con el compensador: `Fuerzas.cabeceoDelTimon`. */
  readonly timon: number;
  /** Lo que pone el resto del avión: el par entero menos el del timón. */
  readonly resto: number;
  readonly radio: number;
}

/**
 * **Los pares de cabeceo del paso, a escala**, para el peldaño de cabina (#40).
 *
 * El modelo no tiene una cola con su brazo: tiene coeficientes, y el par de
 * cabeceo es su suma (`cmMoment` en `step`): el que da el ángulo —la
 * estabilidad de la flecha, `cm0 + cmα·α`—, el que frena el giro (`cmQ·q̂`),
 * el del timón (`cmδ·δ`), el del suelo y el del centrado de hoy. Se dibujan
 * **dos** arcos y no un reparto en cinco: lo que pone el timón, que es lo que
 * manda quien vuela, y todo lo demás, que es lo que pone el avión por ser como
 * es. Suman el par entero que integran las ecuaciones de Euler, así que cuando
 * miden lo mismo hacia lados contrarios el morro no se mueve —el avión está
 * compensado—, y cuando uno puede más, el morro gira hacia él. No es un
 * reparto inventado: el término del timón es el que suma el modelo, y el otro
 * es el resto de la misma suma.
 *
 * A escala del peso y de la cuerda media, como las flechas: **una vuelta
 * entera es el par del peso entero apoyado a un cuarto de cuerda del centro
 * de gravedad**, el brazo con el que se cuenta en cualquier libro dónde empuja
 * el ala. Con una cuerda entera, el par que sostiene la avioneta compensada a
 * cien nudos era un arco de siete grados, más corto que su propia punta.
 * Compensado, el JAZ 20 lleva así entre veinticinco y cien grados a cada lado,
 * según la velocidad; tirando a fondo, el del timón se va a `ARCO_HASTA`.
 */
export const VUELTA_EN_CUERDAS = 0.25;

export function arcosDelCabeceo(f: Readonly<Fuerzas>, radio: number, cuerda: number): ArcosDelCabeceo {
  const ref = f.peso * cuerda * VUELTA_EN_CUERDAS;
  const grados = (m: number): number =>
    ref > 0 ? Math.max(-ARCO_HASTA, Math.min(ARCO_HASTA, (360 * m) / ref)) : 0;
  return { timon: grados(f.cabeceoDelTimon), resto: grados(f.cabeceo - f.cabeceoDelTimon), radio };
}

/*
 * ── Los pares de alabeo y de guiñada (#40; ADR 0039, enmienda H340) ──
 *
 * Los mismos dos arcos que el cabeceo, en los otros dos ejes: lo que pone el
 * mando de ese eje —los alerones, el timón de dirección— y lo que pone el resto
 * del avión, que es el par entero que integra el modelo menos ese término. En
 * el resto del alabeo van el diedro, el amortiguamiento, la pérdida por
 * semiala; en el de la guiñada, la veleta, el amortiguamiento, la guiñada
 * adversa y los motores que no tiran igual. Nada se cuenta aquí.
 */

/**
 * **Lo que mide el mando a fondo**, en grados de arco: media vuelta.
 *
 * La escala de estos dos ejes no sale del peso, como la del cabeceo, sino del
 * mando: un arco de alabeo es el par en veces lo que darían los alerones a
 * fondo con el aire de ahora, y uno de guiñada, en veces el timón a fondo. Así
 * el arco del mando dice cuánto mando queda, y el del resto, si el mando
 * puede con él: con un motor parado, al frenar, el par de los motores crece
 * contra un timón que no da más, y en la Vmc el arco del resto llega a la
 * media vuelta del timón entero. Por encima de `ARCO_HASTA`, cinco tercios
 * del mando a fondo, no cabe: ningún mando puede ya con él.
 */
export const MANDO_A_FONDO = 180;

/** El radio del arco del mando en estos dos ejes, en veces la envergadura; el del resto, `ARCO_DE_DENTRO` de él. */
export const GIRO_EN_ENVERGADURAS = 0.26;

/** Los dos arcos de un eje, en grados con signo. */
export interface ArcosDeUnGiro {
  /** Lo que pone el mando de ese eje. */
  mando: number;
  /** Lo que pone el resto del avión: el par entero menos el del mando. */
  resto: number;
}

/**
 * Los pares de alabeo (positivo, el ala derecha abajo) y de guiñada (positivo,
 * el morro a la derecha), y el radio del arco de fuera, m.
 */
export interface ArcosDelGiro {
  readonly alabeo: ArcosDeUnGiro;
  readonly guinada: ArcosDeUnGiro;
  radio: number;
}

export function arcosDelGiroEnReposo(): ArcosDelGiro {
  return { alabeo: { mando: 0, resto: 0 }, guinada: { mando: 0, resto: 0 }, radio: 0 };
}

function enMandos(par: number, aFondo: number): number {
  return aFondo > 0 ? Math.max(-ARCO_HASTA, Math.min(ARCO_HASTA, (MANDO_A_FONDO * par) / aFondo)) : 0;
}

/**
 * **Los pares de alabeo y de guiñada del paso, a escala del mando**, para el
 * peldaño de cabina (#40), escritos en `out`, que va en cada imagen; o `null`
 * con las ruedas en el suelo.
 *
 * En tierra el modelo gira el avión también con las ruedas —la de morro, el
 * freno de cada pata, el tren que no deja alabear—, y eso no lo suma como par
 * sino aparte, después; dibujar solo lo del aire sería dibujar media cuenta.
 * En el aire, en cambio, es la suma entera: la que integran las ecuaciones de
 * Euler.
 */
export function arcosDelGiro(
  out: ArcosDelGiro,
  f: Readonly<Fuerzas>,
  radio: number,
  enTierra: boolean,
): ArcosDelGiro | null {
  if (enTierra) return null;
  out.alabeo.mando = enMandos(f.alabeoDeLosAlerones, f.alabeoAFondo);
  out.alabeo.resto = enMandos(f.alabeo - f.alabeoDeLosAlerones, f.alabeoAFondo);
  out.guinada.mando = enMandos(f.guinadaDelTimon, f.guinadaAFondo);
  out.guinada.resto = enMandos(f.guinada - f.guinadaDelTimon, f.guinadaAFondo);
  out.radio = radio;
  return out;
}

/*
 * ── Las dos semialas (#40; ADR 0039, enmienda H306) ──
 *
 * Lo que se lee es lo que el modelo acaba de usar en `semialasDelPaso`: el
 * ángulo de cada semiala, si ha pasado su pérdida y el par de alabeo que suma
 * esa pérdida. Nada se cuenta aquí.
 */

/**
 * **Cómo va una semiala**: los tres colores de la cuña sobre su propio ángulo,
 * y `perdida` si ha pasado la suya.
 *
 * Los colores, con los mismos umbrales que la cuña —los de la pérdida de la
 * ficha con esos flaps, sin la red del peldaño—, para que una semiala roja y la
 * cuña roja digan lo mismo. Y la pérdida, con la bandera del modelo, que mira
 * la pérdida de la física de ese paso: es la que hace caer el ala. En los
 * peldaños con red las dos no coinciden, y entonces la semiala está roja un
 * rato antes de pasar la suya, igual que la cuña.
 */
export type EstadoDeLaSemiala = ColorDeLaCuna | "perdida";

export function estadoDeLaSemiala(s: Readonly<Semiala>, u: UmbralesDeLaCuna): EstadoDeLaSemiala {
  return s.enPerdida ? "perdida" : colorDeLaCuna(s.alpha, u);
}

/** Lo que dibujan las gafas de las dos semialas en una imagen. */
export interface LecturaDeLasSemialas {
  izquierda: EstadoDeLaSemiala;
  derecha: EstadoDeLaSemiala;
  /** El ángulo de cada una, rad, para la cifra de los peldaños de arriba. */
  alphaIzquierda: number;
  alphaDerecha: number;
  /**
   * El par de alabeo de la pérdida por semiala, en grados de arco con signo
   * (positivo, el ala derecha abajo): `arcoDelAlabeo`.
   */
  alabeo: number;
}

export function lecturaEnReposo(): LecturaDeLasSemialas {
  return { izquierda: "normal", derecha: "normal", alphaIzquierda: 0, alphaDerecha: 0, alabeo: 0 };
}

/**
 * **Lo que mide el arco del alabeo**, en grados con signo.
 *
 * Una vuelta entera es **el par de una semiala que dejara de sostener del
 * todo**: la mitad del peso, en el brazo donde el modelo pone lo que pierde
 * (`brazo·b/2`, ver `brazoDeLaPerdida`). Así el arco dice qué parte de una
 * semiala se ha perdido de más en la otra, que es de donde sale el par, y la
 * escala sale del avión y de su ala, no de una mano. Pasada la pérdida en un
 * resbale, la avioneta lleva unos cuantos grados de arco y el reactor de flecha,
 * con el brazo en la punta, algo más.
 */
export function arcoDelAlabeo(alabeo: number, peso: number, brazo: number, envergadura: number): number {
  const ref = 0.5 * peso * brazo * 0.5 * envergadura;
  if (!(ref > 0)) return 0;
  return Math.max(-ARCO_HASTA, Math.min(ARCO_HASTA, (360 * alabeo) / ref));
}

/**
 * **Las dos semialas del paso, para dibujarlas**: escribe en `out`, que esto
 * va en cada imagen y no tiene por qué dejar basura.
 */
export function lecturaDeLasSemialas(
  out: LecturaDeLasSemialas,
  f: Readonly<Pick<Fuerzas, "peso">> & { readonly semialas: Readonly<Semialas> },
  u: UmbralesDeLaCuna,
  envergadura: number,
): LecturaDeLasSemialas {
  const s = f.semialas;
  out.izquierda = estadoDeLaSemiala(s.izquierda, u);
  out.derecha = estadoDeLaSemiala(s.derecha, u);
  out.alphaIzquierda = s.izquierda.alpha;
  out.alphaDerecha = s.derecha.alpha;
  out.alabeo = arcoDelAlabeo(s.alabeo, f.peso, s.brazo, envergadura);
  return out;
}

/**
 * **Si hay algo de las semialas que pintar**: alguna fuera del verde. Lejos de
 * la pérdida las dos están verdes y no se pinta nada, que es el dibujo de
 * siempre: una marca en cada ala volando recto sería ruido. El par no hace
 * falta mirarlo: solo lo hay con una semiala, o el avión, pasada la pérdida, y
 * entonces ya no están verdes.
 */
export function semialasALaVista(l: Readonly<LecturaDeLasSemialas>): boolean {
  return l.izquierda !== "normal" || l.derecha !== "normal";
}

/*
 * ── El aire: los torbellinos y el que baja (#40, tercera parte) ──
 *
 * Las dos cosas son el mismo aire visto de dos maneras. El ala sostiene
 * echando aire hacia abajo —lo empuja ella y el aire la empuja a ella, que es
 * la diferencia de presión vista desde el otro lado—, y en las puntas ese aire
 * da la vuelta y se enrolla. Las dos salen de cuentas que el modelo ya hace:
 * el ángulo inducido del paso, `Fuerzas.aireQueBaja`, y la circulación de la
 * estela, `circulacionDeLaEstela` en `estela.ts`, la misma con la que la de los
 * demás te sacude a ti.
 */

/** Lo que dibujan las gafas detrás de las puntas: las cuentas de la estela con este avión ahora. */
export interface Torbellinos {
  /** La circulación, m²/s: `circulacionDeLaEstela` con su masa, su velocidad y su ala. */
  readonly gamma: number;
  /** La separación entre los dos, m: `separacionDeTorbellinos`. */
  readonly separacion: number;
  /** El radio del núcleo, m: `nucleoDelTorbellino`. */
  readonly nucleo: number;
  /**
   * **Lo que gira el aire en el borde del núcleo**, rad/s, que es casi donde
   * más deprisa gira: `giroDelTorbellino` en el núcleo, entre el núcleo.
   */
  readonly giro: number;
  /**
   * **Lo que se enrolla por metro de estela**, rad/m: lo que gira el aire
   * mientras el avión lo deja atrás, `giro / V`. Es la vuelta de la hélice que
   * dibuja una hebra de humo soltada en el borde del núcleo: más apretada
   * cuanto más fuerte el torbellino o más despacio el avión.
   */
  readonly enrollado: number;
  /**
   * **Lo que bajan por metro de estela**, m/m: `w0 / V`, el uno arrastrando
   * al otro (`edadDeLaEstela`).
   */
  readonly bajada: number;
}

/**
 * **Los torbellinos de punta de este avión ahora** (#40), o `null` si no deja
 * estela: en el suelo, o casi parado, no hay sustentación que enrollar
 * (`dejaEstela`, la misma raya que la estela de los demás).
 *
 * La circulación es la de la estela del modelo, `Γ0 = m·g/(ρ·V·b0)`, con la
 * masa de hoy, la velocidad por el aire y la envergadura: sube al ir más
 * despacio y al pesar más, que es la lección y es por lo que se separa un
 * avión pequeño del grande que sale delante. Cuenta el peso, como la estela
 * de los demás, y no lo que tira el ala en un viraje: es la que el modelo
 * deja, y no se dibuja otra.
 */
export function torbellinosDelAvion(
  masa: number,
  velocidad: number,
  envergadura: number,
  sobreElSuelo: number,
): Torbellinos | null {
  if (!dejaEstela(sobreElSuelo, velocidad)) return null;
  const gamma = circulacionDeLaEstela(masa, velocidad, envergadura);
  const separacion = separacionDeTorbellinos(envergadura);
  const nucleo = nucleoDelTorbellino(envergadura);
  const giro = giroDelTorbellino(gamma, nucleo, nucleo) / nucleo;
  // Lo que baja el par en el primer segundo: entero, que se apagan a los minutos.
  const w0 = edadDeLaEstela(gamma, separacion, 1).bajado;
  return { gamma, separacion, nucleo, giro, enrollado: giro / velocidad, bajada: w0 / velocidad };
}

/**
 * **El ángulo del aire que baja detrás del ala**, rad, o `null` si no pasa aire
 * por el ala: el del paso, `Fuerzas.aireQueBaja`, sin agrandarlo. Con el avión
 * quieto y sin viento el coeficiente sigue valiendo algo, pero no hay aire que
 * empujar: por debajo de la velocidad a la que el modelo deja de tener
 * aerodinámica (`MIN_AIRSPEED`), no hay líneas. Con viento, aunque esté parado,
 * sí: el aire pasa y el ala lo tuerce.
 */
export function aireQueBajaDelPaso(f: Readonly<Fuerzas>, velocidad: number): number | null {
  return velocidad > MIN_AIRSPEED ? f.aireQueBaja : null;
}

/**
 * **A qué escala se dibuja el corte del torbellino**: el núcleo, al doble.
 *
 * El de verdad es un cinco por ciento de la envergadura, un metro escaso en
 * la avioneta; dibujado tal cual, desde la cámara de detrás era una hebra de
 * pocos píxeles. Se agranda **solo el corte**: el giro y lo que se enrolla por
 * metro siguen siendo los del núcleo, así que la hélice se ve el doble de
 * inclinada de lo que va el humo. Ni la fuerza ni la separación se agrandan.
 */
export const NUCLEO_DIBUJADO = 2;
