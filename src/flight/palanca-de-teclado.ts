/**
 * **La palanca en el teclado: un toque se queda, apretar es palanca.**
 *
 * Contado dos veces, y la segunda con otras palabras: «con las teclas del
 * laptop o subo o bajo, y si lo dejo quieto con la propia velocidad sube o
 * tiende a subir; estaría bien que funcionara como un joystick de vuelo, que
 * si lo pongo a bajar lo deje fijo hasta que toque otra tecla, por pequeños
 * tramos».
 *
 * La primera vez se contestó con el compensador —ver `ControlInputs.trim`—, y
 * era la respuesta buena puesta en el sitio malo: en Re Pág y Av Pág, que en
 * un portátil van con la tecla Fn o no están, y en el ocho y el dos del
 * teclado numérico, que un portátil no tiene. Nadie los encontró. **Una queja
 * que vuelve dice que el arreglo fue en otro sitio**, y el sitio es la tecla
 * que ya se está usando: la flecha.
 *
 * ## Qué hace ahora la flecha
 *
 * - **Un toque corto** mueve el compensador un paso y **se queda**: el morro
 *   queda un poquito más arriba o más abajo hasta que se toque otra vez. Es
 *   el «pequeño tramo que se queda fijo» que se pedía.
 * - **Apretada**, es la palanca de siempre: se mueve mientras se aprieta y
 *   vuelve al centro al soltar. Rotar, recoger la toma o virar fuerte siguen
 *   siendo gestos de palanca.
 *
 * ## Por qué es real y no un apaño
 *
 * Es exactamente lo que hace un piloto de verdad con el pulgar. En el cuerno
 * de cualquier avión con compensador eléctrico hay un interruptor de dos
 * posiciones —el *trim switch*— que se toca a golpecitos: cada golpe, un poco
 * de compensador, y la mano sigue en el mando. La palanca se mueve para
 * maniobrar y **el compensador guarda la posición**, que es la única forma
 * honesta de que un mando «se quede puesto»: una palanca sin muelle no existe
 * en ningún avión, y enseñarla sería enseñar algo que habría que desaprender.
 *
 * El mando de juego lo tiene en la cruceta, que es donde un simulador lleva
 * el interruptor del cuerno: arriba y abajo, a golpecitos o mantenida.
 *
 * ## Y en el aire, la mano
 *
 * Desde la tanda de los mandos, **en el aire la flecha ya no es la palanca a
 * fondo**: le pide a una mano un ritmo de alabeo o de cabeceo, con rampa al
 * apretar y al soltar, y lo conseguido se queda —el morro y la inclinación
 * donde se dejan—. El toque corto sigue siendo un tramo pequeño que se queda,
 * medio grado de trayectoria, y la mano lo sostiene con el compensador. Ver
 * `flight/mano.ts`. Lo de aquí abajo sigue mandando **en tierra**: rotar y
 * rodar son gestos de palanca, y ahí el toque mueve el compensador.
 *
 * ## La duda del principio
 *
 * Al apretar no se sabe todavía si va a ser un toque o palanca, y el timón no
 * puede esperar a saberlo sin que el mando se note tonto. Así que durante esa
 * duda la palanca se mueve **poco**, lo justo para que se note que responde, y
 * pasada la duda va a fondo como siempre. Un toque así no mete en el timón
 * nada que la ayuda del peldaño tome por un mando —ver `climbHold` en
 * `fdm.ts`—, y un gesto de palanca solo llega una décima de segundo tarde.
 */

import { SEA_LEVEL_DENSITY } from "./atmosphere";

/**
 * Lo que dura como mucho un toque, en segundos.
 *
 * Una pulsación normal de dedo, sin querer mantenerla, dura entre cinco y
 * quince centésimas. Dos décimas dejan sitio a quien pulsa despacio sin que
 * un gesto de palanca corto —una corrección de un momento— se confunda con
 * un toque.
 */
export const DURA_UN_TOQUE = 0.2;

/**
 * **Cuánto compensador mueve un toque**: dos centésimas del recorrido.
 *
 * Sale de lo que cambia en el aire. El compensador de este juego tiene la
 * autoridad del timón entero, y lo que se usa volando son unas décimas: del
 * crucero a la final con los flaps fuera, el JAZ 90 va de −0,02 a +0,3 y la
 * avioneta de −0,09 a +0,07. Un paso de dos centésimas mueve el ángulo de
 * equilibrio del ala medio grado largo, que en velocidad son cuatro o cinco
 * nudos: un tramo pequeño, que es lo que se pedía, y que con diez toques
 * cruza de un extremo al otro de lo que se usa.
 */
