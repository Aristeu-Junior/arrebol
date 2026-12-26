import * as Phaser from "phaser";
import * as paisagem from "../arte/paisagem.ts";
import { CEU } from "../arte/paleta.ts";
import * as gente from "../arte/personagens.ts";
import { alturaDoChao } from "./zoom.ts";

const VOLTA = 512;

interface Camada {
  imagem: { x: number };
  x: number;
  profundidade: number;
}

export class TelaDeTitulo extends Phaser.Scene {
  private nuvens: { faixa: Phaser.GameObjects.TileSprite; ritmo: number }[] = [];
  private camadas: Camada[] = [];
  private dragao!: Phaser.GameObjects.Sprite;
  private clarao!: Phaser.GameObjects.Image;
  private desvio = 0;
  private parado = false;

  constructor() {
    super("titulo");
  }

  create() {
    const { width: largura, height: altura } = this.scale;
    this.parado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.nuvens = [];
    this.camadas = [];
    const terreno = alturaDoChao(this.scale.zoom, this.scale.width * this.scale.zoom);
    const horizonte = altura - terreno - paisagem.VALE;
    const sol = [Math.round(largura * 0.66), horizonte - 14] as const;

    this.fixa("ceu", paisagem.ceu(largura, altura, horizonte, sol), 0, 0);
    this.criarEstrelas(largura, horizonte);
    this.faixaDeNuvens("nuvens-longe", paisagem.nuvens(VOLTA, 60, 5, 7), horizonte - 78, 1.2);
    this.criarDragao(largura, horizonte);
    this.faixaDeNuvens("nuvens-perto", paisagem.nuvens(VOLTA, 40, 23, 5), horizonte - 40, 2.6);

    this.serra("serra-longe", horizonte - 54, 1, { semente: 4, picos: 9, base: 70, amplitude: 58, cores: paisagem.SERRA_LONGE });
    this.serra("serra-perto", horizonte - 22, 2, { semente: 15, picos: 7, base: 58, amplitude: 44, cores: paisagem.SERRA_PERTO });
    this.camada("mata-longe", paisagem.mata(VOLTA, 90, 8, paisagem.MATA.longe, 12), horizonte + 14, 3);
    this.com(this.fixa("castelo", paisagem.castelo(), Math.round(largura * 0.2) - 48, horizonte - 54), 4);
    this.camada("mata-perto", paisagem.mata(VOLTA, 90, 31, paisagem.MATA.perto, 20), horizonte + 22, 5);

    this.criarAcampamento(largura, altura, terreno);
    this.criarLetreiro(largura, horizonte);

    this.input.on("pointermove", (p: Phaser.Input.Pointer) => {
      this.desvio = p.x / largura - 0.5;
    });
  }

  override update(tempo: number, delta: number) {
    if (this.parado) return;
    for (const { faixa, ritmo } of this.nuvens) faixa.tilePositionX += (ritmo * delta) / 1000;
    for (const camada of this.camadas) {
      const alvo = camada.x - this.desvio * camada.profundidade * 3;
      camada.imagem.x += (alvo - camada.imagem.x) * Math.min(1, delta / 400);
    }
    this.clarao.setAlpha(0.3 + Math.sin(tempo / 90) * 0.04 + Math.sin(tempo / 237) * 0.06);
  }

  private textura(chave: string, canvas: HTMLCanvasElement) {
    if (this.textures.exists(chave)) this.textures.remove(chave);
    this.textures.addCanvas(chave, canvas);
    return chave;
  }

  /** Desenhos que não dependem do tamanho da tela são feitos uma vez só; as animações guardam referência a eles. */
  private figura(chave: string, desenhar: () => HTMLCanvasElement) {
    if (!this.textures.exists(chave)) this.textures.addCanvas(chave, desenhar());
    return chave;
  }

  private fixa(chave: string, canvas: HTMLCanvasElement, x: number, y: number) {
    return this.add.image(x, y, this.textura(chave, canvas)).setOrigin(0);
  }

  /** Registra a imagem para acompanhar o mouse conforme a profundidade. */
  private com<T extends { x: number }>(imagem: T, profundidade: number) {
    this.camadas.push({ imagem, x: imagem.x, profundidade });
    return imagem;
  }

  private camada(chave: string, canvas: HTMLCanvasElement, y: number, profundidade: number) {
    const faixa = this.add
      .tileSprite(-16, y, this.scale.width + 32, canvas.height, this.textura(chave, canvas))
      .setOrigin(0);
    return this.com(faixa, profundidade);
  }

