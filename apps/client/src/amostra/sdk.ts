/**
 * Versão de teste, para jogar sozinho sem servidor (`npm run amostra`).
 * Entra no lugar de `@colyseus/sdk`: a "sala" roda dentro da página, com as mesmas regras do servidor.
 */
import {
  pontoAlcancavel, type Ponto, BATIDA_MS, type Bolsa, bolsaNova, moldeDe, REGIOES, codificarAparencia, covisDoPousoAlto, criarPousoAlto, decodificarAparencia, ehClasse, type EstadoDoVale, experienciaPara, fichaNova, lerEntradas, limparFala, Mensagem, type NomeDeHabilidade,
  type OpcoesDoVale, refugioDoPousoAlto, SALA_PORTAL, vestirClasse, VISTA,
} from "@arrebol/shared";
import { Andarilho } from "../../../server/src/mundo/Andarilho.ts";
import { Convivio } from "../../../server/src/mundo/Convivio.ts";
import { type Heroi, Luta } from "../../../server/src/mundo/Luta.ts";
import { retratarBicho, retratarHeroi } from "../../../server/src/mundo/retrato.ts";
import { jogo } from "../jogo/estado.ts";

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

/** Roupas para provar, uma de cada jeito: a tela Personagem leva ao nível que elas pedem. Só na versão de teste. */
const PARA_PROVAR = [
  "cota-do-jarl", "do-do-oni", "traje-do-jaguar", "vestes-das-fadas", "couraca-de-cinza", "armadura-de-aquiles", "peitoral-do-sol", "placas-de-gelo", "escamas-de-fafnir",
  "elmo-de-geada", "elmo-da-valquiria", "coroa-de-chifres", "elmo-de-hades", "elmo-da-gargula", "chapeu-da-bruxa-do-pantano", "faixa-do-setimo-filho",
  "ombreiras-de-ferro", "asas-de-pedra-jade", "ombreiras-de-gelo", "manto-de-folhas", "pele-do-leao-de-nemeia", "manto-do-vigia",
  "capa-do-tengu", "asas-de-icaro", "capa-da-aurora-boreal", "bandeira-negra", "botas-de-sete-leguas", "grevas-de-magma", "botas-de-neve",
];
/** Na versão de teste se começa com roupas na mochila, algum ouro e todas as regiões abertas no mapa. */
const bolsaDeProva = (): Bolsa => ({
  ...bolsaNova(), ouro: 200, marcos: REGIOES.map(({ id }) => id),
  pecas: PARA_PROVAR.flatMap((id, i) => { const molde = moldeDe(id); return molde ? [{ molde: id, raridade: molde.unica ? 4 : 3, nivel: molde.nivel, semente: i + 1 } as const] : []; }),
});

class ValeLocal extends SalaBase {
  readonly state: EstadoDoVale;
  private readonly mapa = criarPousoAlto();
  private readonly luta = new Luta(this.mapa, covisDoPousoAlto(this.mapa), refugioDoPousoAlto(this.mapa));
  private readonly convivio = new Convivio(this.luta, this.mapa);
  private readonly corpo: Andarilho;
  private readonly heroi: Heroi;
  private aparencia: string;
  private veste = "";
  private readonly inicio = performance.now();
  private ultima = this.inicio;
  private readonly relogio: ReturnType<typeof setInterval>;

  constructor({ aparencia, classe }: OpcoesDoVale) {
    super();
    const roupa = decodificarAparencia(aparencia);
    const ficha = fichaNova(ehClasse(classe) ? classe : "guardiao", roupa.raca);
    this.corpo = new Andarilho(this.mapa, { ...this.mapa.nascer }, ficha.classe);
    this.heroi = this.luta.entrar(EU, this.corpo, ficha);
    this.convivio.entrar(EU, bolsaDeProva());
    this.aparencia = codificarAparencia(vestirClasse(roupa, ficha.classe));
    this.state = this.retratar(0);
    this.relogio = setInterval(() => this.bater(), BATIDA_MS);
    window.addEventListener("arrebol:subir-de-nivel", this.subir);
    window.addEventListener("arrebol:ir", this.ir);
    window.addEventListener("arrebol:ganhar", (e) => this.convivio.dar(EU, (e as CustomEvent<readonly unknown[]>).detail));
    window.addEventListener("arrebol:mostrar", (e) => jogo.mudar({ demonstracao: { nomes: [(e as CustomEvent<NomeDeHabilidade>).detail], combo: null } }));
  }

  /** Só aqui: passear por regiões distantes sem andar até elas. Chega inteiro. */
  private readonly ir = (e: Event) => {
    const { x, y } = (e as CustomEvent<Ponto>).detail;
    this.corpo.posicao = pontoAlcancavel(this.mapa, x, y);
  };

