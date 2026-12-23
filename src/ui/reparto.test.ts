import { describe, expect, it } from "vitest";
import HUD from "./hud.ts?raw";
import REPARTO from "./reparto.ts?raw";
import TECLAS from "./teclas-que-tocan.ts?raw";
import {
  type Caja,
  cambioLoQueNoSeTapa,
  colocar,
  correrEnSuFila,
  hastaDondeEnSuSitio,
  huecoAlOtroLado,
  LO_QUE_NO_SE_TAPA,
  LO_QUE_SE_LEE,
  pisa,
  RESPIRO,
  tramosLibres,
  trasladar,
} from "./reparto";

const caja = (izq: number, arr: number, der: number, aba: number): Caja => ({ izq, arr, der, aba });
const PANTALLA = caja(0, 0, 864, 330);

/*
 * Una frase de mentira: ocupa siempre lo mismo de superficie, así que al
 * estrecharla crece hacia abajo, como el texto de verdad.
 */
const frase =
  (superficie: number, ancla: "arriba" | "abajo" = "arriba") =>
  ({ izq, der, fila }: { izq: number; der: number; fila: number }): Caja => {
    const ancho = Math.min(der - izq, 420);
    const centro = (izq + der) / 2;
    const alto = Math.ceil(superficie / ancho);
    return ancla === "arriba"
      ? caja(centro - ancho / 2, fila, centro + ancho / 2, fila + alto)
      : caja(centro - ancho / 2, fila - alto, centro + ancho / 2, fila);
  };

describe("tramosLibres", () => {
  it("quita lo que cae en la banda, con su respiro", () => {
    expect(tramosLibres(0, 600, 100, 140, [caja(200, 120, 300, 160)])).toEqual([
      [0, 200 - RESPIRO],
      [300 + RESPIRO, 600],
    ]);
  });

  it("no quita lo que está por encima o por debajo de la banda", () => {
    expect(tramosLibres(0, 600, 100, 140, [caja(200, 150, 300, 200)])).toEqual([[0, 600]]);
  });
});

describe("colocar", () => {
  it("si en su sitio no pisa nada, se queda en su sitio", () => {
    const natural = caja(178, 66, 603, 135);
    const sitio = colocar(
      { natural, hueco: [178, 603], ancla: "arriba", sitios: [], mueve: true },
      [caja(357, 202, 507, 246)],
      PANTALLA,
      () => {
        throw new Error("no se prueba nada");
      },
    );
    expect(sitio).toBe(natural);
  });

  it("si pisa el asa, la que manda más sube al sitio de la que va detrás (864 × 330 de fuera)", () => {
    // La lámpara, debajo del subtítulo, llegaba al asa; el subtítulo va detrás.
    const asa = caja(357, 202, 507, 246);
    const sitio = colocar(
      { natural: caja(178, 139, 603, 213), hueco: [178, 603], ancla: "arriba", sitios: [66], mueve: true },
      [asa],
      PANTALLA,
      frase(425 * 74),
    );
    expect(sitio).not.toBeNull();
    expect(sitio && pisa(sitio, asa)).toBe(false);
    expect(sitio?.arr).toBe(66);
  });

  it("si no cabe en ninguna fila, espera", () => {
    const sitio = colocar(
      { natural: caja(178, 139, 603, 213), hueco: [178, 603], ancla: "arriba", sitios: [], mueve: true },
      [caja(0, 100, 864, 330)],
      PANTALLA,
      frase(425 * 74),
    );
    expect(sitio).toBeNull();
  });

  it("lo que no se mueve y pisa, espera", () => {
    const sitio = colocar(
      { natural: caja(494, 157, 752, 361), hueco: [494, 752], ancla: "arriba", sitios: [], mueve: false },
      [caja(181, 346, 719, 375)],
      caja(0, 0, 900, 600),
      frase(1),
    );
    expect(sitio).toBeNull();
  });

  it("nunca más estrecha que la mitad de su hueco", () => {
    // Un mando en medio deja dos tramos de 200 en un hueco de 600: se baja de fila.
    const mando = caja(200, 100, 400, 150);
    const sitio = colocar(
      { natural: caja(100, 100, 500, 140), hueco: [0, 600], ancla: "arriba", sitios: [], mueve: true },
      [mando],
      caja(0, 0, 600, 400),
      frase(400 * 40),
    );
    expect(sitio?.arr).toBe(150 + RESPIRO);
    expect(sitio && sitio.der - sitio.izq).toBeGreaterThanOrEqual(300);
  });

  it("anclada abajo, sube por encima de lo que pisa", () => {
    const tren = caja(608, 61, 652, 140);
    const sitio = colocar(
      { natural: caja(252, 102, 612, 140), hueco: [158, 706], ancla: "abajo", sitios: [], mueve: true },
      [tren],
      PANTALLA,
      frase(360 * 38, "abajo"),
    );
    expect(sitio).not.toBeNull();
    expect(sitio && pisa(sitio, tren)).toBe(false);
  });
});

