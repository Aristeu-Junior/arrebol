import { type Client, Room, ServerError } from "@colyseus/core";
import { type SchemaType, schema, StateView, t } from "@colyseus/schema";
import {
  ALCANCE_DA_VOZ, BATIDA_MS, cabe, codificarAparencia, criarPousoAlto, decodificarAparencia, DIRECOES, ERRO_VERSAO, ESCALA_DA_POSICAO,
  type Fala, lerEntradas, limparFala, limparNome, Limite, type Mapa, Mensagem, PESSOAS_POR_VALE, type Ponto, protocoloCompativel,
  TAMANHO_DO_NOME,
} from "@arrebol/shared";
import { Andarilho } from "../mundo/Andarilho.ts";

/** Marca do que só o dono do personagem recebe. */
const DONO = 1;

const Jogador = schema({
  nome: t.string(),
  aparencia: t.string(),
  x: t.uint16(),
  y: t.uint16(),
  direcao: t.uint8(),
  ausente: t.boolean().default(false),
  ultimo: t.uint32().default(0).view(DONO),
  exataX: t.float64().view(DONO),
  exataY: t.float64().view(DONO),
}, "Jogador");
type Jogador = SchemaType<typeof Jogador>;

const EstadoVale = schema({
  tempo: t.uint32().default(0),
  pessoas: t.uint16().default(0),
  // Cada pessoa só recebe quem foi posto na visão dela.
  jogadores: t.map(Jogador).view(),
}, "EstadoVale");
type EstadoVale = SchemaType<typeof EstadoVale>;

interface Pessoa {
  id: string;
  /** null enquanto a conexão está caída. */
  cliente: Client | null;
  jogador: Jogador;
  corpo: Andarilho;
  /** Quem esta pessoa está vendo, fora ela mesma. */
  vendo: Set<string>;
  falas: Limite;
  trocas: Limite;
  avisadaEm: number;
}

/** Metade da área enviada a cada um: a maior tela comum, com folga para ninguém surgir do nada. */
const PERTO = { x: 600, y: 460 };
/** Só some um pouco depois do limite, para não piscar quem anda bem na beirada. */
const FOLGA = 64;
/** A cada quantas batidas se refaz a lista de quem está perto. */
const BATIDAS_POR_RONDA = 4;
const SEGUNDOS_PARA_VOLTAR = 20;
const ENTRE_AVISOS_MS = 4000;

export class Vale extends Room<{ state: EstadoVale }> {
  override state = new EstadoVale();
  override maxClients = PESSOAS_POR_VALE;
  // São vinte por segundo andando; a folga é para quando a internet segura e solta tudo de uma vez.
  override maxMessagesPerSecond = 120;
  private readonly mapa: Mapa = criarPousoAlto();
  private readonly gente = new Map<string, Pessoa>();
  private readonly inicio = performance.now();
  private ultimaBatida = this.inicio;
  private batidas = 0;

  override messages = {
    [Mensagem.Andar]: (cliente: Client, bruto: unknown) => {
      const entradas = lerEntradas(bruto);
      if (entradas) this.gente.get(cliente.sessionId)?.corpo.receber(entradas);
    },
    [Mensagem.Vestir]: (cliente: Client, bruto: unknown) => {
      const pessoa = this.gente.get(cliente.sessionId);
      if (!pessoa || typeof bruto !== "string" || !pessoa.trocas.gastar(performance.now())) return;
      pessoa.jogador.aparencia = codificarAparencia(decodificarAparencia(bruto));
    },
    [Mensagem.Falar]: (cliente: Client, bruto: unknown) => {
      const pessoa = this.gente.get(cliente.sessionId);
      const texto = limparFala(bruto);
      if (pessoa && texto) this.falar(pessoa, texto);
    },
  };

  override onCreate() {
    // O envio sai junto com a batida; dois relógios separados fariam o movimento tremer.
    this.patchRate = null;
    this.setSimulationInterval(() => this.bater(), BATIDA_MS);
  }

  override onAuth(_cliente: Client, opcoes: unknown) {
    if (!protocoloCompativel(opcoes)) throw new ServerError(ERRO_VERSAO, "versao-desatualizada");
    return true;
  }

  override onJoin(cliente: Client, opcoes?: { nome?: unknown; aparencia?: unknown }) {
    const corpo = new Andarilho(this.mapa, this.lugarParaNascer());
    const jogador = new Jogador();
    jogador.nome = this.nomeLivre(limparNome(opcoes?.nome) ?? "Viajante");
    jogador.aparencia = codificarAparencia(decodificarAparencia(opcoes?.aparencia));
    const pessoa: Pessoa = {
      id: cliente.sessionId, cliente, jogador, corpo, vendo: new Set(), falas: new Limite(5, 0.7), trocas: new Limite(10, 4), avisadaEm: -Infinity,
    };
    this.publicar(pessoa);
    this.gente.set(pessoa.id, pessoa);
    this.state.jogadores.set(pessoa.id, jogador);
    this.state.pessoas = this.gente.size;
    this.abrirOsOlhos(pessoa, cliente);
    this.ronda();
  }

  override onDrop(cliente: Client) {
    const pessoa = this.gente.get(cliente.sessionId);
    if (pessoa) {
      pessoa.cliente = null;
      pessoa.corpo.parar();
      pessoa.jogador.ausente = true;
      this.publicar(pessoa);
    }
    // Quem não voltar a tempo cai no onLeave; a promessa recusada não é um erro.
    this.allowReconnection(cliente, SEGUNDOS_PARA_VOLTAR).catch(() => undefined);
  }

