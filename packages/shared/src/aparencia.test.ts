import { describe, expect, it } from "vitest";
import { APARENCIA_PADRAO, codificarAparencia, decodificarAparencia, ARMAS_DA_CLASSE, CLASSES, limparAparencia, OPCOES, sortearAparencia, RACAS, TRAJES, vestirClasse } from "./index.ts";

describe("limparAparencia", () => {
  it("devolve o padrão para lixo", () => {
    for (const lixo of [null, undefined, 3, "x", [], {}]) expect(limparAparencia(lixo)).toEqual(APARENCIA_PADRAO);
  });

  it("mantém o que é válido e corrige só o resto", () => {
    const limpa = limparAparencia({ raca: "elfo", pele: "blue", arma: "bazuca", cabeca: "capuz", constructor: "x" });
    expect(limpa).toMatchObject({ raca: "elfo", pele: "blue", arma: "espada", cabeca: "capuz" });
    expect(limpa).not.toHaveProperty("extra");
  });

  it("não aceita nomes herdados de objeto como opção", () => {
    expect(limparAparencia({ raca: "constructor", arma: "toString" })).toEqual(APARENCIA_PADRAO);
  });

  it("troca a pele que não existe na raça e tira cabelo e barba de dracônico", () => {
    const draco = limparAparencia({ raca: "draconico", pele: "light", cabelo: "longo", barba: "longa" });
    expect(draco.pele).toBe(RACAS.draconico.peles[0]);
    expect(draco).toMatchObject({ cabelo: "nada", barba: "nada" });
  });

  it("todo traje de classe é válido", () => {
    for (const { traje } of Object.values(TRAJES)) {
      expect(limparAparencia({ ...APARENCIA_PADRAO, ...traje })).toEqual({ ...APARENCIA_PADRAO, ...traje });
    }
  });
});

describe("aparência na rede", () => {
  it("vai e volta igual em todo traje", () => {
    for (const { traje } of Object.values(TRAJES)) {
      const aparencia = { ...APARENCIA_PADRAO, ...traje };
      expect(decodificarAparencia(codificarAparencia(aparencia))).toEqual(aparencia);
    }
  });

  it("transforma lixo no padrão", () => {
    for (const lixo of [null, 7, "", "a.b.c", "x".repeat(5000)]) expect(decodificarAparencia(lixo)).toEqual(APARENCIA_PADRAO);
  });
});

it("o sorteio usa todas as raças e nunca sai algo inválido", () => {
  const sorteadas = Array.from({ length: 200 }, () => sortearAparencia());
  expect(new Set(sorteadas.map((a) => a.raca)).size).toBe(Object.keys(RACAS).length);
  for (const a of sorteadas) expect(limparAparencia(a)).toEqual(a);
});

describe("armas de cada classe", () => {
  it("cada classe tem três, e nenhuma arma é de duas classes", () => {
    const todas = CLASSES.flatMap((classe) => ARMAS_DA_CLASSE[classe]);
    for (const classe of CLASSES) expect(ARMAS_DA_CLASSE[classe], classe).toHaveLength(3);
    expect(new Set(todas).size).toBe(todas.length);
    for (const arma of todas) expect(OPCOES.arma).toHaveProperty([arma]);
  });

  it("o traje inicial usa a primeira arma da classe", () => {
    for (const classe of CLASSES) expect(TRAJES[classe].traje.arma).toBe(ARMAS_DA_CLASSE[classe][0]);
  });

  it("vestir a classe respeita a arma escolhida, se for dela", () => {
    expect(vestirClasse({ ...APARENCIA_PADRAO, arma: "machado" }, "guardiao")).toMatchObject({ arma: "machado", escudo: "escudo" });
    expect(vestirClasse({ ...APARENCIA_PADRAO, arma: "machado" }, "mago")).toMatchObject({ arma: "cajado", escudo: "nada" });
    expect(vestirClasse({ ...APARENCIA_PADRAO, arma: "nada" }, "bardo").arma).toBe("alaude");
  });

  it("o sorteio de uma classe só dá arma dela", () => {
    const armas = new Set(Array.from({ length: 200 }, () => sortearAparencia(Math.random, "lamina").arma));
    expect([...armas].sort()).toEqual([...ARMAS_DA_CLASSE.lamina].sort());
  });
});
