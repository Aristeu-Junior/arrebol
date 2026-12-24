import {
  acharCaminho, andar, type Ataque, cabe, type Direcao, type Elemento, type EstadoDoBicho, type FichaDeBicho, fichaDe, type Mapa, olhar, type Ponto, rumo, type TipoDeBicho,
  Trilha, vidaDoBicho, type Zona,
} from "@arrebol/shared";
import { Marcas } from "./Marcas.ts";

/** O que o bicho consegue perceber de alguém. */
export interface Alvo extends Ponto {
  id: string;
  /** Está ali, mas ninguém vê. */
  sumido?: boolean;
}

export interface Preparo {
  ataque: Ataque;
  aviso: string;
  origem: Ponto;
  mira: Ponto;
  fim: number;
  /** Quem estava dentro da área quando o golpe começou. */
  ameacados: ReadonlySet<string>;
}

/** O que o cérebro pede; quem executa é a `Luta`. */
export type Decisao = { fazer: "preparar"; ataque: Ataque; indice: number; alvo: Alvo } | { fazer: "golpear"; preparo: Preparo } | null;

type Area = Omit<Zona, "nome">;
const INVESTIDA_MS = 260;
const POSE_DO_GOLPE_MS = 260;
const EMPURRAO_MS = 150;
/** Procurar caminho custa caro; só de vez em quando, e só quando a reta está fechada. */
const ENTRE_BUSCAS_MS = 700;
const LIMITE_DA_BUSCA = 1200;
const PERTO_DE_CASA = 44;

const distancia = (a: Ponto, b: Ponto) => Math.hypot(a.x - b.x, a.y - b.y);
export const naArea = (area: Area | null, { x, y }: Ponto) =>
  area !== null && x >= area.x && y >= area.y && x < area.x + area.largura && y < area.y + area.altura;

export class Bicho {
  readonly ficha: FichaDeBicho;
  readonly vidaMaxima: number;
  posicao: Ponto;
  direcao: Direcao = "baixo";
  vida: number;
  vivo = true;
  alvo: string | null = null;
  preparo: Preparo | null = null;
  renasceEm = 0;
  readonly odio = new Map<string, number>();
  readonly estados = new Marcas();
  private readonly trilha = new Trilha();
  private readonly prontos: number[];
  private livreEm = 0;
  private poseAte = 0;
  private voltando = false;
  private impulso: { vx: number; vy: number; ate: number } | null = null;
  private caminho: Ponto[] = [];
  private buscaEm = 0;
  private passeio: { ate: Ponto; em: number };
  private giro = 1;
  private susto: { de: Ponto; ate: number } | null = null;

  constructor(
    readonly id: string,
    readonly tipo: TipoDeBicho,
    readonly casa: Ponto,
    private readonly mapa: Mapa,
    private readonly refugio: Area | null,
    private readonly acaso: () => number,
    readonly nivel = 1,
  ) {
    this.ficha = fichaDe(tipo);
    this.vidaMaxima = vidaDoBicho(tipo, nivel);
    this.posicao = casa;
    this.vida = this.vidaMaxima;
    this.prontos = this.ficha.ataques.map(() => 0);
    this.passeio = { ate: casa, em: 0 };
  }

  get marcas(): Elemento[] {
    return this.estados.lista;
  }

  estado(agora: number): EstadoDoBicho {
    if (!this.vivo) return "morto";
    if (this.preparo) return "preparando";
    return agora < this.poseAte ? "golpeando" : "solto";
  }

  /** Onde ele estava num instante do passado recente. */
  onde(instante: number): Ponto {
    return this.trilha.em(instante) ?? this.posicao;
  }

  lembrar(agora: number) {
    this.trilha.adicionar(agora, this.posicao, this.direcao);
  }

  provocar(quem: string, quanto: number) {
    if (this.ficha.velocidade === 0 || this.voltando) return;
    this.odio.set(quem, (this.odio.get(quem) ?? 0) + quanto);
  }

  /** Passa na frente de todos os outros na raiva do bicho. */
  desafiar(quem: string) {
    this.provocar(quem, Math.max(0, ...this.odio.values()) + 60);
  }

  esquecer(quem: string) {
    this.odio.delete(quem);
    if (this.alvo === quem) this.alvo = null;
  }

  empurrar(para: Ponto, pixels: number, agora: number) {
    // Quem é puxado para no meio, sem passar para o outro lado.
    const forca = Math.max(-Math.hypot(para.x, para.y) + 14, pixels) * this.ficha.leveza;
    // No meio de uma investida ele não é desviado.
    if (forca === 0 || (pixels < 0 && forca > 0) || (this.impulso && agora < this.poseAte)) return;
    const { x, y } = rumo(para);
    const velocidade = forca / (EMPURRAO_MS / 1000);
    this.impulso = { vx: x * velocidade, vy: y * velocidade, ate: agora + EMPURRAO_MS };
  }