  override onReconnect(cliente: Client) {
    const pessoa = this.gente.get(cliente.sessionId);
    if (!pessoa) return;
    pessoa.cliente = cliente;
    pessoa.jogador.ausente = false;
    // Visão nova em folha: o navegador que volta não sabe o que mudou enquanto esteve fora.
    cliente.view?.dispose();
    this.abrirOsOlhos(pessoa, cliente);
    this.ronda();
  }

  override onLeave(cliente: Client) {
    const pessoa = this.gente.get(cliente.sessionId);
    if (!pessoa) return;
    this.gente.delete(pessoa.id);
    for (const outra of this.gente.values()) {
      if (outra.vendo.delete(pessoa.id)) outra.cliente?.view?.remove(pessoa.jogador);
    }
    this.state.jogadores.delete(pessoa.id);
    this.state.pessoas = this.gente.size;
    cliente.view?.dispose();
  }

  /** Põe alguém em outro lugar de uma vez, sem andar até lá. */
  levar(id: string, destino: Ponto) {
    const pessoa = this.gente.get(id);
    if (!pessoa) return;
    pessoa.corpo.parar();
    pessoa.corpo.posicao = destino;
    this.publicar(pessoa);
    this.ronda();
  }

  private bater() {
    // O tempo que o Colyseus informa erra quando o envio automático está desligado; este é medido aqui.
    const agora = performance.now();
    const segundos = Math.min(agora - this.ultimaBatida, 250) / 1000;
    this.ultimaBatida = agora;
    for (const pessoa of this.gente.values()) {
      pessoa.corpo.avancar(segundos);
      this.publicar(pessoa);
    }
    if (++this.batidas % BATIDAS_POR_RONDA === 0) this.ronda();
    this.state.tempo = Math.round(agora - this.inicio);
    this.broadcastPatch();
  }

  private publicar({ jogador, corpo }: Pessoa) {
    jogador.x = Math.round(corpo.posicao.x * ESCALA_DA_POSICAO);
    jogador.y = Math.round(corpo.posicao.y * ESCALA_DA_POSICAO);
    jogador.direcao = DIRECOES.indexOf(corpo.direcao);
    jogador.ultimo = corpo.ultimo;
    jogador.exataX = corpo.posicao.x;
    jogador.exataY = corpo.posicao.y;
  }

  private abrirOsOlhos(pessoa: Pessoa, cliente: Client) {
    const visao = new StateView();
    visao.add(pessoa.jogador);
    visao.add(pessoa.jogador, DONO);
    cliente.view = visao;
    pessoa.vendo.clear();
  }

  /** Acerta, para cada um, a lista de quem está perto. */
  private ronda() {
    for (const pessoa of this.gente.values()) {
      const visao = pessoa.cliente?.view;
      if (!visao) continue;
      for (const outra of this.gente.values()) {
        if (outra === pessoa) continue;
        const via = pessoa.vendo.has(outra.id);
        const folga = via ? FOLGA : 0;
        const [a, b] = [pessoa.corpo.posicao, outra.corpo.posicao];
        const ve = Math.abs(a.x - b.x) <= PERTO.x + folga && Math.abs(a.y - b.y) <= PERTO.y + folga;
        if (ve === via) continue;
        if (ve) {
          pessoa.vendo.add(outra.id);
          visao.add(outra.jogador);
        } else {
          pessoa.vendo.delete(outra.id);
          visao.remove(outra.jogador);
        }
      }
    }
  }

  private falar(pessoa: Pessoa, texto: string) {
    const agora = performance.now();
    if (!pessoa.falas.gastar(agora)) {
      if (agora - pessoa.avisadaEm < ENTRE_AVISOS_MS) return;
      pessoa.avisadaEm = agora;
      pessoa.cliente?.send(Mensagem.Recado, "Calma, fale um pouco mais devagar.");
      return;
    }
    const fala: Fala = { de: pessoa.id, nome: pessoa.jogador.nome, texto };
    const { x, y } = pessoa.corpo.posicao;
    for (const outra of this.gente.values()) {
      const { x: ox, y: oy } = outra.corpo.posicao;
      if ((ox - x) ** 2 + (oy - y) ** 2 <= ALCANCE_DA_VOZ ** 2) outra.cliente?.send(Mensagem.Falar, fala);
    }
  }

  /** Entre vários lugares em volta da praça, escolhe o mais longe de quem já está lá. */
  private lugarParaNascer(): Ponto {
    const { nascer } = this.mapa;
    let melhor = { ...nascer };
    let maisLonge = -1;
    for (let i = 0; i < 40; i++) {
      const ponto = { x: nascer.x + (Math.random() - 0.5) * 144, y: nascer.y + (Math.random() - 0.5) * 72 };
      if (!cabe(this.mapa, ponto.x, ponto.y)) continue;
      let distancia = Infinity;
      for (const { corpo } of this.gente.values()) {
        distancia = Math.min(distancia, Math.hypot(corpo.posicao.x - ponto.x, corpo.posicao.y - ponto.y));
      }
      if (distancia > maisLonge) [melhor, maisLonge] = [ponto, distancia];
    }
    return melhor;
  }

  /** Dois nomes iguais no mesmo vale confundem; o segundo ganha um número. */
  private nomeLivre(nome: string): string {
    const usados = new Set([...this.gente.values()].map(({ jogador }) => jogador.nome.toLocaleLowerCase("pt-BR")));
    let livre = nome;
    for (let n = 2; usados.has(livre.toLocaleLowerCase("pt-BR")); n++) {
      const fim = ` ${n}`;
      livre = [...nome].slice(0, TAMANHO_DO_NOME.maximo - fim.length).join("").trim() + fim;
    }
    return livre;
  }
}
