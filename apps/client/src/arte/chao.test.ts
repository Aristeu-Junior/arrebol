import { describe, expect, it } from "vitest";
import { criarPousoAlto } from "@arrebol/shared";
import { montarChao, VAZIO } from "./chao.ts";

describe("montarChao", () => {
  const mapa = criarPousoAlto();
  const chao = montarChao(mapa);

  it("não deixa buraco: todo bloco tem terra, grama ou água", () => {
    for (let y = 0; y < mapa.altura; y++) {
      for (let x = 0; x < mapa.largura; x++) {
        const tem = chao.base[y]?.[x] !== VAZIO || chao.agua[0][y]?.[x] !== VAZIO;
        expect(tem, `bloco ${x},${y}`).toBe(true);
      }
    }
  });

  it("os dois quadros da água cobrem os mesmos blocos", () => {
    chao.agua[0].forEach((linha, y) => {
      linha.forEach((valor, x) => expect(valor === VAZIO).toBe(chao.agua[1][y]?.[x] === VAZIO));
    });
  });
});
