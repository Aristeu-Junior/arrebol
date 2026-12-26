import { describe, expect, it } from "vitest";
import {
  aoChegar, entradaDe, NIVEL_MAXIMO, REGIOES, alcance, pontoAlcancavel, CELULA,
  acharCaminho, covisDoPousoAlto, fichaDe, type FichaDoItem, aoDerrotar, aoPisar, BLOCO, bolsaNova, type Bolsa, cabe, codificarBolsa, criarPousoAlto, destinoDe, disponiveis, entregaveis, ITENS, lerBolsa, limparAparencia, lerPedido, limparBolsa,
  MORADORES, NOMES_DE_MORADOR, NOMES_DE_OBJETIVO, OBJETIVOS, objetivo, ALCANCE_DA_PROSA, progresso, TIPOS_DE_BICHO, tratar, usarItem, TAMANHO_DA_PILHA,
} from "../index.ts";

const com = (mudanca: Partial<Bolsa>): Bolsa => ({ ...bolsaNova(), ...mudanca });
const pedir = (bolsa: Bolsa, bruto: unknown, nivel = 10) => {
  const pedido = lerPedido(bruto);
  if (!pedido) throw new Error("pedido ruim");
  return tratar(bolsa, nivel, pedido);
};
const deu = (r: ReturnType<typeof tratar>) => {
  if ("recusa" in r) throw new Error(r.recusa);
  return r;
};

describe("moradores", () => {
  const mapa = criarPousoAlto();
  it("dá para chegar perto de cada um", () => {
    for (const nome of NOMES_DE_MORADOR) {
      const { x, y } = MORADORES[nome].onde;
      const fim = acharCaminho(mapa, mapa.nascer, { x, y: y + 12 })?.at(-1);
      expect(fim && Math.hypot(fim.x - x, fim.y - y), nome).toBeLessThan(ALCANCE_DA_PROSA);
    }
  });
  it("nenhum inimigo enxerga quem está conversando", () => {
    for (const nome of NOMES_DE_MORADOR) {
      const { x, y } = MORADORES[nome].onde;
      for (const covil of covisDoPousoAlto(mapa)) {
        const { velocidade, visao } = fichaDe(covil.tipo);
        if (velocidade > 0) expect(Math.hypot(covil.x - x, covil.y - y), `${nome} e ${covil.tipo}`).toBeGreaterThan(visao + 40);
      }
    }
  });
  it("têm aparência válida e algo a dizer", () => {
    for (const nome of NOMES_DE_MORADOR) {
      const { aparencia, falas } = MORADORES[nome];
      expect(limparAparencia(aparencia), nome).toEqual(aparencia);
      expect(falas.length).toBeGreaterThan(1);
    }
  });
});