  /** Só aqui: experimentar as habilidades altas sem lutar por horas. No servidor de verdade isto não existe. */
  private readonly subir = (e: Event) => {
    const { nivel, experiencia } = this.heroi.ficha;
    let falta = -experiencia;
    for (let n = nivel; n < (e as CustomEvent<number>).detail; n++) falta += experienciaPara(n);
    if (falta > 0) this.luta.premiar(this.heroi, falta, this.corpo.posicao);
  };

  override send(tipo: string, bruto?: unknown) {
    if (tipo === Mensagem.Andar) {
      const lote = lerEntradas(bruto);
      if (lote) this.corpo.receber(lote);
    } else if (tipo === Mensagem.Vestir) {
      this.vestir(bruto);
    } else if (tipo === Mensagem.Distribuir) {
      this.luta.distribuir(EU, bruto);
    } else if (tipo === Mensagem.Redistribuir) {
      if (!this.luta.redistribuir(EU)) this.avisar(Mensagem.Recado, "Espere a luta acabar para devolver os pontos.");
    } else if (tipo === Mensagem.Aprender) {
      this.luta.aprender(EU, bruto, this.convivio.bolsaDe(EU)?.feitos.length ?? 0);
    } else if (tipo === Mensagem.Barra) {
      if (!this.luta.montarBarra(EU, bruto)) this.avisar(Mensagem.Recado, "Espere a luta acabar para trocar as habilidades.");
    } else if (tipo === Mensagem.Tratar || tipo === Mensagem.Usar || tipo === Mensagem.Equipar || tipo === Mensagem.Viajar) {
      const recusa = tipo === Mensagem.Tratar ? this.convivio.tratar(EU, bruto) : tipo === Mensagem.Usar ? this.convivio.usar(EU, bruto) : tipo === Mensagem.Viajar ? this.convivio.viajar(EU, bruto) : this.convivio.equipar(EU, bruto);
      if (recusa !== null) this.avisar(Mensagem.Recado, recusa);
    } else if (tipo === Mensagem.TrocarClasse) {
      if (ehClasse(bruto) && this.luta.trocarClasse(EU, bruto)) {
        this.convivio.aoTrocarDeClasse(EU);
        this.vestir(this.aparencia);
      } else this.avisar(Mensagem.Recado, "Espere a luta acabar para trocar de classe.");
    } else if (tipo === Mensagem.Falar) {
      const texto = limparFala(bruto);
      if (texto) this.avisar(Mensagem.Falar, { de: EU, nome: "Visitante 1", texto });
    }
  }

  private vestir(bruto: unknown) {
    const roupa = decodificarAparencia(bruto);
    if (roupa.raca !== this.heroi.ficha.raca) this.luta.trocarRaca(EU, roupa.raca);
    this.aparencia = codificarAparencia({ ...vestirClasse(roupa, this.heroi.ficha.classe), veste: this.convivio.vesteDe(EU) });
  }

  override async leave() {
    clearInterval(this.relogio);
    window.removeEventListener("arrebol:subir-de-nivel", this.subir);
    window.removeEventListener("arrebol:ir", this.ir);
    await super.leave();
  }

  private bater() {
    const agora = performance.now();
    const segundos = Math.min(agora - this.ultima, 250) / 1000;
    this.ultima = agora;
    const tempo = Math.round(agora - this.inicio);
    this.luta.avancar(tempo, segundos);
    this.convivio.avancar();
    Object.assign(this.state, this.retratar(tempo));
    this.mostrar(this.state);
    const eventos = this.luta.colher().filter((e) => this.perto(e)).map((e) => ({ ...e, x: Math.round(e.x), y: Math.round(e.y) }));
    if (eventos.length > 0) this.avisar(Mensagem.Eventos, eventos);
  }

  private perto({ x, y }: { x: number; y: number }) {
    const aqui = this.corpo.posicao;
    return Math.abs(x - aqui.x) <= VISTA.x && Math.abs(y - aqui.y) <= VISTA.y;
  }

  private retratar(tempo: number): EstadoDoVale {
    const veste = this.convivio.vesteDe(EU);
    if (veste !== this.veste) {
      this.veste = veste;
      this.aparencia = codificarAparencia({ ...decodificarAparencia(this.aparencia), veste });
    }
    const eu = { nome: "Visitante 1", visitante: true, aparencia: this.aparencia, ausente: false, ...retratarHeroi(this.heroi), bolsa: this.convivio.textoDe(EU) };
    const perto = [...this.luta.bichos.values()].filter((b) => this.perto(b.posicao));
    const bichos = new Map(perto.map((b) => [b.id, retratarBicho(b, tempo)]));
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
