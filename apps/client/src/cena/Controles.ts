import * as Phaser from "phaser";
import { acharCaminho, type Mapa, type Ponto } from "@arrebol/shared";

const PERTO = 3;

/** Enquanto se escreve numa caixa de texto, as letras não mexem o personagem. */
const escrevendo = () => document.activeElement instanceof HTMLInputElement;

/** Junta teclado, clique e toque numa coisa só: para que lado o personagem quer ir. */
export class Controles {
  private readonly teclas: Record<"cima" | "baixo" | "esquerda" | "direita", Phaser.Input.Keyboard.Key[]>;
  private caminho: Ponto[] = [];
  private melhorDistancia = Infinity;
  private semAvancar = 0;
  private ultimoPedido = 0;
  private clicado: Ponto | null = null;

  constructor(
    private readonly cena: Phaser.Scene,
    private readonly mapa: Mapa,
    private readonly aoMarcar: (ponto: Ponto) => void,
  ) {
    // Um clique rápido começa e acaba entre dois quadros: guarda o ponto para não perdê-lo.
    cena.input.on(Phaser.Input.Events.POINTER_DOWN, (ponteiro: Phaser.Input.Pointer) => {
      this.clicado = { x: ponteiro.worldX, y: ponteiro.worldY };
    });
    const { W, A, S, D, UP, DOWN, LEFT, RIGHT } = Phaser.Input.Keyboard.KeyCodes;
    const tecla = (codigo: number) => {
      const nova = cena.input.keyboard?.addKey(codigo, false);
      if (!nova) throw new Error("Teclado indisponível.");
      return nova;
    };
    this.teclas = {
      cima: [tecla(W), tecla(UP)],
      baixo: [tecla(S), tecla(DOWN)],
      esquerda: [tecla(A), tecla(LEFT)],
      direita: [tecla(D), tecla(RIGHT)],
    };
  }

  private apertada(nome: keyof Controles["teclas"]) {
    return this.teclas[nome].some((t) => t.isDown);
  }

  irPara(de: Ponto, ate: Ponto) {
    const caminho = acharCaminho(this.mapa, de, ate);
    this.caminho = caminho ?? [];
    this.melhorDistancia = Infinity;
    this.semAvancar = 0;
    const fim = caminho?.at(-1);
    if (fim) this.aoMarcar(fim);
  }

  ler(posicao: Ponto, tempo: number, delta: number): Ponto {
    const teclado = escrevendo() ? { x: 0, y: 0 } : {
      x: Number(this.apertada("direita")) - Number(this.apertada("esquerda")),
      y: Number(this.apertada("baixo")) - Number(this.apertada("cima")),
    };
    if (teclado.x !== 0 || teclado.y !== 0) {
      this.caminho = [];
      this.clicado = null;
      return teclado;
    }

    if (this.clicado) {
      this.irPara(posicao, this.clicado);
      this.clicado = null;
      this.ultimoPedido = tempo;
    }
    // Segurar o botão ou o dedo faz o personagem seguir o ponteiro.
    const ponteiro = this.cena.input.activePointer;
    if (ponteiro.isDown && ponteiro.downElement === this.cena.game.canvas && tempo - this.ultimoPedido > 220) {
      this.ultimoPedido = tempo;
      ponteiro.updateWorldPoint(this.cena.cameras.main);
      this.irPara(posicao, { x: ponteiro.worldX, y: ponteiro.worldY });
    }

    while (this.caminho[0] && Math.hypot(this.caminho[0].x - posicao.x, this.caminho[0].y - posicao.y) < PERTO) {
      this.caminho.shift();
      this.melhorDistancia = Infinity;
    }
    const alvo = this.caminho[0];
    if (!alvo) return { x: 0, y: 0 };
    const distancia = Math.hypot(alvo.x - posicao.x, alvo.y - posicao.y);
    // Se algo travar o avanço, desiste em vez de andar parado contra a parede.
    this.semAvancar = distancia < this.melhorDistancia - 0.2 ? 0 : this.semAvancar + delta;
    this.melhorDistancia = Math.min(this.melhorDistancia, distancia);
    if (this.semAvancar > 400) this.caminho = [];
    return { x: (alvo.x - posicao.x) / distancia, y: (alvo.y - posicao.y) / distancia };
  }
}