describe("objetivos", () => {
  it("formam um caminho sem volta: todo objetivo chega a ficar disponível", () => {
    let bolsa = bolsaNova();
    for (let volta = 0; volta < 30 && bolsa.feitos.length < NOMES_DE_OBJETIVO.length; volta++) {
      for (const quem of NOMES_DE_MORADOR) for (const o of disponiveis(bolsa, NIVEL_MAXIMO, quem)) bolsa = deu(pedir(bolsa, { com: quem, acao: "aceitar", objetivo: o }, NIVEL_MAXIMO)).bolsa;
      for (const o of Object.keys(bolsa.ativos) as (typeof NOMES_DE_OBJETIVO)[number][]) {
        const { meta, para } = objetivo(o);
        if (meta.tipo === "derrotar") for (let i = 0; i < meta.quantos; i++) bolsa = aoDerrotar(bolsa, meta.bicho, 3, { nivel: 3, raca: "humano", classe: "mago" }, () => 0.99).bolsa;
        if (meta.tipo === "juntar") bolsa = { ...bolsa, itens: { ...bolsa.itens, [meta.item]: meta.quantos } };
        if (meta.tipo === "visitar") bolsa = aoPisar(bolsa, meta.onde) ?? bolsa;
        expect(entregaveis(bolsa, para), o).toContain(o);
        bolsa = deu(pedir(bolsa, { com: para, acao: "entregar", objetivo: o })).bolsa;
      }
    }
    expect([...bolsa.feitos].sort()).toEqual([...NOMES_DE_OBJETIVO].sort());
  });

  it("não dá para entregar sem fazer, nem duas vezes, nem à pessoa errada", () => {
    const pronta = com({ feitos: ["boas-vindas"], ativos: { javalis: 4 } });
    expect(pedir(com({ feitos: ["boas-vindas"], ativos: { javalis: 3 } }), { com: "marta", acao: "entregar", objetivo: "javalis" })).toHaveProperty("recusa");
    expect(pedir(pronta, { com: "tobias", acao: "entregar", objetivo: "javalis" })).toHaveProperty("recusa");
    const { bolsa, experiencia } = deu(pedir(pronta, { com: "marta", acao: "entregar", objetivo: "javalis" }));
    expect(bolsa.ouro).toBe(pronta.ouro + OBJETIVOS.javalis.premio.ouro);
    expect(experiencia).toBeGreaterThan(0);
    expect(pedir(bolsa, { com: "marta", acao: "entregar", objetivo: "javalis" })).toHaveProperty("recusa");
    expect(pedir(bolsa, { com: "marta", acao: "aceitar", objetivo: "javalis" })).toHaveProperty("recusa");
  });

  it("só oferece o que o nível e os anteriores permitem", () => {
    expect(disponiveis(bolsaNova(), 10, "marta")).toEqual([]);
    expect(disponiveis(com({ feitos: ["boas-vindas"] }), 1, "marta")).toEqual(["javalis"]);
    expect(pedir(com({ feitos: ["boas-vindas", "javalis", "fornada"] }), { com: "nilo", acao: "aceitar", objetivo: "luzes" }, 1)).toHaveProperty("recusa");
  });

  it("juntar gasta o que foi pedido ao entregar", () => {
    const antes = com({ feitos: ["boas-vindas", "javalis"], ativos: { presas: 0 }, itens: { presa: 7 } });
    expect(progresso(antes, "presas")).toEqual({ feito: 5, de: 5 });
    expect(deu(pedir(antes, { com: "amina", acao: "entregar", objetivo: "presas" })).bolsa.itens.presa).toBe(2);
  });

  it("sempre sabe apontar para onde ir", () => {
    for (const nome of NOMES_DE_OBJETIVO) {
      for (const bolsa of [com({ ativos: { [nome]: 0 } }), com({ ativos: { [nome]: 99 }, itens: { presa: 99, osso: 99 } })]) {
        const { onde, nome: lugar } = destinoDe(bolsa, nome);
        expect(onde.x).toBeGreaterThan(0);
        expect(onde.x).toBeLessThan(criarPousoAlto().largura * BLOCO);
        expect(lugar.length).toBeGreaterThan(2);
      }
    }
  });
});

describe("ouro e coisas", () => {
  it("o Goblin acha mais ouro e mais coisas", () => {
    const somar = (raca: "goblin" | "humano") => {
      let [semente, ouro, coisas] = [0, 0, 0];
      const acaso = () => (semente = (semente * 9301 + 49297) % 233280) / 233280;
      for (let i = 0; i < 2000; i++) {
        const r = aoDerrotar(bolsaNova(), "javali", 3, { nivel: 3, raca, classe: "mago" }, acaso);
        ouro += r.ouro;
        if (r.item) coisas++;
      }
      return { ouro, coisas };
    };
    const [g, h] = [somar("goblin"), somar("humano")];
    expect(g.ouro / h.ouro).toBeGreaterThan(1.15);
    expect(g.coisas / h.coisas).toBeGreaterThan(1.15);
  });

  it("boneco de treino não dá nada", () => {
    expect(aoDerrotar(bolsaNova(), "boneco", 1, { nivel: 1, raca: "goblin", classe: "mago" }, () => 0).ouro).toBe(0);
  });

  it("não vende a quem não pode pagar, nem o que a barraca não tem", () => {
    const livre = com({ ouro: 20 });
    expect(pedir(livre, { com: "tobias", acao: "comprar", item: "pao", quantos: 99 })).toHaveProperty("recusa");
    expect(pedir(livre, { com: "livia", acao: "comprar", item: "pao", quantos: 1 })).toHaveProperty("recusa");
    const { bolsa } = deu(pedir(livre, { com: "tobias", acao: "comprar", item: "pao", quantos: 2 }));
    expect(bolsa.ouro).toBe(20 - 2 * (ITENS.pao.compra ?? 0));
    expect(bolsa.itens.pao).toBe(2);
  });

  it("comprar e vender em volta nunca dá lucro", () => {
    for (const { compra, venda } of Object.values(ITENS) as FichaDoItem[]) if (compra && venda) expect(venda).toBeLessThan(compra);
  });

  it("vende só o que tem, só a quem compra", () => {
    const cheia = com({ itens: { presa: 3 } });
    expect(pedir(cheia, { com: "amina", acao: "vender", item: "presa", quantos: 4 })).toHaveProperty("recusa");
    expect(pedir(cheia, { com: "marta", acao: "vender", item: "presa", quantos: 1 })).toHaveProperty("recusa");
    expect(deu(pedir(cheia, { com: "amina", acao: "vender", item: "presa", quantos: 3 })).bolsa).toMatchObject({ ouro: 3 * (ITENS.presa.venda ?? 0) });
  });

  it("amolar custa ouro e dá a bênção", () => {
    expect(pedir(bolsaNova(), { com: "ingrid", acao: "amolar" })).toHaveProperty("recusa");
    expect(deu(pedir(com({ ouro: 100 }), { com: "ingrid", acao: "amolar" }))).toMatchObject({ bencao: "afiada" });
  });

  it("usar gasta um, e só o que serve para usar", () => {
    expect(usarItem(com({ itens: { pao: 1 } }), "pao")).toMatchObject({ bolsa: { itens: {} } });
    expect(usarItem(bolsaNova(), "pao")).toHaveProperty("recusa");
    expect(usarItem(com({ itens: { presa: 1 } }), "presa")).toHaveProperty("recusa");
  });
});

