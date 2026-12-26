import { describe, expect, it } from "vitest";
import {
  afinar, aprender, aprendidos, arrumarBarra, ARVORES, caminhoPrincipal, type Caminhos, CENTRO, centelhasGastas, centelhasLivres, CLASSES, codificarCorpo, codificarFicha, combosDe, comNo, conhecidas, Construtor, corpoNovo,
  CUSTO_DO_FLOCO, darPasso, decodificarCorpo, EXPERIENCIA_POR_MAESTRIA, type Ficha, fichaNova, floco, ganharExperiencia, HABILIDADES, habilidade, habilidadeDe, impedimento, kitDaClasse, lerFicha, ligado, limparFicha,
  MAESTRIA_MAXIMA, montarBarra, NIVEL_MAXIMO, NOMES_DE_OBJETIVO, NOS_POR_PONTA, NOVAS, numerosDe, passivasDe, OBJETIVOS_POR_PONTA, podeAgir, provaDe, SEM_CAMINHO, SEM_PASSIVAS, TAMANHO_DA_BARRA, TOTAL_DE_NOS,
} from "../index.ts";

const noNivel = (nivel: number, classe: Ficha["classe"] = "cacador"): Ficha => ({ ...fichaNova(classe, "orc"), nivel });
const seguir = (ficha: Ficha, ...nos: number[]) => nos.reduce((f, n) => aprender(f, n, 99) ?? expect.fail(`não aprendeu ${n}`), ficha);
const todos: Caminhos = Array.from({ length: TOTAL_DE_NOS }, (_, i) => i).reduce(comNo, SEM_CAMINHO);
/** Os primeiros nós do tronco principal de um caminho. */
const tronco = (caminho: number, quantos: number) => Array.from({ length: quantos }, (_, i) => caminho * 2 * NOS_POR_PONTA + i);

