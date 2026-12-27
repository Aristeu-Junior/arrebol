import { Client, type Room } from "@colyseus/sdk";
import {
  alcanceDaClasse, type Bolsa, bolsaNova, lerBolsa, type NomeDeItem, type Pedido, type Troca, type Acao, type Acerto, type Aparencia, type Atributos, type BichoNaRede, type Classe, CLASSES, decodificarAparencia, type Ficha, fichaNova, lerFicha, codificarAparencia, codificarEntradas, type Corpo, criarPousoAlto, decodificarCorpo, DIRECOES, type Direcao,
  type Entrada, ERRO_VERSAO, ESTADOS_DO_BICHO, type EstadoDoBicho, type Evento, TIPOS_DE_BICHO, type TipoDeBicho,
  ESCALA_DA_POSICAO, type EstadoDoVale, type Fala, inquieto, type JogadorNaRede, type Mapa, Mensagem, type Barra, type OpcoesDoVale, PASSOS_POR_LOTE, type Ponto, type Pose,
  Previsao, RelogioDoServidor, SALA_VALE, SUBSTITUIDO, Trilha, VERSAO_DO_PROTOCOLO,
} from "@arrebol/shared";

export type SituacaoNoVale = "fora" | "entrando" | "dentro" | "voltando";

/** Como a pessoa entra: com um personagem salvo ou só para experimentar. */
export type Ingresso =
  | { tipo: "visitante"; aparencia: Aparencia; classe: Classe }
  /** O passe vale uma vez; cada entrada pede outro. */
  | { tipo: "personagem"; pedirPasse: () => Promise<string> };

type Sala = Room<any, EstadoDoVale>;

/** O que aparece de qualquer pessoa: a própria e as outras. */
export interface Situacao {
  classe: Classe;
  nivel: number;
  vida: number;
  vidaMaxima: number;
  escudo: number;
  marcas: number;
  bencaos: number;
  /** O caminho da árvore em que mais avançou, de 1 a 3, ou 0. */
  caminho: number;
}
const situacaoDe = ({ classe, nivel, vida, vidaMaxima, escudo, marcas, bencaos, caminho }: JogadorNaRede): Situacao => ({
  classe: CLASSES[classe] ?? "guardiao", nivel, vida, vidaMaxima, escudo, marcas, bencaos, caminho,
});

interface Outro extends Situacao {
  nome: string;
  visitante: boolean;
  aparencia: string;
  ausente: boolean;
  trilha: Trilha;
}

export interface OutroNaTela extends Omit<Outro, "trilha"> {
  pose: Pose;
}

interface Bicho {
  tipo: TipoDeBicho;
  nivel: number;
  vida: number;
  marcas: number;
  estado: EstadoDoBicho;
  trilha: Trilha;
}

export interface BichoNaTela extends Omit<Bicho, "trilha"> {
  pose: Pose;
}

/** Tempo máximo esperando o servidor dizer onde o personagem está. */
const ESPERA_PELO_ESTADO = 10_000;
/** Pausas entre as tentativas de voltar, em milissegundos. A última se repete. */
const PAUSAS = [250, 500, 1000, 2000, 3000, 5000, 10_000];
/** A mesma folga do servidor: depois disso o lugar já foi perdido e se entra de novo. */
const LUGAR_GUARDADO_MS = 20_000;
/** Quanto além do alcance o golpe comum ainda avança para pegar alguém, em pixels. */
const UM_PASSO_A_FRENTE = 36;
/** Trocas rápidas de roupa viram um aviso só. */
const ESPERA_DA_ROUPA = 300;

/** Um balão fica o tempo de ler: um pouco fixo e um pouco por letra. */
const tempoDoBalao = (texto: string) => Math.min(9000, 2600 + texto.length * 65);

const pausa = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
const direcaoDe = (j: { direcao: number }): Direcao => DIRECOES[j.direcao] ?? "baixo";
const meuCorpo = (j: JogadorNaRede): Corpo => decodificarCorpo(j.corpo ?? "");
const lugarDe = (j: Ponto): Ponto => ({ x: j.x / ESCALA_DA_POSICAO, y: j.y / ESCALA_DA_POSICAO });

