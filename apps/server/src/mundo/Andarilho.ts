import {
  type Acerto, type Classe, type Corpo, corpoNovo, darPasso, type Direcao, type Entrada, type Lote, type Mapa, PASSO, PASSOS_POR_LOTE, type Ponto,
} from "@arrebol/shared";

/** Folga para relógios que não batem exatamente com o do servidor. */
const FOLGA = 1.04;
/** Tempo que dá para acumular parado e gastar quando uma rajada atrasada chega. */
const CREDITO_MAXIMO = 0.6;
/** Um segundo e meio de passos na fila. O que passar disso é descartado. */
const FILA_MAXIMA = 90;
/** A partir daqui a fila está atrasando a pessoa, e o servidor acelera um pouco para esvaziá-la. */
const FILA_CHEIA = PASSOS_POR_LOTE * 3;
/** Quem começa a andar espera juntar dois lotes, no máximo por estas batidas; assim um lote atrasado não vira tranco. */
const ESPERA_MAXIMA = 2;

/**
 * Como alguém está de verdade. Recebe pedidos de passo e só os cumpre conforme o
 * tempo real passa: mandar passos mais depressa não faz ninguém andar nem bater mais depressa.
 */
export class Andarilho {
  corpo: Corpo;
  /** Último passo já resolvido, cumprido ou descartado. */
  ultimo = 0;
  private recebido = 0;
  private fila: { entrada: Entrada; tempo: number }[] = [];
  private credito = CREDITO_MAXIMO;
  private espera = 0;
  /** Passou uma batida inteira sem ter o que fazer. Esvaziar a fila na conta certa não é o mesmo que ficar sem passos. */
  private ocioso = true;

  constructor(
    private readonly mapa: Mapa,
    inicio: Ponto,
    classe: Classe = "guardiao",
  ) {
    this.corpo = corpoNovo(inicio, classe);
  }

  get posicao(): Ponto {
    return { x: this.corpo.x, y: this.corpo.y };
  }

  set posicao({ x, y }: Ponto) {
    this.corpo = { ...this.corpo, x, y };
  }

  get direcao(): Direcao {
    return this.corpo.direcao;
  }

  set direcao(direcao: Direcao) {
    this.corpo = { ...this.corpo, direcao };
  }

  receber({ entradas, tempo }: Lote) {
    if (this.ocioso && entradas.length > 0) {
      this.ocioso = false;
      this.espera = ESPERA_MAXIMA;
    }
    entradas.forEach((entrada, i) => {
      if (entrada.seq <= this.recebido) return;
      this.recebido = entrada.seq;
      this.fila.push({ entrada, tempo: tempo - (entradas.length - 1 - i) * PASSO * 1000 });
    });
    const sobra = this.fila.length - FILA_MAXIMA;
    if (sobra > 0) this.ultimo = this.fila.splice(0, sobra).at(-1)?.entrada.seq ?? this.ultimo;
  }

  /** Uma batida do mundo. `aoPassar` recebe cada passo já dado, com o relógio que a pessoa tinha nele. */
  avancar(segundos: number, aoPassar?: (acertos: readonly Acerto[], tempo: number) => void) {
    this.credito = Math.min(CREDITO_MAXIMO, this.credito + segundos * FOLGA);
    if (this.fila.length === 0) {
      this.ocioso = true;
      return;
    }
    if (this.espera > 0 && this.fila.length < PASSOS_POR_LOTE * 2) {
      this.espera -= 1;
      return;
    }
    this.espera = 0;
    const normal = Math.max(1, Math.round(segundos / PASSO));
    const extra = this.fila.length > FILA_CHEIA ? Math.ceil((this.fila.length - FILA_CHEIA) / 4) : 0;
    for (let i = 0; i < normal + extra && this.credito >= PASSO; i++) {
      const proximo = this.fila.shift();
      if (!proximo) return;
      this.credito -= PASSO;
      const { corpo, acertos } = darPasso(this.mapa, this.corpo, proximo.entrada);
      this.corpo = corpo;
      this.ultimo = proximo.entrada.seq;
      aoPassar?.(acertos, proximo.tempo);
    }
  }

  /** A conexão caiu: o que estava na fila não vale mais. */
  parar() {
    this.fila = [];
    this.ultimo = this.recebido;
  }
}
