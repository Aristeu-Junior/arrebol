/**
 * Versão de teste, para jogar sozinho sem servidor (`npm run amostra`).
 * Entra no lugar de `@colyseus/sdk`: a "sala" roda dentro da página, com as mesmas regras do servidor.
 */
import {
  BATIDA_MS, type BichoNaRede, codificarAparencia, codificarCorpo, covisDoPousoAlto, criarPousoAlto, decodificarAparencia, DIRECOES, ESCALA_DA_POSICAO,
  ESTADOS_DO_BICHO, type EstadoDoVale, type JogadorNaRede, lerEntradas, limparFala, Mensagem, type OpcoesDoVale, refugioDoPousoAlto, SALA_PORTAL, TIPOS_DE_BICHO,
} from "@arrebol/shared";
import { Andarilho } from "../../../server/src/mundo/Andarilho.ts";
import { Luta } from "../../../server/src/mundo/Luta.ts";

const PERTO = { x: 600, y: 460 };
const EU = "eu";

// Sem servidor não há contas: a tela inicial oferece só entrar como visitante.
const buscar = window.fetch.bind(window);
window.fetch = (alvo, opcoes) =>
  typeof alvo === "string" && alvo.startsWith("/api") ? Promise.resolve(Response.json({ disponivel: false, conta: null })) : buscar(alvo, opcoes);

type Ouvinte = (valor: never) => void;

class SalaBase {
  readonly sessionId = EU;
  readonly reconnection = { enabled: false };
  readonly reconnectionToken = "";
  readonly connection = { isOpen: true };
  private readonly ouvintes = new Map<string, Ouvinte>();
  private aoMudar: (estado: unknown) => void = () => undefined;

  onMessage(tipo: string, ouvinte: Ouvinte) {
    this.ouvintes.set(tipo, ouvinte);
  }
  onStateChange(ouvinte: (estado: never) => void) {
    this.aoMudar = ouvinte as (estado: unknown) => void;
  }
  onLeave() {
    // Nada cai: a sala vive na própria página.
  }
  send(_tipo: string, _corpo?: unknown) {
    // Cada sala trata o que recebe.
  }
  async leave() {
    this.connection.isOpen = false;
  }
  protected avisar(tipo: string, valor?: unknown) {
    this.ouvintes.get(tipo)?.(valor as never);
  }
  protected mostrar(estado: unknown) {
    this.aoMudar(estado);
  }
}

class PortalLocal extends SalaBase {
  readonly state = { online: 1 };
  override send() {
    setTimeout(() => this.avisar(Mensagem.Pong), 0);
  }
}

class ValeLocal extends SalaBase {
  readonly state: EstadoDoVale;
  private readonly mapa = criarPousoAlto();
  private readonly luta = new Luta(this.mapa, covisDoPousoAlto(this.mapa), refugioDoPousoAlto(this.mapa));
  private readonly corpo: Andarilho;
  private readonly heroi;
  private aparencia: string;
  private readonly inicio = performance.now();
  private ultima = this.inicio;
  private readonly relogio: ReturnType<typeof setInterval>;

  constructor({ aparencia }: OpcoesDoVale) {
    super();
    const roupa = decodificarAparencia(aparencia);
    this.aparencia = codificarAparencia(roupa);
    this.corpo = new Andarilho(this.mapa, { ...this.mapa.nascer }, roupa.arma);
    this.heroi = this.luta.entrar(EU, this.corpo);
    this.state = this.retratar(0);
    this.relogio = setInterval(() => this.bater(), BATIDA_MS);
  }

  override send(tipo: string, bruto?: unknown) {
    if (tipo === Mensagem.Andar) {
      const lote = lerEntradas(bruto);
      if (lote) this.corpo.receber(lote);
    } else if (tipo === Mensagem.Vestir) {
      const roupa = decodificarAparencia(bruto);
      this.aparencia = codificarAparencia(roupa);
      if (this.corpo.corpo.arma !== roupa.arma) this.corpo.corpo = { ...this.corpo.corpo, arma: roupa.arma, golpe: null };
    } else if (tipo === Mensagem.Falar) {
      const texto = limparFala(bruto);
      if (texto) this.avisar(Mensagem.Falar, { de: EU, nome: "Visitante 1", texto });
    }
  }

  override async leave() {
    clearInterval(this.relogio);
    await super.leave();
  }

  private bater() {
    const agora = performance.now();
    const segundos = Math.min(agora - this.ultima, 250) / 1000;
    this.ultima = agora;
    const tempo = Math.round(agora - this.inicio);
    this.luta.avancar(tempo, segundos);
    Object.assign(this.state, this.retratar(tempo));
    this.mostrar(this.state);
    const eventos = this.luta.colher().filter((e) => this.perto(e)).map((e) => ({ ...e, x: Math.round(e.x), y: Math.round(e.y) }));
    if (eventos.length > 0) this.avisar(Mensagem.Eventos, eventos);
  }

  private perto({ x, y }: { x: number; y: number }) {
    const aqui = this.corpo.posicao;
    return Math.abs(x - aqui.x) <= PERTO.x && Math.abs(y - aqui.y) <= PERTO.y;
  }

  private retratar(tempo: number): EstadoDoVale {
    const { corpo, heroi } = this;
    const eu: JogadorNaRede = {
      nome: "Visitante 1", visitante: true, aparencia: this.aparencia, ausente: false,
      x: Math.round(corpo.posicao.x * ESCALA_DA_POSICAO), y: Math.round(corpo.posicao.y * ESCALA_DA_POSICAO), direcao: DIRECOES.indexOf(corpo.direcao),
      vida: Math.ceil(heroi.vida), marcas: heroi.marcas.bits, ultimo: corpo.ultimo, corpo: codificarCorpo(corpo.corpo),
    };
    const bichos = new Map<string, BichoNaRede>();
    for (const b of this.luta.bichos.values()) {
      if (!this.perto(b.posicao)) continue;
      bichos.set(b.id, {
        tipo: TIPOS_DE_BICHO.indexOf(b.tipo), x: Math.round(b.posicao.x * ESCALA_DA_POSICAO), y: Math.round(b.posicao.y * ESCALA_DA_POSICAO),
        direcao: DIRECOES.indexOf(b.direcao), vida: Math.ceil(b.vida), marcas: b.estados.bits, estado: ESTADOS_DO_BICHO.indexOf(b.estado(tempo)),
      });
    }
    return { tempo, pessoas: 1, jogadores: new Map([[EU, eu]]), bichos };
  }
}

export class Client {
  async joinOrCreate(sala: string, opcoes: OpcoesDoVale) {
    return sala === SALA_PORTAL ? new PortalLocal() : new ValeLocal(opcoes);
  }
  async reconnect() {
    throw new Error("A versão de teste não cai.");
  }
}
