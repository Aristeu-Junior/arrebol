import { describe, expect, it } from "vitest";
import { limiar, relevo, sorteio } from "./pincel.ts";

describe("arte gerada por código", () => {
  it("a mesma semente dá a mesma sequência", () => {
    const [a, b] = [sorteio(7), sorteio(7)];
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it("o relevo se repete sem emenda", () => {
    const serra = relevo(256, 3, [[2, 10], [5, 4]]);
    expect(serra(256)).toBeCloseTo(serra(0), 8);
  });

  it("o pontilhado cobre os 16 níveis", () => {
    const niveis = new Set(Array.from({ length: 16 }, (_, i) => limiar(i % 4, Math.floor(i / 4))));
    expect(niveis.size).toBe(16);
  });
});