describe("colocar lo que no puede esperar", () => {
  // 1280 × 800 con el dedo, de fuera (H28f): el aviso sube con el cuadro y le
  // quita a la lámpara el sitio del subtítulo; debajo, el cuadro.
  const P = caja(0, 0, 1280, 800);
  const barra = caja(260, 70, 550, 147);
  const aviso = caja(395, 278, 885, 342);
  const cuadro = caja(300, 348, 980, 800);
  // La frase de mentira no pasa de 420 de ancho: la lámpara, de ese ancho.
  const lampara = {
    natural: caja(95, 221, 515, 305),
    hueco: [95, 1029] as const,
    ancla: "arriba" as const,
    sitios: [],
    mueve: true,
  };

  it("sin buscar al otro lado, espera", () => {
    expect(colocar(lampara, [barra, cuadro, aviso], P, frase(420 * 84))).toBeNull();
  });

  it("buscando al otro lado, sube a la franja libre de debajo de la barra", () => {
    const sitio = colocar({ ...lampara, alOtroLado: true }, [barra, cuadro, aviso], P, frase(420 * 84));
    expect(sitio).not.toBeNull();
    expect(sitio && [barra, cuadro, aviso].some((o) => pisa(sitio, o))).toBe(false);
    expect(sitio?.arr).toBe(147 + RESPIRO);
  });
});

describe("trasladar", () => {
  const PANTALLA_TABLET = caja(0, 0, 900, 600);

  it("si en su sitio no pisa nada, se queda en su sitio", () => {
    const natural = caja(300, 70, 560, 96);
    expect(trasladar(natural, "arriba", [], [caja(0, 0, 60, 60)], PANTALLA_TABLET)).toEqual(natural);
  });

  it("si pisa la vuelta al avión, se lleva entera al lado, en su fila, sin estrecharse", () => {
    // La radio cae en la segunda fila de la barra, sobre la columna de la pausa.
    const vuelta = caja(16, 64, 60, 108);
    const natural = caja(20, 70, 280, 96);
    const sitio = trasladar(natural, "arriba", [], [vuelta], PANTALLA_TABLET);
    expect(sitio).not.toBeNull();
    expect(sitio && pisa(sitio, vuelta)).toBe(false);
    expect(sitio?.arr).toBe(70);
    expect(sitio && sitio.der - sitio.izq).toBe(260);
    expect(sitio?.izq).toBe(60 + RESPIRO);
  });

  it("si en su fila no cabe entera, baja debajo de lo que la estorba", () => {
    const fila = caja(0, 64, 900, 108);
    const natural = caja(20, 70, 280, 96);
    const sitio = trasladar(natural, "arriba", [], [fila], PANTALLA_TABLET);
    expect(sitio?.arr).toBe(108 + RESPIRO);
    expect(sitio?.izq).toBe(20);
  });

  it("si no cabe en ninguna fila, espera", () => {
    const natural = caja(20, 70, 280, 96);
    expect(trasladar(natural, "arriba", [], [caja(0, 60, 900, 600)], PANTALLA_TABLET)).toBeNull();
  });
});

/*
 * **La tarjeta de la orden, estrechada en su sitio** (H31a): en el teléfono
 * apaisado, desde el asiento de la avioneta, va en la fila de arriba y con la
 * frase más larga llegaba hasta el centro, encima de la brújula del
 * parabrisas (medida en el banco: de 439 a 476, y la tarjeta de 74 a 494).
 */
