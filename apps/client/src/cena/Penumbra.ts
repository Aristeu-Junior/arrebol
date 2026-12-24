import * as Phaser from "phaser";
import { limiar, Pincel } from "../arte/pincel.ts";

export interface Luz {
  x: number;
  y: number;
  raio: number;
  cor: "fogo" | "janela" | "pessoa";
  /** Desencontra o tremor de uma luz para outra. */
  fase: number;
}

/** Quanto o céu muda de cor por milissegundo ao passar de um lugar para outro. */
const TROCA_DO_CEU = 1 / 1400;
const CORES = { fogo: "#ff9a4a", janela: "#ffb45e", pessoa: "#6b5870" } as const;
const NIVEIS = 5;

/** Mancha de luz em degraus pontilhados, para combinar com os pixels do cenário. */
function manchaDeLuz(raio: number, cor: string) {
  const p = new Pincel(raio * 2, raio * 2);
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(cor.slice(i, i + 2), 16));
  for (let y = 0; y < raio * 2; y++) {
    for (let x = 0; x < raio * 2; x++) {
      const forca = Math.max(0, 1 - Math.hypot(x + 0.5 - raio, y + 0.5 - raio) / raio) ** 1.15 * NIVEIS;
      const nivel = Math.floor(forca) + (forca % 1 > limiar(x, y) ? 1 : 0);
      if (nivel > 0) p.ponto(x, y, `rgba(${r},${g},${b},${nivel / NIVEIS})`);
    }
  }
  return p.canvas;
}

/** Escurece a tela com a cor do entardecer e abre clareiras onde há luz. */
export class Penumbra {
  private readonly veu: Phaser.GameObjects.RenderTexture;
  private readonly manchas: Phaser.GameObjects.Image[] = [];
  /** A cor que multiplica o mundo inteiro. */
  private ceu: { r: number; g: number; b: number } | null = null;
  private visto = 0;

  constructor(private readonly cena: Phaser.Scene) {
    const { width, height } = cena.scale;
    this.veu = cena.add
      .renderTexture(0, 0, width, height)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(1_000_000)
      .setBlendMode(Phaser.BlendModes.MULTIPLY);
  }

  private chave(raio: number, cor: Luz["cor"]) {
    const chave = `luz-${cor}-${raio}`;
    if (!this.cena.textures.exists(chave)) this.cena.textures.addCanvas(chave, manchaDeLuz(raio, CORES[cor]));
    return chave;
  }

  /** O céu vai aos poucos da cor de um lugar para a do outro. */
  private corDoCeu(destino: number, tempo: number): number {
    const { r, g, b } = Phaser.Display.Color.IntegerToRGB(destino);
    this.ceu ??= { r, g, b };
    const parte = Math.min(1, (tempo - this.visto) * TROCA_DO_CEU);
    this.visto = tempo;
    this.ceu = { r: this.ceu.r + (r - this.ceu.r) * parte, g: this.ceu.g + (g - this.ceu.g) * parte, b: this.ceu.b + (b - this.ceu.b) * parte };
    return Phaser.Display.Color.GetColor(Math.round(this.ceu.r), Math.round(this.ceu.g), Math.round(this.ceu.b));
  }

  desenhar(luzes: readonly Luz[], tempo: number, ceu: number) {
    const { scrollX, scrollY, width, height } = this.cena.cameras.main;
    const visiveis = luzes.filter(
      (l) => l.x + l.raio > scrollX && l.x - l.raio < scrollX + width && l.y + l.raio > scrollY && l.y - l.raio < scrollY + height,
    );
    while (this.manchas.length < visiveis.length) {
      this.manchas.push(this.cena.make.image({ key: "__WHITE", add: false }, false).setBlendMode(Phaser.BlendModes.ADD));
    }
    this.veu.clear().fill(this.corDoCeu(ceu, tempo));
    visiveis.forEach((luz, i) => {
      const tremor = luz.cor === "fogo" ? Math.sin(tempo / 110 + luz.fase) * 0.05 + Math.sin(tempo / 271 + luz.fase * 2) * 0.07 : 0;
      const mancha = this.manchas[i];
      if (!mancha) return;
      mancha
        .setTexture(this.chave(luz.raio, luz.cor))
        .setPosition(Math.round(luz.x - scrollX), Math.round(luz.y - scrollY))
        .setAlpha(0.86 + tremor);
      this.veu.draw(mancha);
    });
    this.veu.render();
  }

  destruir() {
    this.veu.destroy();
    for (const mancha of this.manchas) mancha.destroy();
  }
}
