import { ARMAS_DA_CLASSE, CLASSES, HABILIDADES } from "@arrebol/shared";
import { describe, expect, it } from "vitest";
import { gravarArma, gravarIcone, LADO_DO_ICONE, NOMES_DE_ICONE } from "./icones.ts";

/** Quanto dois desenhos diferem, de 0 (iguais) a 1. */
function diferenca(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  let soma = 0;
  for (let i = 0; i < a.length; i += 4) for (let k = 0; k < 3; k++) soma += Math.abs((a[i + k] ?? 0) - (b[i + k] ?? 0));
  return soma / ((a.length / 4) * 3 * 255);
}
const cores = (p: Uint8ClampedArray) => new Set(Array.from({ length: p.length / 4 }, (_, i) => p.slice(i * 4, i * 4 + 3).join())).size;

describe("ícones", () => {
  it("toda habilidade tem o seu", () => {
    for (const nome of Object.keys(HABILIDADES)) expect(NOMES_DE_ICONE).toContain(nome);
  });

  it("preenchem o quadro inteiro e têm volume, não cor chapada", () => {
    for (const nome of NOMES_DE_ICONE) {
      const { pixels, lado } = gravarIcone(nome);
      expect(lado).toBe(LADO_DO_ICONE);
      for (let i = 3; i < pixels.length; i += 4) if (pixels[i] !== 255) throw new Error(`${nome} tem furo`);
      expect(cores(pixels), nome).toBeGreaterThan(24);
    }
  });

  it("nenhum se parece com outro", () => {
    const prontos = NOMES_DE_ICONE.map((nome) => [nome, gravarIcone(nome).pixels] as const);
    prontos.forEach(([a, p], i) => {
      for (const [b, q] of prontos.slice(i + 1)) expect(diferenca(p, q), `${a} e ${b}`).toBeGreaterThan(0.09);
    });
  });

  it("toda arma escolhível tem ícone próprio", () => {
    const armas = CLASSES.flatMap((classe) => ARMAS_DA_CLASSE[classe]).map((arma) => [arma, gravarArma(arma).pixels] as const);
    armas.forEach(([a, p], i) => {
      for (const [b, q] of armas.slice(i + 1)) expect(diferenca(p, q), `${a} e ${b}`).toBeGreaterThan(0.05);
    });
  });
});