describe("hastaDondeEnSuSitio", () => {
  const tarjeta = caja(74, 11, 494, 59);
  const brujula = caja(439, 0, 476, 64);

  it("si pisa algo a su derecha, acaba antes de ello, con su respiro", () => {
    expect(hastaDondeEnSuSitio(tarjeta, [brujula])).toBe(439 - RESPIRO);
  });

  it("acaba antes de lo primero que pisa, si pisa dos", () => {
    expect(hastaDondeEnSuSitio(tarjeta, [brujula, caja(300, 40, 340, 90)])).toBe(300 - RESPIRO);
  });

  it("lo que no pisa no la estrecha", () => {
    expect(hastaDondeEnSuSitio(tarjeta, [caja(439, 70, 476, 120)])).toBeNull();
  });

  it("lo que empieza a su izquierda no se arregla estrechando", () => {
    expect(hastaDondeEnSuSitio(tarjeta, [caja(60, 0, 100, 30)])).toBeNull();
  });

  it("nunca más estrecha que la mitad de lo que mide entera", () => {
    expect(hastaDondeEnSuSitio(tarjeta, [caja(200, 0, 240, 64)])).toBeNull();
  });
});

/*
 * **Con el plano abierto, desde el asiento a 1280 × 800** (H31c), medido en el
 * banco: el plano en su columna de la izquierda, de 16 a 338 y de 188 a 612;
 * la tarjeta de la orden en el rincón, de 83 a 503 y de 130 a 270; la brújula
 * del parabrisas, de 604 a 676 y de 70 a 172.
 */
describe("correrEnSuFila", () => {
  const PORTATIL = caja(0, 0, 1280, 800);
  const plano = caja(16, 188, 338, 612);
  const brujula = caja(604, 70, 676, 172);

  it("lo que no pisa nada no se corre", () => {
    expect(correrEnSuFila(caja(400, 130, 560, 220), [plano], PORTATIL)).toBeNull();
  });

  it("se corre entera, en su fila, justo al otro lado del plano", () => {
    const dibujo = caja(83, 130, 200, 226);
    expect(correrEnSuFila(dibujo, [plano, brujula], PORTATIL)).toEqual(
      caja(338 + RESPIRO, 130, 338 + RESPIRO + 117, 226),
    );
  });

  it("no salta por encima de una segunda cosa: si al lado no cabe entera, no se corre", () => {
    const tarjeta = caja(83, 130, 503, 270);
    expect(correrEnSuFila(tarjeta, [plano, brujula], PORTATIL)).toBeNull();
  });

  it("va al lado más cerca de donde la pone la hoja", () => {
    // En el rincón de la derecha, con el plano en medio: a su derecha no cabe.
    const plano = caja(361, 114, 663, 507);
    const crono = caja(492, 110, 654, 196);
    const tarjeta = caja(662 + 7, 110, 781, 219);
    expect(correrEnSuFila(crono, [plano, tarjeta], caja(0, 0, 1024, 600))).toEqual(
      caja(361 - RESPIRO - 162, 110, 361 - RESPIRO, 196),
    );
  });

  it("no se sale de la pantalla", () => {
    const estrecha = caja(0, 0, 600, 900);
    const plano = caja(53, 248, 547, 844);
    expect(correrEnSuFila(caja(83, 507, 263, 611), [plano], estrecha)).toBeNull();
  });

  it("si su fila ya se sale por abajo, no se corre: espera", () => {
    const estrecha = caja(0, 0, 600, 900);
    const volumen = caja(16, 840, 196, 890);
    expect(correrEnSuFila(caja(83, 858, 271, 958), [volumen], estrecha)).toBeNull();
  });
});

/*
 * **Los carteles entran en la cuenta** (H311). El del cinturón no se toca, y
 * el reparto solo veía lo que se toca: de pie con ratón, en 600 × 900, el
 * subtítulo se ponía encima de su mitad de abajo. Lo mira en el navegador
 * `npm run carteles`; esto mira que lleven la marca que los mete en la cuenta.
 */
describe("lo que no se tapa", () => {
  it("el cartel del cinturón y la luz de llamada del pasaje llevan la marca de lo que no se tapa", () => {
    const marca = LO_QUE_NO_SE_TAPA.slice(1, -1);
    for (const que of ["cinturon", "llamada-de-pasaje"]) {
      const etiqueta = new RegExp(`<div [^>]*data-hud="${que}"[^>]*>`).exec(HUD)?.[0] ?? "";
      expect(etiqueta, que).toContain(marca);
    }
  });

  it("y la tarjeta de las teclas que tocan, que vive fuera del HUD y por delante (H337)", () => {
    const etiqueta = /<div [^>]*data-hud="teclas-que-tocan"[^>]*>/.exec(TECLAS)?.[0] ?? "";
    expect(etiqueta).toContain(LO_QUE_NO_SE_TAPA.slice(1, -1));
  });
});

