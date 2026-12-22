import { describe, expect, it } from "vitest";
import {
  arredondar, codificarEntradas, Construtor, lerEntradas, Limite, limparFala, limparNome, Previsao, RelogioDoServidor, Trilha,
} from "../index.ts";

describe("entradas", () => {
  it("vão e voltam iguais", () => {
    const lote = [{ seq: 7, x: 127, y: 0 }, { seq: 8, x: -90, y: 90 }];
    expect(lerEntradas(codificarEntradas(lote))).toEqual(lote);
  });

  it.each([
    [null], ["1,2,3"], [[]], [[1]], [[1, 2]], [[1, 2, 3, 4]], [[0, 1, 1]], [[1, 128, 0]], [[1, 0.5, 0]], [[1, Number.NaN, 0]],
    [[1, "1", 0]], [[-5, 1, 1]], [[1, ...new Array(200).fill(1)]], [{ length: 3 }],
  ])("recusa %j", (lixo) => {
    expect(lerEntradas(lixo)).toBeNull();
  });

  it("a diagonal não fica mais forte que a reta", () => {
    const { x, y } = arredondar({ x: 1, y: 1 });
    expect(Math.hypot(x, y)).toBeLessThanOrEqual(128);
    expect(arredondar({ x: 0, y: 0 })).toEqual({ x: 0, y: 0 });
  });
});

describe("textos", () => {
  it("limpa a fala sem estragar acentos nem emoji", () => {
    expect(limparFala("  Olá,\n\n  você!  🐉 ")).toBe("Olá, você! 🐉");
    expect(limparFala("a\u202Eb\u200Bc\u0000d")).toBe("a b c d");
    expect(limparFala(" \u200B ")).toBeNull();
    expect(limparFala({ toString: () => "oi" })).toBeNull();
    expect([...(limparFala("é".repeat(500)) ?? "")]).toHaveLength(120);
  });

  it("aceita nomes de verdade e recusa o resto", () => {
    expect(limparNome("  Zé   d'Água ")).toBe("Zé d'Água");
    expect(limparNome("<b>Ana</b>")).toBe("bAnab");
    expect(limparNome("João-José da Silva Xavier")).toBe("João-José da Sil");
    for (const ruim of ["", "a", "123", "!!", "\u200B\u200B", null, 5]) expect(limparNome(ruim)).toBeNull();
  });
});

describe("Limite", () => {
  it("permite a rajada, segura o excesso e libera com o tempo", () => {
    const limite = new Limite(3, 1);
    expect([0, 0, 0, 0].map((t) => limite.gastar(t))).toEqual([true, true, true, false]);
    expect(limite.gastar(500)).toBe(false);
    expect(limite.gastar(1600)).toBe(true);
  });
});

describe("Previsao", () => {
  const mapa = new Construtor(20, 20).terminar("teste", { x: 0, y: 0 });

  it("obedece ao servidor quando ele discorda, sem pular na tela", () => {
    const p = new Previsao(mapa, { x: 300, y: 300 });
    p.avancar(0.1, () => ({ x: 1, y: 0 }));
    const antes = p.naTela();
    p.confirmar(6, { x: 290, y: 300 });
    expect(p.correcoes).toBe(1);
    expect(p.posicao).toEqual({ x: 290, y: 300 });
    expect(Math.abs(p.naTela().x - antes.x)).toBeLessThan(3);
    p.avancar(1, () => ({ x: 0, y: 0 }));
    expect(p.naTela().x).toBeCloseTo(290, 0);
  });

  it("para de prever quando o servidor some por muito tempo", () => {
    const p = new Previsao(mapa, { x: 50, y: 300 });
    for (let i = 0; i < 100; i++) p.avancar(0.1, () => ({ x: 1, y: 0 }));
    expect(p.posicao.x).toBeLessThan(50 + 128 * 2.1);
  });
});

describe("mostrar os outros", () => {
  it.each([60, 180])("o movimento fica liso mesmo com a chegada tremendo até %s ms", (tremor) => {
    const relogio = new RelogioDoServidor();
    const trilha = new Trilha();
    const chegadas: { em: number; tempo: number }[] = [];
    for (let tempo = 0; tempo < 10_000; tempo += 50) chegadas.push({ em: 5000 + tempo + 75 + ((tempo * 13) % tremor), tempo });
    const xs: number[] = [];
    let ultimoEm = 0;
    for (let agora = 5000; agora < 14_800; agora += 16) {
      while (chegadas[0] && Math.max(chegadas[0].em, ultimoEm) <= agora) {
        const { tempo, em } = chegadas.shift() ?? { tempo: 0, em: 0 };
        ultimoEm = em;
        relogio.receber(tempo, agora);
        trilha.adicionar(tempo, { x: tempo * 0.128, y: 0 }, "direita");
      }
      const pose = trilha.em(relogio.instante(agora));
      if (pose && agora > 9000) xs.push(pose.x);
    }
    const saltos = xs.slice(1).map((x, i) => x - (xs[i] ?? x));
    expect(Math.min(...saltos)).toBeGreaterThan(1.7);
    expect(Math.max(...saltos)).toBeLessThan(2.4);
  });

  it("sem notícia nova, espera no último lugar; teleporte não vira corrida", () => {
    const trilha = new Trilha();
    expect(trilha.em(0)).toBeNull();
    trilha.adicionar(0, { x: 0, y: 0 }, "baixo");
    trilha.adicionar(50, { x: 6, y: 0 }, "direita");
    trilha.adicionar(100, { x: 900, y: 0 }, "direita");
    expect(trilha.em(25)).toMatchObject({ x: 3, andando: true });
    expect(trilha.em(75)).toMatchObject({ x: 6, andando: false });
    expect(trilha.em(9999)).toMatchObject({ x: 900, andando: false });
  });
});
