import { describe, expect, it } from "vitest";
import { type Bolsa, bolsaNova, cabeDizer, comentarNoBalcao, escolherFala, FALAS, horaDe, MORADORES, NOMES_DE_MORADOR, type Ouvinte, REGIOES, sorteio } from "../index.ts";

const ouvinte = (mudanca: Partial<Ouvinte> = {}, bolsa: Partial<Bolsa> = {}): Ouvinte => ({ nivel: 5, classe: "mago", raca: "elfo", hora: "tarde", bolsa: { ...bolsaNova(), ouro: 50, ativos: {}, ...bolsa }, ...mudanca });

describe("falas dos moradores", () => {
  it("cada um tem pelo menos vinte falas, sem texto nem id repetido no jogo todo", () => {
    const todas = NOMES_DE_MORADOR.flatMap((m) => FALAS[m]);
    for (const m of NOMES_DE_MORADOR) expect(FALAS[m].length, m).toBeGreaterThanOrEqual(20);
    expect(new Set(todas.map((f) => f.texto)).size).toBe(todas.length);
    expect(new Set(todas.map((f) => f.id)).size).toBe(todas.length);
  });

  it("os lugares citados existem", () => {
    const ids = REGIOES.map((r) => r.id);
    for (const { pede } of NOMES_DE_MORADOR.flatMap((m) => FALAS[m])) if (pede.marco) expect(ids).toContain(pede.marco);
  });

  it.each(NOMES_DE_MORADOR)("%s não repete nada enquanto houver o que dizer, e nunca diz a mesma duas vezes seguidas", (quem) => {
    const eu = ouvinte();
    const acaso = sorteio(7);
    const cabem = FALAS[quem].filter((f) => cabeDizer(f, eu)).length;
    expect(cabem).toBeGreaterThanOrEqual(7);
    const ouvidas: string[] = [];
    for (let i = 0; i < 60; i++) {
      const { id } = escolherFala(quem, eu, ouvidas, acaso);
      expect(id).not.toBe(ouvidas.at(-1));
      ouvidas.push(id);
    }
    expect(new Set(ouvidas.slice(0, cabem)).size).toBe(cabem);
  });

  it("a notícia mais particular vem primeiro, e só para quem a viveu", () => {
    const veterano = ouvinte({}, { feitos: ["remador-sentado"], marcos: ["cemiterio"] });
    expect(escolherFala("marta", veterano, []).pede).toEqual({ feito: "remador-sentado" });
    for (let i = 0; i < 40; i++) {
      const { pede } = escolherFala("marta", ouvinte(), [], sorteio(i));
      expect(pede.feito ?? pede.marco ?? pede.fazendo).toBeUndefined();
    }
    expect(cabeDizer({ pede: { hora: "noite" } }, ouvinte())).toBe(false);
    expect(cabeDizer({ pede: { ouroMaximo: 10 } }, ouvinte())).toBe(false);
    expect(cabeDizer({ pede: { nivelMinimo: 5, nivelMaximo: 5 } }, ouvinte())).toBe(true);
  });

  it("a hora do relógio vira parte do dia", () => {
    expect([0, 4, 5, 11, 12, 17, 18, 23].map(horaDe)).toEqual(["madrugada", "madrugada", "manha", "manha", "tarde", "tarde", "noite", "noite"]);
  });

  it("quem tem balcão comenta a abertura, a compra e a falta de ouro, sem repetir o último comentário", () => {
    for (const quem of NOMES_DE_MORADOR) {
      const { vende, compra, arma } = MORADORES[quem] as { vende?: unknown; compra?: unknown; arma?: true };
      const temBalcao = Boolean(vende || compra || arma);
      expect(comentarNoBalcao(quem, "abre", null) !== null, quem).toBe(temBalcao);
      if (!temBalcao) continue;
      const um = comentarNoBalcao(quem, "abre", null);
      for (let i = 0; i < 20; i++) expect(comentarNoBalcao(quem, "abre", um, sorteio(i))).not.toBe(um);
      for (const momento of ["comprou", "semOuro"] as const) expect(comentarNoBalcao(quem, momento, null), quem).not.toBeNull();
      if (compra || arma) for (const momento of ["vendeu", "nada"] as const) expect(comentarNoBalcao(quem, momento, null), quem).not.toBeNull();
    }
  });
});
