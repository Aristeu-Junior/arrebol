import { describe, expect, it } from "vitest";
import {
  arredondar, codificarEntradas, Construtor, corpoNovo, ESQUIVA, lerEntradas, Limite, limparFala, limparNome, TOTAL_DE_ACOES, Previsao, RelogioDoServidor, Trilha,
} from "../index.ts";

describe("entradas", () => {
  it("vão e voltam iguais, com as ações no passo certo", () => {
    const lote = { tempo: 5021, entradas: [{ seq: 7, x: 127, y: 0 }, { seq: 8, x: -90, y: 90, acao: { qual: 4, mx: -31, my: 200, visto: 4900 } }] };
    expect(lerEntradas(JSON.parse(JSON.stringify(codificarEntradas(lote))))).toEqual(lote);
  });

  it("o golpe no vazio viaja, e só com o valor certo", () => {
    const lote = { tempo: 10, entradas: [{ seq: 1, x: 0, y: 0, acao: { qual: 0, mx: 5, my: 5, visto: 9, noVazio: true as const } }] };
    expect(lerEntradas(JSON.parse(JSON.stringify(codificarEntradas(lote))))).toEqual(lote);
    expect(lerEntradas([1, 10, [1, 1], [0, 0, 1, 1, 1, 2]])).toBeNull();
    expect(lerEntradas([1, 10, [1, 1], [0, 0, 1, 1, 1, 1, 1]])).toBeNull();
  });

  const ok = [1, 10, [1, 1]];
  it.each([
    [null], ["1,2,3"], [[]], [[1, 10]], [[1, 10, []]], [[1, 10, [1]]], [[0, 10, [1, 1]]], [[1, -1, [1, 1]]], [[1, 10, [128, 0]]], [[1, 10, [0.5, 0]]],
    [[1, 10, [Number.NaN, 0]]], [[1, 10, ["1", 0]]], [[1, 10, new Array(200).fill(1)]], [{ length: 3 }], [[...ok, 5]], [[...ok, [0, TOTAL_DE_ACOES, 1, 1, 1]]],
    [[...ok, [1, 0, 1, 1, 1]]], [[...ok, [0, 0, 9999, 1, 1]]], [[...ok, [0, 0, 1, 1]]], [[...ok, [0, 0, 1, 1, null]]], [[...ok, ...new Array(50).fill([0, 0, 1, 1, 1])]],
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
  const em = (x: number, y: number) => corpoNovo({ x, y }, "guardiao");
  const para = (x: number, y: number) => () => ({ x, y });

  it("obedece ao servidor quando ele discorda, sem pular na tela", () => {
    const p = new Previsao(mapa, em(300, 300));
    p.avancar(0.1, para(1, 0));
    const antes = p.naTela();
    p.confirmar(6, { ...p.corpo, x: 290, y: 300 });
    expect(p.correcoes).toBe(1);
    expect(p.ajustes).toBe(0);
    expect(p.posicao).toMatchObject({ x: 290, y: 300 });
    expect(Math.abs(p.naTela().x - antes.x)).toBeLessThan(3);
    p.avancar(1, para(0, 0));
    expect(p.naTela().x).toBeCloseTo(290, 0);
  });

  it("ficar lento muda o lugar, mas não conta como discordância", () => {
    const p = new Previsao(mapa, em(300, 300));
    p.avancar(0.3, para(1, 0));
    p.confirmar(2, { ...em(304, 300), direcao: "direita", fator: 0.6 });
    expect([p.ajustes, p.correcoes]).toEqual([1, 0]);
  });

  it("para de prever quando o servidor some por muito tempo", () => {
    const p = new Previsao(mapa, em(50, 300));
    for (let i = 0; i < 100; i++) p.avancar(0.1, para(1, 0));
    expect(p.posicao.x).toBeLessThan(50 + 128 * 2.1);
  });

  it("a ação sai no passo seguinte e, se ainda não puder, espera um instante por ela", () => {
    const p = new Previsao(mapa, em(300, 300));
    const pedir = () => p.pedirAcao({ qual: 0, mx: 50, my: 0, visto: 0 });
    pedir();
    expect(p.avancar(0.02, para(0, 0))[0]?.acao).toMatchObject({ qual: 0, mx: 50 });
    p.avancar(0.3, para(0, 0));
    // Pedido um pouco cedo: guarda e solta assim que o primeiro golpe termina.
    pedir();
    const depois = [...p.avancar(0.1, para(0, 0)), ...p.avancar(0.1, para(0, 0))].filter((e) => e.acao);
    expect(depois).toHaveLength(1);
    // Pedido cedo demais: esquece, para não sair sozinho muito depois.
    p.avancar(0.02, para(0, 0));
    pedir();
    for (let i = 0; i < 10; i++) expect(p.avancar(0.1, para(0, 0)).filter((e) => e.acao)).toHaveLength(0);
  });

  /** O ataque automático pede o golpe comum a cada passo. */
  const batendoSempre = (p: Previsao, segundos: number) => {
    const acoes: number[] = [];
    for (let t = 0; t < segundos; t += 1 / 60) {
      p.pedirAcao({ qual: 0, mx: 50, my: 0, visto: 0 });
      acoes.push(...p.avancar(1 / 60 + 1e-6, para(0, 0)).flatMap((e) => (e.acao ? [e.acao.qual] : [])));
      p.confirmar(1e9, p.corpo);
    }
    return acoes;
  };

  it("com o ataque automático ligado, a habilidade apertada sai assim que o golpe termina", () => {
    for (const espera of [0.02, 0.1, 0.2, 0.35]) {
      const p = new Previsao(mapa, em(300, 300));
      batendoSempre(p, espera);
      p.pedirAcao({ qual: 2, mx: 50, my: 0, visto: 0 });
      expect(batendoSempre(p, 0.6)[0], `apertada ${espera} s depois do golpe`).toBe(2);
    }
  });

  it("apertar uma habilidade em recarga, ou esquivar sem fôlego, não interrompe o ataque", () => {
    const p = new Previsao(mapa, em(300, 300));
    p.pedirAcao({ qual: 2, mx: 50, my: 0, visto: 0 });
    batendoSempre(p, 1);
    p.pedirAcao({ qual: 2, mx: 50, my: 0, visto: 0 });
    expect(batendoSempre(p, 0.5)).toContain(0);
    const semFolego = new Previsao(mapa, { ...em(300, 300), folego: 5 });
    semFolego.pedirAcao({ qual: ESQUIVA, mx: 50, my: 0, visto: 0 });
    expect(batendoSempre(semFolego, 0.05)).toEqual([0]);
  });

  it("parado e sossegado, não manda nada", () => {
    const p = new Previsao(mapa, em(300, 300));
    expect(p.avancar(0.2, para(0, 0))).toHaveLength(0);
    p.pedirAcao({ qual: ESQUIVA, mx: 50, my: 0, visto: 0 });
    p.avancar(0.02, para(0, 0));
    expect(p.avancar(0.2, para(0, 0)).length).toBeGreaterThan(8);
    for (let i = 0; i < 40; i++) p.confirmar(1e9, p.corpo), p.avancar(0.2, para(0, 0));
    expect(p.avancar(0.2, para(0, 0))).toHaveLength(0);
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
