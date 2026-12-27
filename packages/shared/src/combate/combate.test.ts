import { describe, expect, it } from "vitest";
import {
  APARAR, aparando, ESPERA_DO_APARAR, FOLEGO_DO_APARAR, JANELA_DO_APARAR, premiarGuarda,
  type Acao, BICHOS, codificarCorpo, Construtor, type Corpo, corpoNovo, darPasso, decodificarCorpo, dentro, ESQUIVA, type Entrada, HABILIDADES,
  CLASSES, inquieto, invulneravel, kitDaClasse, medirDano, PULO, PASSO, VELOCIDADE,
} from "../index.ts";

const mapa = new Construtor(40, 40).terminar("teste", { x: 0, y: 0 });
const inicio = { x: 600, y: 600 };
const parado = (acao?: Acao): Entrada => ({ seq: 1, x: 0, y: 0, ...(acao ? { acao } : {}) });
const acao = (qual: number, mx = 100, my = 0): Acao => ({ qual, mx, my, visto: 0 });

function rodar(corpo: Corpo, entradas: Entrada[]) {
  const acertos = [];
  for (const entrada of entradas) {
    const passo = darPasso(mapa, corpo, entrada);
    corpo = passo.corpo;
    acertos.push(...passo.acertos);
  }
  return { corpo, acertos };
}
const espera = (n: number) => Array.from({ length: n }, () => parado());

describe("dano", () => {
  const base = { dano: 100, elemento: "fogo", fraquezas: ["fogo"], resistencias: ["gelo"], sorte: 0.5, critico: 1 } as const;
  it("fraqueza aumenta, resistência diminui, e o acaso varia pouco", () => {
    expect(medirDano(base)).toEqual({ quanto: 150, relacao: 1 });
    expect(medirDano({ ...base, elemento: "gelo" })).toEqual({ quanto: 40, relacao: -1 });
    expect(medirDano({ ...base, elemento: "raio" })).toEqual({ quanto: 100, relacao: 0 });
    expect(medirDano({ ...base, elemento: "raio", sorte: 0 }).quanto).toBe(90);
    expect(medirDano({ ...base, elemento: "raio", sorte: 1 }).quanto).toBe(110);
    expect(medirDano({ ...base, elemento: "raio", critico: 1.6 }).quanto).toBe(160);
    expect(medirDano({ ...base, dano: 0.1 }).quanto).toBe(1);
  });
});

describe("formas", () => {
  const origem = { x: 0, y: 0 };
  it("cone acerta na frente e no alcance, contando o corpo do alvo", () => {
    const cone = { tipo: "cone", alcance: 50, abertura: 90 } as const;
    expect(dentro(cone, origem, { x: 1, y: 0 }, { x: 45, y: 0 }, 0)).toBe(true);
    expect(dentro(cone, origem, { x: 1, y: 0 }, { x: 58, y: 0 }, 10)).toBe(true);
    expect(dentro(cone, origem, { x: 1, y: 0 }, { x: 70, y: 0 }, 10)).toBe(false);
    expect(dentro(cone, origem, { x: 1, y: 0 }, { x: -20, y: 0 }, 5)).toBe(false);
    expect(dentro(cone, origem, { x: 1, y: 0 }, { x: 0, y: 30 }, 0)).toBe(false);
    // Encostado em cima de quem bate, acerta sempre: não existe "atrás" a três pixels.
    expect(dentro(cone, origem, { x: 1, y: 0 }, { x: -3, y: 0 }, 8)).toBe(true);
  });
  it("círculo e linha", () => {
    expect(dentro({ tipo: "circulo", raio: 40 }, origem, { x: 0, y: 1 }, { x: 0, y: -44 }, 6)).toBe(true);
    const linha = { tipo: "linha", comprimento: 100, largura: 20 } as const;
    expect(dentro(linha, origem, { x: 0, y: 1 }, { x: 8, y: 90 }, 0)).toBe(true);
    expect(dentro(linha, origem, { x: 0, y: 1 }, { x: 14, y: 90 }, 0)).toBe(false);
    expect(dentro(linha, origem, { x: 0, y: 1 }, { x: 0, y: -20 }, 5)).toBe(false);
  });
});

