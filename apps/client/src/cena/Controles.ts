import * as Phaser from "phaser";
import { APARAR, POR_PAGINA, TAMANHO_DA_BARRA, acharCaminho, type Direcao, type Mapa, type Ponto, RUMO_DA_DIRECAO } from "@arrebol/shared";
import { luta } from "../jogo/luta.ts";
import { acaoDa, type AcaoDeTecla, LUTA_DA_ACAO, teclas } from "../jogo/teclas.ts";

const PERTO = 3;
/** Depois de usar as teclas de andar, o toque no chão ataca em vez de andar, por este tempo. */
const MODO_TECLADO_MS = 6000;
/** Distância em que a mira do toque e do teclado gruda num inimigo. */
const ALCANCE_DA_AJUDA = 270;
const ENTRE_CAMINHOS_MS = 280;
/** Mouse parado há mais tempo que isto não serve de mira. */
const MOUSE_ESQUECIDO_MS = 6000;

/** Enquanto se escreve numa caixa de texto, as letras não mexem o personagem. */
const escrevendo = () => document.activeElement instanceof HTMLInputElement;

export interface Arena {
  /** Inimigo debaixo de um ponto do mundo. */
  inimigoEm: (ponto: Ponto) => string | null;
  maisPerto: (de: Ponto, alcance: number) => string | null;
  /** O inimigo seguinte ao atual, do mais perto para o mais longe. */
  proximo: (de: Ponto, alcance: number, atual: string | null) => string | null;
  /** Onde o inimigo está, ou null se morreu ou sumiu. */
  onde: (id: string) => Ponto | null;
  /** Até onde o golpe comum da arma chega. */
  alcance: () => number;
  agir: (qual: number, mira: Ponto) => void;
  /** Morador debaixo de um ponto do mundo. Com `soAoAlcance`, só vale quem já está ao alcance da voz. */
  moradorEm: (ponto: Ponto, soAoAlcance?: boolean) => Ponto | null;
}

/** Com as fileiras trocadas, as teclas de uma valem pela outra. */
const naPagina = (qual: number) => (luta.ler().pagina === 0 || qual === 0 || qual >= TAMANHO_DA_BARRA ? qual : qual <= POR_PAGINA ? qual + POR_PAGINA : qual - POR_PAGINA);

/** Junta teclado, clique e toque: para que lado o personagem quer ir e que golpe quer dar. */
export class Controles {
  /** Inimigo que a pessoa escolheu. Corre até ele e bate sozinho até ele cair ou ela fazer outra coisa. */
  alvo: string | null = null;
  /** Escolhido com a tecla de alvo: mira nele, mas não corre atrás nem o larga ao andar. */
  private soMarcado = false;
  private escolhidoEm = 0;
  private readonly apertadas = new Set<string>();
  private caminho: Ponto[] = [];
  private melhorDistancia = Infinity;
  private semAvancar = 0;
  private ultimoPedido = 0;
  private ultimaTecla = -Infinity;
  private clicado: { ponto: Ponto; direito: boolean; toque: boolean } | null = null;
  /** O botão ou o dedo está preso num ataque, e não numa caminhada. */
  private atacando = false;
  private direcao: Direcao = "baixo";

