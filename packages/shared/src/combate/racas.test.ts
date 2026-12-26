import { describe, expect, it } from "vitest";
import {
  type Acao, afinar, CLASSES, Construtor, corpoNovo, danoDaRaca, darPasso, decodificarCorpo, codificarCorpo, espacosAbertos, type Ficha, fichaNova, FOLEGO_MAXIMO, habilidade,
  habilidadeDoCorpo, limparAparencia, montarBarra, NIVEL_DA_RACA, numerosDe, podeAgir, type Raca, RACA, RACAS, RACIAL, resisteDaRaca,
} from "../index.ts";

const racas = Object.keys(RACAS) as Raca[];
const noNivel = (nivel: number, raca: Raca): Ficha => ({ ...fichaNova("guardiao", raca), nivel });
const corpoDe = (ficha: Ficha) => ({ ...afinar(corpoNovo({ x: 600, y: 600 }, ficha.classe), ficha, numerosDe(ficha)), presteza: 1 });
const mapa = new Construtor(40, 40).terminar("teste", { x: 600, y: 600 });
const acao = (qual: number): Acao => ({ qual, mx: 40, my: 0, visto: 0 });

describe("raças", () => {
  it("são seis, cada uma com dom, fraqueza e uma habilidade só dela", () => {
    expect(racas).toEqual(["humano", "elfo", "anao", "orc", "draconico", "goblin"]);
    expect(new Set(racas.map((r) => RACA[r].ativa)).size).toBe(6);
    for (const r of racas) for (const texto of [RACA[r].dom.nome, RACA[r].dom.descricao, RACA[r].fraqueza]) expect(texto.length, r).toBeGreaterThan(4);
  });

  it("cada dom e cada fraqueza mexe nos números", () => {
    const n = Object.fromEntries(racas.map((r) => [r, numerosDe(noNivel(5, r))])) as Record<Raca, ReturnType<typeof numerosDe>>;
    expect(n.elfo.critico).toBeGreaterThan(n.orc.critico);
    expect(n.elfo.passo).toBeGreaterThan(1);
    expect(n.elfo.vida).toBeLessThan(n.orc.vida);
    expect(n.anao.vida).toBeGreaterThan(n.orc.vida);
    expect(n.anao.passo).toBeLessThan(1);
    expect(RACA.orc.curado).toBeLessThan(1);
    expect(danoDaRaca("draconico", "fogo")).toBeGreaterThan(1);
    expect(resisteDaRaca("draconico", "fogo")).toBeLessThan(1);
    expect(resisteDaRaca("draconico", "gelo")).toBeGreaterThan(1);
    expect(n.goblin.vida).toBeLessThan(n.orc.vida);
    expect(n.goblin.dano).toBeLessThan(n.orc.dano);
  });

  it("a habilidade da raça tem botão próprio, abre no nível certo e não ocupa a barra", () => {
    for (const raca of racas) {
      expect(podeAgir(corpoDe(noNivel(NIVEL_DA_RACA - 1, raca)), RACIAL)).toBe(false);
      const corpo = corpoDe(noNivel(NIVEL_DA_RACA, raca));
      expect(podeAgir(corpo, RACIAL)).toBe(true);
      expect(habilidadeDoCorpo(corpo, RACIAL)).toEqual(habilidade(RACA[raca].ativa));
      const passo = darPasso(mapa, corpo, { seq: 1, x: 0, y: 0, acao: acao(RACIAL) });
      expect(passo.acertos[0]).toMatchObject({ qual: RACIAL, habilidade: RACA[raca].ativa });
      expect(podeAgir(passo.corpo, RACIAL)).toBe(false);
      expect(passo.corpo.recargas[RACIAL]).toBeGreaterThan(300);
      expect(decodificarCorpo(codificarCorpo(passo.corpo))).toEqual(passo.corpo);
    }
  });

  it("não abre antes da hora um espaço comum, nem entra na barra", () => {
    const ficha = noNivel(3, "goblin");
    expect(podeAgir(corpoDe(ficha), espacosAbertos(3))).toBe(false);
    expect(montarBarra(ficha, [ficha.barra[0], "bomba", ...ficha.barra.slice(2)])).toBeNull();
  });

  it("Segundo fôlego enche o fôlego na hora", () => {
    const corpo = { ...corpoDe(noNivel(3, "humano")), folego: 5, esperaDoFolego: 30 };
    expect(darPasso(mapa, corpo, { seq: 1, x: 0, y: 0, acao: acao(RACIAL) }).corpo.folego).toBe(FOLEGO_MAXIMO);
  });

  it("trocar de raça não zera a espera", () => {
    const ficha = noNivel(3, "humano");
    const corpo = { ...corpoDe(ficha), recargas: [...Array<number>(RACIAL).fill(0), 500] };
    const outra = { ...ficha, raca: "orc" as const };
    expect(afinar(corpo, outra, numerosDe(outra)).recargas[RACIAL]).toBe(500);
  });

  it("goblin é uma aparência válida em toda classe", () => {
    expect(limparAparencia({ raca: "goblin", pele: "light" })).toMatchObject({ raca: "goblin", pele: RACAS.goblin.peles[0] });
    for (const classe of CLASSES) expect(numerosDe(fichaNova(classe, "goblin")).vida).toBeGreaterThan(60);
  });
});
