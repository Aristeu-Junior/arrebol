import * as Phaser from "phaser";
import {
  APARAR, type Animacao, type Aparencia, type Classe, type Direcao, DURACAO_DO_PULO, ESQUIVA, habilidade, JANELA_DO_APARAR, kitDaClasse, PASSO, type NomeDeHabilidade, type Ponto, PULO,
} from "@arrebol/shared";
import { chaveDe, COLUNAS, type Golpe, montarBoneco, type Movimento } from "../arte/boneco.ts";
import { movimentoDaArma } from "../arte/camadas.ts";
import { type Roupa, Vestiario } from "./Vestiario.ts";

const LINHA: Record<Direcao, number> = { cima: 0, esquerda: 1, baixo: 2, direita: 3 };
const QUADROS_ANDANDO = 8;
/** Pixels andados por quadro: amarra os pés ao chão em qualquer velocidade. */
const PASSADA = 11;
/** Altura da sola dentro do quadro de 64. */
const SOLA = 61;
const ROUPAS_GUARDADAS = 28;
/** Quadro em que a lâmina, o cajado ou a corda chegam ao ponto do golpe. */
const QUADRO_DO_ACERTO: Record<Exclude<Golpe, "queda">, number> = { corte: 3, estocada: 4, disparo: 9 };
const QUEDA_MS = 520;
const CLARAO_MS = 90;
const ESQUIVA_MS = 230;
const PULO_MS = DURACAO_DO_PULO * PASSO * 1000;
const ALTURA_DO_PULO = 18;

interface Pedido {
  aparencia: Aparencia;
  movimento: Movimento;
}

/** Um vestiário só por jogo, para as roupas prontas sobreviverem a uma troca de cena. */
function vestiarioDe(cena: Phaser.Scene): Vestiario<Pedido> {
  let vestiario = cena.registry.get("vestiario") as Vestiario<Pedido> | undefined;
  if (vestiario) return vestiario;
  const texturas = cena.game.textures;
  vestiario = new Vestiario<Pedido>({
    guardar: ROUPAS_GUARDADAS,
    chaveDe: ({ aparencia, movimento }) => chaveDe(aparencia, movimento),
    jogarFora: (chave) => texturas.remove(chave),
    montar: async ({ aparencia, movimento }) => {
      const { chave, canvas, celula, quadros, linhas } = await montarBoneco(aparencia, movimento);
      const textura = texturas.addCanvas(chave, canvas);
      for (let i = 0; textura && i < quadros * linhas; i++) {
        textura.add(i, 0, (i % quadros) * celula, Math.floor(i / quadros) * celula, celula, celula);
      }
      return { chave, celula, quadros };
    },
  });
  cena.registry.set("vestiario", vestiario);
  return vestiario;
}

interface GolpeEmCurso {
  movimento: Exclude<Golpe, "queda">;
  inicio: number;
  acerto: number;
  dura: number;
  /** Roda o corpo inteiro enquanto golpeia. */
  gira: boolean;
}

/** Um personagem na tela. Só desenha: quem decide onde ele está são as regras em `@arrebol/shared`. */
export class Personagem {
  readonly desenho: Phaser.GameObjects.Image;
  private readonly vestiario: Vestiario<Pedido>;
  private roupa: Roupa | null = null;
  private vestida: Aparencia | null = null;
  /** Folhas de luta desta roupa, montadas quando fazem falta. */
  private folhas = new Map<Golpe, Roupa | null>();
  private andado = 0;
  private anterior: Ponto | null = null;
  private pedido = 0;
  private golpe: GolpeEmCurso | null = null;
  private caiuEm: number | null = null;
  private clarao = 0;
  private esquivandoAte = 0;
  private ultimoRastro = 0;
  private pulouEm = -Infinity;
  private seguraAte = 0;
  private sombra: Phaser.GameObjects.Ellipse | null = null;
  /** Pele de pedra: o corpo inteiro fica cinza. */
  petrificado = false;

  constructor(private readonly cena: Phaser.Scene) {
    this.vestiario = vestiarioDe(cena);
    this.desenho = cena.add.image(0, 0, "__DEFAULT").setVisible(false);
  }

