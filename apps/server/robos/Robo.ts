import { acharCaminho, type Aparencia, BLOCO, CORES_DE_CABELO, CORES_DE_TECIDO, CORPOS, limparAparencia, OPCOES, type Ponto, RACAS, TRAJES } from "@arrebol/shared";
import { ConexaoDoVale } from "../../client/src/rede/vale.ts";

const NOMES = ["Tainá", "Ícaro", "Brisa", "Odara", "Ravi", "Cauã", "Freya", "Anúbis", "Yara", "Bento", "Luna", "Thor", "Maya", "Gael", "Iris", "Zeca"];
const FALAS = [
  "Alguém viu um dragão?", "Bom dia, vale!", "A cachoeira fica ao norte", "Vamos para a ponte?", "Que luz bonita hoje",
  "Estou procurando um grupo", "oi", "Cuidado com a mata", "Alguém tem uma tocha?", "kkkk", "Já volto",
];
const QUADRO_MS = 1000 / 30;
const LONGE = 14 * BLOCO;

const um = <T>(lista: readonly T[]): T => lista[Math.floor(Math.random() * lista.length)] as T;
const chaves = (objeto: object) => Object.keys(objeto);

export function roupaAoAcaso(): Aparencia {
  const raca = um(chaves(RACAS)) as keyof typeof RACAS;
  return limparAparencia({
    ...um(Object.values(TRAJES)).traje,
    raca,
    corpo: um(chaves(CORPOS)),
    pele: um(RACAS[raca].peles),
    cabelo: um(chaves(OPCOES.cabelo)),
    corDoCabelo: um(CORES_DE_CABELO),
    corDoTecido: um(CORES_DE_TECIDO),
  });
}

/** Um jogador de mentira: escolhe um lugar, vai até lá, descansa, às vezes fala. */
export class Robo {
  readonly vale: ConexaoDoVale;
  /** Maior intervalo entre dois quadros: se crescer muito, quem engasgou foi este computador. */
  piorQuadro = 0;
  quedas = 0;
  andado = 0;
  private caminho: Ponto[] = [];
  private descansarAte = 0;
  private falarEm = performance.now() + 3000 + Math.random() * 40_000;
  private relogio: ReturnType<typeof setInterval> | undefined;

  constructor(endereco: string, readonly numero: number) {
    this.vale = new ConexaoDoVale(endereco);
    this.vale.aoMudar = (situacao) => {
      if (situacao === "voltando") this.quedas += 1;
    };
  }

  async entrar() {
    await this.vale.entrar(`${NOMES[this.numero % NOMES.length]} Robô`, roupaAoAcaso());
    let antes = performance.now();
    this.relogio = setInterval(() => {
      const agora = performance.now();
      this.piorQuadro = Math.max(this.piorQuadro, agora - antes);
      this.viver((agora - antes) / 1000, agora);
      antes = agora;
    }, QUADRO_MS);
  }

  async sair() {
    clearInterval(this.relogio);
    await this.vale.sair();
  }

  private viver(segundos: number, agora: number) {
    const { eu } = this.vale;
    if (!eu) return;
    const antes = eu.posicao;
    this.vale.avancar(segundos, () => this.rumo(eu.posicao, agora));
    this.andado += Math.hypot(eu.posicao.x - antes.x, eu.posicao.y - antes.y);
    if (agora > this.falarEm) {
      this.vale.falar(um(FALAS));
      this.falarEm = agora + 15_000 + Math.random() * 45_000;
    }
  }

  private rumo(aqui: Ponto, agora: number): Ponto {
    while (this.caminho[0] && Math.hypot(this.caminho[0].x - aqui.x, this.caminho[0].y - aqui.y) < 3) this.caminho.shift();
    const alvo = this.caminho[0];
    if (alvo) return { x: alvo.x - aqui.x, y: alvo.y - aqui.y };
    if (this.descansarAte === 0) this.descansarAte = agora + Math.random() * 2500;
    if (agora >= this.descansarAte) {
      this.descansarAte = 0;
      const destino = { x: aqui.x + (Math.random() - 0.5) * 2 * LONGE, y: aqui.y + (Math.random() - 0.5) * 2 * LONGE };
      this.caminho = acharCaminho(this.vale.mapa, aqui, destino) ?? [];
    }
    return { x: 0, y: 0 };
  }
}
