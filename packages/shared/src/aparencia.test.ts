import { describe, expect, it } from "vitest";
import { APARENCIA_PADRAO, codificarAparencia, decodificarAparencia, limparAparencia, sortearAparencia, RACAS, TRAJES } from "./index.ts";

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
