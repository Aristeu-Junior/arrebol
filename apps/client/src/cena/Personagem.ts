import * as Phaser from "phaser";
import type { Aparencia, Direcao, Ponto } from "@arrebol/shared";
import { type Boneco, COLUNAS, LINHAS, montarBoneco } from "../arte/boneco.ts";

const LINHA: Record<Direcao, number> = { cima: 0, esquerda: 1, baixo: 2, direita: 3 };
const QUADROS_ANDANDO = 8;
/** Pixels andados por quadro: amarra os pés ao chão em qualquer velocidade. */
const PASSADA = 11;
/** Altura da sola dentro do quadro de 64. */
const SOLA = 61;

/** Um personagem na tela. Só desenha: quem decide onde ele está são as regras em `@arrebol/shared`. */
export class Personagem {
  readonly desenho: Phaser.GameObjects.Image;
  private boneco: Boneco | null = null;
  private andado = 0;
  private anterior: Ponto | null = null;
  private pedido = 0;

  constructor(private readonly cena: Phaser.Scene) {
    this.desenho = cena.add.image(0, 0, "__DEFAULT").setVisible(false);
  }

  async vestir(aparencia: Aparencia): Promise<void> {
    const vez = ++this.pedido;
    const boneco = await montarBoneco(aparencia);
    // Trocas rápidas: só a última roupa pedida vale.
    if (vez !== this.pedido || !this.desenho.scene) return;
    const antiga = this.boneco?.chave;
    if (!this.cena.textures.exists(boneco.chave)) {
      const textura = this.cena.textures.addCanvas(boneco.chave, boneco.canvas);
      for (let i = 0; textura && i < COLUNAS * LINHAS; i++) {
        textura.add(i, 0, (i % COLUNAS) * boneco.celula, Math.floor(i / COLUNAS) * boneco.celula, boneco.celula, boneco.celula);
      }
    }
    this.boneco = boneco;
    const sola = (boneco.celula - 64) / 2 + SOLA;
    this.desenho.setTexture(boneco.chave, 0).setOrigin(0.5, sola / boneco.celula).setVisible(true);
    if (antiga && antiga !== boneco.chave) this.cena.textures.remove(antiga);
  }

  atualizar(posicao: Ponto, direcao: Direcao, andando: boolean, tempo: number) {
    if (!this.boneco) return;
    if (andando && this.anterior) this.andado += Math.hypot(posicao.x - this.anterior.x, posicao.y - this.anterior.y);
    if (!andando) this.andado = 0;
    this.anterior = posicao;
    // Parado, respira devagar entre os dois quadros de descanso.
    const coluna = andando ? 1 + (Math.floor(this.andado / PASSADA) % QUADROS_ANDANDO) : 9 + (tempo % 1600 < 1150 ? 0 : 1);
    this.desenho
      .setFrame(LINHA[direcao] * COLUNAS + coluna)
      .setPosition(Math.round(posicao.x), Math.round(posicao.y))
      .setDepth(posicao.y);
  }
}
