import * as Phaser from "phaser";
import type { Aparencia, Direcao, Ponto } from "@arrebol/shared";
import { chaveDe, COLUNAS, LINHAS, montarBoneco } from "../arte/boneco.ts";
import { type Roupa, Vestiario } from "./Vestiario.ts";

const LINHA: Record<Direcao, number> = { cima: 0, esquerda: 1, baixo: 2, direita: 3 };
const QUADROS_ANDANDO = 8;
/** Pixels andados por quadro: amarra os pés ao chão em qualquer velocidade. */
const PASSADA = 11;
/** Altura da sola dentro do quadro de 64. */
const SOLA = 61;
const ROUPAS_GUARDADAS = 16;

/** Um vestiário só por jogo, para as roupas prontas sobreviverem a uma troca de cena. */
function vestiarioDe(cena: Phaser.Scene): Vestiario {
  let vestiario = cena.registry.get("vestiario") as Vestiario | undefined;
  if (vestiario) return vestiario;
  const texturas = cena.game.textures;
  vestiario = new Vestiario({
    guardar: ROUPAS_GUARDADAS,
    chaveDe,
    jogarFora: (chave) => texturas.remove(chave),
    montar: async (aparencia) => {
      const { chave, canvas, celula } = await montarBoneco(aparencia);
      const textura = texturas.addCanvas(chave, canvas);
      for (let i = 0; textura && i < COLUNAS * LINHAS; i++) {
        textura.add(i, 0, (i % COLUNAS) * celula, Math.floor(i / COLUNAS) * celula, celula, celula);
      }
      return { chave, celula };
    },
  });
  cena.registry.set("vestiario", vestiario);
  return vestiario;
}

/** Um personagem na tela. Só desenha: quem decide onde ele está são as regras em `@arrebol/shared`. */
export class Personagem {
  readonly desenho: Phaser.GameObjects.Image;
  private readonly vestiario: Vestiario;
  private roupa: Roupa | null = null;
  private andado = 0;
  private anterior: Ponto | null = null;
  private pedido = 0;

  constructor(cena: Phaser.Scene) {
    this.vestiario = vestiarioDe(cena);
    this.desenho = cena.add.image(0, 0, "__DEFAULT").setVisible(false);
  }

  async vestir(aparencia: Aparencia): Promise<void> {
    const vez = ++this.pedido;
    const roupa = await this.vestiario.pegar(aparencia);
    // Trocas rápidas: só a última roupa pedida vale.
    if (vez !== this.pedido) return this.vestiario.largar(roupa.chave);
    const antiga = this.roupa;
    this.roupa = roupa;
    const sola = (roupa.celula - 64) / 2 + SOLA;
    this.desenho.setTexture(roupa.chave, 0).setOrigin(0.5, sola / roupa.celula).setVisible(true);
    if (antiga) this.vestiario.largar(antiga.chave);
  }

  atualizar(posicao: Ponto, direcao: Direcao, andando: boolean, tempo: number) {
    if (!this.roupa) return;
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

  destruir() {
    this.pedido += 1;
    this.desenho.destroy();
    if (this.roupa) this.vestiario.largar(this.roupa.chave);
    this.roupa = null;
  }
}
