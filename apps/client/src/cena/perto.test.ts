import { expect, it } from "vitest";
import { Perto } from "./perto.ts";

it("só o que está perto da câmera existe, e o que fica para trás é desfeito", () => {
  const coisas = Array.from({ length: 40 }, (_, i) => ({ x: i * 512 + 100, y: 100, i }));
  const perto = new Perto(coisas, { lados: 0, cima: 0, baixo: 0 });
  const vivos = new Map<string, number[]>();
  const andar = (scrollX: number) => perto.atualizar({ scrollX, scrollY: 0, width: 1000, height: 400 }, (c, l) => vivos.set(c, l.map(({ i }) => i)), (c) => void vivos.delete(c));
  const quem = () => [...vivos.values()].flat().sort((a, b) => a - b);
  andar(0);
  expect(quem()).toEqual([0, 1]);
  andar(5200);
  expect(quem()).toEqual([10, 11, 12]);
  andar(5200);
  expect(quem()).toEqual([10, 11, 12]);
});
