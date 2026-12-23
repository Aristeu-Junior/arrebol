import { describe, expect, it } from "vitest";
import { APARENCIA_PADRAO, type Aparencia, CORES_DE_CABELO, CORES_DE_TECIDO, limparAparencia, OPCOES, PARTES, RACAS } from "@arrebol/shared";
import { pecasDe, recolorir, tabelaDeCores } from "./camadas.ts";
import fichas from "./gerado/gente.json";
import paletas from "./gerado/paletas.json";

describe("peças do personagem", () => {
  it("toda opção que o jogador pode escolher tem arte pronta", () => {
    for (const raca of Object.keys(RACAS)) {
      for (const parte of PARTES) {
        for (const opcao of Object.keys(OPCOES[parte])) {
          const aparencia = limparAparencia({ ...APARENCIA_PADRAO, raca, [parte]: opcao });
          for (const peca of pecasDe(aparencia)) expect(fichas, `${raca}, ${parte}: ${opcao}`).toHaveProperty([peca]);
        }
      }
    }
  });

  it("toda cor que o jogador pode escolher existe na paleta", () => {
    for (const { peles } of Object.values(RACAS)) for (const pele of peles) expect(paletas.pele.cores).toHaveProperty(pele);
    for (const cor of CORES_DE_CABELO) expect(paletas.cabelo.cores).toHaveProperty(cor);
    for (const cor of CORES_DE_TECIDO) expect(paletas.tecido.cores).toHaveProperty(cor);
  });

  it("o elmo fechado esconde cabelo, barba e orelha", () => {
    const a: Aparencia = { ...APARENCIA_PADRAO, raca: "elfo", cabelo: "longo", barba: "longa", cabeca: "elmo-fechado" };
    expect(pecasDe(a).filter((p) => /^(cabelo|barba|orelhas)/.test(p))).toEqual([]);
  });
});

describe("recolorir", () => {
  it("troca só as cores da paleta, com folga de 1, e ignora o transparente", () => {
    const dados = new Uint8ClampedArray([255, 0, 0, 255, 254, 1, 0, 255, 9, 9, 9, 255, 255, 0, 0, 0]);
    recolorir(dados, tabelaDeCores(["#ff0000"], ["#00ff10"]));
    expect([...dados]).toEqual([0, 255, 16, 255, 0, 255, 16, 255, 9, 9, 9, 255, 255, 0, 0, 0]);
  });
});