describe("floco", () => {
  it.each(CLASSES)("%s: 55 nós, dez habilidades novas, seis combos, e cada nó encosta no vizinho dos dois lados", (classe) => {
    const nos = floco(classe);
    expect(nos).toHaveLength(TOTAL_DE_NOS);
    nos.forEach((no, i) => expect(no.id).toBe(i));
    const abertas = nos.flatMap(({ talento }) => talento.abre ?? []);
    expect(new Set(abertas).size).toBe(13);
    expect(abertas.filter((n) => n in NOVAS)).toHaveLength(10);
    expect(combosDe(classe, todos)).toHaveLength(6);
    for (const { id, vizinhos } of nos) for (const v of vizinhos) if ((nos[v]?.vizinhos.length ?? 0) > 0) expect(nos[v]?.vizinhos).toContain(id);
  });

  it("as sessenta habilidades novas são de uma classe só", () => {
    const abertas = CLASSES.flatMap((c) => floco(c).flatMap(({ talento }) => talento.abre ?? []));
    expect(new Set(abertas).size).toBe(78);
    expect(Object.keys(NOVAS).every((n) => (abertas as string[]).includes(n))).toBe(true);
  });

  it.each(CLASSES)("%s: todo nó faz alguma coisa, só mexe no que a classe tem, e os combos usam o que ela pode saber", (classe) => {
    const dela = [...kitDaClasse(classe), ...floco(classe).flatMap(({ talento }) => talento.abre ?? [])];
    for (const { id, talento } of floco(classe)) {
      for (const nome of Object.keys(talento.muda ?? {})) expect(dela, talento.nome).toContain(nome);
      if (talento.combo) for (const nome of [talento.combo.depois, talento.combo.usa]) expect(dela, talento.nome).toContain(nome);
      if (talento.combo) expect(habilidade(talento.combo.usa).dano, talento.nome).toBeGreaterThan(0);
      const retrato = (caminhos: Caminhos) => JSON.stringify([passivasDe(classe, caminhos), dela.map((nome) => habilidadeDe(classe, caminhos, nome)), conhecidas({ classe, nivel: 30, caminhos }), combosDe(classe, caminhos)]);
      expect(retrato(comNo(SEM_CAMINHO, id)), `${classe}: ${talento.nome}`).not.toBe(retrato(SEM_CAMINHO));
    }
  });

  it("aprende-se de dentro para fora, com nível e centelhas, e fica mais caro para fora", () => {
    expect(centelhasLivres(noNivel(1))).toBe(0);
    expect(aprender(noNivel(1), 0, 99)).toBeNull();
    expect(impedimento("cacador", SEM_CAMINHO, 1, 30, 99, 99)).toBe("longe");
    const ficha = seguir(noNivel(4), 0, 1, 18);
    expect(centelhasLivres(ficha)).toBe(6);
    expect(impedimento("cacador", ficha.caminhos, 2, 4, 6, 99)).toBe("nivel");
    expect(impedimento("cacador", ficha.caminhos, 0, 4, 6, 99)).toBe("sabe");
    expect(impedimento("cacador", comNo(ficha.caminhos, 2), 3, 30, 2, 99)).toBe("centelhas");
    for (const ruim of [-1, 55, "0", null, 0.5, undefined]) expect(aprender(noNivel(30), ruim, 99)).toBeNull();
    const custos = floco("mago").slice(0, 5).map((n) => n.custo);
    expect(custos).toEqual([...custos].sort((a, b) => a - b));
  });

  it("os galhos levam à ponta vizinha, e o centro acende com três pontas", () => {
    const ate = [0, 1, 2, 6].reduce(comNo, SEM_CAMINHO);
    expect(ligado("mago", ate, NOS_POR_PONTA + 5)).toBe(true);
    expect(ligado("mago", ate, NOS_POR_PONTA + 6)).toBe(false);
    expect(ligado("mago", [4, 13].reduce(comNo, SEM_CAMINHO), CENTRO)).toBe(false);
    expect(ligado("mago", [4, 13, 22].reduce(comNo, SEM_CAMINHO), CENTRO)).toBe(true);
  });

  it("o nível máximo não paga nem metade do floco", () => {
    expect(centelhasLivres(noNivel(NIVEL_MAXIMO)) / CUSTO_DO_FLOCO).toBeLessThan(0.5);
  });

  it("as pontas pedem a confiança dos moradores, e cada uma pede mais que a anterior", () => {
    const ate = tronco(0, 4).reduce(comNo, SEM_CAMINHO);
    expect(impedimento("mago", ate, 4, 18, 99, 7)).toBe("prova");
    expect(impedimento("mago", ate, 4, 18, 99, 8)).toBeNull();
    const segunda = [4, 9, 10, 11, 12].reduce(comNo, ate);
    expect(provaDe("mago", segunda, 13)).toBe(12);
    expect(aprender({ ...noNivel(30, "mago"), caminhos: segunda }, 13, 11)).toBeNull();
    // Só as pontas pedem, e o que elas pedem existe no jogo.
    expect(floco("mago").filter(({ id }) => provaDe("mago", SEM_CAMINHO, id) > 0)).toHaveLength(6);
    expect(NOMES_DE_OBJETIVO.length).toBeGreaterThanOrEqual(Math.max(...OBJETIVOS_POR_PONTA));
  });

  it("quem salvou o floco no preço antigo e não pode mais pagar recebe todas as centelhas de volta", () => {
    const antiga = { classe: "cacador", nivel: 30, maestria: 55, caminhos: todos };
    expect(limparFicha(antiga, "orc").caminhos).toEqual(SEM_CAMINHO);
    expect(centelhasLivres(limparFicha(antiga, "orc"))).toBe(29 * 3 + 55);
  });

  it("com o tempo dá para completar tudo, sem desaprender nada", () => {
    let ficha = noNivel(NIVEL_MAXIMO);
    ficha = ganharExperiencia(ficha, EXPERIENCIA_POR_MAESTRIA * (MAESTRIA_MAXIMA + 5));
    expect(centelhasLivres(ficha)).toBe(CUSTO_DO_FLOCO);
    for (let volta = 0; volta < 12; volta++) for (let no = 0; no < TOTAL_DE_NOS; no++) ficha = aprender(ficha, no, 99) ?? ficha;
    expect(ficha.caminhos).toEqual(todos);
    expect(centelhasGastas("cacador", ficha.caminhos)).toBe(CUSTO_DO_FLOCO);
    expect(aprendidos("cacador", ficha.caminhos)).toHaveLength(TOTAL_DE_NOS);
    expect(conhecidas(ficha)).toHaveLength(18);
    // Nada apaga nada: os efeitos do mesmo tipo convivem.
    expect(passivasDe("lamina", todos).acuado.length + passivasDe("guardiao", todos).acuado.length).toBeGreaterThan(2);
  });

  it("sem talento nada muda; com talento, muda só para quem o tem", () => {
    expect(passivasDe("mago", SEM_CAMINHO)).toEqual(SEM_PASSIVAS);
    for (const nome of Object.keys(HABILIDADES) as (keyof typeof HABILIDADES)[]) expect(habilidadeDe("mago", SEM_CAMINHO, nome)).toBe(habilidade(nome));
    expect(habilidadeDe("mago", tronco(2, 2).reduce(comNo, SEM_CAMINHO), "corrente-de-raios").alcance).toMatchObject({ alvos: 7 });
    expect(habilidadeDe("guardiao", tronco(0, 4).reduce(comNo, SEM_CAMINHO), "golpe-de-escudo").efeito).toEqual({ em: "mim", escudo: 24 });
    expect(habilidade("golpe-de-escudo").efeito).toBeUndefined();
  });

  it("os números da ficha contam os talentos", () => {
    const [antes, depois] = [noNivel(6, "guardiao"), seguir(noNivel(6, "guardiao"), 0)].map(numerosDe);
    expect(depois?.vida).toBe(Math.round((antes?.vida ?? 0) * 1.1));
    expect(depois?.poder).toBeGreaterThan(antes?.poder ?? 0);
  });

  it("sabe qual é o caminho principal", () => {
    expect(caminhoPrincipal("mago", SEM_CAMINHO)).toBeNull();
    expect(caminhoPrincipal("mago", [0, 18, 19].reduce(comNo, SEM_CAMINHO))).toBe(1);
    expect(caminhoPrincipal("mago", [0, 36].reduce(comNo, SEM_CAMINHO))).toBe(0);
  });

  it("cada caminho do tronco principal continua com os cinco talentos", () => {
    for (const classe of CLASSES) ARVORES[classe].forEach(({ talentos }, i) => expect(tronco(i, 5).map((n) => floco(classe)[n]?.talento)).toEqual([...talentos]));
  });
});