export const PASO_DE_UN_TOQUE = 0.02;

/**
 * Hasta dónde va la palanca mientras dura la duda.
 *
 * Por debajo de las ocho centésimas con las que la ayuda de los peldaños de
 * abajo decide que alguien lleva el mando —ver `fdm.ts`—: un toque no le quita
 * el avión a la ayuda, solo le mueve el compensador.
 */
export const RECORRIDO_EN_LA_DUDA = 0.07;

/**
 * Y lo que se tarda, mantenida la cruceta del mando, en pasar de golpecitos a
 * rueda continua.
 */
export const LA_CRUCETA_SE_MANTIENE = 0.4;

/** Una tecla de cabeceo apretada: cuál, hacia dónde y desde cuándo. */
interface Apretada {
  readonly tecla: string;
  readonly sentido: 1 | -1;
  readonly desde: number;
}

/**
 * Los toques de las teclas de cabeceo.
 *
 * Con memoria de **una** tecla: si se aprieta la otra antes de soltar la
 * primera, ya no es un toque de nada — es alguien moviendo la palanca, y no se
 * compensa. Los tiempos van en segundos y los pone quien llama, para poder
 * probarlo sin reloj.
 */
export class ToquesDeCabeceo {
  private apretada: Apretada | null = null;

  /** Se aprieta una tecla de cabeceo. `sentido` +1 es morro arriba. */
  apretar(tecla: string, sentido: 1 | -1, ahora: number): void {
    // Dos a la vez no es un toque: la segunda anula la duda de la primera.
    this.apretada =
      this.apretada && this.apretada.tecla !== tecla
        ? null
        : { tecla, sentido, desde: ahora };
  }

  /**
   * Se suelta una tecla. Devuelve **cuánto compensador pide**: un paso con su
   * signo si fue un toque, y cero si fue palanca o si no era la de la duda.
   */
  soltar(tecla: string, ahora: number): number {
    const a = this.apretada;
    if (!a || a.tecla !== tecla) return 0;
    this.apretada = null;
    return ahora - a.desde <= DURA_UN_TOQUE ? a.sentido * PASO_DE_UN_TOQUE : 0;
  }

  /** Si la tecla apretada todavía puede acabar siendo un toque. */
  enDuda(ahora: number): boolean {
    return this.apretada !== null && ahora - this.apretada.desde < DURA_UN_TOQUE;
  }

  /** Al perder el foco se sueltan todas, y ninguna ha sido un toque. */
  olvidar(): void {
    this.apretada = null;
  }
}

/**
 * La palanca del teclado durante la duda: la misma dirección, pero corta.
 *
 * Pura y aparte porque es la parte que se nota en la mano, y la que no puede
 * cambiar sin que alguien lo decida.
 */
export function palancaEnLaDuda(teclado: number, enDuda: boolean): number {
  if (!enDuda) return teclado;
  return Math.max(-RECORRIDO_EN_LA_DUDA, Math.min(RECORRIDO_EN_LA_DUDA, teclado));
}

/**
 * La cruceta del mando de juego, que hace de interruptor del compensador.
 *
 * Un golpecito, un paso, igual que el toque de la flecha. Mantenida, al rato
 * pasa a mover el compensador de continuo, como la rueda: así se puede
 * compensar mucho sin dar cuarenta golpes.
 */
export class CrucetaDelCompensador {
  private sentido: 1 | -1 | 0 = 0;
  private mantenida = 0;

  /**
   * Un fotograma con la cruceta así. Devuelve cuánto compensador pide en este
   * fotograma. `continuo` es lo que mueve por segundo la rueda mantenida.
   */
  paso(arriba: boolean, abajo: boolean, dt: number, continuo: number): number {
    const ahora: 1 | -1 | 0 = arriba === abajo ? 0 : arriba ? 1 : -1;
    if (ahora === 0) {
      this.sentido = 0;
      this.mantenida = 0;
      return 0;
    }
    if (ahora !== this.sentido) {
      this.sentido = ahora;
      this.mantenida = 0;
      return ahora * PASO_DE_UN_TOQUE;
    }
    this.mantenida += Math.max(0, dt);
    return this.mantenida > LA_CRUCETA_SE_MANTIENE
      ? ahora * continuo * Math.max(0, dt)
      : 0;
  }
}