/**
 * O vale visto pela rede. Não desenha nada: guarda onde cada um está e conversa com
 * o servidor. Os robôs de teste usam esta mesma classe.
 */
export class ConexaoDoVale {
  situacao: SituacaoNoVale = "fora";
  /** O próprio personagem, já com o movimento previsto. */
  eu: Previsao | null = null;
  id: string | null = null;
  minha: Situacao = { classe: "guardiao", nivel: 1, vida: 100, vidaMaxima: 100, escudo: 0, marcas: 0, bencaos: 0, caminho: 0 };
  ficha: Ficha = fichaNova("guardiao", "humano");
  private fichaLida = "";
  bolsa: Bolsa = bolsaNova();
  private bolsaLida = "";
  pessoas = 0;
  aoAgir: (acerto: Acerto) => void = () => undefined;
  aoAcontecer: (eventos: readonly Evento[]) => void = () => undefined;
  aoFalar: (fala: Fala) => void = () => undefined;
  aoReceberRecado: (texto: string) => void = () => undefined;
  aoMudar: (situacao: SituacaoNoVale) => void = () => undefined;
  readonly mapa: Mapa = criarPousoAlto();

  private sala: Sala | null = null;
  private outros = new Map<string, Outro>();
  private bichos = new Map<string, Bicho>();
  private relogio = new RelogioDoServidor();
  private lote: Entrada[] = [];
  private baloes = new Map<string, { texto: string; ate: number }>();
  private ingresso: Ingresso | null = null;
  /** Roupa como o servidor a conhece, em texto. */
  aparencia = "";
  /** Roupa como o servidor a mostra agora, com a arma da classe. */
  vestido = "";
  /** Troca feita enquanto a conexão estava caída. */
  private roupaPorAvisar = false;
  private esperaDaRoupa: ReturnType<typeof setTimeout> | undefined;
  /** Muda a cada entrada ou saída; o que sobrou de uma visita antiga percebe que não vale mais. */
  private visita = 0;

  constructor(private readonly endereco: string) {}

  async entrar(ingresso: Ingresso): Promise<void> {
    const visita = ++this.visita;
    this.ingresso = ingresso;
    this.aparencia = ingresso.tipo === "visitante" ? codificarAparencia(ingresso.aparencia) : "";
    this.roupaPorAvisar = false;
    this.fichaLida = "";
    this.bolsaLida = "";
    this.mudar("entrando");
    try {
      const sala = await this.pedirLugar();
      if (visita !== this.visita) return void sala.leave();
      this.acompanhar(sala, visita);
    } catch (erro) {
      if (visita === this.visita) this.mudar("fora");
      throw erro;
    }
  }

  async sair(): Promise<void> {
    this.visita += 1;
    clearTimeout(this.esperaDaRoupa);
    const sala = this.sala;
    this.sala = null;
    this.eu = null;
    this.id = null;
    this.outros.clear();
    this.bichos.clear();
    this.mudar("fora");
    await sala?.leave().catch(() => undefined);
  }

  /** Relógio do servidor, atrasado só pela viagem. Vale para os avisos no chão e os tiros dos inimigos. */
  agoraLa(): number {
    return this.relogio.agoraLa(performance.now());
  }

  /** Pede um golpe ou a esquiva, mirando num ponto do mundo. */
  agir(qual: Acao["qual"], mira: Ponto) {
    if (!this.eu || this.situacao !== "dentro") return;
    const { x, y } = this.eu.posicao;
    const agora = performance.now();
    const [mx, my] = [mira.x - x, mira.y - y];
    this.eu.pedirAcao({ qual, mx, my, visto: this.relogio.instante(agora), ...(qual === 0 && !this.temEmQuemBater(mx, my, agora) ? { noVazio: true } : {}) });
  }

