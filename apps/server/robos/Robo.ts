import { acharCaminho, alcanceDaClasse, ATRIBUTOS, BLOCO, type Classe, CLASSES, type Covil, covisDoPousoAlto, type Mapa, dentro, ESQUIVA, type Evento, type Ponto, pontosLivres, podeAgir, RACIAL, sortearAparencia, centelhasLivres, TOTAL_DE_NOS } from "@arrebol/shared";
import { ConexaoDoVale } from "../../client/src/rede/vale.ts";

const FALAS = [
  "Alguém viu um dragão?", "Bom dia, vale!", "A cachoeira fica ao norte", "Vamos para a ponte?", "Que luz bonita hoje",
  "Estou procurando um grupo", "oi", "Cuidado com a mata", "Alguém tem uma tocha?", "kkkk", "Já volto",
];
const QUADRO_MS = 1000 / 30;
const LONGE = 14 * BLOCO;

/** Até onde um robô de luta enxerga inimigos. */
const VISAO = 240;
const REACAO_MS = 260;

/** Só os do vale: o caminho até o vulcão é longo demais para quem nasceu há um minuto. */
let doVale: Covil[] = [];
const covisDoVale = (mapa: Mapa): Covil[] => {
  if (doVale.length === 0) doVale = covisDoPousoAlto(mapa).filter((c) => c.x < 80 * BLOCO && c.y < 58 * BLOCO);
  return doVale;
};

const um = <T>(lista: readonly T[]): T => lista[Math.floor(Math.random() * lista.length)] as T;
/** Um jogador de mentira: escolhe um lugar, vai até lá, descansa, às vezes fala. Se for de luta, procura covis, bate e esquiva. */
export class Robo {
  readonly vale: ConexaoDoVale;
  /** Maior intervalo entre dois quadros: se crescer muito, quem engasgou foi este computador. */
  piorQuadro = 0;
  quedas = 0;
  andado = 0;
  vitorias = 0;
  derrotas = 0;
  danoSofrido = 0;
  private avisos: Extract<Evento, { t: "aviso" }>[] = [];
  private fugirDe: { onde: Ponto; ate: number } | null = null;
  private caminho: Ponto[] = [];
  private descansarAte = 0;
  private falarEm = performance.now() + 3000 + Math.random() * 40_000;
  private relogio: ReturnType<typeof setInterval> | undefined;

  constructor(
    endereco: string,
    private readonly luta = false,
    private readonly esquiva = true,
    readonly classe: Classe = um(CLASSES),
  ) {
    this.vale = new ConexaoDoVale(endereco);
    this.vale.aoMudar = (situacao) => {
      if (situacao === "voltando") this.quedas += 1;
    };
    this.vale.aoAcontecer = (eventos) => {
      for (const e of eventos) {
        if (e.t === "aviso" && !e.amigo) this.avisos.push(e);
        if (e.t === "cancela") this.avisos = this.avisos.filter((a) => a.id !== e.id);
        if (e.t === "morte" && e.quem === this.vale.id) this.derrotas += 1;
        if (e.t === "morte" && e.de === this.vale.id) this.vitorias += 1;
        if (e.t === "dano" && e.em === this.vale.id) this.danoSofrido += e.quanto;
      }
    };
  }

  async entrar() {
    await this.vale.entrar({ tipo: "visitante", aparencia: sortearAparencia(Math.random, this.classe), classe: this.classe });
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
    if (this.luta) this.lutar(agora);
    this.vale.avancar(segundos, () => this.rumo(eu.posicao, agora));
    this.andado += Math.hypot(eu.posicao.x - antes.x, eu.posicao.y - antes.y);
    if (agora > this.falarEm) {
      this.vale.falar(um(FALAS));
      this.falarEm = agora + 15_000 + Math.random() * 45_000;
    }
  }

  private lutar(agora: number) {
    const { eu } = this.vale;
    if (!eu?.corpo.vivo) return;
    const aqui = eu.posicao;
    const la = this.vale.agoraLa();
    this.avisos = this.avisos.filter((a) => a.fim > la);
    // Reage como gente: só depois de um tempo olhando para o aviso.
    const perigo = this.avisos.find((a) => la - a.inicio > REACAO_MS && dentro(a.forma, a, { x: a.mx, y: a.my }, aqui, 10));
    if (perigo && this.esquiva) {
      const [dx, dy] = perigo.forma.tipo === "linha" ? [-perigo.my, perigo.mx] : [aqui.x - perigo.x || 1, aqui.y - perigo.y];
      const longe = Math.hypot(dx, dy) || 1;
      const onde = { x: aqui.x + (dx / longe) * 90, y: aqui.y + (dy / longe) * 90 };
      this.fugirDe = { onde, ate: agora + 350 };
      this.vale.agir(ESQUIVA, onde);
      return;
    }
    // Sobe de nível como gente: põe tudo num atributo qualquer.
    if (pontosLivres(this.vale.ficha) > 0 && Math.random() < 0.01) this.vale.distribuir({ [um(ATRIBUTOS)]: 1 });
    if (centelhasLivres(this.vale.ficha) > 0 && Math.random() < 0.01) this.vale.aprender(Math.floor(Math.random() * TOTAL_DE_NOS));
    let alvo: Ponto | null = null;
    let menor = VISAO;
    for (const { pose, estado, tipo } of this.vale.verBichos(agora).values()) {
      const longe = Math.hypot(pose.x - aqui.x, pose.y - aqui.y);
      if (tipo !== "boneco" && estado !== "morto" && longe < menor) [alvo, menor] = [pose, longe];
    }
    if (!alvo) return;
    if (menor <= alcanceDaClasse(this.classe)) {
      this.caminho = [];
      const pronta = [RACIAL, 1, 2, 3, 4, 5].find((i) => podeAgir(eu.corpo, i));
      this.vale.agir(pronta !== undefined && Math.random() < 0.06 ? pronta : 0, alvo);
    } else if (this.caminho.length < 2) this.caminho = acharCaminho(this.vale.mapa, aqui, alvo) ?? [];
  }

  private rumo(aqui: Ponto, agora: number): Ponto {
    if (this.fugirDe && agora < this.fugirDe.ate) return { x: this.fugirDe.onde.x - aqui.x, y: this.fugirDe.onde.y - aqui.y };
    while (this.caminho[0] && Math.hypot(this.caminho[0].x - aqui.x, this.caminho[0].y - aqui.y) < 3) this.caminho.shift();
    const alvo = this.caminho[0];
    if (alvo) return { x: alvo.x - aqui.x, y: alvo.y - aqui.y };
    if (this.descansarAte === 0) this.descansarAte = agora + Math.random() * 2500;
    if (agora >= this.descansarAte) {
      this.descansarAte = 0;
      const covil = um(covisDoVale(this.vale.mapa));
      const destino = this.luta && covil.tipo !== "boneco" ? { x: covil.x, y: covil.y } : { x: aqui.x + (Math.random() - 0.5) * 2 * LONGE, y: aqui.y + (Math.random() - 0.5) * 2 * LONGE };
      this.caminho = acharCaminho(this.vale.mapa, aqui, destino) ?? [];
    }
    return { x: 0, y: 0 };
  }
}