  constructor(
    private readonly cena: Phaser.Scene,
    private readonly mapa: Mapa,
    private readonly arena: Arena,
    private readonly aoMarcar: (ponto: Ponto) => void,
  ) {
    cena.input.mouse?.disableContextMenu();
    // Um clique rápido começa e acaba entre dois quadros: guarda o ponto para não perdê-lo.
    // Dois ponteiros a mais: um dedo anda enquanto o outro aperta os golpes.
    cena.input.addPointer(2);
    cena.input.on(Phaser.Input.Events.POINTER_DOWN, (ponteiro: Phaser.Input.Pointer) => {
      if (ponteiro.downElement !== cena.game.canvas) return;
      this.clicado = { ponto: { x: ponteiro.worldX, y: ponteiro.worldY }, direito: ponteiro.rightButtonDown(), toque: ponteiro.wasTouch };
    });
    const aoApertar = (evento: KeyboardEvent) => {
      if (escrevendo() || evento.ctrlKey || evento.metaKey || evento.altKey) return;
      const acao = acaoDa(evento.code);
      if (!acao) return;
      // Tab mudaria o foco e espaço rolaria a página; com um botão em foco, a tecla é dele.
      const noBotao = document.activeElement instanceof HTMLButtonElement;
      if (noBotao && (evento.code === "Space" || evento.code === "Tab")) return;
      evento.preventDefault();
      this.apertadas.add(evento.code);
      if (evento.repeat) return;
      const qual = LUTA_DA_ACAO[acao];
      if (qual !== undefined) this.pedir(naPagina(qual));
      if (acao === "pagina" && luta.ler().abertos > POR_PAGINA + 1) luta.mudar({ pagina: luta.ler().pagina === 0 ? 1 : 0 });
      if (acao === "alvo") this.marcarProximo();
    };
    const aoSoltar = (evento: KeyboardEvent) => this.apertadas.delete(evento.code);
    // Trocar de janela com uma tecla apertada a deixaria presa.
    const soltarTudo = () => this.apertadas.clear();
    window.addEventListener("keydown", aoApertar);
    window.addEventListener("keyup", aoSoltar);
    window.addEventListener("blur", soltarTudo);
    this.destruir = () => {
      window.removeEventListener("keydown", aoApertar);
      window.removeEventListener("keyup", aoSoltar);
      window.removeEventListener("blur", soltarTudo);
    };
  }

  readonly destruir: () => void;

  private posicao: Ponto = { x: 0, y: 0 };

  private apertada(acao: AcaoDeTecla) {
    return teclas.ler()[acao].some((codigo) => this.apertadas.has(codigo));
  }

  private marcarProximo() {
    this.alvo = this.arena.proximo(this.posicao, ALCANCE_DA_AJUDA * 1.3, this.alvo);
    this.soMarcado = true;
    this.caminho = [];
  }

  /** Um golpe do kit ou a esquiva, pela tecla ou pelo botão na tela. */
  pedir(qual: number) {
    this.arena.agir(qual, this.mira());
  }

  /**
   * Com mouse, mira no cursor. Com toque ou só teclado, no inimigo escolhido ou no mais perto.
   * Quem tocou num inimigo e não mexeu o mouse quer acertar o inimigo, mesmo que ele tenha andado.
   */
  private mira(): Ponto {
    if (this.soMarcado && this.alvo) return this.miraNoMaisPerto();
    const ponteiro = this.cena.input.activePointer;
    if (this.alvo && ponteiro.moveTime < this.escolhidoEm + 80) return this.miraNoMaisPerto();
    const comMouse = !ponteiro.wasTouch && ponteiro.moveTime > 0 && performance.now() - Math.max(ponteiro.moveTime, ponteiro.downTime) < MOUSE_ESQUECIDO_MS;
    if (comMouse) {
      ponteiro.updateWorldPoint(this.cena.cameras.main);
      return { x: ponteiro.worldX, y: ponteiro.worldY };
    }
    return this.miraNoMaisPerto();
  }

  private miraNoMaisPerto(): Ponto {
    const id = this.alvo ?? this.arena.maisPerto(this.posicao, ALCANCE_DA_AJUDA);
    const { x, y } = RUMO_DA_DIRECAO[this.direcao];
    return (id && this.arena.onde(id)) || { x: this.posicao.x + x * 60, y: this.posicao.y + y * 60 };
  }

  private irPara(ate: Ponto, marcar = true) {
    const caminho = acharCaminho(this.mapa, this.posicao, ate);
    this.caminho = caminho ?? [];
    this.melhorDistancia = Infinity;
    this.semAvancar = 0;
    const fim = caminho?.at(-1);
    if (fim && marcar) this.aoMarcar(fim);
  }

  private parar() {
    this.caminho = [];
    if (!this.soMarcado) this.alvo = null;
  }

