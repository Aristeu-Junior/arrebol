import { andar, type Direcao, type Entrada, intencaoDe, type Mapa, olhar, PASSO, PASSOS_POR_LOTE, type Ponto } from "@arrebol/shared";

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
 * Onde alguém está de verdade. Recebe pedidos de passo e só os cumpre conforme o
 * tempo real passa: mandar passos mais depressa não faz ninguém andar mais depressa.
 */
export class Andarilho {
  posicao: Ponto;
  direcao: Direcao = "baixo";
  /** Último passo já resolvido, cumprido ou descartado. */
  ultimo = 0;
  private recebido = 0;
  private fila: Entrada[] = [];
  private credito = CREDITO_MAXIMO;
  private espera = 0;

  constructor(
    private readonly mapa: Mapa,
    inicio: Ponto,
  ) {
    this.posicao = inicio;
  }

  receber(entradas: readonly Entrada[]) {
    if (this.fila.length === 0) this.espera = ESPERA_MAXIMA;
    for (const entrada of entradas) {
      if (entrada.seq <= this.recebido) continue;
      this.recebido = entrada.seq;
      this.fila.push(entrada);
    }
    const sobra = this.fila.length - FILA_MAXIMA;
    if (sobra > 0) this.ultimo = this.fila.splice(0, sobra).at(-1)?.seq ?? this.ultimo;
  }

  /** Uma batida do mundo. */
  avancar(segundos: number) {
    this.credito = Math.min(CREDITO_MAXIMO, this.credito + segundos * FOLGA);
    if (this.espera > 0 && this.fila.length < PASSOS_POR_LOTE * 2) {
      this.espera -= 1;
      return;
    }
    this.espera = 0;
    const normal = Math.max(1, Math.round(segundos / PASSO));
    const extra = this.fila.length > FILA_CHEIA ? Math.ceil((this.fila.length - FILA_CHEIA) / 4) : 0;
    for (let i = 0; i < normal + extra && this.credito >= PASSO; i++) {
      const entrada = this.fila.shift();
      if (!entrada) return;
      this.credito -= PASSO;
      const intencao = intencaoDe(entrada);
      this.posicao = andar(this.mapa, this.posicao, intencao, PASSO);
      this.direcao = olhar(intencao, this.direcao);
      this.ultimo = entrada.seq;
    }
  }

  /** A conexão caiu: o que estava na fila não vale mais. */
  parar() {
    this.fila = [];
    this.ultimo = this.recebido;
  }
}
