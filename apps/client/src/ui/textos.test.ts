import { describe, expect, it } from "vitest";
import { descreverConexao } from "./textos.ts";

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
