import * as Phaser from "phaser";
import type { Bioma } from "@arrebol/shared";
import { limiar, Pincel } from "../arte/pincel.ts";

type Ares = Phaser.Types.GameObjects.Particles.ParticleEmitterConfig;
interface Tempo {
  desenho: "folha" | "floco" | "petala" | "faisca" | "poeira" | "nevoa";
  tint: number[];
  ares: Ares;
}

const CAI: Ares = { speedX: { min: -34, max: -14 }, speedY: { min: 8, max: 24 }, lifespan: { min: 4000, max: 8000 }, alpha: { values: [0, 0.9, 0.9, 0] } };
const SOBE: Ares = { speedX: { min: -10, max: 16 }, speedY: { min: -46, max: -16 }, lifespan: { min: 2600, max: 5200 }, alpha: { values: [0, 1, 0.8, 0] } };
const FLUTUA: Ares = { speedX: { min: -12, max: 12 }, speedY: { min: -10, max: 8 }, lifespan: { min: 3500, max: 7000 }, alpha: { values: [0, 0.8, 0.3, 0.9, 0] } };
const PASSA: Ares = { speedX: { min: -190, max: -110 }, speedY: { min: -4, max: 16 }, lifespan: { min: 2400, max: 4200 }, alpha: { values: [0, 0.6, 0.6, 0] } };
const DERIVA: Ares = { speedX: { min: -20, max: -8 }, speedY: { min: -2, max: 2 }, lifespan: { min: 9000, max: 15000 }, alpha: { values: [0, 0.16, 0.16, 0] }, scale: { min: 2, max: 3 } };

/** O que o vento traz em cada lugar. */
const TEMPO: Readonly<Record<Bioma, readonly (Tempo & { cada: number })[]>> = {
  outono: [{ desenho: "folha", tint: [0xe8762c, 0xd23a1e, 0xf0c33c, 0xc7a73a], ares: CAI, cada: 420 }],
  verao: [{ desenho: "folha", tint: [0x8fd05a, 0x5ea348, 0xf6f2c0], ares: CAI, cada: 900 }, { desenho: "faisca", tint: [0xfff6b0], ares: FLUTUA, cada: 420 }],
  primavera: [{ desenho: "petala", tint: [0xffc0d8, 0xffa0c4, 0xfff0f6], ares: CAI, cada: 170 }],
  neve: [{ desenho: "floco", tint: [0xffffff, 0xd8ecff], ares: { ...CAI, speedY: { min: 26, max: 62 }, speedX: { min: -46, max: 6 } }, cada: 46 }],
  areia: [{ desenho: "poeira", tint: [0xf6dca8, 0xe8c080], ares: PASSA, cada: 70 }],
  brejo: [{ desenho: "nevoa", tint: [0xb8d8a0], ares: DERIVA, cada: 900 }, { desenho: "faisca", tint: [0xc8ff7a, 0x9fdc3c], ares: FLUTUA, cada: 200 }],
  bruma: [{ desenho: "nevoa", tint: [0xb0b8e0], ares: DERIVA, cada: 480 }, { desenho: "faisca", tint: [0x9fe0ff], ares: SOBE, cada: 700 }],
  selva: [{ desenho: "folha", tint: [0x4aa858, 0x8fd05a], ares: CAI, cada: 600 }, { desenho: "faisca", tint: [0xffe07a, 0xaaff9a], ares: FLUTUA, cada: 240 }],
  cinza: [{ desenho: "faisca", tint: [0xff9a3c, 0xff5a2a, 0xffd45a], ares: SOBE, cada: 60 }, { desenho: "poeira", tint: [0x8a7a80], ares: { ...CAI, speedY: { min: 10, max: 26 } }, cada: 130 }],
  crepusculo: [{ desenho: "nevoa", tint: [0xa890d8], ares: DERIVA, cada: 700 }, { desenho: "petala", tint: [0xc03a5a, 0x8a2440], ares: CAI, cada: 620 }],
  lunar: [{ desenho: "faisca", tint: [0xd8c8ff, 0x9fd0ff, 0xffffff], ares: { ...SOBE, speedY: { min: -26, max: -6 } }, cada: 90 }],
};
const TROCA_MS = 1200;

/** Folhas, neve, brasas, pétalas e névoa: o ar muda com o lugar. */
export class Clima {
  private atual: Bioma | null = null;
  private ventos: Phaser.GameObjects.Particles.ParticleEmitter[] = [];
  private readonly parado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(private readonly cena: Phaser.Scene) {
    const pintar = (nome: string, l: number, a: number, fazer: (p: Pincel) => void) => {
      if (cena.textures.exists(`ar-${nome}`)) return;
      const p = new Pincel(l, a);
      fazer(p);
      cena.textures.addCanvas(`ar-${nome}`, p.canvas);
    };
    pintar("folha", 3, 2, (p) => { p.ret(0, 0, 2, 1, "#ffffff"); p.ret(1, 1, 2, 1, "#d8d8d8"); });
    pintar("floco", 2, 2, (p) => p.ret(0, 0, 2, 2, "#ffffff"));
    pintar("petala", 3, 2, (p) => { p.ret(0, 0, 3, 1, "#ffffff"); p.ret(1, 1, 1, 1, "#e8d0dc"); });
    pintar("faisca", 1, 1, (p) => p.ponto(0, 0, "#ffffff"));
    pintar("poeira", 4, 1, (p) => p.ret(0, 0, 4, 1, "#ffffff"));
    pintar("nevoa", 96, 40, (p) => {
      // Rala e pontilhada na beira: um disco cheio pareceria uma mancha na tela.
      for (let y = 0; y < 40; y++) for (let x = 0; x < 96; x++) {
        const forca = Math.max(...([[26, 22, 24, 13], [50, 17, 26, 15], [72, 23, 22, 12]] as const).map(([cx, cy, rx, ry]) => 1 - Math.hypot((x - cx) / rx, (y - cy) / ry)));
        if (forca * 0.95 > limiar(x, y)) p.ponto(x, y, "#ffffff");
      }
    });
  }

  atualizar(bioma: Bioma) {
    if (bioma === this.atual || this.parado) return;
    const primeira = this.atual === null;
    this.atual = bioma;
    for (const vento of this.ventos) {
      vento.stop();
      this.cena.time.delayedCall(TROCA_MS * 6, () => vento.destroy());
    }
    const { width, height } = this.cena.scale;
    this.ventos = TEMPO[bioma].map(({ desenho, tint, ares, cada }) =>
      this.cena.add
        .particles(0, 0, `ar-${desenho}`, {
          x: { min: 0, max: width + 90 }, y: { min: -10, max: height }, ...ares, tint, ...(desenho === "faisca" ? { scale: { min: 1, max: 2 } } : {}),
          // A mesma quantidade por tela, seja ela grande ou de celular.
          frequency: Math.round((cada * 400_000) / Math.max(120_000, width * height)), advance: primeira ? 4000 : 0,
        })
        .setScrollFactor(0)
        .setDepth(900_000),
    );
  }
}
