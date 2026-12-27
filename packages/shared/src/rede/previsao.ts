import { APARAR, type Acerto, type Corpo, darPasso, ESPACOS, ESQUIVA, FOLEGO_DA_ESQUIVA, FOLEGO_DO_APARAR, inquieto, podeAgir, RACIAL } from "../combate/corpo.ts";
import type { Mapa } from "../mundo/mapa.ts";
import type { Direcao, Ponto } from "../mundo/movimento.ts";
import { type Acao, arredondar, arredondarAcao, type Entrada, PASSO } from "./entrada.ts";

/** As duas contas são idênticas; qualquer diferença maior que esta, em pixels, é discordância de verdade. */
const TOLERANCIA = 0.01;
/** Acima disto o personagem aparece direto no lugar certo, sem deslizar. */
const SALTO = 96;
/** Tempo para a correção se desfazer na tela, em segundos. */
const SUAVIZACAO = 0.12;
/** Dois segundos sem resposta: não adianta prever mais. */
const MAXIMO_PENDENTE = 120;
/** Passos em que um botão apertado cedo demais ainda vale. */
const PACIENCIA = 14;
/** Uma habilidade espera mais: tem de caber o golpe comum mais demorado, o da maça. */
const PACIENCIA_DA_HABILIDADE = 36;

/**
 * Faz o próprio personagem responder na hora, sem esperar o servidor. Cada passo é
 * guardado até o servidor confirmar; se ele discordar, os passos que faltam são
 * refeitos a partir do que ele disse.
 */
export class Previsao {
  corpo: Corpo;
  /** Quantas vezes o servidor discordou. Só acontece quando algo de fora mexe na pessoa, como um empurrão. */
  correcoes = 0;
  /** Vezes em que o lugar mudou porque algo novo aconteceu com a pessoa: ficou lenta, acelerou, caiu. É o esperado. */
  ajustes = 0;
  /** O último passo teve direção, e não foi só espera. */
  andando = false;
  /** Chamado na hora em que um golpe próprio começa ou acerta, sem esperar o servidor. */
  aoAgir: (acerto: Acerto) => void = () => undefined;
  private anterior: Ponto;
  private pendentes: Entrada[] = [];
  private seq = 0;
  private sobra = 0;
  private desvio: Ponto = { x: 0, y: 0 };
  private pedido: (Acao & { passos: number }) | null = null;

  constructor(
    private readonly mapa: Mapa,
    inicio: Corpo,
  ) {
    this.corpo = inicio;
    this.anterior = inicio;
  }

  get posicao(): Ponto {
    return this.corpo;
  }

  get direcao(): Direcao {
    return this.corpo.direcao;
  }

  get aguardando(): number {
    return this.pendentes.length;
  }

  /** Guarda o botão apertado. Ele vale assim que o corpo puder, ou é esquecido logo depois. */
  pedirAcao(acao: Acao) {
    const comum = acao.qual === 0;
    // O ataque automático insiste a cada passo; ele nunca toma o lugar de algo que a pessoa escolheu.
    if (comum && this.pedido && this.pedido.qual !== 0) return;
    const passos = comum || acao.qual >= ESPACOS ? PACIENCIA : PACIENCIA_DA_HABILIDADE;
    // O que não vai ficar pronto a tempo não ocupa a vez.
    if (acao.qual === ESQUIVA && this.corpo.folego < FOLEGO_DA_ESQUIVA) return;
    if (acao.qual === APARAR && (this.corpo.folego < FOLEGO_DO_APARAR || this.corpo.esperaDaGuarda > passos)) return;
    if (acao.qual < ESPACOS && (acao.qual >= (acao.qual === RACIAL ? this.corpo.barra.length : this.corpo.abertos) || (this.corpo.recargas[acao.qual] ?? 0) > passos)) return;
    this.pedido = { ...arredondarAcao(acao), passos };
  }

  /** Avança o tempo e devolve os passos novos, para mandar ao servidor. */
  avancar(segundos: number, intencao: () => Ponto): Entrada[] {
    const novos: Entrada[] = [];
    // Uma aba que ficou parada não tenta recuperar o tempo perdido.
    this.sobra += Math.min(segundos, 0.25);
    while (this.sobra >= PASSO) {
      this.sobra -= PASSO;
      this.anterior = this.corpo;
      const { x, y } = arredondar(intencao());
      this.andando = this.corpo.vivo && (x !== 0 || y !== 0);
      const acao = this.acaoDoPasso();
      if (this.pendentes.length >= MAXIMO_PENDENTE || !(this.andando || acao || inquieto(this.corpo))) continue;
      this.seq += 1;
      const entrada: Entrada = { seq: this.seq, x, y, ...(acao ? { acao } : {}) };
      const { corpo, acertos } = darPasso(this.mapa, this.corpo, entrada);
      this.corpo = corpo;
      for (const acerto of acertos) this.aoAgir(acerto);
      this.pendentes.push(entrada);
      novos.push(entrada);
    }
    const some = Math.exp(-segundos / SUAVIZACAO);
    this.desvio = { x: this.desvio.x * some, y: this.desvio.y * some };
    return novos;
  }

  private acaoDoPasso(): Acao | null {
    if (!this.pedido) return null;
    const { passos, ...acao } = this.pedido;
    if (podeAgir(this.corpo, acao.qual)) {
      this.pedido = null;
      return acao;
    }
    this.pedido = passos > 1 ? { ...acao, passos: passos - 1 } : null;
    return null;
  }

  /** O servidor respondeu: "até o passo `ultimo`, você está assim". */
  confirmar(ultimo: number, doServidor: Corpo) {
    this.pendentes = this.pendentes.filter((entrada) => entrada.seq > ultimo);
    this.seq = Math.max(this.seq, ultimo);
    let certo = doServidor;
    for (const entrada of this.pendentes) certo = darPasso(this.mapa, certo, entrada).corpo;
    // O navegador não tem como adivinhar uma marca, uma bênção ou uma queda antes de o servidor contar.
    const motivo = (["fator", "ritmo", "vivo", "classe"] as const).some((c) => certo[c] !== this.corpo[c])
      || certo.barra.some((nome, i) => nome !== this.corpo.barra[i]);
    const erro = { x: this.corpo.x - certo.x, y: this.corpo.y - certo.y };
    this.corpo = certo;
    const tamanho = Math.sqrt(erro.x * erro.x + erro.y * erro.y);
    if (tamanho <= TOLERANCIA) return;
    if (motivo) this.ajustes += 1;
    else this.correcoes += 1;
    this.anterior = certo;
    this.desvio = tamanho > SALTO ? { x: 0, y: 0 } : { x: this.desvio.x + erro.x, y: this.desvio.y + erro.y };
  }

  /** Depois de uma queda de conexão, os passos sem resposta se perderam. */
  recomecar(ultimo: number, doServidor: Corpo) {
    this.pendentes = [];
    this.confirmar(ultimo, doServidor);
  }

  /** Onde desenhar agora: entre o passo anterior e o atual, mais o resto da última correção. */
  naTela(): Ponto {
    const t = this.sobra / PASSO;
    return {
      x: this.anterior.x + (this.corpo.x - this.anterior.x) * t + this.desvio.x,
      y: this.anterior.y + (this.corpo.y - this.anterior.y) * t + this.desvio.y,
    };
  }
}