  async vestir(aparencia: Aparencia): Promise<void> {
    const vez = ++this.pedido;
    const roupa = await this.vestiario.pegar({ aparencia, movimento: "andar" });
    // Trocas rápidas: só a última roupa pedida vale.
    if (vez !== this.pedido) return this.vestiario.largar(roupa.chave);
    const antiga = this.roupa;
    this.largarFolhas();
    this.roupa = roupa;
    this.vestida = aparencia;
    this.mostrar(roupa, 0);
    this.desenho.setVisible(true);
    if (antiga) this.vestiario.largar(antiga.chave);
  }

  /** Deixa o golpe da arma pronto, para o primeiro ataque já sair desenhado. */
  aquecer(classe: Classe) {
    for (const nome of kitDaClasse(classe)) this.folha(this.movimentoDe(habilidade(nome).animacao));
  }

  private movimentoDe(animacao: Animacao): Animacao {
    return this.vestida ? movimentoDaArma(this.vestida, animacao) : animacao;
  }

  /** `ritmo` acelera o golpe comum. */
  golpear(qual: number, nome: NomeDeHabilidade | null, agora: number, ritmo = 1) {
    if (qual === PULO) {
      this.pulouEm = agora;
      return;
    }
    if (qual === ESQUIVA) {
      this.golpe = null;
      this.esquivandoAte = agora + ESQUIVA_MS;
      return;
    }
    if (qual === APARAR) {
      // A arma sobe e fica: o gesto para antes de descer, porque aparar não é bater.
      const movimento = this.movimentoDe("corte");
      const dura = JANELA_DO_APARAR * PASSO * 1000;
      this.folha(movimento);
      this.golpe = { movimento, inicio: agora, acerto: dura * 1.15, dura, gira: false };
      return;
    }
    if (!nome) return;
    const { animacao, duracao, acerto, avanco } = habilidade(nome);
    const umPasso = (PASSO * 1000) / (qual === 0 ? ritmo : 1);
    if (avanco?.protege) this.esquivandoAte = agora + avanco.passos * umPasso;
    const movimento = this.movimentoDe(animacao);
    this.folha(movimento);
    this.golpe = { movimento, inicio: agora, acerto: acerto * umPasso, dura: duracao * umPasso, gira: nome === "redemoinho" || nome === "corte-rubro" };
  }

  /** Prende o gesto no lugar por um instante: é o que faz um golpe forte parecer pesado. */
  segurar(ms: number, agora: number) {
    if (!this.golpe || agora < this.seguraAte) return;
    this.golpe.inicio += ms;
    this.seguraAte = agora + ms;
  }

  piscar(agora: number) {
    this.clarao = agora + CLARAO_MS;
  }

  atualizar(posicao: Ponto, direcao: Direcao, andando: boolean, agora: number, vivo = true) {
    if (!this.roupa) return;
    if (andando && this.anterior) this.andado += Math.hypot(posicao.x - this.anterior.x, posicao.y - this.anterior.y);
    if (!andando) this.andado = 0;
    this.anterior = posicao;
    this.caiuEm = vivo ? null : (this.caiuEm ?? agora);
    if (!vivo) this.golpe = null;
    if (this.golpe && agora - this.golpe.inicio >= this.golpe.dura) this.golpe = null;

    if (!this.desenharQueda(agora) && !this.desenharGolpe(direcao, agora)) {
      // Parado, respira devagar entre os dois quadros de descanso.
      const coluna = andando ? 1 + (Math.floor(this.andado / PASSADA) % QUADROS_ANDANDO) : 9 + (agora % 1600 < 1150 ? 0 : 1);
      this.mostrar(this.roupa, LINHA[direcao] * COLUNAS + coluna);
    }
    const noAr = (agora - this.pulouEm) / PULO_MS;
    const altura = noAr < 1 ? Math.round(Math.sin(Math.PI * noAr) * ALTURA_DO_PULO) : 0;
    this.sombrear(posicao, altura);
    this.desenho.setPosition(Math.round(posicao.x), Math.round(posicao.y) - altura).setDepth(posicao.y);
    if (agora < this.clarao) this.desenho.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else if (this.petrificado) this.desenho.setTint(0xa8a49a).setTintMode(Phaser.TintModes.MULTIPLY);
    else if (this.desenho.isTinted) this.desenho.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    if (agora < this.esquivandoAte && agora - this.ultimoRastro > 40) this.deixarRastro(agora);
  }

