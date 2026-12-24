import { type Client, Room, ServerError } from "@colyseus/core";
import { type SchemaType, schema, StateView, t } from "@colyseus/schema";
import {
  type Aparencia, ALCANCE_DA_VOZ, alcancavel, type Bolsa, bolsaNova, BATIDA_MS, cabe, codificarAparencia, covisDoPousoAlto, ehClasse, type Ficha as FichaDeJogo, fichaNova, criarPousoAlto, decodificarAparencia, ERRO_PASSE, ERRO_VERSAO, type Evento, refugioDoPousoAlto, vestirClasse,
  type Fala, lerEntradas, limparFala, Limite, type Mapa, Mensagem, PESSOAS_POR_VALE, type Ponto, protocoloCompativel,
  SUBSTITUIDO,
} from "@arrebol/shared";
import type { Contas, PersonagemAberto } from "../contas/Contas.ts";
import type { Passe, Passes } from "../contas/Passes.ts";
import { Andarilho } from "../mundo/Andarilho.ts";
import { Convivio } from "../mundo/Convivio.ts";
import { type Heroi, Luta } from "../mundo/Luta.ts";
import type { Presencas } from "../mundo/Presencas.ts";
import { retratarBicho, retratarHeroi } from "../mundo/retrato.ts";

/** Como este mapa é chamado no banco. */
const MAPA = "pouso-alto";

/** Marca do que só o dono do personagem recebe. */
const DONO = 1;

const Jogador = schema({
  nome: t.string(),
  visitante: t.boolean().default(false),
  aparencia: t.string(),
  x: t.uint16(),
  y: t.uint16(),
  direcao: t.uint8(),
  ausente: t.boolean().default(false),
  ultimo: t.uint32().default(0).view(DONO),
  corpo: t.string().default("").view(DONO),
  ficha: t.string().default("").view(DONO),
  bolsa: t.string().default("").view(DONO),
  classe: t.uint8().default(0),
  nivel: t.uint8().default(1),
  vida: t.uint16().default(1),
  vidaMaxima: t.uint16().default(1),
  escudo: t.uint16().default(0),
  marcas: t.uint8().default(0),
  bencaos: t.uint16().default(0),
  caminho: t.uint8().default(0),
}, "Jogador");
type Jogador = SchemaType<typeof Jogador>;

const BichoVisto = schema({
  tipo: t.uint8(),
  nivel: t.uint8().default(1),
  x: t.uint16(),
  y: t.uint16(),
  direcao: t.uint8(),
  vida: t.uint16(),
  marcas: t.uint8().default(0),
  estado: t.uint8().default(0),
}, "BichoVisto");
type BichoVisto = SchemaType<typeof BichoVisto>;

const EstadoVale = schema({
  tempo: t.uint32().default(0),
  pessoas: t.uint16().default(0),
  // Cada pessoa só recebe quem foi posto na visão dela.
  jogadores: t.map(Jogador).view(),
  bichos: t.map(BichoVisto).view(),
}, "EstadoVale");
type EstadoVale = SchemaType<typeof EstadoVale>;

/** O que liga um personagem do mundo ao que está guardado no banco. */
interface Ficha {
  contaId: string;
  id: string;
  versao: number;
  /** O que já está no banco, para não gravar à toa. */
  guardado: string;
  /** Gravações deste personagem, uma depois da outra. */
  fila: Promise<unknown>;
  retirar: () => Promise<void>;
}

interface Pessoa {
  id: string;
  /** null enquanto a conexão está caída. */
  cliente: Client | null;
  jogador: Jogador;
  corpo: Andarilho;
  heroi: Heroi;
  /** Quem esta pessoa está vendo, fora ela mesma. */
  vendo: Set<string>;
  vendoBichos: Set<string>;
  falas: Limite;
  trocas: Limite;
  avisadaEm: number;
  /** A bolsa de quem já saiu do mundo e ainda vai ser guardado. */
  bolsaFinal: Bolsa | null;
  /** As peças que os outros já estão vendo no corpo dele. */
  veste: string;
  /** null para visitante. */
  ficha: Ficha | null;
  /** Lugar reservado enquanto a conexão está caída. */
  desistirDaVolta: (() => void) | null;
}

