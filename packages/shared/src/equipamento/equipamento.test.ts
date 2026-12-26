import { describe, expect, it } from "vitest";
import { CLASSES } from "../aparencia.ts";
import { sorteio } from "../sorteio.ts";
import { TIPOS_DE_ARMA } from "./armas.ts";
import { ARMAS_QUE_USA, codificarPeca, DONS, fazerPeca, lerMostra, limparMostra, limparPeca, linhasDe, MOLDES, moldeDe, mostrar, poderDaPeca, podeUsar, RARIDADES, sortearDespojo, sortearRaridade } from "./equipamento.ts";
import { FEITIOS } from "./vestes.ts";

describe("arsenal", () => {
  const de = (...tipos: string[]) => MOLDES.filter((m) => m.tipo && tipos.includes(m.tipo));

  it("tem o tamanho pedido: 80 armas, 40 espadas, 20 arcos e 10 cajados, no mínimo", () => {
    const espadas = Object.entries(TIPOS_DE_ARMA).flatMap(([tipo, t]) => ("espada" in t ? [tipo] : []));
    expect(MOLDES.filter((m) => m.lugar === "arma").length).toBeGreaterThanOrEqual(80);
    expect(de(...espadas).length).toBeGreaterThanOrEqual(40);
    expect(de("arco").length).toBeGreaterThanOrEqual(20);
    expect(de("cajado").length).toBeGreaterThanOrEqual(10);
  });

  it("não repete nome nem desenho, e toda linha está inteira", () => {
    expect(new Set(MOLDES.map((m) => m.id)).size).toBe(MOLDES.length);
    const armas = MOLDES.filter((m) => m.tipo);
    expect(new Set(armas.map((m) => `${m.tipo} ${m.desenho}`)).size).toBe(armas.length);
    for (const m of MOLDES) {
      expect(m.nivel, m.nome).toBeGreaterThanOrEqual(1);
      expect(m.nivel, m.nome).toBeLessThanOrEqual(30);
      expect(m.desenho, m.nome).not.toBe("");
      expect(m.dom === null || m.dom in DONS, m.nome).toBe(true);
      expect(m.tipo !== null || (m.feitio !== null && m.feitio in FEITIOS), m.nome).toBe(true);
      expect(m.unica ? m.conto !== "" && m.dom !== null : true, m.nome).toBe(true);
    }
  });

  it("toda classe tem com o que lutar do começo ao fim", () => {
    for (const classe of CLASSES) {
      const dela = MOLDES.filter((m) => m.lugar === "arma" && podeUsar(classe, m));
      expect(dela.some((m) => m.nivel === 1), classe).toBe(true);
      for (let n = 1; n <= 30; n += 5) expect(dela.some((m) => m.nivel >= n - 5 && m.nivel <= n + 1), `${classe} no nível ${n}`).toBe(true);
      expect(dela.filter((m) => m.unica).length, classe).toBeGreaterThanOrEqual(2);
    }
    expect(Object.keys(TIPOS_DE_ARMA).every((t) => Object.values(ARMAS_QUE_USA).some((lista) => (lista as readonly string[]).includes(t)))).toBe(true);
  });
});

describe("peças", () => {
  const espada = moldeDe("ulfberht") ?? expect.fail();
  const peca = fazerPeca(espada, 14, 3, sorteio(5));

  it("a mesma peça dá sempre o mesmo, e a rara dá mais que a comum", () => {
    expect(linhasDe(peca)).toEqual(linhasDe(limparPeca(codificarPeca(peca)) ?? expect.fail()));
    const comum = moldeDe("espada-de-recruta") ?? expect.fail();
    const [c, l] = [0, 4].map((r) => fazerPeca(comum, 3, r as 0 | 4, sorteio(1)));
    if (!c || !l) return expect.fail();
    expect(linhasDe(c)).toHaveLength(1);
    expect(linhasDe(l)).toHaveLength(1 + RARIDADES[4].linhas);
    expect(poderDaPeca(l)).toBeGreaterThan(poderDaPeca(c));
  });

  it("o que vem de fora é cortado no que existe", () => {
    expect(limparPeca(["ulfberht", 99, 99, -3])).toEqual({ molde: "ulfberht", raridade: 5, nivel: 21, semente: 0 });
    // Peça com dom não existe comum, e única não existe menos que lendária.
    expect(limparPeca(["ulfberht", 0, 13, 1])?.raridade).toBe(2);
    expect(limparPeca(["excalibur", 0, 1, 1])).toMatchObject({ raridade: 4, nivel: 22 });
    for (const ruim of [null, "x", [], ["nada", 1, 1, 1], ["ulfberht", "1", 1, 1], ["ulfberht", 1.5, 1, 1], { molde: "ulfberht" }]) expect(limparPeca(ruim)).toBeNull();
  });

  it("os outros veem o molde e a raridade, e texto estranho não passa", () => {
    const texto = mostrar({ arma: peca, anel: fazerPeca(moldeDe("draupnir") ?? expect.fail(), 25, 4, sorteio(1)) });
    expect(texto).toBe("ulfberht:3");
    expect(lerMostra(texto)).toEqual([{ molde: espada, raridade: 3 }]);
    expect(limparMostra("ulfberht:9,excalibur:4,<script>,capa-de-vesper:x")).toBe("ulfberht:5,capa-de-vesper:0");
    expect(limparMostra(null)).toBe("");
  });
});

describe("despojos", () => {
  it("cada bicho só deixa o que é dele, e nada muito acima do nível", () => {
    const acaso = sorteio(3);
    for (let i = 0; i < 4000; i++) {
      const p = sortearDespojo("draugr", 8, false, "guardiao", 1, acaso);
      if (!p) continue;
      const m = moldeDe(p.molde);
      expect(m?.de).toContain("draugr");
      expect(m?.nivel).toBeLessThanOrEqual(10);
    }
  });

  it("a comum é mais frequente que a rara, e o chefe sempre deixa algo, e melhor", () => {
    const conta = (sorte: number) => {
      const acaso = sorteio(9);
      const quantas = [0, 0, 0, 0, 0, 0];
      for (let i = 0; i < 20_000; i++) quantas[sortearRaridade(acaso, sorte)]! += 1;
      return quantas;
    };
    const normal = conta(1);
    for (let i = 1; i < 6; i++) expect(normal[i]).toBeLessThan(normal[i - 1] ?? 0);
    expect(normal[5]).toBeGreaterThan(0);
    expect(conta(2)[4]).toBeGreaterThan((normal[4] ?? 0) * 3);
    const acaso = sorteio(4);
    for (let i = 0; i < 200; i++) expect(sortearDespojo("jarl", 16, true, "mago", 1, acaso)).not.toBeNull();
  });
});