/*
 * **El subtítulo de pie, al otro lado y con el cartel del cinturón contado**
 * (H311): 600 × 900 con ratón y el reactor, el subtítulo solo con la orden más
 * larga, el cronómetro y la radio, medido en el navegador. Su sitio pisa el
 * volumen; debajo está el cuadro, y al otro lado, debajo de la barra, entre el
 * cartel y el borde que la hoja le pone en la columna de mandos, le quedan 233
 * píxeles: cinco líneas, que llegan al cronómetro.
 */
describe("el subtítulo de pie, al otro lado", () => {
  const pie = caja(0, 0, 600, 900);
  const ocupado = [
    caja(195, 149, 571, 195), // la fila de botones de la barra
    caja(15, 125, 61, 171), // la pausa
    caja(15, 180, 56, 222), // el cartel del cinturón
    caja(416, 195, 585, 292), // la tarjeta de la orden, recogida
    caja(65, 301, 311, 433), // el cronómetro, corrido en su fila
    caja(317, 369, 585, 481), // la columna de mandos
    caja(16, 521, 187, 569), // el volumen
    caja(6, 596, 594, 623), // el asa del cuadro
    caja(16, 616, 584, 864), // las piezas del cuadro que se explican
  ];
  const natural = caja(15, 447, 295, 533);
  const hueco: [number, number] = [15, 295];
  const sub = frase(280 * 86);

  it("con el hueco de la hoja no cabe en ninguna fila: espera", () => {
    expect(colocar({ natural, hueco, ancla: "arriba", sitios: [], mueve: true, alOtroLado: true }, ocupado, pie, sub)).toBeNull();
  });

  it("con el hueco al otro lado va debajo de la barra, entre el cartel y la tarjeta, sin pisar a ninguno", () => {
    const sitio = colocar(
      { natural, hueco, ancla: "arriba", sitios: [], mueve: true, alOtroLado: true, huecoAlOtroLado: huecoAlOtroLado(hueco, pie) },
      ocupado,
      pie,
      sub,
    );
    expect(sitio).not.toBeNull();
    expect(sitio!.arr).toBe(195 + RESPIRO);
    expect(ocupado.some((o) => pisa(sitio!, o))).toBe(false);
    expect(sitio!.izq).toBeGreaterThanOrEqual(56 + RESPIRO);
    expect(sitio!.der).toBeLessThanOrEqual(416 - RESPIRO);
  });

  it("si con su hueco cabe en alguna fila, el del otro lado no cambia nada", () => {
    const sinCrono = ocupado.filter((o) => o.arr !== 301);
    const p = { natural, hueco, ancla: "arriba" as const, sitios: [], mueve: true, alOtroLado: true };
    const suyo = colocar(p, sinCrono, pie, sub);
    expect(suyo).not.toBeNull();
    expect(colocar({ ...p, huecoAlOtroLado: huecoAlOtroLado(hueco, pie) }, sinCrono, pie, sub)).toEqual(suyo);
  });

  it("al otro lado llega al borde con el margen de la izquierda, y nunca menos que su hueco", () => {
    expect(huecoAlOtroLado(hueco, pie)).toEqual([15, 585]);
    expect(huecoAlOtroLado([300, 590], pie)).toEqual([300, 590]);
  });
});

/*
 * **El cartel de la pérdida no tapa el ala que cae** (ADR 0039, enmienda
 * H337). Con las gafas puestas y desde detrás, en 900 × 600 con el JAZ 90, el
 * cartel salía en su sitio, apoyado en el cuadro (332–568 × 238–294), y las
 * dos semialas, con el sitio de la flecha curva y su holgura, caían alrededor
 * de él. El juego le da esa caja al reparto como lo que el avión enseña y no
 * se tapa, y el cartel, que se mueve y no espera, se aparta: al lado del avión
 * en su fila si cabe entero, y si no, encima del avión. Nunca se queda encima.
 */
