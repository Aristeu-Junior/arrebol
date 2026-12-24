import { bolsaNova, criarPousoAlto, covisDoPousoAlto, fichaNova, lerBolsa, MORADORES, OBJETIVOS, type Bolsa } from "@arrebol/shared";
import { describe, expect, it } from "vitest";
import { Andarilho } from "../src/mundo/Andarilho.ts";
import { Convivio } from "../src/mundo/Convivio.ts";
import { Luta } from "../src/mundo/Luta.ts";

function cena(bolsa: Partial<Bolsa> = {}) {
  const mapa = criarPousoAlto();
  const luta = new Luta(mapa, covisDoPousoAlto(mapa), null, () => 0.1);
  const convivio = new Convivio(luta, mapa, () => 0.1);
  const corpo = new Andarilho(mapa, { ...mapa.nascer }, "guardiao");
  const heroi = luta.entrar("eu", corpo, fichaNova("guardiao", "humano"));
  convivio.entrar("eu", { ...bolsaNova(), ...bolsa });
  let agora = 0;
  const passar = (ms: number) => {
    luta.avancar((agora += ms), ms / 1000);
    convivio.avancar();
  };
  passar(50);
  return { mapa, luta, convivio, corpo, heroi, passar, minha: () => lerBolsa(convivio.textoDe("eu")), perto: (quem: keyof typeof MORADORES) => (corpo.posicao = { ...MORADORES[quem].onde }) };
}

describe("Convivio", () => {
  it("de longe, ninguém atende", () => {
    const { convivio, minha } = cena();
    expect(convivio.tratar("eu", { com: "nilo", acao: "aceitar", objetivo: "luzes" })).toMatch(/perto/i);
    expect(minha()).toEqual(bolsaNova());
  });

  it("entregar paga ouro e experiência", () => {
    const { convivio, heroi, minha, perto } = cena();
    perto("marta");
    expect(convivio.tratar("eu", { com: "marta", acao: "entregar", objetivo: "boas-vindas" })).toBeNull();
    expect(minha().ouro).toBe(OBJETIVOS["boas-vindas"].premio.ouro);
    expect(heroi.ficha.experiencia).toBeGreaterThan(0);
  });

  it("derrotar um inimigo deixa ouro, conta para o objetivo e avisa só quem lutou", () => {
    const { luta, heroi, convivio, minha } = cena({ feitos: ["boas-vindas"], ativos: { javalis: 0 } });
    convivio.entrar("outra", bolsaNova());
    const javali = [...luta.bichos.values()].find((b) => b.tipo === "javali");
    if (!javali) throw new Error("sem javali");
    luta.colher();
    luta.aoVencer(heroi, javali);
    expect(minha().ouro).toBeGreaterThan(0);
    expect(minha().ativos.javalis).toBe(1);
    expect(minha().itens.presa).toBe(1);
    expect(luta.colher()).toContainEqual(expect.objectContaining({ t: "achou", em: "eu", item: "presa" }));
    expect(lerBolsa(convivio.textoDe("outra")).ouro).toBe(0);
  });

  it("chegar ao lugar pedido conta sozinho", () => {
    const { corpo, passar, minha } = cena({ feitos: ["boas-vindas", "javalis"], ativos: { uivos: 0 } });
    corpo.posicao = { ...OBJETIVOS.uivos.meta.onde };
    for (let i = 0; i < 10; i++) passar(50);
    expect(minha().ativos.uivos).toBe(1);
  });

  it("maçã cura na hora, e a segunda espera", () => {
    const { convivio, heroi, minha, passar } = cena({ itens: { maca: 3 } });
    heroi.vida = 10;
    expect(convivio.usar("eu", "maca")).toBeNull();
    expect(heroi.vida).toBeGreaterThan(40);
    expect(convivio.usar("eu", "maca")).toMatch(/segundos/);
    expect(minha().itens.maca).toBe(2);
    passar(31_000);
    heroi.vida = 10;
    expect(convivio.usar("eu", "maca")).toBeNull();
  });

  it("de vida cheia, não deixa gastar comida à toa", () => {
    const { convivio, minha } = cena({ itens: { maca: 1, pao: 1 } });
    expect(convivio.usar("eu", "maca")).not.toBeNull();
    expect(convivio.usar("eu", "pao")).not.toBeNull();
    expect(minha().itens).toEqual({ maca: 1, pao: 1 });
  });

  it("o fio leva à praça, menos no meio da luta", () => {
    const { convivio, corpo, heroi, mapa, passar } = cena({ itens: { fio: 2 } });
    corpo.posicao = { ...MORADORES.anselmo.onde };
    passar(50);
    heroi.feridoEm = 0;
    expect(convivio.usar("eu", "fio")).toMatch(/luta/);
    passar(20_000);
    expect(convivio.usar("eu", "fio")).toBeNull();
    expect(corpo.posicao).toEqual(mapa.nascer);
  });

  it("a arma afiada bate mais, e caído ninguém trata nem usa nada", () => {
    const { convivio, heroi, corpo, perto } = cena({ ouro: 60, itens: { pao: 1 } });
    perto("ingrid");
    expect(convivio.tratar("eu", { com: "ingrid", acao: "amolar" })).toBeNull();
    expect(heroi.bencaos.vezes("causa")).toBeCloseTo(1.08);
    corpo.corpo = { ...corpo.corpo, vivo: false };
    expect(convivio.usar("eu", "pao")).not.toBeNull();
    expect(convivio.tratar("eu", { com: "ingrid", acao: "amolar" })).not.toBeNull();
  });
});
