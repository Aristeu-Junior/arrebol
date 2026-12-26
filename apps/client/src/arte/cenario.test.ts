import { criarPousoAlto, OBJETOS } from "@arrebol/shared";
import { expect, it } from "vitest";
import recortes from "./gerado/cenario.json";

it("todo objeto do jogo tem desenho", () => {
  for (const nome of Object.keys(OBJETOS)) expect(`${nome}` in recortes || `${nome}-0` in recortes, nome).toBe(true);
});

it("a vila tem comércio, ofício e aviso, e a paisagem tem relevo", () => {
  const tipos = new Set(criarPousoAlto().objetos.map((o) => o.tipo));
  for (const tipo of ["barraca-de-frutas", "barraca-de-paes", "barraca-de-panos", "forja", "quadro-de-avisos", "poco", "plato-grande"] as const) expect(tipos).toContain(tipo);
});
