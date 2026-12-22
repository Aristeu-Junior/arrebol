import type { Mapa } from "../mundo/mapa.ts";
import { andar, type Direcao, olhar, type Ponto } from "../mundo/movimento.ts";
import { arredondar, type Entrada, intencaoDe, PASSO } from "./entrada.ts";

/** As duas contas são idênticas; qualquer diferença maior que esta, em pixels, é discordância de verdade. */
const TOLERANCIA = 0.01;
/** Acima disto o personagem aparece direto no lugar certo, sem deslizar. */
const SALTO = 96;
/** Tempo para a correção se desfazer na tela, em segundos. */
const SUAVIZACAO = 0.12;
/** Dois segundos sem resposta: não adianta prever mais. */
const MAXIMO_PENDENTE = 120;

/**
 * Faz o próprio personagem responder na hora, sem esperar o servidor. Cada passo é
 * guardado até o servidor confirmar; se ele discordar, os passos que faltam são
 * refeitos a partir da posição dele.
 */
export class Previsao {
  posicao: Ponto;
  direcao: Direcao;
  /** Quantas vezes o servidor discordou. Em jogo normal fica em zero. */
  correcoes = 0;
  /** O último passo teve direção, e não foi só espera. */
  andando = false;
  private anterior: Ponto;
  private pendentes: Entrada[] = [];
  private seq = 0;
  private sobra = 0;
  private desvio: Ponto = { x: 0, y: 0 };

  constructor(
    private readonly mapa: Mapa,
    inicio: Ponto,
    direcao: Direcao = "baixo",
  ) {
    this.posicao = inicio;
    this.anterior = inicio;
    this.direcao = direcao;
  }

  get aguardando(): number {
    return this.pendentes.length;
  }

  /** Avança o tempo e devolve os passos novos, para mandar ao servidor. */
  avancar(segundos: number, intencao: () => Ponto): Entrada[] {
    const novos: Entrada[] = [];
    // Uma aba que ficou parada não tenta recuperar o tempo perdido.
    this.sobra += Math.min(segundos, 0.25);
    while (this.sobra >= PASSO) {
      this.sobra -= PASSO;
      this.anterior = this.posicao;
      const { x, y } = arredondar(intencao());
      this.andando = x !== 0 || y !== 0;
      if (!this.andando || this.pendentes.length >= MAXIMO_PENDENTE) continue;
      this.seq += 1;
      const entrada = { seq: this.seq, x, y };
      this.posicao = andar(this.mapa, this.posicao, intencaoDe(entrada), PASSO);
      this.direcao = olhar(intencaoDe(entrada), this.direcao);
      this.pendentes.push(entrada);
      novos.push(entrada);
    }
    const some = Math.exp(-segundos / SUAVIZACAO);
    this.desvio = { x: this.desvio.x * some, y: this.desvio.y * some };
    return novos;
  }

  /** O servidor respondeu: "até o passo `ultimo`, você está aqui". */
  confirmar(ultimo: number, doServidor: Ponto) {
    this.pendentes = this.pendentes.filter((entrada) => entrada.seq > ultimo);
    this.seq = Math.max(this.seq, ultimo);
    let certa = doServidor;
    for (const entrada of this.pendentes) certa = andar(this.mapa, certa, intencaoDe(entrada), PASSO);
    const erro = { x: this.posicao.x - certa.x, y: this.posicao.y - certa.y };
    const tamanho = Math.sqrt(erro.x * erro.x + erro.y * erro.y);
    if (tamanho <= TOLERANCIA) return;
    this.correcoes += 1;
    this.posicao = certa;
    this.anterior = certa;
    this.desvio = tamanho > SALTO ? { x: 0, y: 0 } : { x: this.desvio.x + erro.x, y: this.desvio.y + erro.y };
  }

  /** Depois de uma queda de conexão, os passos sem resposta se perderam. */
  recomecar(ultimo: number, doServidor: Ponto) {
    this.pendentes = [];
    this.confirmar(ultimo, doServidor);
  }

  /** Onde desenhar agora: entre o passo anterior e o atual, mais o resto da última correção. */
  naTela(): Ponto {
    const t = this.sobra / PASSO;
    return {
      x: this.anterior.x + (this.posicao.x - this.anterior.x) * t + this.desvio.x,
      y: this.anterior.y + (this.posicao.y - this.anterior.y) * t + this.desvio.y,
    };
  }
}