describe("o que vem de fora", () => {
  it("pedido torto não passa", () => {
    const ruins = [null, 3, "x", {}, { com: "ninguem", acao: "amolar" }, { com: "tobias", acao: "roubar" }, { com: "tobias", acao: "comprar", item: "constructor", quantos: 1 },
      ...[0, -1, 1.5, Number.NaN, 1e9, "2"].map((quantos) => ({ com: "tobias", acao: "comprar", item: "pao", quantos })), { com: "marta", acao: "aceitar", objetivo: "toString" }];
    for (const ruim of ruins) expect(lerPedido(ruim), JSON.stringify(ruim)).toBeNull();
  });

  it("bolsa vai e volta igual, e lixo vira bolsa nova", () => {
    const cheia = com({ ouro: 57, itens: { pao: 3, osso: 1 }, feitos: ["boas-vindas"], ativos: { javalis: 2 } });
    expect(lerBolsa(codificarBolsa(cheia))).toEqual(cheia);
    for (const lixo of [null, 7, "", "{", []]) expect(lerBolsa(lixo)).toEqual(bolsaNova());
    expect(limparBolsa({ ouro: -5, itens: { pao: 1e9, bazuca: 2, osso: 0.5 }, feitos: ["javalis", "javalis", "x"], ativos: { javalis: 1, nada: 3 } })).toEqual({
      ouro: 0, itens: { pao: TAMANHO_DA_PILHA }, feitos: ["javalis"], pecas: [], vestido: {}, marcos: [], ativos: {},
    });
  });

  it("todo bicho que se derrota tem ouro definido", () => {
    for (const tipo of TIPOS_DE_BICHO) expect(aoDerrotar(bolsaNova(), tipo, 5, { nivel: 5, raca: "humano", classe: "mago" }, () => 0.5).ouro).toBeGreaterThanOrEqual(0);
  });
});

it("ninguém começa com um objetivo que não existe", () => {
  expect(Object.keys(bolsaNova().ativos)).toEqual(["boas-vindas"]);
  expect(cabe(criarPousoAlto(), destinoDe(bolsaNova(), "boas-vindas").onde.x, destinoDe(bolsaNova(), "boas-vindas").onde.y + 20)).toBe(true);
});

describe("viagem", () => {
  it("pisar numa região a torna conhecida uma vez só, e isso se guarda", () => {
    for (const { id } of REGIOES) {
      const entrada = entradaDe(id);
      if (!entrada) throw new Error(id);
      const mapa = criarPousoAlto();
      const p = pontoAlcancavel(mapa, entrada.x, entrada.y);
      expect(alcance(mapa)[Math.floor(p.y / CELULA) * mapa.largura * 2 + Math.floor(p.x / CELULA)], id).toBe(1);
      const vista = aoChegar(bolsaNova(), { x: entrada.x, y: entrada.y + 64 });
      expect(vista?.marcos, id).toEqual([id]);
      expect(lerBolsa(codificarBolsa(vista ?? bolsaNova())).marcos).toEqual([id]);
      expect(aoChegar(vista ?? bolsaNova(), { x: entrada.x, y: entrada.y + 64 })).toBeNull();
    }
    expect(aoChegar(bolsaNova(), criarPousoAlto().nascer)).toBeNull();
    expect(limparBolsa({ ...bolsaNova(), marcos: ["lua", 3, "costa", "costa"] }).marcos).toEqual(["costa"]);
  });
});