  /** No ar, a sombra fica no chão e encolhe: é ela que diz onde o personagem vai cair. */
  private sombrear({ x, y }: Ponto, altura: number) {
    if (altura === 0) {
      this.sombra?.setVisible(false);
      return;
    }
    this.sombra ??= this.cena.add.ellipse(0, 0, 24, 9, 0x17112b, 0.45);
    this.sombra.setVisible(true).setPosition(Math.round(x), Math.round(y)).setDepth(y - 1).setScale(1 - altura / 50);
  }

  destruir() {
    this.pedido += 1;
    this.sombra?.destroy();
    this.desenho.destroy();
    this.largarFolhas();
    if (this.roupa) this.vestiario.largar(this.roupa.chave);
    this.roupa = null;
  }

  private mostrar(roupa: Roupa, quadro: number) {
    const sola = (roupa.celula - 64) / 2 + SOLA;
    this.desenho.setTexture(roupa.chave, quadro).setOrigin(0.5, sola / roupa.celula);
  }

  private desenharGolpe(direcao: Direcao, agora: number): boolean {
    const { golpe } = this;
    const folha = golpe && this.folha(golpe.movimento);
    if (!golpe || !folha) return false;
    const t = Math.max(agora, this.seguraAte) - golpe.inicio;
    const alto = QUADRO_DO_ACERTO[golpe.movimento];
    const quadro =
      t < golpe.acerto ? (t / golpe.acerto) * alto : alto + ((t - golpe.acerto) / Math.max(1, golpe.dura - golpe.acerto)) * (folha.quadros - alto);
    // Girando, passa pelas quatro direções durante o golpe.
    const linha = golpe.gira ? [2, 1, 0, 3][Math.floor((t / golpe.dura) * 8) % 4] ?? 2 : LINHA[direcao];
    this.mostrar(folha, linha * folha.quadros + Math.min(folha.quadros - 1, Math.floor(quadro)));
    return true;
  }

  private desenharQueda(agora: number): boolean {
    if (this.caiuEm === null) return false;
    const folha = this.folha("queda");
    if (!folha) return false;
    this.mostrar(folha, Math.min(folha.quadros - 1, Math.floor(((agora - this.caiuEm) / QUEDA_MS) * folha.quadros)));
    return true;
  }

  /** A folha pronta, ou null enquanto ela é montada. */
  private folha(golpe: Golpe): Roupa | null {
    const pronta = this.folhas.get(golpe);
    if (pronta !== undefined || !this.vestida) return pronta ?? null;
    this.folhas.set(golpe, null);
    const { folhas } = this;
    this.vestiario.pegar({ aparencia: this.vestida, movimento: golpe }).then(
      (roupa) => {
        // Trocou de roupa enquanto esperava: esta folha não serve mais.
        if (folhas === this.folhas && this.roupa) folhas.set(golpe, roupa);
        else this.vestiario.largar(roupa.chave);
      },
      (erro: unknown) => {
        console.warn("Um movimento de luta não carregou.", erro);
        setTimeout(() => folhas.delete(golpe), 4000);
      },
    );
    return null;
  }

  private largarFolhas() {
    for (const folha of this.folhas.values()) if (folha) this.vestiario.largar(folha.chave);
    this.folhas = new Map();
  }

  private deixarRastro(agora: number) {
    this.ultimoRastro = agora;
    const { x, y, originX, originY, depth, texture, frame } = this.desenho;
    const sombra = this.cena.add.image(x, y, texture.key, frame.name).setOrigin(originX, originY).setDepth(depth - 1).setAlpha(0.4).setTint(0xa9c8ff);
    this.cena.tweens.add({ targets: sombra, alpha: 0, duration: 220, onComplete: () => sombra.destroy() });
  }
}