  /** Há inimigo na direção da mira, ao alcance do golpe comum ou a um passo dele? */
  private temEmQuemBater(mx: number, my: number, agora: number): boolean {
    if (!this.eu) return false;
    const { x, y } = this.eu.posicao;
    const alcance = alcanceDaClasse(this.minha.classe) + UM_PASSO_A_FRENTE;
    return [...this.verBichos(agora).values()].some(({ pose, estado }) => {
      const [dx, dy] = [pose.x - x, pose.y - y];
      return estado !== "morto" && Math.hypot(dx, dy) <= alcance && dx * mx + dy * my >= 0;
    });
  }

  /** Um quadro da tela: anda na hora e manda os passos ao servidor. */
  avancar(segundos: number, intencao: () => Ponto) {
    if (!this.eu || this.situacao !== "dentro") return;
    const novos = this.eu.avancar(segundos, intencao);
    this.lote.push(...novos);
    // Quem parou não segura o resto do lote.
    const parou = novos.length === 0 && this.lote.length > 0 && !this.eu.andando && !inquieto(this.eu.corpo);
    if (this.lote.length >= PASSOS_POR_LOTE || parou) this.enviarLote();
  }

  /** Todos os outros por perto, na posição em que devem ser desenhados agora. */
  verOutros(agora: number): Map<string, OutroNaTela> {
    const instante = this.relogio.instante(agora);
    const vistos = new Map<string, OutroNaTela>();
    for (const [id, { trilha, ...resto }] of this.outros) {
      const pose = trilha.em(instante);
      if (pose) vistos.set(id, { ...resto, pose });
    }
    return vistos;
  }

  verBichos(agora: number): Map<string, BichoNaTela> {
    const instante = this.relogio.instante(agora);
    const vistos = new Map<string, BichoNaTela>();
    for (const [id, { trilha, ...resto }] of this.bichos) {
      const pose = trilha.em(instante);
      if (pose) vistos.set(id, { ...resto, pose });
    }
    return vistos;
  }

  /** O que cada um está dizendo agora. */
  verBaloes(agora: number): ReadonlyMap<string, { texto: string }> {
    for (const [id, { ate }] of this.baloes) if (ate <= agora) this.baloes.delete(id);
    return this.baloes;
  }

  falar(texto: string) {
    if (this.situacao === "dentro") this.sala?.send(Mensagem.Falar, texto);
  }

  vestir(aparencia: Aparencia) {
    const nova = codificarAparencia(aparencia);
    if (nova === this.aparencia) return;
    this.aparencia = nova;
    this.roupaPorAvisar = true;
    clearTimeout(this.esperaDaRoupa);
    this.esperaDaRoupa = setTimeout(() => this.avisarRoupa(), ESPERA_DA_ROUPA);
  }

  distribuir(pontos: Partial<Atributos>) {
    if (this.situacao === "dentro") this.sala?.send(Mensagem.Distribuir, pontos);
  }

  redistribuir() {
    if (this.situacao === "dentro") this.sala?.send(Mensagem.Redistribuir);
  }

  aprender(no: number) {
    if (this.situacao === "dentro") this.sala?.send(Mensagem.Aprender, no);
  }

  montarBarra(barra: Barra) {
    if (this.situacao === "dentro") this.sala?.send(Mensagem.Barra, barra);
  }

  tratar(pedido: Pedido) {
    if (this.situacao === "dentro") this.sala?.send(Mensagem.Tratar, pedido);
  }

  viajar(para: string) {
    if (this.situacao === "dentro") this.sala?.send(Mensagem.Viajar, para);
  }

  equipar(troca: Troca) {
    this.sala?.send(Mensagem.Equipar, troca);
  }

  usar(qual: NomeDeItem) {
    if (this.situacao === "dentro") this.sala?.send(Mensagem.Usar, qual);
  }

  trocarClasse(classe: Classe) {
    if (this.situacao !== "dentro" || this.ingresso?.tipo !== "visitante") return;
    this.sala?.send(Mensagem.TrocarClasse, classe);
    // Se a conexão cair, volta com a classe nova.
    this.ingresso = { ...this.ingresso, classe };
  }

  private avisarRoupa() {
    if (this.situacao !== "dentro" || !this.roupaPorAvisar) return;
    this.sala?.send(Mensagem.Vestir, this.aparencia);
    this.roupaPorAvisar = false;
  }