  private serra(chave: string, y: number, profundidade: number, opcoes: Parameters<typeof paisagem.serra>[2]) {
    this.camada(chave, paisagem.serra(VOLTA, 150, opcoes), y, profundidade);
  }

  private faixaDeNuvens(chave: string, canvas: HTMLCanvasElement, y: number, ritmo: number) {
    const faixa = this.add.tileSprite(0, y, this.scale.width, canvas.height, this.textura(chave, canvas)).setOrigin(0);
    this.nuvens.push({ faixa, ritmo });
  }

  private criarEstrelas(largura: number, horizonte: number) {
    for (const [i, semente] of [3, 14].entries()) {
      const ceu = this.fixa(`estrelas-${i}`, paisagem.estrelas(largura, Math.round(horizonte * 0.62), semente), 0, 0);
      if (!this.parado) {
        this.tweens.add({ targets: ceu, alpha: 0.35, duration: 1900 + i * 1300, yoyo: true, repeat: -1, ease: "Stepped", easeParams: [4] });
      }
    }
  }

  private criarDragao(largura: number, horizonte: number) {
    const quadros = Array.from({ length: gente.QUADROS_DO_DRAGAO }, (_, i) => ({
      key: this.figura(`dragao-${i}`, () => gente.dragao(i)),
    }));
    if (!this.anims.exists("voar")) this.anims.create({ key: "voar", frames: quadros, frameRate: 8, repeat: -1 });
    const y = horizonte - 62;
    this.dragao = this.add.sprite(largura * 0.8, y, "dragao-1");
    if (this.parado) return;
    this.dragao.play("voar");
    this.tweens.add({ targets: this.dragao, y: y + 9, duration: 3100, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    const cruzar = (de: number) => {
      this.dragao.x = de;
      this.tweens.add({
        targets: this.dragao,
        x: -60,
        duration: ((de + 60) / 15) * 1000,
        onComplete: () => this.time.delayedCall(9000, () => cruzar(largura + 60)),
      });
    };
    cruzar(largura * 0.8);
  }

  private criarAcampamento(largura: number, altura: number, terreno: number) {
    const x = Math.round(largura / 2);
    const y = altura - terreno;
    const { canvas, topo } = paisagem.barranco(largura, terreno + 8, x);
    this.fixa("barranco", canvas, 0, y - 8);
    const chao = (px: number) => y - 8 + topo(px);

    const por = (chave: string, desenhar: () => HTMLCanvasElement, dx: number, afundar = 1) =>
      this.add.image(x + dx, chao(x + dx) + afundar, this.figura(chave, desenhar)).setOrigin(0.5, 1);
    por("cajado", gente.cajado, -21, 0);
    por("maga", gente.maga, -33);
    por("lobo", gente.lobo, -54);
    por("guardiao", gente.guardiao, 31);
    por("cacador", gente.cacador, 51);

    const chamas = Array.from({ length: gente.QUADROS_DO_FOGO }, (_, i) => ({
      key: this.figura(`fogo-${i}`, () => gente.fogo(i)),
    }));
    if (!this.anims.exists("queimar")) this.anims.create({ key: "queimar", frames: chamas, frameRate: 9, repeat: -1 });
    const fogueira = this.add.sprite(x, chao(x) + 7, "fogo-0").setOrigin(0.5, 1);
    this.clarao = this.add
      .image(x, chao(x) - 4, this.figura("clarao", paisagem.clarao))
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.3);
    if (this.parado) return;
    fogueira.play("queimar");

    if (!this.textures.exists("fagulha")) {
      const fagulha = this.textures.createCanvas("fagulha", 1, 1);
      const ctx = fagulha?.getContext();
      if (fagulha && ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, 1, 1);
        fagulha.refresh();
      }
    }
    this.add.particles(x, chao(x) - 6, "fagulha", {
      x: { min: -4, max: 4 },
      speedY: { min: -26, max: -12 },
      speedX: { min: -7, max: 9 },
      lifespan: { min: 1200, max: 3200 },
      alpha: { start: 1, end: 0 },
      tint: [0xffd76a, 0xffa040, 0xff6b3d],
      frequency: 170,
    });
  }

  private criarLetreiro(largura: number, horizonte: number) {
    const y = Math.round(horizonte * 0.38);
    const titulo = this.add.image(Math.round(largura / 2), y, this.figura("letreiro", gente.letreiro));
    if (this.parado) return;
    titulo.setAlpha(0).setY(y + 6);
    this.tweens.add({ targets: titulo, alpha: 1, y, duration: 900, ease: "Cubic.easeOut" });
  }
}

export const COR_DE_FUNDO = CEU[0];
