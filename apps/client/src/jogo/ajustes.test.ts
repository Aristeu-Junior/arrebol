import { describe, expect, it } from "vitest";
import { limparAjustes, padraoDosAjustes } from "./ajustes.ts";

describe("ajustes", () => {
  it("guarda o que serve e troca o que não serve pelo padrão", () => {
    expect(limparAjustes({ tremor: 0, numeros: "importantes", outros: "xadrez", pausa: "sim" }, false)).toEqual({ ...padraoDosAjustes(false), tremor: 0, numeros: "importantes" });
    for (const ruim of [null, 5, "x", []]) expect(limparAjustes(ruim, false)).toEqual(padraoDosAjustes(false));
  });

  it("quem pediu menos movimento começa sem tremor nem pausa", () => {
    expect(padraoDosAjustes(true)).toMatchObject({ tremor: 0, pausa: false });
  });
});