const cheia = (nomes: readonly (string | null)[]) => [...nomes, ...Array<null>(TAMANHO_DA_BARRA - nomes.length).fill(null)];

describe("barra", () => {
  it("só entra o que a pessoa conhece, sem repetir, e o golpe comum fica onde está", () => {
    const ficha = seguir(noNivel(6), 0, 1, 2);
    expect(conhecidas(ficha)).toContain("flecha-serpente");
    const nova = cheia(["flecha", "flecha-serpente", "chuva-de-espinhos", "armadilha", "flecha-de-gelo", "olho-de-aguia"]);
    expect(montarBarra(ficha, nova)?.barra).toEqual(nova);
    for (const ruim of [
      ["flecha", "meteoro", ...nova.slice(2)], ["flecha", "flecha-de-gelo", ...nova.slice(2)], ["flecha-serpente", "flecha", ...nova.slice(2)], nova.slice(1), "flecha", null,
      ["flecha", "rede", ...nova.slice(2)], [...nova.slice(0, 6), "salto-de-tres-flechas", ...nova.slice(7)],
    ]) expect(montarBarra(ficha, ruim)).toBeNull();
  });

  it("a segunda página abre com o nível, recebe o que sobra e pode ficar com buracos", () => {
    const ficha = seguir(noNivel(8), 0, 1, 2);
    expect(ficha.barra[6]).toBe("flecha-serpente");
    expect(ficha.barra[7]).toBeNull();
    const vazia = cheia(ficha.barra.slice(0, 6));
    expect(montarBarra(ficha, vazia)?.barra).toEqual(vazia);
  });

  it("os espaços fechados guardam a habilidade que vai estreá-los", () => {
    const ficha = noNivel(2);
    expect(montarBarra(ficha, cheia(["flecha", "salto-de-tres-flechas", "flecha-de-gelo", "armadilha", "olho-de-aguia", "chuva-de-espinhos"]))).toBeNull();
    const trocada = montarBarra(ficha, cheia(["flecha", "salto-de-tres-flechas", "flecha-de-gelo", "armadilha", "chuva-de-espinhos", "olho-de-aguia"]));
    expect(trocada).not.toBeNull();
    // Subir de nível não desfaz a escolha.
    expect(ganharExperiencia(trocada ?? ficha, 5000).barra.slice(0, 3)).toEqual(["flecha", "salto-de-tres-flechas", "flecha-de-gelo"]);
  });

  it("arruma qualquer coisa que venha do banco ou da rede", () => {
    const base = { classe: "cacador", nivel: 6 };
    // A árvore antiga tinha três números: volta tudo como centelha.
    expect(limparFicha({ ...base, caminhos: [3, 1, 0], barra: null }, "orc")).toMatchObject({ caminhos: [0, 0], barra: cheia(kitDaClasse("cacador")) });
    expect(limparFicha({ ...base, caminhos: [2 ** 28 - 1, 0], barra: ["x"] }, "orc").caminhos).toEqual([0, 0]);
    expect(limparFicha({ ...base, caminhos: [3, 0] }, "orc").caminhos).toEqual([3, 0]);
    expect(limparFicha({ ...base, caminhos: "muitos" }, "orc").caminhos).toEqual([0, 0]);
    const suja = arrumarBarra(noNivel(6), ["flecha", "flecha-de-gelo", "flecha-de-gelo", "meteoro", 7, null]);
    expect(suja).toHaveLength(TAMANHO_DA_BARRA);
    expect(new Set(suja.slice(0, 6)).size).toBe(6);
  });

  it("a ficha e o corpo viajam pela rede sem perder a árvore", () => {
    const ficha = seguir(noNivel(8), 0, 1, 2, 5, 36);
    expect(lerFicha(codificarFicha(ficha), "cacador", "orc", 8)).toEqual(ficha);
    const corpo = afinar(corpoNovo({ x: 1, y: 2 }, "cacador"), ficha, numerosDe(ficha));
    expect(decodificarCorpo(codificarCorpo(corpo))).toEqual(corpo);
  });

  it("trocar uma habilidade de botão não zera a espera dela", () => {
    const ficha = noNivel(6);
    const corpo = afinar(corpoNovo({ x: 0, y: 0 }, "cacador"), ficha, numerosDe(ficha));
    corpo.recargas[1] = 300;
    const trocada = montarBarra(ficha, cheia(["flecha", "salto-de-tres-flechas", "flecha-de-gelo", "armadilha", "chuva-de-espinhos", "olho-de-aguia"])) ?? expect.fail();
    expect(afinar(corpo, trocada, numerosDe(trocada)).recargas.slice(0, 4)).toEqual([0, 0, 300, 0]);
  });

  it("o botão usa a habilidade escolhida, com a recarga do talento; espaço vazio não faz nada", () => {
    const mapa = new Construtor(40, 40).terminar("teste", { x: 600, y: 600 });
    const ficha = seguir(noNivel(7, "guardiao"), 0, 1);
    const corpo = { ...afinar(corpoNovo({ x: 600, y: 600 }, "guardiao"), ficha, numerosDe(ficha)), presteza: 1 };
    expect(podeAgir(corpo, 3)).toBe(true);
    expect(podeAgir(corpo, 6)).toBe(false);
    const { corpo: depois, acertos } = darPasso(mapa, corpo, { seq: 1, x: 0, y: 0, acao: { qual: 3, mx: 10, my: 0, visto: 0 } });
    expect(acertos[0]).toMatchObject({ qual: 3, habilidade: "muralha" });
    expect(depois.recargas[3]).toBe(Math.round(habilidade("muralha").recarga * 0.7));
  });
});