/**
 * **Lo menos que dura una tecla en la carrera**, s: tres décimas.
 *
 * Por la pista y deprisa, el pedal —Q y E— y, en el peldaño de abajo, las
 * flechas giran con el agarre de las ruedas, que es poco: un quinto de g. Ver
 * `AGARRE_DEL_PEDAL` en `fdm.ts`. Con la rampa de la tecla, un toque de una
 * décima no pasaba de un cuarto de pedal y giraba la proa cinco centésimas de
 * grado a 130 nudos: nada. Y para que se notara había que mantenerla, y
 * entonces se iba de largo: «casi voy a por el martillo a ver si el timón se
 * enteraba de que estaba moviendo fino el avión para estabilizarlo».
 *
 * Así que en la carrera un toque **dura lo que dura un toque de pie**: tres
 * décimas aunque el dedo se levante antes. Es medio grado de proa a 130
 * nudos, algo más despacio, que es la corrección pequeña con la que se lleva
 * el eje; y mantenida, la tecla sigue girando con decisión. Es la misma regla
 * que en el aire: apretar poco no deja menos que un toque. Ver `alMinimo` en
 * `mano.ts` y `carrera-fina.test.ts`.
 */
export const PULSO_EN_LA_CARRERA = 0.3;

/**
 * A partir de qué velocidad sobre el suelo se está en la carrera, m/s: treinta
 * nudos, donde el agarre de rodar empieza a dejar paso al del pedal. Rodando,
 * la tecla es el volante de siempre y un toque gira lo que gira.
 */
export const DEPRISA_EN_TIERRA = 15;

/**
 * **El timón que da entero un pie de tecla en la carrera**, como coeficiente
 * de guiñada con el pedal a fondo: el del JAZ 120, el mayor de los timones con
 * los que se afinó el toque de pie. Ver `carrera-fina.test.ts`.
 *
 * El JAZ 90 lleva casi el doble, 0,07, que es el de un birreactor de línea y
 * el que hace falta para sujetar un motor parado por encima de su Vmc —ver
 * `vmc` en `velocidades-de-despegue.ts` y el ADR 0014—. Con la tecla dando el
 * pedal entero eso eran 0,7 g de lado a 127 nudos por la pista, y un piloto a
 * toques que no volvía al eje. A esa velocidad un pie de verdad corrige el eje
 * con poco pedal, así que en la carrera la tecla pide el pedal que en ese
 * avión da lo que este timón da entero. Ver `pieDeTecla`.
 */
export const TIMON_DEL_PIE_DE_TECLA = 0.04;

/**
 * **Y lo que hace girar como mucho, a la velocidad de tomar tierra**, rad/s²:
 * la aceleración de guiñada que da el pie de tecla del JAZ 90 a su Vref, la
 * del avión con el que se afinó el tope de arriba.
 *
 * El coeficiente solo no dice lo que gira un avión. Lo que gira es el par del
 * timón sobre la inercia, `q·S·b·Cnδr / Izz`, y el ala corta y la inercia
 * pequeña de un avión ligero hacen que el mismo coeficiente gire mucho más: a
 * la velocidad de su Vref, el pedal entero del JAZ 120 da 0,07 rad/s², el del
 * JAZ 90 0,6, el del 1900D 0,65 y el del Seneca 1,7. Medido con el piloto a
 * toques de `carrera-fina.test.ts` en el peldaño de arriba, un toque giraba la
 * proa 0,46° en el JAZ 120 y **2,5° en el Seneca y en el biplano**, y
 * mantenida un segundo, diez grados, con tres cuartos de g de lado en el
 * Seneca: el piloto iba de un lado al otro y en veinte segundos no se quedaba
 * en el eje. Y en el 1900D, con el timón de su Vmc (ADR 0027, enmienda H333),
 * un toque eran 1,3° donde el piloto quería tres décimas: iba y venía entre
 * dos décimas y algo más de un metro del eje sin acabar de entrar.
 *
 * Con este tope el toque es el mismo en toda la flota también en lo que gira,
 * un grado como mucho a la velocidad de tomar tierra, y la corrección pequeña
 * vuelve a ser pequeña. Mantenida, la tecla sigue apretando hasta el pedal
 * entero (`EL_PIE_APRIETA`), así que el timón entero sigue ahí para un motor
 * parado o un viento cruzado.
 */
export const GUINADA_DEL_PIE_DE_TECLA = 0.35;

