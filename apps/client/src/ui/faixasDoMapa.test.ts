import { describe, expect, it } from "vitest";
import { acomodarFaixas } from "./faixasDoMapa.ts";
import type { Faixa } from "./faixasDoMapa.ts";

const MAPA_ARREBOL = { largura: 628, altura: 590 };

function vaoHorizontal(a: Faixa, b: Faixa): number {
  return Math.max(a.x - (b.x + b.largura), b.x - (a.x + a.largura));
}

function vaoVertical(a: Faixa, b: Faixa): number {
  return Math.max(a.y - (b.y + b.altura), b.y - (a.y + a.altura));
}

function conferirSemConflito(faixas: readonly Faixa[], folga: number): void {
  for (let i = 0; i < faixas.length; i += 1) {
    const a = faixas[i];
    if (a === undefined) continue;
    for (let j = i + 1; j < faixas.length; j += 1) {
      const b = faixas[j];
      if (b === undefined) continue;
      const maiorVao = Math.max(vaoHorizontal(a, b), vaoVertical(a, b));
      expect(maiorVao).toBeGreaterThanOrEqual(folga);
    }
  }
}

function conferirDentroDosLimites(
  faixas: readonly Faixa[],
  limites: { largura: number; altura: number },
): void {
  for (const faixa of faixas) {
    expect(faixa.x).toBeGreaterThanOrEqual(0);
    expect(faixa.y).toBeGreaterThanOrEqual(0);
    expect(faixa.x + faixa.largura).toBeLessThanOrEqual(limites.largura);
    expect(faixa.y + faixa.altura).toBeLessThanOrEqual(limites.altura);
  }
}

function conferirInteiros(faixas: readonly Faixa[]): void {
  for (const faixa of faixas) {
    expect(Number.isInteger(faixa.x)).toBe(true);
    expect(Number.isInteger(faixa.y)).toBe(true);
    expect(Object.is(faixa.x, -0)).toBe(false);
    expect(Object.is(faixa.y, -0)).toBe(false);
  }
}

function areaSobrepostaTotal(faixas: readonly Faixa[]): number {
  let total = 0;
  for (let i = 0; i < faixas.length; i += 1) {
    const a = faixas[i];
    if (a === undefined) continue;
    for (let j = i + 1; j < faixas.length; j += 1) {
      const b = faixas[j];
      if (b === undefined) continue;
      const sobreX = Math.min(a.x + a.largura, b.x + b.largura) - Math.max(a.x, b.x);
      const sobreY = Math.min(a.y + a.altura, b.y + b.altura) - Math.max(a.y, b.y);
      if (sobreX > 0 && sobreY > 0) total += sobreX * sobreY;
    }
  }
  return total;
}

