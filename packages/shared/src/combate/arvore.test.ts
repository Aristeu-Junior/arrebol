import { describe, expect, it } from "vitest";
import {
  aprender, arrumarBarra, ARVORES, CLASSES, codificarCorpo, codificarFicha, conhecidas, corpoNovo, afinar, decodificarCorpo, esquecer, type Ficha, fichaNova, ganharExperiencia, habilidade, habilidadeDe,
  HABILIDADES, kitDaClasse, lerFicha, limparFicha, montarBarra, numerosDe, passivasDe, podeAgir, SEM_CAMINHO, SEM_PASSIVAS, TALENTOS_POR_CAMINHO, talentosLivres, caminhoPrincipal, darPasso, Construtor,
} from "../index.ts";

const noNivel = (nivel: number, classe: Ficha["classe"] = "cacador"): Ficha => ({ ...fichaNova(classe, "orc"), nivel });
const seguir = (ficha: Ficha, ...caminhos: number[]) => caminhos.reduce((f, c) => aprender(f, c) ?? expect.fail(`não aprendeu ${c}`), ficha);

describe("árvore", () => {
  it("cada classe tem três caminhos de cinco talentos, e cada caminho abre uma habilidade só dele", () => {
    const abertas = CLASSES.flatMap((c) => ARVORES[c].map(({ talentos }) => {
      expect(talentos).toHaveLength(TALENTOS_POR_CAMINHO);
      const abre = talentos.flatMap((t) => t.abre ?? []);
      expect(abre).toHaveLength(1);
      expect(kitDaClasse(c)).not.toContain(abre[0]);
      return abre[0];
    }));
    expect(new Set(abertas).size).toBe(18);
  });

  it("todo talento faz alguma coisa, e só mexe em habilidade que a classe tem", () => {
    for (const classe of CLASSES) {
      const dela = [...kitDaClasse(classe), ...ARVORES[classe].flatMap(({ talentos }) => talentos.flatMap((t) => t.abre ?? []))];
      ARVORES[classe].forEach(({ talentos }, i) => {
        talentos.forEach((talento, n) => {
          for (const nome of Object.keys(talento.muda ?? {})) expect(dela, talento.nome).toContain(nome);
          const ate = (quantos: number) => [0, 1, 2].map((c) => (c === i ? quantos : 0)) as unknown as typeof SEM_CAMINHO;
          const retrato = (quantos: number) => JSON.stringify([passivasDe(classe, ate(quantos)), dela.map((nome) => habilidadeDe(classe, ate(quantos), nome)), conhecidas({ classe, nivel: 10, caminhos: ate(quantos) })]);
          expect(retrato(n + 1), `${classe}: ${talento.nome}`).not.toBe(retrato(n));
        });
      });
    }
  });

  it("dá um talento por nível, em ordem dentro do caminho, e nunca além do que existe", () => {
    expect(talentosLivres(noNivel(1))).toBe(0);
    expect(aprender(noNivel(1), 0)).toBeNull();
    const ficha = seguir(noNivel(4), 0, 2, 0);
    expect(ficha.caminhos).toEqual([2, 0, 1]);
    expect(talentosLivres(ficha)).toBe(0);
    expect(aprender(ficha, 1)).toBeNull();
    expect(aprender(seguir(noNivel(10), 1, 1, 1, 1, 1), 1)).toBeNull();
    for (const ruim of [-1, 3, "0", null, 0.5, undefined]) expect(aprender(noNivel(10), ruim)).toBeNull();
  });

  it("sem talento nada muda; com talento, muda só para quem o tem", () => {
    expect(passivasDe("mago", SEM_CAMINHO)).toEqual(SEM_PASSIVAS);
    for (const nome of Object.keys(HABILIDADES) as (keyof typeof HABILIDADES)[]) expect(habilidadeDe("mago", SEM_CAMINHO, nome)).toBe(habilidade(nome));
    expect(habilidadeDe("mago", [0, 0, 2], "corrente-de-raios").alcance).toMatchObject({ alvos: 7 });
    expect(habilidadeDe("cacador", [0, 2, 0], "salto-de-tres-flechas").alcance).toMatchObject({ quantos: 5 });
    expect(habilidadeDe("guardiao", [4, 0, 0], "golpe-de-escudo").efeito).toEqual({ em: "mim", escudo: 24 });
    expect(habilidade("golpe-de-escudo").efeito).toBeUndefined();
  });

  it("os números da ficha contam os talentos", () => {
    const [antes, depois] = [noNivel(6, "guardiao"), seguir(noNivel(6, "guardiao"), 0)].map(numerosDe);
    expect(depois?.vida).toBe(Math.round((antes?.vida ?? 0) * 1.1));
    expect(depois?.poder).toBeGreaterThan(antes?.poder ?? 0);
  });
});

