import { describe, expect, it } from "vitest";
import { APARENCIA_PADRAO, type Aparencia } from "@arrebol/shared";
import { Vestiario } from "./Vestiario.ts";

const roupa = (corDoTecido: string) => ({ ...APARENCIA_PADRAO, corDoTecido }) as Aparencia;

function preparar(guardar: number) {
  const guardadas = new Set<string>();
  let montadas = 0;
  let aoMesmoTempo = 0;
  let pico = 0;
  const vestiario = new Vestiario<Aparencia>({
    guardar,
    chaveDe: (a) => a.corDoTecido,
    montar: async (a) => {
      montadas += 1;
      pico = Math.max(pico, ++aoMesmoTempo);
      await new Promise((ok) => setTimeout(ok, 1));
      aoMesmoTempo -= 1;
      if ((a.corDoTecido as string) === "falha") throw new Error("sem internet");
      guardadas.add(a.corDoTecido);
      return { chave: a.corDoTecido, celula: 64, quadros: 1 };
    },
    jogarFora: (chave) => guardadas.delete(chave),
  });
  return { vestiario, guardadas, montadas: () => montadas, pico: () => pico };
}

describe("Vestiario", () => {
  it("quem usa a mesma roupa divide a mesma imagem, que só some quando ninguém mais usa", async () => {
    const { vestiario, guardadas, montadas } = preparar(0);
    await Promise.all([vestiario.pegar(roupa("azul")), vestiario.pegar(roupa("azul"))]);
    expect(montadas()).toBe(1);
    vestiario.largar("azul");
    expect(guardadas.has("azul")).toBe(true);
    vestiario.largar("azul");
    expect(guardadas.has("azul")).toBe(false);
  });

  it("guarda as últimas roupas largadas e joga fora as mais antigas", async () => {
    const { vestiario, guardadas, montadas } = preparar(2);
    for (const cor of ["a", "b", "c"]) {
      await vestiario.pegar(roupa(cor));
      vestiario.largar(cor);
    }
    expect([...guardadas]).toEqual(["b", "c"]);
    await vestiario.pegar(roupa("b"));
    expect(montadas()).toBe(3);
  });

  it("monta poucas de cada vez, e uma falha não estraga a próxima tentativa", async () => {
    const { vestiario, pico, montadas } = preparar(5);
    await Promise.all(Array.from({ length: 20 }, (_, i) => vestiario.pegar(roupa(`${i}`))));
    expect(pico()).toBeLessThanOrEqual(4);
    await expect(vestiario.pegar(roupa("falha"))).rejects.toThrow();
    await expect(vestiario.pegar(roupa("falha"))).rejects.toThrow();
    expect(montadas()).toBe(22);
  });
});