export interface ServicosDoVale {
  contas: Contas | null;
  passes: Passes;
  presencas: Presencas;
  guardarACadaMs: number;
}

/** Metade da área enviada a cada um: a maior tela comum, com folga para ninguém surgir do nada. */
const PERTO = { x: 600, y: 460 };
/** Só some um pouco depois do limite, para não piscar quem anda bem na beirada. */
const FOLGA = 64;
/** A cada quantas batidas se refaz a lista de quem está perto. */
const BATIDAS_POR_RONDA = 4;
const SEGUNDOS_PARA_VOLTAR = 20;
const ENTRE_AVISOS_MS = 4000;
const TENTATIVAS_DE_GUARDAR = 3;

/** Põe ou tira alguém da vista de uma pessoa, conforme a distância. */
function acertarVista(visao: StateView, vendo: Set<string>, id: string, aqui: Ponto, la: Ponto, ficha: Jogador | BichoVisto) {
  const via = vendo.has(id);
  const folga = via ? FOLGA : 0;
  const ve = Math.abs(aqui.x - la.x) <= PERTO.x + folga && Math.abs(aqui.y - la.y) <= PERTO.y + folga;
  if (ve === via) return;
  if (ve) {
    vendo.add(id);
    visao.add(ficha);
  } else {
    vendo.delete(id);
    visao.remove(ficha);
  }
}

export abstract class Vale extends Room<{ state: EstadoVale }> {
  override state = new EstadoVale();
  override maxClients = PESSOAS_POR_VALE;
  // São vinte por segundo andando; a folga é para quando a internet segura e solta tudo de uma vez.
  override maxMessagesPerSecond = 120;
  protected abstract readonly servicos: ServicosDoVale;
  private readonly mapa: Mapa = criarPousoAlto();
  private readonly gente = new Map<string, Pessoa>();
  private readonly luta = new Luta(this.mapa, covisDoPousoAlto(this.mapa), refugioDoPousoAlto(this.mapa));
  private readonly convivio = new Convivio(this.luta, this.mapa);
  private readonly fichasDosBichos = new Map<string, BichoVisto>();
  private readonly inicio = performance.now();
  private ultimaBatida = this.inicio;
  private batidas = 0;