describe("barra", () => {
  it("só entra o que a pessoa conhece, sem repetir, e o golpe comum fica onde está", () => {
    const ficha = seguir(noNivel(6), 0, 0, 0);
    expect(conhecidas(ficha)).toContain("flecha-serpente");
    const nova = ["flecha", "flecha-serpente", "chuva-de-espinhos", "armadilha", "flecha-de-gelo", "olho-de-aguia"];
    expect(montarBarra(ficha, nova)?.barra).toEqual(nova);
    for (const ruim of [
      ["flecha", "meteoro", ...nova.slice(2)], ["flecha", "flecha-de-gelo", ...nova.slice(2)], ["flecha-serpente", "flecha", ...nova.slice(2)], nova.slice(1), "flecha", null,
      ["flecha", "rede", ...nova.slice(2)],
    ]) expect(montarBarra(ficha, ruim)).toBeNull();
  });

  it("os espaços fechados guardam a habilidade que vai estreá-los", () => {
    const ficha = noNivel(2);
    expect(montarBarra(ficha, ["flecha", "salto-de-tres-flechas", "flecha-de-gelo", "armadilha", "olho-de-aguia", "chuva-de-espinhos"])).toBeNull();
    const trocada = montarBarra(ficha, ["flecha", "salto-de-tres-flechas", "flecha-de-gelo", "armadilha", "chuva-de-espinhos", "olho-de-aguia"]);
    expect(trocada).not.toBeNull();
    // Subir de nível não desfaz a escolha.
    expect(ganharExperiencia(trocada ?? ficha, 5000).barra.slice(0, 3)).toEqual(["flecha", "salto-de-tres-flechas", "flecha-de-gelo"]);
  });

  it("esquecer os talentos tira da barra só o que veio deles", () => {
    const ficha = montarBarra(seguir(noNivel(6), 0, 0, 0), ["flecha", "flecha-serpente", "chuva-de-espinhos", "armadilha", "flecha-de-gelo", "olho-de-aguia"]);
    const depois = esquecer(ficha ?? expect.fail());
    expect(depois.caminhos).toEqual([0, 0, 0]);
    expect(depois.barra).toEqual(["flecha", "salto-de-tres-flechas", "chuva-de-espinhos", "armadilha", "flecha-de-gelo", "olho-de-aguia"]);
  });

  it("arruma qualquer coisa que venha do banco ou da rede", () => {
    const base = { classe: "cacador", nivel: 6 };
    expect(limparFicha({ ...base, caminhos: [3, 9, -1], barra: ["x"] }, "orc").caminhos).toEqual([0, 0, 0]);
    expect(limparFicha({ ...base, caminhos: [3, 1, 0], barra: null }, "orc")).toMatchObject({ caminhos: [3, 1, 0], barra: kitDaClasse("cacador") });
    expect(limparFicha({ ...base, caminhos: "muitos" }, "orc").caminhos).toEqual([0, 0, 0]);
    expect(arrumarBarra(noNivel(6), ["flecha", "flecha-de-gelo", "flecha-de-gelo", "meteoro", 7, null])).toHaveLength(6);
    expect(new Set(arrumarBarra(noNivel(6), ["flecha", "flecha-de-gelo", "flecha-de-gelo", "meteoro", 7, null])).size).toBe(6);
  });

  it("a ficha e o corpo viajam pela rede sem perder a árvore", () => {
    const ficha = seguir(noNivel(8), 2, 2, 2, 0);
    expect(lerFicha(codificarFicha(ficha), "cacador", "orc", 8)).toEqual(ficha);
    const corpo = afinar(corpoNovo({ x: 1, y: 2 }, "cacador"), ficha, numerosDe(ficha));
    expect(decodificarCorpo(codificarCorpo(corpo))).toEqual(corpo);
  });

  it("trocar uma habilidade de botão não zera a espera dela", () => {
    const ficha = seguir(noNivel(6), 0, 0, 0);
    const corpo = { ...afinar(corpoNovo({ x: 0, y: 0 }, "cacador"), ficha, numerosDe(ficha)), recargas: [0, 300, 0, 0, 0, 0] };
    const trocada = montarBarra(ficha, ["flecha", "salto-de-tres-flechas", "flecha-de-gelo", "armadilha", "chuva-de-espinhos", "olho-de-aguia"]) ?? expect.fail();
    expect(afinar(corpo, trocada, numerosDe(trocada)).recargas).toEqual([0, 0, 300, 0, 0, 0]);
  });

  it("o botão usa a habilidade escolhida, com a recarga do talento", () => {
    const mapa = new Construtor(40, 40).terminar("teste", { x: 600, y: 600 });
    const ficha = seguir(noNivel(6, "guardiao"), 0, 0);
    const corpo = { ...afinar(corpoNovo({ x: 600, y: 600 }, "guardiao"), ficha, numerosDe(ficha)), presteza: 1 };
    expect(podeAgir(corpo, 3)).toBe(true);
    const { corpo: depois, acertos } = darPasso(mapa, corpo, { seq: 1, x: 0, y: 0, acao: { qual: 3, mx: 10, my: 0, visto: 0 } });
    expect(acertos[0]).toMatchObject({ qual: 3, habilidade: "muralha" });
    expect(depois.recargas[3]).toBe(Math.round(habilidade("muralha").recarga * 0.7));
  });

  it("sabe qual é o caminho principal", () => {
    expect([caminhoPrincipal([0, 0, 0]), caminhoPrincipal([1, 3, 2]), caminhoPrincipal([2, 0, 2])]).toEqual([null, 1, 0]);
  });
});
