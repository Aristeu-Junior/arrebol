import { describe, expect, it } from "vitest";
import { PNG } from "pngjs";
import { LUGARES } from "./lugares.ts";
import { PROPRIAS } from "./proprias.ts";
import { darVolume, VOLUMES } from "./volume.ts";

const nova = (l: number, a: number) => new PNG({ width: l, height: a, fill: true });

describe("volume dos monumentos", () => {
  it("só dá fundura a desenho que existe", () => {
    for (const nome of Object.keys(VOLUMES)) expect({ ...PROPRIAS, ...LUGARES }, nome).toHaveProperty([nome]);
  });

  it("não mexe na frente, cresce por igual dos dois lados e mantém o pé no lugar", () => {
    const img = nova(20, 30);
    for (let y = 2; y < 30; y++) for (let x = 2; x < 18; x++) img.data.set([120, 110, 130, 255], (y * 20 + x) * 4);
    const pronta = darVolume(img, { fundo: 10, volta: "nada" }, nova);
    // Colisão e sombra contam com o meio do desenho no mesmo lugar.
    expect((pronta.width - img.width) % 2).toBe(0);
    expect(pronta.height).toBeGreaterThanOrEqual(img.height);
    const margem = (pronta.width - img.width) / 2;
    expect(pronta.data[((pronta.height - 6) * pronta.width + margem + 17 + 4) * 4 + 3]).toBe(255);
    expect(pronta.data[((pronta.height - 6) * pronta.width + margem - 3) * 4 + 3]).toBe(0);
  });
});
