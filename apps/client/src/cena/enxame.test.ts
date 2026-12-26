import { describe, expect, it } from "vitest";
import { Enxame, RAMPA } from "./enxame.ts";

describe("partículas", () => {
  it("nascem, andam, envelhecem e somem, sem passar do limite", () => {
    const e = new Enxame(50, () => 0.5);
    e.soltar({ x: 10, y: 10, quantas: 80, cores: RAMPA.fogo, vida: [200, 200], vel: [100, 100], rumo: 0, abre: 0 });
    expect(e.vivas).toHaveLength(50);
    e.avancar(50);
    expect(e.vivas[0]?.x).toBeCloseTo(15, 0);
    e.avancar(200);
    expect(e.vivas).toHaveLength(0);
  });

  it("as que vão para um lugar chegam lá", () => {
    const e = new Enxame(10);
    e.soltar({ x: 0, y: 0, quantas: 5, raio: 80, borda: true, vel: [0, 0], cores: RAMPA.luz, para: () => ({ x: 200, y: 0 }), vida: [400, 400] });
    for (let t = 0; t < 380; t += 20) e.avancar(20);
    for (const p of e.vivas) expect(Math.hypot(p.x - 200, p.y)).toBeLessThan(30);
  });

  it("some só quem venceu, no meio da fila também", () => {
    let vez = 0;
    const e = new Enxame(9, () => [0, 0.99, 0.5][vez++ % 3] ?? 0);
    e.soltar({ x: 0, y: 0, quantas: 9, cores: RAMPA.gelo, vida: [100, 900] });
    const antes = e.vivas.filter((p) => p.vida > 300).length;
    for (let t = 0; t < 300; t += 50) e.avancar(50);
    expect(e.vivas).toHaveLength(antes);
    expect(e.vivas.every((p) => p.vida > 299)).toBe(true);
  });
});