describe("el cartel de la pérdida y las semialas (H337)", () => {
  const PORTATIL = caja(0, 0, 900, 600);
  const natural = caja(332, 238, 568, 294);
  const cartel = LO_QUE_SE_LEE.find((p) => p.que === "aviso")!;
  const colocarElCartel = (semialas: Caja): Caja | null =>
    colocar(
      { natural, hueco: [16, 884], ancla: "abajo", sitios: [], mueve: cartel.mueve },
      [semialas],
      PORTATIL,
      frase((568 - 332) * (294 - 238), "abajo"),
    );

  it("el cartel se mueve y no espera nunca", () => {
    expect(cartel.mueve).toBe(true);
    expect(cartel.espera).toBe(false);
  });

  it("con sitio al lado del avión, va ahí, en su fila y sin pisarlo", () => {
    const semialas = caja(340, 150, 630, 350);
    const sitio = colocarElCartel(semialas);
    expect(sitio).not.toBeNull();
    expect(pisa(sitio!, semialas)).toBe(false);
    expect(sitio!.aba).toBe(natural.aba);
    expect(sitio!.der).toBeLessThanOrEqual(semialas.izq - RESPIRO);
  });

  it("sin sitio al lado, sube por encima del avión", () => {
    const semialas = caja(100, 200, 800, 350);
    const sitio = colocarElCartel(semialas);
    expect(sitio).not.toBeNull();
    expect(pisa(sitio!, semialas)).toBe(false);
    expect(sitio!.aba).toBeLessThanOrEqual(semialas.arr - RESPIRO);
  });
});

/*
 * **El cartel de la pérdida y la tarjeta de las teclas, contada donde está**
 * (ADR 0039, enmienda H339). Medido en la tablet de 1280 × 800 con el dedo y
 * la avioneta: el reparto contó la tarjeta a medio colocar, arriba del todo
 * (16–250 × 0–136), y llevó el cartel a la izquierda del avión, en su fila
 * (81–355 × 315–379); la tarjeta caía de verdad en 16–250 × 371–507, y se le
 * puso encima. A la derecha, la tarjeta del gas no le dejaba sitio.
 */
describe("el cartel de la pérdida y la tarjeta de las teclas (H339)", () => {
  const TABLET = caja(0, 0, 1280, 800);
  const natural = caja(503, 315, 777, 379);
  const semialas = caja(361, 150, 860, 330);
  const gas = caja(1036, 274, 1168, 396);
  const aMedioColocar = caja(16, 0, 250, 136);
  const colocada = caja(16, 371, 250, 507);
  const cartel = LO_QUE_SE_LEE.find((p) => p.que === "aviso")!;
  const colocarElCartel = (tarjeta: Caja): Caja | null =>
    colocar(
      { natural, hueco: [16, 1264], ancla: "abajo", sitios: [], mueve: cartel.mueve },
      [semialas, gas, tarjeta],
      TABLET,
      frase((777 - 503) * (379 - 315), "abajo"),
    );

  it("contada a medio colocar, el cartel va a la izquierda del avión y la tarjeta de verdad lo pisa", () => {
    const sitio = colocarElCartel(aMedioColocar);
    expect(sitio).not.toBeNull();
    expect(sitio!.der).toBe(semialas.izq - RESPIRO);
    expect(pisa(sitio!, colocada)).toBe(true);
  });

  it("contada donde está, el cartel no la pisa ni pisa el avión", () => {
    const sitio = colocarElCartel(colocada);
    expect(sitio).not.toBeNull();
    expect(pisa(sitio!, colocada)).toBe(false);
    expect(pisa(sitio!, semialas)).toBe(false);
  });

  it("y el reparto vuelve a repartir si no está donde la contó: aparece, se va, se mueve o encoge", () => {
    expect(cambioLoQueNoSeTapa(aMedioColocar, colocada)).toBe(true);
    expect(cambioLoQueNoSeTapa(null, colocada)).toBe(true);
    expect(cambioLoQueNoSeTapa(colocada, null)).toBe(true);
    expect(cambioLoQueNoSeTapa(colocada, caja(16, 322, 144, 397))).toBe(true);
  });

  it("y donde la contó, o a un píxel de redondeo, no hace nada", () => {
    expect(cambioLoQueNoSeTapa(colocada, colocada)).toBe(false);
    expect(cambioLoQueNoSeTapa(colocada, caja(16.4, 371.6, 249.5, 507.9))).toBe(false);
    expect(cambioLoQueNoSeTapa(null, null)).toBe(false);
  });

  it("la tarjeta avisa al colocarse, colocada o escondida, y el reparto la escucha", () => {
    expect(TECLAS).toMatch(/dispatchEvent\(new Event\(SE_HA_COLOCADO/);
    expect(REPARTO).toMatch(/document\.addEventListener\(SE_HA_COLOCADO, this\.alColocarse\)/);
  });

  it("y no se queda a medio colocar fuera del observador: lo de antes de medir se escribe al medir", () => {
    const pedir = /private pedirQueSeColoque\([^)]*\): void \{[\s\S]*?\n {2}\}/.exec(TECLAS)?.[0] ?? "";
    expect(pedir).toContain("observe(");
    expect(pedir).not.toContain("sinColocar");
  });
});