  /** Começa a mostrar o golpe. */
  preparar(preparo: Preparo, indice: number) {
    this.preparo = preparo;
    this.prontos[indice] = preparo.fim + preparo.ataque.recarga * 1000;
    this.direcao = olhar(rumo(preparo.mira), this.direcao);
    this.caminho = [];
  }

  /** O golpe saiu: descansa e, se for investida, atravessa a linha. */
  golpear(agora: number) {
    const { preparo } = this;
    if (!preparo) return;
    this.preparo = null;
    const { ataque, mira } = preparo;
    this.livreEm = agora + ataque.descanso * 1000;
    this.poseAte = agora + POSE_DO_GOLPE_MS;
    if (ataque.avanca && ataque.forma.tipo === "linha") {
      const { x, y } = rumo(mira);
      const velocidade = ataque.forma.comprimento / (INVESTIDA_MS / 1000);
      this.impulso = { vx: x * velocidade, vy: y * velocidade, ate: agora + INVESTIDA_MS };
    }
  }

  interromper(agora: number) {
    this.preparo = null;
    this.livreEm = Math.max(this.livreEm, agora + 300);
  }

  /** Larga tudo e foge de um ponto. Bonecos não têm para onde ir. */
  assustar(de: Ponto, ate: number) {
    if (this.ficha.velocidade === 0) return;
    this.preparo = null;
    this.susto = { de, ate };
  }

  morrer(agora: number) {
    this.susto = null;
    this.vivo = false;
    this.vida = 0;
    this.alvo = null;
    this.preparo = null;
    this.impulso = null;
    this.odio.clear();
    this.estados.limpar();
    this.renasceEm = agora + this.ficha.renasce * 1000;
  }

  renascer() {
    this.vivo = true;
    this.vida = this.vidaMaxima;
    this.posicao = this.casa;
    this.voltando = false;
    this.livreEm = 0;
    this.prontos.fill(0);
  }

  /** Uma batida de vida. Só mexe em si mesmo; o que atinge os outros sai como decisão. */
  viver(agora: number, segundos: number, alvos: readonly Alvo[]): Decisao {
    if (this.impulso) {
      const { vx, vy, ate } = this.impulso;
      const velocidade = Math.hypot(vx, vy);
      this.mover({ x: vx / velocidade, y: vy / velocidade }, velocidade, segundos, false);
      if (agora >= ate) this.impulso = null;
      if (!this.preparo) return null;
    }
    if (this.ficha.velocidade === 0 || this.estados.preso) return null;
    if (this.susto) {
      const { de, ate } = this.susto;
      this.mover({ x: this.posicao.x - de.x, y: this.posicao.y - de.y }, this.ficha.velocidade * 1.25, segundos);
      if (agora >= ate) this.susto = null;
      return null;
    }
    if (this.preparo) return agora >= this.preparo.fim ? { fazer: "golpear", preparo: this.preparo } : null;
    if (agora < this.livreEm) return null;
    if (this.voltando) {
      this.irParaCasa(segundos, agora);
      return null;
    }

    const alvo = this.escolher(alvos);
    this.alvo = alvo?.sumido ? null : (alvo?.id ?? null);
    // Sabe que a pessoa está por ali, mas não a acha: para e espera.
    if (alvo?.sumido) return null;
    if (!alvo) {
      if (this.odio.size > 0 || distancia(this.posicao, this.casa) > PERTO_DE_CASA) {
        this.odio.clear();
        this.voltando = true;
      } else this.passear(agora, segundos);
      return null;
    }

    const longe = distancia(this.posicao, alvo);
    const livre = this.retaLivre(alvo);
    const indice = this.ficha.ataques.findIndex((a, i) => {
      if (agora < (this.prontos[i] ?? 0) || longe < a.de || longe > a.ate) return false;
      return livre || a.onde === "no-alvo";
    });
    const ataque = this.ficha.ataques[indice];
    if (ataque) return { fazer: "preparar", ataque, indice, alvo };
    this.aproximar(alvo, longe, livre, agora, segundos);
    return null;
  }

