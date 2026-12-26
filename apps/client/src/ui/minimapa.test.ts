import { describe, expect, it } from "vitest";
import { BLOCOS_VISIVEIS, dentroDoCirculo, PIXELS_POR_BLOCO, posicaoNoMinimapa, RAIO, RAIO_DA_SETA, recorteDoMundo, setaNaBorda, TAMANHO } from "./minimapa.ts";

describe("posicaoNoMinimapa e dentroDoCirculo", () => {
  it("mantém a pessoa exatamente no centro, inclusive no canto do mundo", () => {
    expect(posicaoNoMinimapa({ x: 30, y: 20 }, { x: 30.5, y: 20.5 })).toEqual({ x: RAIO, y: RAIO });
    expect(posicaoNoMinimapa({ x: 0, y: 0 }, { x: 0.5, y: 0.5 })).toEqual({ x: RAIO, y: RAIO });
    expect(dentroDoCirculo({ x: RAIO, y: RAIO })).toBe(true);
  });

  it("coloca um ponto perto dentro do círculo no lugar certo", () => {
    const ponto = posicaoNoMinimapa({ x: 30, y: 30 }, { x: 40.5, y: 25.5 });
    expect(ponto).toEqual({ x: RAIO + 10 * PIXELS_POR_BLOCO, y: RAIO - 5 * PIXELS_POR_BLOCO });
    expect(dentroDoCirculo(ponto)).toBe(true);
  });

  it("reconhece pontos fora do círculo, inclusive nos cantos do quadrado", () => {
    expect(dentroDoCirculo(posicaoNoMinimapa({ x: 30, y: 30 }, { x: 60.5, y: 30.5 }))).toBe(false);
    // 18 blocos em x e y cabe no quadrado de 132x132, mas passa do raio de 66.
    const canto = posicaoNoMinimapa({ x: 30, y: 30 }, { x: 48.5, y: 48.5 });
    expect(canto.x).toBeLessThan(TAMANHO);
    expect(canto.y).toBeLessThan(TAMANHO);
    expect(dentroDoCirculo(canto)).toBe(false);
  });
});

describe("setaNaBorda", () => {
  it("coloca a seta na borda apontando na direção certa em vários rumos", () => {
    const centro = { x: 30, y: 30 };
    const casos = [
      { nome: "leste", alvo: { x: 80.5, y: 30.5 }, angulo: 0, x: RAIO + RAIO_DA_SETA, y: RAIO },
      { nome: "sul", alvo: { x: 30.5, y: 80.5 }, angulo: Math.PI / 2, x: RAIO, y: RAIO + RAIO_DA_SETA },
      { nome: "norte", alvo: { x: 30.5, y: -20.5 }, angulo: -Math.PI / 2, x: RAIO, y: RAIO - RAIO_DA_SETA },
      { nome: "oeste", alvo: { x: -20.5, y: 30.5 }, angulo: Math.PI, x: RAIO - RAIO_DA_SETA, y: RAIO },
      {
        nome: "sudeste",
        alvo: { x: 70.5, y: 70.5 },
        angulo: Math.PI / 4,
        x: RAIO + Math.cos(Math.PI / 4) * RAIO_DA_SETA,
        y: RAIO + Math.sin(Math.PI / 4) * RAIO_DA_SETA,
      },
    ] as const;

    for (const { nome, alvo, angulo, x, y } of casos) {
      const ponto = posicaoNoMinimapa(centro, alvo);
      expect(dentroDoCirculo(ponto), nome).toBe(false);
      const seta = setaNaBorda(ponto);
      expect(seta.angulo, nome).toBeCloseTo(angulo, 6);
      expect(seta.x, nome).toBeCloseTo(x, 6);
      expect(seta.y, nome).toBeCloseTo(y, 6);
      // Mesmo com a ponta e o contorno da seta, nada encosta na borda do canvas.
      expect(Math.hypot(seta.x - RAIO, seta.y - RAIO) + 7.5, nome).toBeLessThan(RAIO);
    }
  });
});

describe("recorteDoMundo", () => {
  const desenho = { largura: 1000, altura: 800 };
  const escala = 5;

  it("recorta os 44 blocos inteiros quando a pessoa está longe das bordas", () => {
    const r = recorteDoMundo({ x: 50, y: 40 }, desenho, escala);
    expect(r).toEqual({
      sx: 142.5,
      sy: 92.5,
      sw: BLOCOS_VISIVEIS * escala,
      sh: BLOCOS_VISIVEIS * escala,
      dx: 0,
      dy: 0,
      dw: TAMANHO,
      dh: TAMANHO,
    });
  });

  it("no canto superior esquerdo, não sai do desenho e mantém a pessoa no centro", () => {
    const r = recorteDoMundo({ x: 0, y: 0 }, desenho, escala);
    expect(r.sx).toBe(0);
    expect(r.sy).toBe(0);
    expect(r.sx + r.sw).toBeLessThanOrEqual(desenho.largura);
    expect(r.sy + r.sh).toBeLessThanOrEqual(desenho.altura);
    expect(r.dx).toBe(64.5);
    expect(r.dy).toBe(64.5);
    expect(r.dx + r.dw).toBe(TAMANHO);
    expect(r.dy + r.dh).toBe(TAMANHO);

    // O centro do bloco (0, 0) no desenho do mundo cai exatamente em (66, 66).
    const pessoaX = r.dx + ((0.5 * escala - r.sx) / r.sw) * r.dw;
    const pessoaY = r.dy + ((0.5 * escala - r.sy) / r.sh) * r.dh;
    expect(pessoaX).toBeCloseTo(RAIO, 6);
    expect(pessoaY).toBeCloseTo(RAIO, 6);
  });

  it("no canto inferior direito, limita o recorte ao tamanho do desenho e mantém a pessoa no centro", () => {
    const r = recorteDoMundo({ x: 199, y: 159 }, desenho, escala);
    expect(r.sx).toBeGreaterThanOrEqual(0);
    expect(r.sy).toBeGreaterThanOrEqual(0);
    expect(r.sx + r.sw).toBe(desenho.largura);
    expect(r.sy + r.sh).toBe(desenho.altura);
    expect(r.dx).toBe(0);
    expect(r.dy).toBe(0);
    expect(r.dw).toBe(67.5);
    expect(r.dh).toBe(67.5);

    const pessoaX = r.dx + ((199.5 * escala - r.sx) / r.sw) * r.dw;
    const pessoaY = r.dy + ((159.5 * escala - r.sy) / r.sh) * r.dh;
    expect(pessoaX).toBeCloseTo(RAIO, 6);
    expect(pessoaY).toBeCloseTo(RAIO, 6);
  });
});
