import { describe, expect, it } from "vitest";
import { ARVORES, CLASSES, FICHAS, NOVAS, habilidade, RACA, type NomeDeHabilidade } from "@arrebol/shared";
import { temSom } from "../arte/som.ts";
import { caiDoCeu, type Palco, desenharCampo, desenharQueda, desenharTiro, gestoDe, impactoDaQueda } from "./golpes.ts";

/** Um papel que só anota o que foi desenhado. */
function papel() {
  const feito: string[] = [];
  const g: unknown = new Proxy({}, { get: (_, nome) => (...a: unknown[]) => (feito.push(`${String(nome)} ${JSON.stringify(a)}`), g) });
  return { feito, camadas: { chao: g, ar: g, luz: g, p: g } as Palco };
}
const daArvore = CLASSES.flatMap((c) => ARVORES[c].flatMap(({ talentos }) => talentos.flatMap((t) => t.abre ?? [])));
const dasRacas = Object.values(RACA).map(({ ativa }) => ativa);
const todas = [...new Set([...CLASSES.flatMap((c) => FICHAS[c].kit), ...daArvore, ...dasRacas, ...Object.keys(NOVAS)])] as NomeDeHabilidade[];
const doTipo = (tipo: string) => todas.filter((nome) => habilidade(nome).alcance.tipo === tipo);
const cena = { aqui: { x: 100, y: 100 }, de: { x: 60, y: 100 }, mira: { x: 50, y: 0 }, segue: () => ({ x: 100, y: 100 }), vez: 0 };

const desenhoDe = (nome: NomeDeHabilidade) => {
  const p = papel();
  if (caiDoCeu(nome)) {
    desenharQueda(p.camadas, nome, cena.aqui, 60, 0.6);
    impactoDaQueda(nome, cena.aqui, 60)?.desenhar(p.camadas, 0.3);
  }
  gestoDe(nome, cena)?.desenhar(p.camadas, 0.3);
  return p.feito;
};

describe("golpes", () => {
  it("toda habilidade das seis classes tem um desenho, e nenhum é igual a outro", () => {
    const vistos = new Map<string, string>();
    for (const nome of todas) {
      const desenho = desenhoDe(nome).join("\n");
      expect(desenho.length, nome).toBeGreaterThan(0);
      expect(vistos.get(desenho), nome).toBeUndefined();
      vistos.set(desenho, nome);
    }
    expect(vistos.size).toBe(120);
  });

  it("o golpe comum muda de cor conforme o caminho", () => {
    for (const nome of CLASSES.map((c) => FICHAS[c].kit[0] ?? "soco")) {
      const cores = [undefined, 0x9be86a, 0xff5a6e].map((tom) => {
        const p = papel();
        gestoDe(nome, { ...cena, ...(tom ? { tom } : {}) })?.desenhar(p.camadas, 0.3);
        return p.feito.join("\n");
      });
      expect(new Set(cores).size, nome).toBe(3);
    }
  });

  it("cada tiro e cada área que fica no chão se distingue dos outros", () => {
    const tiros = doTipo("projetil").map((nome) => {
      const p = papel();
      desenharTiro(p.camadas, nome, { x: 100, y: 100 }, { x: 1, y: 0 }, 1000);
      expect(p.feito.join(), nome).not.toContain("null");
      return p.feito.join("\n");
    });
    // As três flechas do salto são flechas de ponta dourada.
    expect(new Set(tiros).size).toBe(tiros.length);
    const campos = [...doTipo("campo"), ...doTipo("armadilha")].map((nome) => {
      const p = papel();
      desenharCampo(p.camadas, nome, { x: 100, y: 100 }, 60, 0.5, 1234);
      expect(p.feito.join(), nome).not.toContain("null");
      return p.feito.join("\n");
    });
    expect(new Set(campos).size).toBe(campos.length);
  });

  it("as habilidades da árvore e das raças têm som próprio", () => {
    expect([...daArvore, ...dasRacas].filter((nome) => !temSom(nome))).toEqual([]);
  });

  it("nenhum desenho pede um número quebrado ou infinito, do começo ao fim", () => {
    for (const nome of todas) {
      for (const t of [0, 0.01, 0.5, 0.99]) {
        const p = papel();
        gestoDe(nome, cena)?.desenhar(p.camadas, t);
        if (caiDoCeu(nome)) {
          desenharQueda(p.camadas, nome, cena.aqui, 60, t);
          impactoDaQueda(nome, cena.aqui, 60)?.desenhar(p.camadas, t);
        }
        const { alcance } = habilidade(nome);
        if (alcance.tipo === "campo") desenharCampo(p.camadas, nome, cena.aqui, 60, Math.max(0.01, 1 - t), 1234 + t * 900);
        if (alcance.tipo === "projetil") {
          desenharTiro(p.camadas, nome, cena.aqui, { x: 0.6, y: 0.8 }, 1000 + t * 300, t * 200);
          if (alcance.explode) impactoDaQueda(nome, cena.aqui, alcance.explode)?.desenhar(p.camadas, t);
        }
        // NaN e Infinity viram null em JSON.
        expect(p.feito.filter((f) => f.includes("null")), `${nome} em ${t}`).toEqual([]);
      }
    }
  });
});