  override messages = {
    [Mensagem.Andar]: (cliente: Client, bruto: unknown) => {
      const lote = lerEntradas(bruto);
      if (lote) this.gente.get(cliente.sessionId)?.corpo.receber(lote);
    },
    [Mensagem.Vestir]: (cliente: Client, bruto: unknown) => {
      const pessoa = this.gente.get(cliente.sessionId);
      if (!pessoa || typeof bruto !== "string" || !pessoa.trocas.gastar(performance.now())) return;
      this.vestir(pessoa, decodificarAparencia(bruto));
    },
    [Mensagem.Distribuir]: (cliente: Client, bruto: unknown) => {
      const pessoa = this.gente.get(cliente.sessionId);
      if (!pessoa?.trocas.gastar(performance.now())) return;
      if (this.luta.distribuir(pessoa.id, bruto)) void this.guardar(pessoa);
    },
    [Mensagem.Redistribuir]: (cliente: Client) => {
      const pessoa = this.gente.get(cliente.sessionId);
      if (!pessoa?.trocas.gastar(performance.now())) return;
      if (this.luta.redistribuir(pessoa.id)) void this.guardar(pessoa);
      else cliente.send(Mensagem.Recado, "Espere a luta acabar para devolver os pontos.");
    },
    [Mensagem.Aprender]: (cliente: Client, bruto: unknown) => {
      const pessoa = this.gente.get(cliente.sessionId);
      if (!pessoa?.trocas.gastar(performance.now())) return;
      if (this.luta.aprender(pessoa.id, bruto)) void this.guardar(pessoa);
    },
    [Mensagem.Barra]: (cliente: Client, bruto: unknown) => {
      const pessoa = this.gente.get(cliente.sessionId);
      if (!pessoa?.trocas.gastar(performance.now())) return;
      if (this.luta.montarBarra(pessoa.id, bruto)) void this.guardar(pessoa);
      else cliente.send(Mensagem.Recado, "Espere a luta acabar para trocar as habilidades.");
    },
    [Mensagem.Tratar]: (cliente: Client, bruto: unknown) => {
      const pessoa = this.gente.get(cliente.sessionId);
      if (!pessoa?.trocas.gastar(performance.now())) return;
      const recusa = this.convivio.tratar(pessoa.id, bruto);
      // O que se ganha ou se paga é guardado na hora: não pode voltar se o servidor cair.
      if (recusa === null) void this.guardar(pessoa);
      else cliente.send(Mensagem.Recado, recusa);
    },
    [Mensagem.Usar]: (cliente: Client, bruto: unknown) => {
      const pessoa = this.gente.get(cliente.sessionId);
      if (!pessoa?.trocas.gastar(performance.now())) return;
      const recusa = this.convivio.usar(pessoa.id, bruto);
      if (recusa === null) void this.guardar(pessoa);
      else cliente.send(Mensagem.Recado, recusa);
    },
    [Mensagem.Viajar]: (cliente: Client, bruto: unknown) => {
      const pessoa = this.gente.get(cliente.sessionId);
      if (!pessoa?.trocas.gastar(performance.now())) return;
      const recusa = this.convivio.viajar(pessoa.id, bruto);
      if (recusa === null) void this.guardar(pessoa);
      else cliente.send(Mensagem.Recado, recusa);
    },
    [Mensagem.Equipar]: (cliente: Client, bruto: unknown) => {
      const pessoa = this.gente.get(cliente.sessionId);
      if (!pessoa?.trocas.gastar(performance.now())) return;
      const recusa = this.convivio.equipar(pessoa.id, bruto);
      if (recusa === null) void this.guardar(pessoa);
      else cliente.send(Mensagem.Recado, recusa);
    },
    [Mensagem.TrocarClasse]: (cliente: Client, bruto: unknown) => {
      const pessoa = this.gente.get(cliente.sessionId);
      if (!pessoa?.trocas.gastar(performance.now()) || pessoa.ficha || !ehClasse(bruto)) return;
      if (this.luta.trocarClasse(pessoa.id, bruto)) {
        this.convivio.aoTrocarDeClasse(pessoa.id);
        this.vestir(pessoa, decodificarAparencia(pessoa.jogador.aparencia));
      } else cliente.send(Mensagem.Recado, "Espere a luta acabar para trocar de classe.");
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
    for (const bicho of this.luta.bichos.values()) {
      const visto = new BichoVisto();
      Object.assign(visto, retratarBicho(bicho, 0));
      this.fichasDosBichos.set(bicho.id, visto);
      this.state.bichos.set(bicho.id, visto);
    }
    this.setSimulationInterval(() => this.bater(), BATIDA_MS);
    this.clock.setInterval(() => {
      for (const pessoa of this.gente.values()) void this.guardar(pessoa);
    }, this.servicos.guardarACadaMs);
  }

  override onAuth(_cliente: Client, opcoes: unknown): { passe: Passe | null } {
    if (!protocoloCompativel(opcoes)) throw new ServerError(ERRO_VERSAO, "versao-desatualizada");
    const pedido = (opcoes as { passe?: unknown }).passe;
    if (pedido === undefined) return { passe: null };
    const passe = this.servicos.passes.usar(pedido);
    if (!passe) throw new ServerError(ERRO_PASSE, "passe-invalido");
    return { passe };
  }

  override async onJoin(cliente: Client, opcoes?: { aparencia?: unknown; classe?: unknown }) {
    const { passe } = cliente.auth as { passe: Passe | null };
    const { contas, presencas } = this.servicos;
    if (!passe || !contas) return this.receberVisitante(cliente, opcoes?.aparencia, opcoes?.classe);
    await presencas.naVez(passe.contaId, async () => {
      // Se a conta já estiver no mundo, sai de lá e é guardada antes de ser lida.
      await presencas.desocupar(passe.contaId);
      const salvo = await contas.abrirPersonagem(passe.contaId, passe.personagemId);
      if (!salvo) throw new ServerError(ERRO_PASSE, "personagem-inexistente");
      const pessoa = this.receberPersonagem(cliente, passe.contaId, salvo);
      if (pessoa.ficha) await presencas.ocupar(passe.contaId, pessoa.ficha.retirar);
    });
  }

  private receberVisitante(cliente: Client, bruta: unknown, classe: unknown) {
    const usados = new Set([...this.gente.values()].map(({ jogador }) => jogador.nome));
    let numero = 1;
    while (usados.has(`Visitante ${numero}`)) numero += 1;
    const aparencia = decodificarAparencia(bruta);
    this.por(cliente, `Visitante ${numero}`, aparencia, fichaNova(ehClasse(classe) ? classe : "guardiao", aparencia.raca), this.lugarParaNascer(), bolsaNova(), null);
  }

  private receberPersonagem(cliente: Client, contaId: string, salvo: PersonagemAberto): Pessoa {
    const { lugar } = salvo;
    // O mapa pode ter mudado desde a última visita: quem ficou dentro de uma parede, ou cercado por árvores novas, volta para a praça.
    const serve = lugar && lugar.mapa === MAPA && cabe(this.mapa, lugar.x, lugar.y) && alcancavel(this.mapa, lugar.x, lugar.y);
    const pessoa = this.por(cliente, salvo.nome, salvo.aparencia, salvo.ficha, serve ? lugar : this.lugarParaNascer(), salvo.bolsa, {
      contaId, id: salvo.id, versao: salvo.versao, guardado: "", fila: Promise.resolve(),
      retirar: () => this.retirar(pessoa),
    });
    if (serve) pessoa.corpo.direcao = lugar.direcao;
    this.publicar(pessoa);
    return pessoa;
  }

  private por(cliente: Client, nome: string, bruta: Aparencia, daLuta: FichaDeJogo, { x, y }: Ponto, bolsa: Bolsa, ficha: Ficha | null): Pessoa {
    const corpo = new Andarilho(this.mapa, { x, y }, daLuta.classe);
    const jogador = new Jogador();
    jogador.nome = nome;
    jogador.visitante = ficha === null;
    jogador.aparencia = codificarAparencia({ ...vestirClasse(bruta, daLuta.classe), veste: "" });
    const pessoa: Pessoa = {
      id: cliente.sessionId, cliente, jogador, corpo, heroi: this.luta.entrar(cliente.sessionId, corpo, daLuta), vendo: new Set(), vendoBichos: new Set(), falas: new Limite(5, 0.7), trocas: new Limite(10, 4), avisadaEm: -Infinity,
      ficha, bolsaFinal: null, desistirDaVolta: null, veste: "",
    };
    this.convivio.entrar(pessoa.id, bolsa);
    this.publicar(pessoa);
    this.gente.set(pessoa.id, pessoa);
    this.state.jogadores.set(pessoa.id, jogador);
    this.state.pessoas = this.gente.size;
    this.abrirOsOlhos(pessoa, cliente);
    this.ronda();
    return pessoa;
  }

  override onDrop(cliente: Client) {
    const pessoa = this.gente.get(cliente.sessionId);
    if (pessoa) {
      pessoa.cliente = null;
      pessoa.corpo.parar();
      pessoa.jogador.ausente = true;
      this.publicar(pessoa);
    }
    const volta = this.allowReconnection(cliente, SEGUNDOS_PARA_VOLTAR);
    if (pessoa) pessoa.desistirDaVolta = () => void volta.reject(new Error("substituido"));
    // Quem não voltar a tempo cai no onLeave; a promessa recusada não é um erro.
    volta.catch(() => undefined);
  }

  override onReconnect(cliente: Client) {
    const pessoa = this.gente.get(cliente.sessionId);
    if (!pessoa) return;
    pessoa.cliente = cliente;
    pessoa.desistirDaVolta = null;
    pessoa.jogador.ausente = false;
    // Visão nova em folha: o navegador que volta não sabe o que mudou enquanto esteve fora.
    cliente.view?.dispose();
    this.abrirOsOlhos(pessoa, cliente);
    this.ronda();
  }

  override async onLeave(cliente: Client) {
    cliente.view?.dispose();
    const pessoa = this.gente.get(cliente.sessionId);
    if (!pessoa) return;
    this.tirar(pessoa);
    const { ficha } = pessoa;
    if (!ficha) return;
    // Na vez da conta: quem voltar logo em seguida espera esta gravação terminar.
    await this.servicos.presencas.naVez(ficha.contaId, async () => {
      this.servicos.presencas.esquecer(ficha.contaId, ficha.retirar);
      await this.guardar(pessoa);
    });
  }

  /** Quem ainda estiver aqui no fim, como quem caiu e não teve tempo de voltar, também é guardado. */
  override async onDispose() {
    await Promise.all([...this.gente.values()].map((pessoa) => this.guardar(pessoa)));
  }

  private tirar(pessoa: Pessoa) {
    this.gente.delete(pessoa.id);
    this.luta.sair(pessoa.id);
    pessoa.bolsaFinal = this.convivio.bolsaDe(pessoa.id);
    this.convivio.sair(pessoa.id);
    for (const outra of this.gente.values()) {
      if (outra.vendo.delete(pessoa.id)) outra.cliente?.view?.remove(pessoa.jogador);
    }
    this.state.jogadores.delete(pessoa.id);
    this.state.pessoas = this.gente.size;
  }

  /** A conta entrou por outro lugar, ou o personagem foi apagado. */
  private async retirar(pessoa: Pessoa) {
    if (this.gente.get(pessoa.id) !== pessoa) return;
    this.tirar(pessoa);
    await this.guardar(pessoa);
    pessoa.cliente?.leave(SUBSTITUIDO);
    pessoa.desistirDaVolta?.();
  }

  /** Grava o que mudou. Nunca falha: se o banco não responder, tenta de novo e, no fim, avisa no registro. */
  private guardar(pessoa: Pessoa): Promise<void> {
    const { ficha, corpo, jogador, heroi } = pessoa;
    const { contas } = this.servicos;
    if (!ficha || !contas) return Promise.resolve();
    // Quem sai caído volta na praça, como se tivesse esperado levantar.
    const onde = corpo.corpo.vivo ? corpo.posicao : this.mapa.nascer;
    const agora = { x: onde.x, y: onde.y, direcao: corpo.direcao, mapa: MAPA, aparencia: decodificarAparencia(jogador.aparencia), ficha: heroi.ficha, bolsa: this.convivio.bolsaDe(pessoa.id) ?? pessoa.bolsaFinal ?? bolsaNova() };
    const texto = JSON.stringify(agora);
    const gravacao = ficha.fila.then(async () => {
      if (texto === ficha.guardado) return;
      for (let i = 1; i <= TENTATIVAS_DE_GUARDAR; i++) {
        try {
          const valeu = await contas.guardar({ id: ficha.id, versao: ficha.versao, ...agora });
          ficha.guardado = texto;
          // Outro servidor já abriu este personagem, e é ele quem manda agora.
          if (!valeu && this.gente.get(pessoa.id) === pessoa) {
            this.tirar(pessoa);
            pessoa.cliente?.leave(SUBSTITUIDO);
          }
          return;
        } catch (erro) {
          console.error(`Não guardei o personagem ${ficha.id} (tentativa ${i}).`, erro);
          if (i < TENTATIVAS_DE_GUARDAR) await new Promise((ok) => setTimeout(ok, 400 * i));
        }
      }
    });
    ficha.fila = gravacao;
    return gravacao;
  }

  /** Roupa é gosto; raça e arma, não: a raça não muda depois de entrar com um personagem salvo, e a arma é a da classe. */
  private vestir({ jogador, heroi, ficha, veste }: Pessoa, nova: Aparencia) {
    const { raca, pele, cabelo, barba } = decodificarAparencia(jogador.aparencia);
    if (ficha && nova.raca !== raca) nova = { ...nova, raca, pele, cabelo, barba };
    else if (nova.raca !== heroi.ficha.raca) this.luta.trocarRaca(heroi.id, nova.raca);
    jogador.aparencia = codificarAparencia({ ...vestirClasse(nova, heroi.ficha.classe), veste });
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
    const tempo = Math.round(agora - this.inicio);
    this.luta.avancar(tempo, segundos);
    this.convivio.avancar();
    for (const pessoa of this.gente.values()) this.publicar(pessoa);
    for (const [id, visto] of this.fichasDosBichos) {
      const bicho = this.luta.bichos.get(id);
      if (bicho) Object.assign(visto, retratarBicho(bicho, tempo));
    }
    if (++this.batidas % BATIDAS_POR_RONDA === 0) this.ronda();
    this.state.tempo = tempo;
    this.broadcastPatch();
    this.contar(this.luta.colher());
  }

  /** Cada um recebe só os acontecimentos da sua volta. */
  private contar(eventos: readonly Evento[]) {
    if (eventos.length === 0) return;
    const redondos = eventos.map((e) => ({ ...e, x: Math.round(e.x), y: Math.round(e.y) }));
    for (const { id, cliente, corpo } of this.gente.values()) {
      if (!cliente) continue;
      const { x, y } = corpo.posicao;
      const perto = redondos.filter((e) => Math.abs(e.x - x) <= PERTO.x && Math.abs(e.y - y) <= PERTO.y && ((e.t !== "experiencia" && e.t !== "achou") || e.em === id));
      if (perto.length > 0) cliente.send(Mensagem.Eventos, perto);
    }
  }

  private publicar(pessoa: Pessoa) {
    const { id, jogador, heroi } = pessoa;
    const veste = this.convivio.vesteDe(id);
    if (veste !== pessoa.veste) {
      pessoa.veste = veste;
      jogador.aparencia = codificarAparencia({ ...decodificarAparencia(jogador.aparencia), veste });
    }
    Object.assign(jogador, retratarHeroi(heroi), { bolsa: this.convivio.textoDe(id) });
  }

  private abrirOsOlhos(pessoa: Pessoa, cliente: Client) {
    const visao = new StateView();
    visao.add(pessoa.jogador);
    visao.add(pessoa.jogador, DONO);
    cliente.view = visao;
    pessoa.vendo.clear();
    pessoa.vendoBichos.clear();
  }

  /** Acerta, para cada um, a lista de quem está perto. */
  private ronda() {
    for (const pessoa of this.gente.values()) {
      const visao = pessoa.cliente?.view;
      if (!visao) continue;
      const aqui = pessoa.corpo.posicao;
      for (const outra of this.gente.values()) {
        if (outra !== pessoa) acertarVista(visao, pessoa.vendo, outra.id, aqui, outra.corpo.posicao, outra.jogador);
      }
      for (const [id, visto] of this.fichasDosBichos) {
        const bicho = this.luta.bichos.get(id);
        if (bicho) acertarVista(visao, pessoa.vendoBichos, id, aqui, bicho.posicao, visto);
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
}

/** O Colyseus cria as salas sozinho; é assim que elas recebem o que compartilham. */
export function valeCom(servicos: ServicosDoVale) {
  return class ValeDoArrebol extends Vale {
    protected override readonly servicos = servicos;
  };
}
