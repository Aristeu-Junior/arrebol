import type { Direcao, Ponto } from "../mundo/movimento.ts";
import { BATIDA_MS } from "../protocolo.ts";

const ATRASO_MINIMO = BATIDA_MS * 2;
const ATRASO_MAXIMO = 500;
const JANELA_MS = 3000;

/**
 * Acerta o relógio do navegador com o do servidor e escolhe quanto para trás
 * mostrar os outros. Conexão estável, pouco atraso; conexão instável, um pouco mais,
 * para nunca faltar informação no meio do movimento.
 */
export class RelogioDoServidor {
  private diferencas: { em: number; valor: number }[] = [];
  private atraso = ATRASO_MINIMO + BATIDA_MS;
  private diferenca: number | null = null;
  private antes = 0;

  receber(tempoDoServidor: number, agora: number) {
    this.diferencas.push({ em: agora, valor: tempoDoServidor - agora });
    while (this.diferencas[0] && this.diferencas[0].em < agora - JANELA_MS) this.diferencas.shift();
  }

  /**
   * Que horas são no servidor, até onde dá para saber daqui: atrasado só pelo tempo da
   * viagem. Os avisos no chão usam este relógio, para dar o maior tempo possível de reação.
   */
  agoraLa(agora: number): number {
    return this.diferencas.length === 0 ? 0 : agora + Math.max(...this.diferencas.map((d) => d.valor));
  }

  /** Instante do servidor que deve estar na tela agora. */
  instante(agora: number): number {
    if (this.diferencas.length === 0) return 0;
    let maior = -Infinity;
    let menor = Infinity;
    for (const { valor } of this.diferencas) {
      maior = Math.max(maior, valor);
      menor = Math.min(menor, valor);
    }
    const alvo = Math.min(ATRASO_MAXIMO, Math.max(ATRASO_MINIMO, BATIDA_MS * 1.5 + (maior - menor)));
    const passou = Math.min(100, Math.max(0, agora - this.antes));
    this.antes = agora;
    if (this.diferenca === null || Math.abs(this.diferenca - maior) > 1000) {
      this.diferenca = maior;
      this.atraso = alvo;
    }
    // Ajusta aos poucos: ninguém percebe os outros 5% mais rápidos, mas um pulo aparece.
    const aproximar = (de: number, para: number, maximo: number) => de + Math.max(-maximo, Math.min(maximo, para - de));
    this.diferenca = aproximar(this.diferenca, maior, passou * 0.05);
    this.atraso = aproximar(this.atraso, alvo, passou * 0.05);
    return agora + this.diferenca - this.atraso;
  }
}

interface Amostra extends Ponto {
  tempo: number;
  direcao: Direcao;
}

export interface Pose extends Ponto {
  direcao: Direcao;
  andando: boolean;
}

/** Distância entre duas batidas que só acontece quando alguém é levado de um lugar a outro. */
const TELEPORTE = 64;

/** Últimas posições conhecidas de outra pessoa. */
export class Trilha {
  private amostras: Amostra[] = [];

  adicionar(tempo: number, ponto: Ponto, direcao: Direcao) {
    const ultima = this.amostras.at(-1);
    if (ultima && tempo <= ultima.tempo) return;
    this.amostras.push({ tempo, x: ponto.x, y: ponto.y, direcao });
    while ((this.amostras[1]?.tempo ?? Infinity) < tempo - 1500) this.amostras.shift();
  }

  em(instante: number): Pose | null {
    const primeira = this.amostras[0];
    if (!primeira) return null;
    for (let i = this.amostras.length - 1; i >= 0; i--) {
      const antes = this.amostras[i];
      if (!antes || antes.tempo > instante) continue;
      const depois = this.amostras[i + 1];
      // Sem notícia mais nova: espera parado no último lugar conhecido, sem inventar caminho.
      if (!depois) return { x: antes.x, y: antes.y, direcao: antes.direcao, andando: false };
      const [dx, dy] = [depois.x - antes.x, depois.y - antes.y];
      const distancia = Math.sqrt(dx * dx + dy * dy);
      if (distancia > TELEPORTE) return { x: antes.x, y: antes.y, direcao: antes.direcao, andando: false };
      const t = (instante - antes.tempo) / (depois.tempo - antes.tempo);
      return { x: antes.x + dx * t, y: antes.y + dy * t, direcao: depois.direcao, andando: distancia > 0.3 };
    }
    return { x: primeira.x, y: primeira.y, direcao: primeira.direcao, andando: false };
  }
}