  /** Quem mais machucou; sem ninguém, quem está à vista. Fora do território, esquece. */
  private escolher(alvos: readonly Alvo[]): Alvo | null {
    const validos = alvos.filter((a) => distancia(a, this.casa) <= this.ficha.desiste && !naArea(this.refugio, a));
    for (const quem of this.odio.keys()) if (!validos.some((a) => a.id === quem)) this.odio.delete(quem);
    let melhor: Alvo | null = null;
    let maior = -Infinity;
    for (const a of validos) {
      const odio = this.odio.get(a.id);
      const longe = distancia(a, this.posicao);
      if (odio === undefined && (longe > this.ficha.visao || a.sumido)) continue;
      const nota = (a.sumido ? -1e9 : 0) + (odio ?? 0) * 10 - longe + (a.id === this.alvo ? 40 : 0);
      if (nota > maior) [melhor, maior] = [a, nota];
    }
    if (melhor && !this.odio.has(melhor.id)) this.odio.set(melhor.id, 1);
    return melhor;
  }

  private aproximar(alvo: Alvo, longe: number, livre: boolean, agora: number, segundos: number) {
    const { velocidade, distancia: ideal } = this.ficha;
    const ate = { x: alvo.x - this.posicao.x, y: alvo.y - this.posicao.y };
    if (!livre) {
      if (agora >= this.buscaEm) {
        this.buscaEm = agora + ENTRE_BUSCAS_MS;
        this.caminho = acharCaminho(this.mapa, this.posicao, alvo, LIMITE_DA_BUSCA) ?? [];
      }
      while (this.caminho[0] && distancia(this.caminho[0], this.posicao) < 6) this.caminho.shift();
      const proximo = this.caminho[0];
      if (proximo) this.mover({ x: proximo.x - this.posicao.x, y: proximo.y - this.posicao.y }, velocidade, segundos);
      return;
    }
    this.caminho = [];
    if (longe > ideal + 6) return void this.mover(ate, velocidade, segundos);
    if (ideal > 60) {
      // Quem luta de longe recua se chegam perto e, na distância boa, fica rodeando.
      const lado = { x: -ate.y * this.giro, y: ate.x * this.giro };
      const fugir = longe < ideal - 35 ? 1.4 : 0;
      const antes = this.posicao;
      this.mover({ x: lado.x - ate.x * fugir, y: lado.y - ate.y * fugir }, velocidade * (fugir ? 1 : 0.55), segundos);
      if (distancia(antes, this.posicao) < 0.5) this.giro = -this.giro;
      this.direcao = olhar(rumo(ate), this.direcao);
      return;
    }
    this.direcao = olhar(rumo(ate), this.direcao);
  }

  private irParaCasa(segundos: number, agora: number) {
    this.vida = Math.min(this.vidaMaxima, this.vida + this.vidaMaxima * 0.25 * segundos);
    const falta = distancia(this.posicao, this.casa);
    if (falta < 10) {
      this.voltando = false;
      this.vida = this.vidaMaxima;
      this.passeio = { ate: this.casa, em: agora + 2000 };
      return;
    }
    const antes = this.posicao;
    this.mover({ x: this.casa.x - this.posicao.x, y: this.casa.y - this.posicao.y }, this.ficha.velocidade * 1.6, segundos);
    // Preso numa árvore com ninguém perseguindo: aparece em casa, que é melhor do que ficar ali para sempre.
    if (distancia(antes, this.posicao) < 0.5) {
      if (agora >= this.buscaEm) this.posicao = this.casa;
    } else this.buscaEm = agora + 1500;
  }

  private passear(agora: number, segundos: number) {
    if (agora >= this.passeio.em) {
      const angulo = this.acaso() * Math.PI * 2;
      this.passeio = {
        ate: { x: this.casa.x + Math.cos(angulo) * 34, y: this.casa.y + Math.sin(angulo) * 34 },
        em: agora + 2500 + this.acaso() * 4000,
      };
    }
    const { ate } = this.passeio;
    if (distancia(ate, this.posicao) > 4) this.mover({ x: ate.x - this.posicao.x, y: ate.y - this.posicao.y }, this.ficha.velocidade * 0.4, segundos);
  }

  private mover(para: Ponto, velocidade: number, segundos: number, virar = true) {
    const direcao = rumo(para);
    const passo = Math.min(1, Math.hypot(para.x, para.y) || 1);
    const depois = andar(this.mapa, this.posicao, { x: direcao.x * passo, y: direcao.y * passo }, segundos, velocidade * (virar ? this.estados.passo : 1));
    if (virar) this.direcao = olhar(direcao, this.direcao);
    if (!naArea(this.refugio, depois)) this.posicao = depois;
  }

  private retaLivre(ate: Ponto): boolean {
    const [dx, dy] = [ate.x - this.posicao.x, ate.y - this.posicao.y];
    const passos = Math.ceil(Math.hypot(dx, dy) / 8);
    for (let i = 1; i < passos; i++) {
      if (!cabe(this.mapa, this.posicao.x + (dx * i) / passos, this.posicao.y + (dy * i) / passos)) return false;
    }
    return true;
  }
}