  private mudar(situacao: SituacaoNoVale) {
    if (situacao === this.situacao) return;
    this.situacao = situacao;
    this.aoMudar(situacao);
  }

  private enviarLote() {
    this.sala?.send(Mensagem.Andar, codificarEntradas({ entradas: this.lote, tempo: this.agoraLa() }));
    this.lote = [];
  }

  private async pedirLugar(): Promise<Sala> {
    const { ingresso } = this;
    const quem = ingresso?.tipo === "personagem" ? { passe: await ingresso.pedirPasse() } : { aparencia: this.aparencia, classe: ingresso?.classe ?? "guardiao" };
    const opcoes: OpcoesDoVale = { protocolo: VERSAO_DO_PROTOCOLO, ...quem };
    const sala = await new Client(this.endereco).joinOrCreate<EstadoDoVale>(SALA_VALE, opcoes);
    return this.esperarEstado(sala);
  }

  private async voltarAoLugar(token: string): Promise<Sala> {
    return this.esperarEstado(await new Client(this.endereco).reconnect<EstadoDoVale>(token));
  }

  /** Só considera que entrou quando o servidor disser onde o personagem está. */
  private esperarEstado(sala: Sala): Promise<Sala> {
    // Quem refaz a conexão é esta classe, com um estado novo em folha a cada volta.
    sala.reconnection.enabled = false;
    // Falas que chegam antes de tudo estar pronto não têm onde aparecer.
    sala.onMessage(Mensagem.Falar, (fala: Fala) => {
      if (sala !== this.sala) return;
      this.baloes.set(fala.de, { texto: fala.texto, ate: performance.now() + tempoDoBalao(fala.texto) });
      this.aoFalar(fala);
    });
    sala.onMessage(Mensagem.Eventos, (eventos: Evento[]) => sala === this.sala && this.aoAcontecer(eventos));
    sala.onMessage(Mensagem.Recado, (texto: string) => sala === this.sala && this.aoReceberRecado(texto));
    return new Promise((ok, falhou) => {
      const desistir = (motivo: string) => {
        clearTimeout(limite);
        falhou(new Error(motivo));
      };
      const limite = setTimeout(() => {
        void sala.leave().catch(() => undefined);
        desistir("O servidor não respondeu a tempo.");
      }, ESPERA_PELO_ESTADO);
      sala.onStateChange((estado) => {
        if (sala === this.sala) this.receber(sala, estado);
        else if (estado.jogadores?.get(sala.sessionId)) {
          clearTimeout(limite);
          ok(sala);
        }
      });
      sala.onLeave((codigo) => (sala === this.sala ? this.aoCair(codigo) : desistir(`Conexão encerrada (${codigo}).`)));
    });
  }

  private acompanhar(sala: Sala, visita: number) {
    const eu = sala.state.jogadores.get(sala.sessionId);
    if (!eu || !sala.connection.isOpen) throw new Error("A conexão caiu na entrada.");
    this.sala = sala;
    this.visita = visita;
    this.id = sala.sessionId;
    this.lote = [];
    this.outros = new Map();
    this.bichos = new Map();
    this.baloes.clear();
    this.relogio = new RelogioDoServidor();
    this.eu = new Previsao(this.mapa, meuCorpo(eu));
    this.eu.aoAgir = (acerto) => this.aoAgir(acerto);
    this.eu.recomecar(eu.ultimo ?? 0, meuCorpo(eu));
    this.receber(sala, sala.state);
    if (!this.roupaPorAvisar) this.aparencia = eu.aparencia;
    this.mudar("dentro");
    this.avisarRoupa();
  }

