import { describe, expect, it } from "vitest";
import { VISTA } from "@arrebol/shared";
import { alturaDoChao, DISTANCIAS, enquadrar, enquadrarMundo } from "./zoom.ts";

describe("enquadrar", () => {
  it.each([
    [1920, 1080, 1],
    [1366, 768, 1],
    [1536, 864, 1.25],
    [390, 844, 3],
    [320, 480, 1],
  ])("cobre a tela %sx%s (densidade %s) com pixels inteiros", (largura, altura, densidade) => {
    const quadro = enquadrar(largura, altura, densidade);
    expect(quadro.largura * quadro.zoom).toBeGreaterThanOrEqual(largura);
    expect(quadro.altura * quadro.zoom).toBeGreaterThanOrEqual(altura);
    expect(Number.isInteger(Math.round(quadro.zoom * densidade * 1e6) / 1e6)).toBe(true);
  });

  it("usa 480x270 em Full HD", () => {
    expect(enquadrar(1920, 1080, 1)).toEqual({ largura: 480, altura: 270, zoom: 4 });
  });

  it("no mundo, uma tela Full HD vê quinze blocos de altura, e longe vê mais", () => {
    expect(enquadrarMundo(1920, 950, 1)).toEqual({ largura: 960, altura: 475, zoom: 2 });
    expect(enquadrarMundo(1920, 950, 1, "perto").zoom).toBe(3);
    expect(enquadrarMundo(1920, 950, 1, "longe").zoom).toBe(1);
  });

  it.each([[390, 844, 3], [844, 390, 3], [1920, 1080, 1], [2560, 1440, 1], [3440, 1440, 1], [3840, 2160, 2], [5120, 1440, 1]])("em %sx%s (densidade %s) nenhuma distância passa do que o servidor conta", (l, a, d) => {
    for (const distancia of DISTANCIAS) {
      const { largura, altura, zoom } = enquadrarMundo(l, a, d, distancia);
      expect(largura).toBeLessThanOrEqual(VISTA.x * 2);
      expect(altura).toBeLessThanOrEqual(VISTA.y * 2);
      expect(Number.isInteger(Math.round(zoom * d * 1e6) / 1e6)).toBe(true);
    }
  });

  it.each([1, 1.5, 2, 3, 4])("deixa o chão acima da interface com zoom %s", (zoom) => {
    expect(alturaDoChao(zoom, 1366) * zoom).toBeGreaterThan(205);
    // Em tela estreita o nome e o botão ficam um embaixo do outro.
    expect(alturaDoChao(zoom, 390) * zoom).toBeGreaterThan(282);
  });

  it("nunca devolve zero, nem com a janela minimizada", () => {
    expect(enquadrar(0, 0, 1)).toEqual({ largura: 1, altura: 1, zoom: 1 });
  });
});
