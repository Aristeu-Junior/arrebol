import { describe, expect, it } from "vitest";
import { chaveDoNome, limparNome, limparUsuario, nomeReservado, problemaNaSenha } from "./index.ts";

describe("usuário", () => {
  it("aceita o comum e ignora maiúsculas e espaços em volta", () => {
    expect(limparUsuario("  Ari.Souza_9 ")).toBe("ari.souza_9");
  });
  it.each([["ab"], ["a".repeat(21)], ["josé"], ["tem espaço"], ["<b>"], [null], [12], [""]])("recusa %j", (ruim) => {
    expect(limparUsuario(ruim)).toBeNull();
  });
});

describe("senha", () => {
  it("aceita frase comprida, com acento e espaço", () => {
    expect(problemaNaSenha("um dragão na ponte", "ari")).toBeNull();
  });
  it.each([["curta"], ["12345678"], ["senha123"], ["aaaaaaaa"], ["ari.souza"], ["x".repeat(201)], [null]])("explica por que recusa %j", (ruim) => {
    expect(problemaNaSenha(ruim, "ari.souza")).toMatch(/senha/i);
  });
});

describe("nome de personagem", () => {
  it("nomes que se confundem na tela têm a mesma chave", () => {
    const zes = ["Zé d'Água", "ze dagua", "ZÉ-DÁGUA", "Zé  D Agua"].map(chaveDoNome);
    expect(new Set(zes).size).toBe(1);
    expect(chaveDoNome("Ana")).not.toBe(chaveDoNome("Anna"));
  });
  it("só aceita letras latinas, para ninguém copiar um nome com letras parecidas de outra escrita", () => {
    // "Аna" com o A cirílico.
    expect(limparNome("\u0410na")).toBe("na");
    expect(limparNome("Çağrı Ñandú")).toBe("Çağrı Ñandú");
  });
  it("reserva os nomes que fingem ser do jogo", () => {
    for (const nome of ["Visitante 3", "Admin", "O Moderador", "Suporte", "Arrebol"]) expect(nomeReservado(nome)).toBe(true);
    for (const nome of ["Ana", "Administra", "Bolero"]) expect(nomeReservado(nome)).toBe(false);
  });
});
