import { describe, expect, it } from "vitest";
import { acaoDa, limparTeclas, LISTA_DE_ACOES, PADRAO, recusaDaTecla, trocarTecla } from "./teclas.ts";

describe("teclas", () => {
  it("nenhuma tecla de fábrica faz duas coisas nem é proibida", () => {
    const usadas = LISTA_DE_ACOES.flatMap((a) => PADRAO[a]).filter(Boolean);
    expect(new Set(usadas).size).toBe(usadas.length);
    for (const codigo of usadas) expect(recusaDaTecla(codigo), codigo).toBeNull();
  });

  it("Ctrl é recusado, porque Ctrl+W fecha a aba", () => {
    expect(recusaDaTecla("ControlLeft")).toMatch(/Ctrl\+W/);
  });

  it("trocar tira a tecla de onde estava", () => {
    const novas = trocarTecla(PADRAO, "esquiva", 0, "Space");
    expect(acaoDa("Space", novas)).toBe("esquiva");
    expect(novas.pulo).toEqual(["", ""]);
    expect(PADRAO.pulo[0]).toBe("Space");
  });

  it("o que estiver estragado no navegador volta ao padrão, ação por ação", () => {
    const lidas = limparTeclas({ pulo: ["KeyP", ""], esquiva: ["ControlLeft", ""], mapa: "x", golpe: [1, 2] });
    expect(lidas.pulo).toEqual(["KeyP", ""]);
    expect(lidas.esquiva).toEqual(PADRAO.esquiva);
    expect(lidas.mapa).toEqual(PADRAO.mapa);
    expect(limparTeclas(null)).toEqual(PADRAO);
  });

  it("uma ação nova não toma a tecla que a pessoa já usava em outra", () => {
    const { raca: _, ...antigas } = trocarTecla(PADRAO, "esquiva", 0, "KeyF");
    expect(limparTeclas(antigas)).toMatchObject({ esquiva: ["KeyF", "KeyV"], raca: ["", ""] });
  });
});
