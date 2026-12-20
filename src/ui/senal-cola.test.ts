import { describe, expect, it } from "vitest";
import { Senal } from "./senal";

/**
 * **La cola de la señal**: la orden que espera turno detrás de algo más
 * importante sale al apagarse lo de encima, y se puede quitar de la cola si
 * deja de ser verdad mientras espera.
 *
 * Es lo de la presentación de una misión al empezar: la tarjeta de la misión
 * va como importante y la llave de «arrancá el motor» se queda en cola; si el
 * motor se arranca con la tecla mientras dura la presentación, la llave ya no
 * puede salir después. Ver `decirDeLaMision` y el anuncio de la fase en
 * `game.ts`.
 *
 * Sin DOM en las pruebas: la señal se monta sobre cuatro piezas de mentira con
 * lo que toca de ellas, y con el observador puesto para que no se mida.
 */
function montada(): Senal {
  const s = new Senal();
  const caja = { hidden: true, disabled: false, classList: { toggle: () => false } };
  const interno = s as unknown as Record<string, unknown>;
  interno.caja = caja;
  interno.dibujo = { innerHTML: "" };
  interno.observador = {};
  return s;
}

describe("la cola de la señal", () => {
  it("la llave que llega tapada por la presentación espera y sale al acabar", () => {
    const s = montada();
    s.mostrar("cumbre-tres-caminos", "", null, { segundos: 15, prioridad: 1 });
    s.mostrar("llave", "", null, { segundos: Infinity });
    expect(s.puesto.dibujo).toBe("cumbre-tres-caminos");
    expect(s.enCola).toBe("llave");
    s.update(14);
    expect(s.puesto.dibujo).toBe("cumbre-tres-caminos");
    s.update(2);
    expect(s.puesto.dibujo).toBe("llave");
    expect(s.enCola).toBe("");
  });

  it("si deja de ser verdad mientras espera, se quita de la cola y no sale", () => {
    const s = montada();
    s.mostrar("cumbre-tres-caminos", "", null, { segundos: 15, prioridad: 1 });
    s.mostrar("llave", "", null, { segundos: Infinity });
    s.olvidarLaQueEspera("llave");
    expect(s.enCola).toBe("");
    s.update(16);
    expect(s.puesto.dibujo).toBe("");
    expect(s.visible).toBe(false);
  });

  it("quitar de la cola otra no toca la que espera ni la puesta", () => {
    const s = montada();
    s.mostrar("cumbre-tres-caminos", "", null, { segundos: 15, prioridad: 1 });
    s.mostrar("llave", "", null, { segundos: Infinity });
    s.olvidarLaQueEspera("freno");
    expect(s.enCola).toBe("llave");
    expect(s.puesto.dibujo).toBe("cumbre-tres-caminos");
  });

  it("una de paso con menos prioridad no entra ni ocupa la cola", () => {
    const s = montada();
    s.mostrar("cumbre-tres-caminos", "", null, { segundos: 15, prioridad: 1 });
    s.mostrar("frustrada", "", null, { segundos: 6 });
    expect(s.puesto.dibujo).toBe("cumbre-tres-caminos");
    expect(s.enCola).toBe("");
  });
});
