import { describe, expect, it } from "vitest";
import { alturaDoChao, enquadrar } from "./zoom.ts";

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

  it.each([1, 1.5, 2, 3, 4])("deixa o chão acima da interface com zoom %s", (zoom) => {
    expect(alturaDoChao(zoom, 1366) * zoom).toBeGreaterThan(205);
    // Em tela estreita o nome e o botão ficam um embaixo do outro.
    expect(alturaDoChao(zoom, 390) * zoom).toBeGreaterThan(282);
  });

  it("nunca devolve zero, nem com a janela minimizada", () => {
    expect(enquadrar(0, 0, 1)).toEqual({ largura: 1, altura: 1, zoom: 1 });
  });
});
