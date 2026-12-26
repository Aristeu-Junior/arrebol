import { describe, expect, it } from "vitest";
import { APARENCIA_PADRAO, type Aparencia, ARMAS_DA_CLASSE, CLASSES, FICHAS, habilidade, CORES_DE_CABELO, CORES_DE_TECIDO, limparAparencia, moldeDe, MOLDES, OPCOES, PARTES, RACAS } from "@arrebol/shared";
import { ehAdorno } from "./adornos.ts";
import { armaNaMao, enfeitesDe, movimentoDaArma, pecasDe, recolorir, tabelaDeCores } from "./camadas.ts";
import { ehEstampa } from "./estampas.ts";
import fichas from "./gerado/gente.json";
import paletas from "./gerado/paletas.json";
import { CORES, forjar, PALAVRAS } from "./forja.ts";
import { Gravura, posta } from "./gravura.ts";
import { pintarNaMao } from "./naMao.ts";

describe("peças do personagem", () => {
  it("toda opção que o jogador pode escolher tem arte pronta", () => {
    for (const raca of Object.keys(RACAS)) {
      for (const parte of PARTES) {
        for (const opcao of Object.keys(OPCOES[parte])) {
          const aparencia = limparAparencia({ ...APARENCIA_PADRAO, raca, [parte]: opcao });
          for (const peca of pecasDe(aparencia)) expect(fichas, `${raca}, ${parte}: ${opcao}`).toHaveProperty([peca.nome]);
        }
      }
    }
  });

  it("toda arma sabe fazer o movimento das habilidades da classe", () => {
    const folhas = fichas as unknown as Record<string, { m: { golpes: object }[] }>;
    for (const classe of CLASSES) {
      for (const arma of ARMAS_DA_CLASSE[classe]) {
        for (const nome of FICHAS[classe].kit) {
          const golpe = movimentoDaArma({ ...APARENCIA_PADRAO, arma }, habilidade(nome).animacao);
          expect(folhas[`arma-${arma}`]?.m.some((camada) => golpe in camada.golpes), `${arma} em ${nome}`).toBe(true);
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
    expect(pecasDe(a).filter(({ nome }) => /^(cabelo|barba|orelhas)/.test(nome))).toEqual([]);
  });
});

describe("peças achadas", () => {
  it("toda roupa do jogo tem folha e cor no acervo, em qualquer raça", () => {
    for (const molde of MOLDES.filter((m) => !m.tipo && m.lugar !== "amuleto" && m.lugar !== "anel")) {
      const [, metal = "", tecido = ""] = molde.desenho.split(" ");
      expect(paletas.metal.cores, molde.nome).toHaveProperty(metal);
      expect(paletas.tecido.cores, molde.nome).toHaveProperty(tecido);
      for (const raca of ["humano", "draconico", "elfo"] as const) {
        for (const peca of pecasDe({ ...APARENCIA_PADRAO, raca, veste: `${molde.id}:2` })) expect(fichas, molde.nome).toHaveProperty([peca.nome]);
      }
    }
  });

  it("toda roupa pede só adornos, estampas e peças que existem", () => {
    for (const { nome, tipo, lugar, desenho } of MOLDES) {
      if (tipo || lugar === "amuleto" || lugar === "anel") continue;
      for (const pedido of enfeitesDe(desenho)) {
        const [palavra = "", cor] = pedido.split(":");
        const conhecida = palavra === "couro" ? cor !== undefined && cor in paletas.tecido.cores : ehAdorno(palavra) || ehEstampa(palavra);
        expect(conhecida, `${nome}: ${pedido}`).toBe(true);
        if (palavra !== "couro" && cor && cor !== "pano") expect(CORES, `${nome}: ${pedido}`).toHaveProperty(cor);
      }
    }
  });

  it("nenhuma roupa tem a mesma forma de outra do mesmo lugar", () => {
    // Trocar só a cor não conta: é a queixa que deu origem aos adornos.
    const vistas = new Map<string, string>();
    for (const { nome, tipo, lugar, desenho } of MOLDES) {
      if (tipo || lugar === "amuleto" || lugar === "anel") continue;
      const forma = [lugar, desenho.split(" ")[0], ...enfeitesDe(desenho).map((e) => e.split(":")[0]).filter((e) => e !== "couro").sort()].join(" ");
      expect(vistas.get(forma), `${nome} tem a forma de ${vistas.get(forma)}`).toBeUndefined();
      vistas.set(forma, nome);
    }
  });

  it("toda arma do arsenal usa só palavras que a forja conhece, e sai diferente das outras", () => {
    const vistas = new Map<string, string>();
    for (const { nome, tipo, desenho } of MOLDES) {
      if (!tipo) continue;
      for (const palavra of desenho.split(" ")) if (!/^\d+$/.test(palavra)) expect(PALAVRAS.has(palavra), `${nome}: ${palavra}`).toBe(true);
      const g = new Gravura(40);
      forjar(g, tipo, desenho, (f) => posta(f, 20, 21, 40));
      const chave = g.pixels.join();
      expect(vistas.get(chave), nome).toBeUndefined();
      vistas.set(chave, nome);
    }
  }, 30_000);

  it("a peça achada fica por cima da escolhida, e a arma achada tira a comum da mão", () => {
    const a: Aparencia = { ...APARENCIA_PADRAO, arma: "espada", cabeca: "capuz", veste: "elmo-corintio:1,excalibur:4" };
    const nomes = pecasDe(a).map((p) => p.nome);
    expect(nomes).toContain("cabeca-barbuta");
    expect(nomes).not.toContain("cabeca-capuz");
    expect(nomes.some((n) => n.startsWith("arma-"))).toBe(false);
    expect(armaNaMao(a)?.molde.nome).toBe("Excalibur");
    expect(movimentoDaArma({ ...a, veste: "yumi:0" }, "corte")).toBe("disparo");
  });

  it("a arma aparece na mão em todas as direções, andando e batendo", async () => {
    for (const id of ["excalibur", "gungnir", "yumi", "lira-de-orfeu"]) {
      const molde = moldeDe(id) ?? expect.fail();
      for (const batendo of [false, true]) {
        const f = (await pintarNaMao(molde, batendo)) ?? expect.fail();
        for (let linha = 0; linha < 4; linha++) {
          let pintados = 0;
          for (let i = linha * 128 * f.largura * 4 + 3; i < (linha + 1) * 128 * f.largura * 4; i += 4) if ((f.frente[i] ?? 0) + (f.tras[i] ?? 0) > 0) pintados++;
          expect(pintados, `${id} ${batendo} ${linha}`).toBeGreaterThan(400);
        }
      }
    }
  }, 30_000);
});

describe("recolorir", () => {
  it("troca só as cores da paleta, com folga de 1, e ignora o transparente", () => {
    const dados = new Uint8ClampedArray([255, 0, 0, 255, 254, 1, 0, 255, 9, 9, 9, 255, 255, 0, 0, 0]);
    recolorir(dados, tabelaDeCores(["#ff0000"], ["#00ff10"]));
    expect([...dados]).toEqual([0, 255, 16, 255, 0, 255, 16, 255, 9, 9, 9, 255, 255, 0, 0, 0]);
  });
});