  private receber(sala: Sala, estado: EstadoDoVale) {
    this.pessoas = estado.pessoas;
    this.relogio.receber(estado.tempo, performance.now());
    for (const id of this.outros.keys()) if (!estado.jogadores.has(id)) this.outros.delete(id);
    estado.jogadores.forEach((jogador, id) => {
      if (id === sala.sessionId) {
        this.minha = situacaoDe(jogador);
        // A ficha só é refeita quando muda, para a tela não redesenhar à toa.
        const lida = `${jogador.classe} ${jogador.nivel} ${jogador.aparencia} ${jogador.ficha}`;
        const outraBolsa = jogador.bolsa !== undefined && jogador.bolsa !== this.bolsaLida;
        if (outraBolsa) {
          this.bolsaLida = jogador.bolsa ?? "";
          this.bolsa = lerBolsa(jogador.bolsa);
        }
        if (lida !== this.fichaLida || outraBolsa) {
          this.fichaLida = lida;
          this.ficha = lerFicha(jogador.ficha, this.minha.classe, decodificarAparencia(jogador.aparencia).raca, jogador.nivel);
          this.ficha.vestido = this.bolsa.vestido;
          this.vestido = jogador.aparencia;
        }
        this.eu?.confirmar(jogador.ultimo ?? 0, meuCorpo(jogador));
        return;
      }
      let outro = this.outros.get(id);
      if (!outro) {
        outro = { ...situacaoDe(jogador), nome: "", visitante: false, aparencia: "", ausente: false, trilha: new Trilha() };
        this.outros.set(id, outro);
      }
      Object.assign(outro, situacaoDe(jogador));
      outro.nome = jogador.nome;
      outro.visitante = jogador.visitante;
      outro.aparencia = jogador.aparencia;
      outro.ausente = jogador.ausente;
      // Toda batida conta, mesmo parado: assim ninguém "desliza" ao recomeçar a andar.
      outro.trilha.adicionar(estado.tempo, lugarDe(jogador), direcaoDe(jogador));
    });
    this.receberBichos(estado);
  }

  private receberBichos({ bichos, tempo }: EstadoDoVale) {
    for (const id of this.bichos.keys()) if (!bichos.has(id)) this.bichos.delete(id);
    bichos.forEach((visto: BichoNaRede, id) => {
      let bicho = this.bichos.get(id);
      const estado = ESTADOS_DO_BICHO[visto.estado] ?? "solto";
      // Quem renasce aparece em casa, sem deslizar de onde caiu.
      if (!bicho || (bicho.estado === "morto" && estado !== "morto")) {
        bicho = { tipo: TIPOS_DE_BICHO[visto.tipo] ?? "boneco", nivel: visto.nivel, vida: 0, marcas: 0, estado, trilha: new Trilha() };
        this.bichos.set(id, bicho);
      }
      Object.assign(bicho, { nivel: visto.nivel, vida: visto.vida, marcas: visto.marcas, estado });
      bicho.trilha.adicionar(tempo, lugarDe(visto), direcaoDe(visto));
    });
  }

  private desistir(motivo: string) {
    void this.sair();
    this.aoReceberRecado(motivo);
  }

  private aoCair(codigo: number) {
    if (codigo === SUBSTITUIDO) return this.desistir("Sua conta entrou no vale por outro aparelho.");
    const token = this.sala?.reconnectionToken;
    this.sala = null;
    this.lote = [];
    this.mudar("voltando");
    void this.voltar(this.visita, token);
  }

  /** Insiste até voltar ou até a pessoa sair. */
  private async voltar(visita: number, token: string | undefined) {
    const caiuEm = performance.now();
    for (let i = 0; ; i++) {
      await pausa(PAUSAS[Math.min(i, PAUSAS.length - 1)] ?? 10_000);
      if (visita !== this.visita) return;
      try {
        const guardado = token && performance.now() - caiuEm < LUGAR_GUARDADO_MS;
        // Se o lugar não existe mais (servidor reiniciou), entra como quem chega agora.
        const sala = guardado
          ? await this.voltarAoLugar(token).catch((erro: unknown) => {
              if (i < 2) throw erro;
              return this.pedirLugar();
            })
          : await this.pedirLugar();
        if (visita !== this.visita) return void sala.leave().catch(() => undefined);
        this.acompanhar(sala, visita);
        return;
      } catch (erro) {
        if (visita !== this.visita) return;
        if ((erro as { code?: number }).code === ERRO_VERSAO) {
          return this.desistir("Saiu uma versão nova do jogo. Recarregue a página para continuar.");
        }
        if ((erro as { definitivo?: boolean }).definitivo) return this.desistir((erro as Error).message);
      }
    }
  }
}
