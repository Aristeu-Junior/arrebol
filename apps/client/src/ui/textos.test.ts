import { describe, expect, it } from "vitest";
import { descreverConexao, emPalavras } from "./textos.ts";

describe("descreverConexao", () => {
  it("fala no singular quando só há uma pessoa", () => {
    expect(descreverConexao({ situacao: "online", pessoas: 1, latencia: null }).detalhe).toBe("Só você por aqui");
  });

  it("mostra quantas pessoas e a latência", () => {
    expect(descreverConexao({ situacao: "online", pessoas: 12, latencia: 34 }).detalhe).toBe(
      "12 pessoas aqui agora · 34 ms",
    );
  });

  it("explica a demora quando o servidor está acordando", () => {
    expect(descreverConexao({ situacao: "conectando", demorando: true }).titulo).toBe("Acordando o servidor");
  });

  it("conta o tempo até a próxima tentativa", () => {
    expect(descreverConexao({ situacao: "fora", tentaDeNovoEm: 4 }).detalhe).toContain("4 s");
  });
});

it("diz para que lado ir", () => {
  expect(emPalavras({ x: 30, y: 30 }, { x: 60.5, y: 30.5 }, "Ponte")).toBe("Ponte, a 30 passos, a leste");
  expect(emPalavras({ x: 30, y: 30 }, { x: 20.5, y: 40.5 }, "Açude")).toBe("Açude, a 14 passos, a sudoeste");
  expect(emPalavras({ x: 30, y: 30 }, { x: 30.5, y: 10.5 }, "Gruta")).toBe("Gruta, a 20 passos, ao norte");
  expect(emPalavras({ x: 30, y: 30 }, { x: 31, y: 31 }, "Marta")).toBe("Marta, bem aqui");
});