describe("corpo", () => {
  it("anda igual ao de antes quando não luta", () => {
    const { corpo } = rodar(corpoNovo(inicio, "guardiao"), Array.from({ length: 60 }, () => ({ seq: 1, x: 127, y: 0 })));
    expect(corpo.x - inicio.x).toBeCloseTo(VELOCIDADE * PASSO * 60, 6);
  });

  it("todo golpe de toda classe acerta uma vez, no passo prometido, e depois recarrega", () => {
    for (const arma of CLASSES) {
      kitDaClasse(arma).forEach((id, qual) => {
        const h = HABILIDADES[id];
        const { corpo, acertos } = rodar(corpoNovo(inicio, arma), [parado(acao(qual)), ...espera(h.duracao)]);
        expect(acertos.map((a) => a.fase), `${arma} ${id}`).toEqual(["comeco", "acerto"]);
        expect(corpo.golpe).toBeNull();
        // Insistir não faz sair antes da hora; depois da recarga, sai.
        const insistindo = rodar(corpoNovo(inicio, arma), Array.from({ length: h.recarga }, () => parado(acao(qual)))).acertos;
        expect(insistindo.filter((a) => a.fase === "comeco"), `${arma} ${id}`).toHaveLength(1);
        const pronto = rodar(corpo, espera(h.recarga)).corpo;
        expect(darPasso(mapa, pronto, parado(acao(qual))).acertos).toHaveLength(1);
      });
    }
  });

  it("bater deixa mais lento, e o golpe olha para a mira", () => {
    const solto = rodar(corpoNovo(inicio, "sacerdote"), Array.from({ length: 20 }, () => ({ seq: 1, x: 0, y: 127 }))).corpo;
    const batendo = rodar(corpoNovo(inicio, "sacerdote"), [
      { seq: 1, x: 0, y: 127, acao: acao(0, -80, 0) }, ...Array.from({ length: 19 }, () => ({ seq: 1, x: 0, y: 127 })),
    ]).corpo;
    expect(batendo.y - inicio.y).toBeLessThan((solto.y - inicio.y) * 0.7);
    expect(batendo.direcao).toBe("esquerda");
  });

  it("a esquiva gasta fôlego, protege, cancela o golpe e não passa por parede", () => {
    const antes = rodar(corpoNovo(inicio, "sacerdote"), [parado(acao(0)), ...espera(3)]).corpo;
    const meio = rodar(antes, [{ seq: 1, x: 0, y: -127, acao: acao(ESQUIVA) }, ...espera(4)]).corpo;
    expect(meio.golpe).toBeNull();
    expect(invulneravel(meio)).toBe(true);
    expect(meio.folego).toBeLessThan(70);
    const fim = rodar(meio, espera(20)).corpo;
    expect(invulneravel(fim)).toBe(false);
    expect(inicio.y - fim.y).toBeGreaterThan(50);
    const muro = new Construtor(40, 40);
    muro.por("casa-de-pedra", 600, 590);
    const fechado = muro.terminar("muro", { x: 0, y: 0 });
    let corpo = corpoNovo({ x: 600, y: 610 }, "bardo");
    corpo = darPasso(fechado, corpo, { seq: 1, x: 0, y: -127, acao: acao(ESQUIVA) }).corpo;
    for (let i = 0; i < 20; i++) corpo = darPasso(fechado, corpo, parado()).corpo;
    expect(corpo.y).toBeGreaterThan(580);
  });

  it("o fôlego acaba depois de duas esquivas seguidas e volta com o tempo", () => {
    let corpo = corpoNovo(inicio, "bardo");
    let esquivas = 0;
    for (let i = 0; i < 70; i++) {
      const passo = darPasso(mapa, corpo, parado(acao(ESQUIVA)));
      esquivas += passo.acertos.length;
      corpo = passo.corpo;
    }
    expect(esquivas).toBe(2);
    expect(rodar(corpo, espera(60 * 6)).corpo.folego).toBe(100);
  });

  it("aparar larga o golpe, dura pouco, não deixa fazer mais nada e demora a voltar", () => {
    const antes = rodar(corpoNovo(inicio, "sacerdote"), [parado(acao(0)), ...espera(3)]).corpo;
    const erguido = darPasso(mapa, antes, parado(acao(APARAR))).corpo;
    expect(erguido.golpe).toBeNull();
    expect(aparando(erguido)).toBe(true);
    expect(erguido.folego).toBeCloseTo(100 - FOLEGO_DO_APARAR, 5);
    expect(decodificarCorpo(codificarCorpo(erguido))).toEqual(erguido);
    for (const outra of [0, 1, ESQUIVA, PULO, APARAR]) expect(darPasso(mapa, erguido, parado(acao(outra))).acertos).toHaveLength(0);
    expect(aparando(rodar(erguido, espera(JANELA_DO_APARAR)).corpo)).toBe(false);
    const vezes = rodar(corpoNovo(inicio, "sacerdote"), Array.from({ length: ESPERA_DO_APARAR * 2 }, () => parado(acao(APARAR)))).acertos;
    expect(vezes).toHaveLength(2);
    const premiado = premiarGuarda(rodar(erguido, espera(JANELA_DO_APARAR)).corpo);
    expect(premiado.folego).toBe(100);
    expect(darPasso(mapa, premiado, parado(acao(APARAR))).acertos).toHaveLength(1);
  });

  it("a investida leva para a frente e lembra de onde saiu; o salto do arco leva para trás", () => {
    const investida = rodar(corpoNovo(inicio, "guardiao"), [parado(acao(1, 60, 0)), ...espera(40)]);
    expect(investida.corpo.x - inicio.x).toBeGreaterThan(90);
    expect(investida.acertos.at(-1)).toMatchObject({ de: inicio });
    const salto = rodar(corpoNovo(inicio, "cacador"), [parado(acao(2, 60, 0)), ...espera(40)]);
    expect(salto.corpo.x - inicio.x).toBeLessThan(-60);
  });

  it("atordoado ou caído não faz nada; lento anda menos", () => {
    const andando = Array.from({ length: 10 }, () => ({ seq: 1, x: 127, y: 0, acao: acao(0) }));
    expect(rodar({ ...corpoNovo(inicio, "guardiao"), preso: 10 }, andando)).toMatchObject({ corpo: { ...inicio, preso: 0 }, acertos: [] });
    expect(rodar({ ...corpoNovo(inicio, "guardiao"), vivo: false }, andando)).toMatchObject({ corpo: inicio, acertos: [] });
    const lento = rodar({ ...corpoNovo(inicio, "bardo"), fator: 0.5 }, Array.from({ length: 10 }, () => ({ seq: 1, x: 127, y: 0 }))).corpo;
    expect(lento.x - inicio.x).toBeCloseTo((VELOCIDADE * PASSO * 10) / 2, 6);
  });

  it("vai e volta pela rede sem perder nem um centésimo, no meio de qualquer coisa", () => {
    let corpo = corpoNovo({ x: 600.123456789, y: 600.1 }, "cacador");
    for (let i = 0; i < 200; i++) {
      corpo = darPasso(mapa, corpo, { seq: i, x: (i * 37) % 127, y: -((i * 53) % 127), ...(i % 9 === 0 ? { acao: acao(i % 8, 31, -77) } : {}) }).corpo;
      expect(decodificarCorpo(codificarCorpo(corpo))).toEqual(corpo);
    }
  });

  it("o golpe comum só dá o passo à frente quando há em quem bater", () => {
    const [comAlvo, noVazio] = [{}, { noVazio: true as const }].map((extra) => rodar(corpoNovo(inicio, "guardiao"), [parado({ ...acao(0, 60, 0), ...extra }), ...espera(40)]));
    expect(comAlvo?.corpo.x).toBeGreaterThan(inicio.x + 5);
    expect(noVazio?.corpo.x).toBe(inicio.x);
    expect(noVazio?.acertos).toHaveLength(2);
    // Só o golpe comum: as habilidades de avançar continuam avançando.
    expect(rodar(corpoNovo(inicio, "guardiao"), [parado({ ...acao(1, 60, 0), noVazio: true }), ...espera(40)]).corpo.x).toBeGreaterThan(inicio.x + 50);
  });

  it("ritmo alto bate mais vezes, e presteza faz a habilidade voltar antes", () => {
    const vezes = (corpo: Corpo, qual: number) =>
      rodar(corpo, Array.from({ length: 1200 }, () => parado(acao(qual)))).acertos.filter((a) => a.fase === "acerto").length;
    const comum = corpoNovo(inicio, "guardiao");
    expect(vezes({ ...comum, ritmo: 1.3 }, 0) / vezes(comum, 0)).toBeGreaterThan(1.2);
    expect(vezes({ ...comum, presteza: 0.6 }, 1)).toBeGreaterThan(vezes(comum, 1));
  });

  it("espaço que o nível ainda não abriu não sai", () => {
    const novato = corpoNovo(inicio, "mago", 3);
    expect(darPasso(mapa, novato, parado(acao(2))).acertos).toHaveLength(1);
    expect(darPasso(mapa, novato, parado(acao(3))).acertos).toHaveLength(0);
  });

  it("pula andando, sem pular de novo no ar nem perder velocidade", () => {
    const andando = Array.from({ length: 20 }, (_, i) => ({ seq: 1, x: 127, y: 0, ...(i < 19 ? { acao: acao(PULO) } : {}) }));
    const { corpo, acertos } = rodar(corpoNovo(inicio, "bardo"), andando);
    expect(acertos).toHaveLength(1);
    expect(corpo.pulo).toBeGreaterThan(0);
    expect(corpo.x - inicio.x).toBeCloseTo(VELOCIDADE * PASSO * 20, 6);
  });

  it("sossega depois de um tempo parado, para o navegador poder se calar", () => {
    const depois = rodar(corpoNovo(inicio, "mago"), [parado(acao(3)), ...espera(5)]).corpo;
    expect(inquieto(depois)).toBe(true);
    expect(inquieto(rodar(depois, espera(60 * 15)).corpo)).toBe(false);
    expect(inquieto(corpoNovo(inicio, "bardo"))).toBe(false);
  });
});

describe("inimigos", () => {
  it("todo golpe avisa por tempo suficiente para reagir e sair", () => {
    for (const [nome, ficha] of Object.entries(BICHOS)) {
      for (const ataque of ficha.ataques) {
        expect(ataque.preparo, `${nome}: ${ataque.nome}`).toBeGreaterThanOrEqual(0.4);
        const { forma } = ataque;
        if (forma.tipo === "circulo") expect(ataque.preparo * VELOCIDADE, `${nome}: ${ataque.nome}`).toBeGreaterThan(forma.raio);
      }
    }
  });
});