  /** Lê tudo uma vez por passo e devolve para que lado andar. */
  ler(posicao: Ponto, direcao: Direcao, tempo: number, delta: number): Ponto {
    this.posicao = posicao;
    this.direcao = direcao;
    const ocupado = escrevendo();
    const teclado = ocupado ? { x: 0, y: 0 } : {
      x: Number(this.apertada("direita")) - Number(this.apertada("esquerda")),
      y: Number(this.apertada("baixo")) - Number(this.apertada("cima")),
    };
    const andandoPeloTeclado = teclado.x !== 0 || teclado.y !== 0;
    if (andandoPeloTeclado) {
      this.ultimaTecla = tempo;
      this.parar();
    }
    this.lerPonteiro(tempo);
    if (!ocupado && this.apertada("golpe")) this.arena.agir(0, this.miraNoMaisPerto());
    if (andandoPeloTeclado) return teclado;
    if (this.alvo) this.perseguir(this.alvo, tempo);
    return this.seguirCaminho(delta);
  }

  private lerPonteiro(tempo: number) {
    const { canvas } = this.cena.game;
    const { pointers, activePointer } = this.cena.input.manager;
    const ponteiro = pointers.find((p) => p.isDown && p.downElement === canvas) ?? activePointer;
    const modoTeclado = tempo - this.ultimaTecla < MODO_TECLADO_MS;
    if (this.clicado) {
      const { ponto, direito, toque } = this.clicado;
      this.clicado = null;
      this.ultimoPedido = tempo;
      const inimigo = this.arena.inimigoEm(ponto);
      const morador = inimigo || direito ? null : this.arena.moradorEm(ponto, !toque);
      if (morador) {
        // Conversa vale mais que golpe e que caminhada.
        this.atacando = false;
        if (toque) this.soMarcado = false;
        this.parar();
        if (toque) this.irPara({ x: morador.x, y: morador.y + 34 });
        this.ultimoPedido = Infinity;
        return;
      }
      if (direito) {
        // Esquerdo bate, direito apara: a defesa fica debaixo do outro dedo.
        this.atacando = false;
        this.arena.agir(APARAR, ponto);
      } else if (!toque) {
        // Com mouse, o botão esquerdo só bate para onde o cursor aponta; não anda nem persegue.
        this.atacando = true;
        this.parar();
        this.arena.agir(0, ponto);
      } else if (modoTeclado) {
        this.atacando = true;
        this.caminho = [];
        this.arena.agir(0, ponto);
      } else if (inimigo) {
        this.atacando = true;
        this.caminho = [];
        this.soMarcado = false;
        this.alvo = inimigo;
        this.escolhidoEm = performance.now();
      } else {
        this.atacando = false;
        this.soMarcado = false;
        this.parar();
        this.irPara(ponto);
      }
    }
    if (!ponteiro.isDown || ponteiro.downElement !== canvas) {
      this.atacando = false;
      this.ultimoPedido = Math.min(this.ultimoPedido, tempo);
      return;
    }
    if (this.atacando) {
      if (this.alvo && !this.soMarcado) return;
      // Segurar o botão continua batendo para onde o ponteiro estiver.
      ponteiro.updateWorldPoint(this.cena.cameras.main);
      this.arena.agir(0, { x: ponteiro.worldX, y: ponteiro.worldY });
    } else if (ponteiro.wasTouch && tempo - this.ultimoPedido > 220) {
      // Segurar o dedo no chão faz o personagem seguir o toque.
      this.ultimoPedido = tempo;
      ponteiro.updateWorldPoint(this.cena.cameras.main);
      this.irPara({ x: ponteiro.worldX, y: ponteiro.worldY });
    }
  }

  private perseguir(id: string, tempo: number) {
    const onde = this.arena.onde(id);
    if (!onde) {
      this.soMarcado = false;
      this.parar();
      return;
    }
    if (Math.hypot(onde.x - this.posicao.x, onde.y - this.posicao.y) <= this.arena.alcance()) {
      this.caminho = [];
      this.arena.agir(0, onde);
    } else if (!this.soMarcado && tempo - this.ultimoPedido > ENTRE_CAMINHOS_MS) {
      this.ultimoPedido = tempo;
      this.irPara(onde, false);
    }
  }

  private seguirCaminho(delta: number): Ponto {
    const { posicao } = this;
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
