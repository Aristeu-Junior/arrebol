import { describe, expect, it } from "vitest";
import { CLASSES, FICHAS, type NomeDeHabilidade } from "@arrebol/shared";
import { caiDoCeu, type Camadas, desenharQueda, gestoDe, impactoDaQueda } from "./golpes.ts";

/** Um papel que só anota o que foi desenhado. */
function papel() {
  const feito: string[] = [];
  const g: unknown = new Proxy({}, { get: (_, nome) => (...a: unknown[]) => (feito.push(`${String(nome)} ${JSON.stringify(a)}`), g) });
  return { feito, camadas: { chao: g, ar: g } as Camadas };
}
const todas = [...new Set(CLASSES.flatMap((c) => FICHAS[c].kit))] as NomeDeHabilidade[];
const cena = { aqui: { x: 100, y: 100 }, de: { x: 60, y: 100 }, mira: { x: 50, y: 0 }, segue: () => ({ x: 100, y: 100 }), vez: 0 };

const desenhoDe = (nome: NomeDeHabilidade) => {
  const p = papel();
  if (caiDoCeu(nome)) {
    desenharQueda(p.camadas, nome, cena.aqui, 60, 0.6);
    impactoDaQueda(nome, cena.aqui, 60)?.desenhar(p.camadas, 0.3);
  } else gestoDe(nome, cena)?.desenhar(p.camadas, 0.3);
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
    expect(vistos.size).toBe(36);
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
        // NaN e Infinity viram null em JSON.
        expect(p.feito.filter((f) => f.includes("null")), `${nome} em ${t}`).toEqual([]);
      }
    }
  });
});