/** Lo que `pieDeTecla` necesita saber del avión. */
export interface TimonDelAvion {
  readonly aero: { readonly cnRudder: number };
  readonly wingArea: number;
  readonly wingSpan: number;
  /** La Vref, m/s indicados: a ella se mide lo que gira el pedal. */
  readonly approachSpeed: number;
  readonly inertia: { readonly zz: number };
}

/**
 * **La parte del pedal que da lo que da entero un timón corriente**, de 0 a
 * 1, con este coeficiente de timón (`cnRudder`): entera en todos los que no
 * pasan de `TIMON_DEL_PIE_DE_TECLA`. Es lo que da el volante en la carrera
 * cuando la rueda de morro ya no dirige (`timonEnTierra` en `fdm.ts`).
 *
 * El volante no es un toque: se gira y se sostiene, y en los peldaños que lo
 * convierten en timón lo que hace falta es poder con la veleta. Con el tope de
 * lo que gira (`GUINADA_DEL_PIE_DE_TECLA`), el Seneca con doce nudos cruzados
 * se torcía cuatro grados en la carrera donde un crío con el volante se
 * quedaba en menos de tres (`timon-en-el-suelo.test.ts`), así que ese tope es
 * solo de la tecla.
 */
export function timonCorriente(cnRudder: number): number {
  return cnRudder > TIMON_DEL_PIE_DE_TECLA ? TIMON_DEL_PIE_DE_TECLA / cnRudder : 1;
}

/**
 * **Cuánto pedal pide un pie de tecla corto en la carrera**, de 0 a 1, en
 * este avión: el de un timón corriente (`timonCorriente`) y como mucho el que
 * da `GUINADA_DEL_PIE_DE_TECLA` de aceleración de guiñada a su Vref. Entero en
 * el JAZ 120; el JAZ 90 y el JAZ 110 lo tienen por su coeficiente, y los
 * ligeros y el 1900D por lo que giran.
 */
export function pieDeTecla(a: TimonDelAvion): number {
  const cn = a.aero.cnRudder;
  const q = 0.5 * SEA_LEVEL_DENSITY * a.approachSpeed * a.approachSpeed;
  const gira = (q * a.wingArea * a.wingSpan * cn) / a.inertia.zz;
  const porLoQueGira = gira > GUINADA_DEL_PIE_DE_TECLA ? GUINADA_DEL_PIE_DE_TECLA / gira : 1;
  return Math.min(timonCorriente(cn), porLoQueGira);
}

/**
 * **Y mantenida, el pie aprieta hasta el fondo**, s: el primer segundo es una
 * corrección de eje, y en el siguiente llega al pedal entero. Es lo que hace el
 * pie que sujeta un motor parado en la carrera: apretar, y seguir apretando
 * hasta que el avión va recto. Sin esto, con el teclado no habría pedal para
 * la Vmc del JAZ 90.
 */
export const EL_PIE_APRIETA = 1;

/**
 * **Una tecla de dirección con su toque de pie**: devuelve lo que pide la
 * tecla en este fotograma, de −1 a 1. Con `alarga` —en la carrera—, la tecla
 * que se suelta antes de `PULSO_EN_LA_CARRERA` sigue apretada hasta cumplirlo;
 * y con `corto` por debajo de uno, el pie empieza pidiendo esa parte del pedal
 * y, mantenida, aprieta hasta el fondo. Ver `pieDeTecla` y `EL_PIE_APRIETA`.
 */
export class PulsoDeTecla {
  private signo = 0;
  private desde = 0;

  paso(tecla: number, ahora: number, alarga: boolean, corto = 1): number {
    const t = Math.sign(tecla);
    if (t !== 0) {
      if (t !== this.signo) {
        this.signo = t;
        this.desde = ahora;
      }
      return t * this.cuanto(ahora, alarga, corto);
    }
    if (this.signo !== 0 && alarga && ahora - this.desde < PULSO_EN_LA_CARRERA)
      return this.signo * this.cuanto(ahora, alarga, corto);
    this.signo = 0;
    return 0;
  }

  /** Lo que aprieta el pie, de `corto` a uno, según lo que lleva apretado. */
  private cuanto(ahora: number, alarga: boolean, corto: number): number {
    if (!alarga || corto >= 1) return 1;
    const mantenida = ahora - this.desde - EL_PIE_APRIETA;
    const crece = Math.min(1, Math.max(0, mantenida / EL_PIE_APRIETA));
    return corto + (1 - corto) * crece;
  }
}