describe("acomodarFaixas", () => {
  it("mantém a ordem, os ids e os tamanhos sem alterar a entrada", () => {
    const entrada: readonly Faixa[] = Object.freeze([
      Object.freeze({ id: "sul", x: 100, y: 120, largura: 80, altura: 36 }),
      Object.freeze({ id: "norte", x: 100, y: 100, largura: 94, altura: 44 }),
      Object.freeze({ id: "leste", x: 350, y: 200, largura: 110, altura: 40 }),
    ]);

    const copiaAntes = entrada.map((faixa) => ({ ...faixa }));
    const saida = acomodarFaixas(entrada, MAPA_ARREBOL);

    expect(saida).toHaveLength(entrada.length);
    expect(saida.map((f) => f.id)).toEqual(["sul", "norte", "leste"]);
    expect(saida.map((f) => [f.largura, f.altura])).toEqual([
      [80, 36],
      [94, 44],
      [110, 40],
    ]);
    expect(entrada).toEqual(copiaAntes);
    expect(saida[0]).not.toBe(entrada[0]);
  });

  it("devolve sempre a mesma saída para a mesma entrada", () => {
    const entrada: Faixa[] = [
      { id: "a", x: 120.4, y: 120.6, largura: 94, altura: 44 },
      { id: "b", x: 120.4, y: 120.6, largura: 94, altura: 44 },
      { id: "c", x: 130.2, y: 135.8, largura: 94, altura: 44 },
      { id: "d", x: -12, y: 560, largura: 94, altura: 44 },
    ];

    const primeira = acomodarFaixas(entrada, MAPA_ARREBOL);
    for (let tentativa = 0; tentativa < 5; tentativa += 1) {
      expect(acomodarFaixas(entrada, MAPA_ARREBOL)).toEqual(primeira);
    }
  });

  it("respeita a folga mínima entre todos os pares", () => {
    const entrada: Faixa[] = [
      { id: "a", x: 100, y: 100, largura: 94, altura: 44 },
      { id: "b", x: 195, y: 100, largura: 94, altura: 44 }, // vão de 1 px < 2
      { id: "c", x: 110, y: 115, largura: 94, altura: 44 },
    ];

    const padrao = acomodarFaixas(entrada, MAPA_ARREBOL);
    conferirSemConflito(padrao, 2);
    conferirDentroDosLimites(padrao, MAPA_ARREBOL);
    conferirInteiros(padrao);

    const folgaMaior = acomodarFaixas(entrada, MAPA_ARREBOL, 8);
    conferirSemConflito(folgaMaior, 8);
    conferirDentroDosLimites(folgaMaior, MAPA_ARREBOL);
    conferirInteiros(folgaMaior);

    const semFolga = acomodarFaixas(entrada, MAPA_ARREBOL, 0);
    conferirSemConflito(semFolga, 0);
    conferirDentroDosLimites(semFolga, MAPA_ARREBOL);
  });

  it("mantém todas as faixas dentro dos limites e traz quem começa fora pelo caminho mais curto", () => {
    const entrada: Faixa[] = [
      { id: "esquerda", x: -30, y: 120, largura: 94, altura: 44 },
      { id: "direita", x: 580, y: 120, largura: 94, altura: 44 },
      { id: "topo", x: 250, y: -25, largura: 94, altura: 44 },
      { id: "fundo", x: 250, y: 570, largura: 94, altura: 44 },
      { id: "canto", x: -18, y: -12, largura: 94, altura: 44 },
    ];

    const saida = acomodarFaixas(entrada, MAPA_ARREBOL);
    conferirDentroDosLimites(saida, MAPA_ARREBOL);
    conferirSemConflito(saida, 2);
    conferirInteiros(saida);

    expect(saida[0]).toMatchObject({ id: "esquerda", x: 0, y: 120 });
    expect(saida[1]).toMatchObject({ id: "direita", x: 534, y: 120 });
    expect(saida[2]).toMatchObject({ id: "topo", x: 250, y: 0 });
    expect(saida[3]).toMatchObject({ id: "fundo", x: 250, y: 546 });
    expect(saida[4]).toMatchObject({ id: "canto", x: 0, y: 0 });
  });

  it("não move faixas que já estão livres, mesmo quando as vizinhas se mexem", () => {
    const entrada: Faixa[] = [
      { id: "par-a", x: 200, y: 200, largura: 94, altura: 44 },
      { id: "par-b", x: 200, y: 200, largura: 94, altura: 44 },
      { id: "livre-cima", x: 200, y: 154, largura: 94, altura: 44 }, // exatamente 2 px acima
      { id: "livre-baixo", x: 200, y: 246, largura: 94, altura: 44 }, // exatamente 2 px abaixo
      { id: "livre-longe", x: 480, y: 420, largura: 94, altura: 44 },
    ];

    const saida = acomodarFaixas(entrada, MAPA_ARREBOL);
    conferirSemConflito(saida, 2);
    conferirDentroDosLimites(saida, MAPA_ARREBOL);

    expect(saida[2]).toEqual({ id: "livre-cima", x: 200, y: 154, largura: 94, altura: 44 });
    expect(saida[3]).toEqual({ id: "livre-baixo", x: 200, y: 246, largura: 94, altura: 44 });
    expect(saida[4]).toEqual({ id: "livre-longe", x: 480, y: 420, largura: 94, altura: 44 });
  });

  it("anda o mínimo possível e prefere deslocar na vertical", () => {
    // Quadrados sobrepostos: mesma distância para os quatro lados, deve preferir vertical.
    const quadrados = acomodarFaixas(
      [
        { id: "q1", x: 200, y: 200, largura: 40, altura: 40 },
        { id: "q2", x: 200, y: 200, largura: 40, altura: 40 },
      ],
      MAPA_ARREBOL,
    );
    conferirSemConflito(quadrados, 2);
    expect(quadrados[0]).toMatchObject({ x: 200, y: 200 });
    expect(quadrados[1]?.x).toBe(200);
    expect(Math.abs((quadrados[1]?.y ?? 0) - 200)).toBe(42);

    // Sobreposição pequena na vertical: desce apenas 16 px em vez de saltar para cima ou para o lado.
    const quaseLivreVertical = acomodarFaixas(
      [
        { id: "v1", x: 200, y: 200, largura: 94, altura: 44 },
        { id: "v2", x: 200, y: 230, largura: 94, altura: 44 },
      ],
      MAPA_ARREBOL,
    );
    expect(quaseLivreVertical[0]).toMatchObject({ x: 200, y: 200 });
    expect(quaseLivreVertical[1]).toMatchObject({ x: 200, y: 246 });

    // Sobreposição mínima na horizontal (6 px contra 46 px na vertical): escolhe o caminho bem menor.
    const quaseLivreHorizontal = acomodarFaixas(
      [
        { id: "h1", x: 200, y: 200, largura: 94, altura: 44 },
        { id: "h2", x: 290, y: 200, largura: 94, altura: 44 },
      ],
      MAPA_ARREBOL,
    );
    expect(quaseLivreHorizontal[0]).toMatchObject({ x: 200, y: 200 });
    expect(quaseLivreHorizontal[1]).toMatchObject({ x: 296, y: 200 });
  });

  it("devolve x e y inteiros e arredonda faixas livres com fração sem criar conflito", () => {
    const livresComFracao = acomodarFaixas(
      [
        { id: "a", x: 10.4, y: 20.6, largura: 94, altura: 44 },
        { id: "b", x: 200.7, y: 100.2, largura: 94, altura: 44 },
      ],
      MAPA_ARREBOL,
    );
    conferirInteiros(livresComFracao);
    conferirSemConflito(livresComFracao, 2);
    expect(livresComFracao[0]).toMatchObject({ x: 10, y: 21 });
    expect(livresComFracao[1]).toMatchObject({ x: 201, y: 100 });

    // Caso em que o arredondamento ingênuo (11 e 33) quebraria a folga de 2 px (33 - 31.4 = 1.6).
    const quaseNoLimite = acomodarFaixas(
      [
        { id: "esq", x: 10.6, y: 10, largura: 20.4, altura: 10 },
        { id: "dir", x: 33.4, y: 10, largura: 20.4, altura: 10 },
      ],
      { largura: 200, altura: 100 },
      2,
    );
    conferirInteiros(quaseNoLimite);
    conferirSemConflito(quaseNoLimite, 2);
    conferirDentroDosLimites(quaseNoLimite, { largura: 200, altura: 100 });
    expect(quaseNoLimite[0]).toMatchObject({ x: 11, y: 10 });
    expect(quaseNoLimite[1]).toMatchObject({ x: 34, y: 10 });

    // Fração negativa perto de zero não deve produzir -0.
    const pertoDeZero = acomodarFaixas(
      [{ id: "borda", x: -0.3, y: -0.2, largura: 94, altura: 44 }],
      MAPA_ARREBOL,
    );
    conferirInteiros(pertoDeZero);
    expect(pertoDeZero[0]).toMatchObject({ x: 0, y: 0 });
  });

  it("funciona com lista vazia, faixa única e área apertada onde nem tudo cabe", () => {
    expect(acomodarFaixas([], MAPA_ARREBOL)).toEqual([]);

    const unica = acomodarFaixas(
      [{ id: "sozinha", x: 80, y: 90, largura: 94, altura: 44 }],
      MAPA_ARREBOL,
    );
    expect(unica).toEqual([{ id: "sozinha", x: 80, y: 90, largura: 94, altura: 44 }]);

    // Faixa maior que os limites termina sem travar e devolve inteiros.
    const gigante = acomodarFaixas(
      [{ id: "grande", x: 15, y: 15, largura: 200, altura: 120 }],
      { largura: 100, altura: 80 },
    );
    conferirInteiros(gigante);
    expect(gigante).toEqual([{ id: "grande", x: 0, y: 0, largura: 200, altura: 120 }]);

    // Área superlotada: 4 faixas de 70x50 numa área de 100x80 não cabem sem sobreposição.
    const apertadas: Faixa[] = [
      { id: "f1", x: 10, y: 10, largura: 70, altura: 50 },
      { id: "f2", x: 10, y: 10, largura: 70, altura: 50 },
      { id: "f3", x: 10, y: 10, largura: 70, altura: 50 },
      { id: "f4", x: 10, y: 10, largura: 70, altura: 50 },
    ];
    const limitesApertados = { largura: 100, altura: 80 };
    const saidaApertada = acomodarFaixas(apertadas, limitesApertados);

    expect(saidaApertada).toHaveLength(4);
    expect(saidaApertada.map((f) => f.id)).toEqual(["f1", "f2", "f3", "f4"]);
    conferirInteiros(saidaApertada);
    conferirDentroDosLimites(saidaApertada, limitesApertados);
    expect(areaSobrepostaTotal(saidaApertada)).toBeLessThan(areaSobrepostaTotal(apertadas));
  });

  it("acomoda 17 faixas de 94x44 em 628x590 com três pares sobrepostos em menos de 20 ms", () => {
    const regioes: Faixa[] = [
      { id: "serra-norte", x: 30, y: 20, largura: 94, altura: 44 },
      { id: "pico-claro", x: 250, y: 20, largura: 94, altura: 44 },
      { id: "mirante", x: 490, y: 20, largura: 94, altura: 44 },
      { id: "bosque-alto", x: 60, y: 110, largura: 94, altura: 44 }, // par 1
      { id: "clareira", x: 80, y: 126, largura: 94, altura: 44 }, // par 1
      { id: "ponte-velha", x: 290, y: 118, largura: 94, altura: 44 },
      { id: "campina", x: 480, y: 120, largura: 94, altura: 44 },
      { id: "vila-central", x: 240, y: 230, largura: 94, altura: 44 }, // par 2
      { id: "praca-do-sol", x: 255, y: 244, largura: 94, altura: 44 }, // par 2
      { id: "moinho", x: 40, y: 236, largura: 94, altura: 44 },
      { id: "pomar", x: 470, y: 236, largura: 94, altura: 44 },
      { id: "acude", x: 90, y: 350, largura: 94, altura: 44 },
      { id: "gruta-funda", x: 270, y: 355, largura: 94, altura: 44 },
      { id: "porto-leste", x: 440, y: 350, largura: 94, altura: 44 }, // par 3
      { id: "cais-sul", x: 460, y: 368, largura: 94, altura: 44 }, // par 3
      { id: "manguezal", x: 120, y: 480, largura: 94, altura: 44 },
      { id: "farol", x: 360, y: 480, largura: 94, altura: 44 },
    ];

    const inicio = performance.now();
    const saida = acomodarFaixas(regioes, MAPA_ARREBOL);
    const duracaoMs = performance.now() - inicio;

    expect(saida).toHaveLength(17);
    expect(saida.map((f) => f.id)).toEqual(regioes.map((f) => f.id));
    conferirSemConflito(saida, 2);
    conferirDentroDosLimites(saida, MAPA_ARREBOL);
    conferirInteiros(saida);
    expect(duracaoMs).toBeLessThan(20);

    // As 11 faixas que começaram livres não devem sair do lugar.
    const indicesLivres = [0, 1, 2, 5, 6, 9, 10, 11, 12, 15, 16];
    for (const indice of indicesLivres) {
      expect(saida[indice]).toEqual(regioes[indice]);
    }
  });
});
