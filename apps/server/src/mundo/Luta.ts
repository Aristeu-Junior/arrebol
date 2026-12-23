import {
  type Acerto, CHANCE_DE_CRITICO, corpoNovo, type Covil, dentro, type Elemento, ESQUIVA, type Evento, type Forma, SEGUNDOS_CAIDO,
  type Habilidade, habilidade, invulneravel, kitDaArma, type Mapa, medirDano, type Ponto, rumo, rumosDoTiro, VIDA_MAXIMA, voo, type Zona,
} from "@arrebol/shared";
import type { Andarilho } from "./Andarilho.ts";
import { Bicho, naArea, type Preparo } from "./Bicho.ts";
import { Marcas } from "./Marcas.ts";



/** Raio dos pés de uma pessoa, para saber se um golpe pegou. */
const RAIO_DO_HEROI = 7;
/** Quanto no passado um golpe pode valer. Cobre uma internet ruim sem premiar quem mente. */
const PASSADO_MAXIMO_MS = 400;
/** Até quanto se espera pelos passos de alguém para decidir se ele saiu da área. */
const ATRASO_MAXIMO_MS = 300;
/** Folga entre dois golpes contra a mesma pessoa: sem ela, três inimigos juntos não dão chance de escapar. */
const REVEZAMENTO_MS = 420;
const PROTECAO_AO_LEVANTAR_MS = 3000;
const CALMA_MS = 6000;
const CURA_POR_SEGUNDO = 7;
const CURA_POR_VITORIA = 15;
/** Distância em que um golpe ainda pode interessar a alguém. */
const ALCANCE_DE_TUDO = 420;

/** Um golpe de inimigo que já saiu e ainda precisa saber onde cada um estava. */
interface Prova {
  fim: number;
  forma: Forma;
  origem: Ponto;
  mira: Ponto;
  dano: number;
  elemento: Elemento;
  de: string;
}

export interface Heroi {
  id: string;
  corpo: Andarilho;
  vida: number;
  marcas: Marcas;
  provas: Prova[];
  /** Quanto o relógio desta pessoa anda atrás do servidor. */
  atraso: number;
  feridoEm: number;
  caidoAte: number;
  protegidoAte: number;
  /** Instantes dos golpes inimigos já marcados contra ela. */
  golpesMarcados: number[];
}

interface Tiro {
  id: string;
  origem: Ponto;
  rumo: Ponto;
  velocidade: number;
  distancia: number;
  raio: number;
  inicio: number;
  de: string;
}
interface TiroDeHeroi extends Tiro {
  habilidade: Habilidade;
  causa: number;
  /** O alvo vale onde a pessoa o via quando atirou. */
  atraso: number;
  jaPegou: Set<string>;
}
interface TiroDeBicho extends Tiro {
  dano: number;
  elemento: Elemento;
}
interface Queda {
  fim: number;
  centro: Ponto;
  raio: number;
  heroi: string;
  habilidade: Habilidade;
  causa: number;
  atraso: number;
}

const distancia = (a: Ponto, b: Ponto) => Math.hypot(a.x - b.x, a.y - b.y);

/** Toda a luta de um mapa. Não conhece rede nem tela: recebe passos e devolve acontecimentos. */
export class Luta {
  readonly bichos = new Map<string, Bicho>();
  readonly herois = new Map<string, Heroi>();
  private agora = 0;
  private eventos: Evento[] = [];
  private tirosDosHerois: TiroDeHeroi[] = [];
  private tirosDosBichos: TiroDeBicho[] = [];
  private quedas: Queda[] = [];
  private numero = 0;

  constructor(
    private readonly mapa: Mapa,
    covis: readonly Covil[],
    private readonly refugio: Omit<Zona, "nome"> | null,
    private readonly acaso: () => number = Math.random,
  ) {
    covis.forEach(({ tipo, x, y }, i) => {
      const id = `b${i}`;
      this.bichos.set(id, new Bicho(id, tipo, { x, y }, mapa, refugio, acaso));
    });
  }

  entrar(id: string, corpo: Andarilho): Heroi {
    const heroi: Heroi = {
      id, corpo, vida: VIDA_MAXIMA, marcas: new Marcas(), provas: [], atraso: 0, feridoEm: -Infinity, caidoAte: 0, protegidoAte: 0, golpesMarcados: [],
    };
    this.herois.set(id, heroi);
    return heroi;
  }

  sair(id: string) {
    this.herois.delete(id);
    for (const bicho of this.bichos.values()) bicho.esquecer(id);
  }

  colher(): Evento[] {
    const colhidos = this.eventos;
    this.eventos = [];
    return colhidos;
  }

  provocar(bicho: string, heroi: string) {
    this.bichos.get(bicho)?.provocar(heroi, 5);
  }

  /** Põe a marca de um elemento num inimigo. */
  marcar(id: string, elemento: Elemento, dano: number, de: string) {
    const bicho = this.bichos.get(id);
    if (!bicho?.vivo || !bicho.estados.por(elemento, dano, de, this.agora) || !bicho.estados.preso) return;
    this.cancelar(bicho);
    bicho.interromper(this.agora);
  }

  avancar(agora: number, segundos: number) {
    this.agora = agora;
    for (const heroi of this.herois.values()) this.viverHeroi(heroi, segundos);
    this.voarTiros(segundos);
    for (const queda of this.quedas) if (agora >= queda.fim) this.cair(queda);
    this.quedas = this.quedas.filter((q) => agora < q.fim);
    this.viverBichos(segundos);
  }

  // ---------------------------------------------------------------- pessoas

  private viverHeroi(heroi: Heroi, segundos: number) {
    const { corpo, marcas } = heroi;
    if (!corpo.corpo.vivo) {
      // Os passos continuam sendo respondidos, só não fazem nada.
      corpo.avancar(segundos);
      heroi.provas = [];
      if (this.agora >= heroi.caidoAte) this.levantar(heroi);
      return;
    }
    let andou = false;
    corpo.avancar(segundos, (acertos, tempo) => {
      andou = true;
      const relogio = Math.max(this.agora - ATRASO_MAXIMO_MS, Math.min(tempo, this.agora));
      heroi.atraso = this.agora - relogio;
      this.provar(heroi, relogio);
      for (const acerto of acertos) this.agir(heroi, acerto);
    });
    if (!andou) this.provar(heroi, this.agora - heroi.atraso);
    if (!corpo.corpo.vivo) return;

    for (const { elemento, quanto, de } of marcas.avancar(this.agora)) {
      this.ferirHeroi(heroi, { quanto, elemento, de, critico: false, relacao: 0, continuo: true });
    }
    if (corpo.corpo.fator !== marcas.passo) corpo.corpo = { ...corpo.corpo, fator: marcas.passo };
    if (corpo.corpo.vivo && heroi.vida < VIDA_MAXIMA && this.agora - heroi.feridoEm > CALMA_MS) {
      heroi.vida = Math.min(VIDA_MAXIMA, heroi.vida + CURA_POR_SEGUNDO * segundos);
    }
  }

  /** Decide os golpes e tiros de inimigos contra onde a pessoa estava naquele instante, na tela dela. */
  private provar(heroi: Heroi, relogio: number) {
    const { corpo } = heroi.corpo;
    const intocavel = invulneravel(corpo) || this.agora < heroi.protegidoAte;
    const vencidas = heroi.provas.filter((p) => p.fim <= relogio);
    if (vencidas.length > 0) heroi.provas = heroi.provas.filter((p) => p.fim > relogio);
    if (intocavel) return;
    for (const { forma, origem, mira, dano, elemento, de } of vencidas) {
      if (dentro(forma, origem, mira, corpo, RAIO_DO_HEROI)) this.ferirPorBicho(heroi, dano, elemento, de);
    }
    for (const tiro of this.tirosDosBichos) {
      const andado = ((relogio - tiro.inicio) / 1000) * tiro.velocidade;
      if (andado < 0 || andado > tiro.distancia) continue;
      const onde = { x: tiro.origem.x + tiro.rumo.x * andado, y: tiro.origem.y + tiro.rumo.y * andado };
      if (distancia(onde, corpo) > tiro.raio + RAIO_DO_HEROI) continue;
      this.tirosDosBichos = this.tirosDosBichos.filter((t) => t !== tiro);
      this.eventos.push({ t: "some", id: tiro.id, ...onde });
      this.ferirPorBicho(heroi, tiro.dano, tiro.elemento, tiro.de);
    }
  }

  private ferirPorBicho(heroi: Heroi, dano: number, elemento: Elemento, de: string) {
    if (!heroi.corpo.corpo.vivo) return;
    const causa = this.bichos.get(de)?.estados.causa ?? 1;
    const { quanto } = medirDano({
      dano: dano * causa * heroi.marcas.sofre, elemento, fraquezas: [], resistencias: [], sorte: this.acaso(), critico: false,
    });
    heroi.marcas.por(elemento, quanto, de, this.agora);
    this.ferirHeroi(heroi, { quanto, elemento, de, critico: false, relacao: 0, continuo: false });
  }

  private ferirHeroi(heroi: Heroi, dano: { quanto: number; elemento: Elemento; de: string; critico: boolean; relacao: -1 | 0 | 1; continuo: boolean }) {
    if (!heroi.corpo.corpo.vivo) return;
    heroi.vida = Math.max(0, heroi.vida - dano.quanto);
    heroi.feridoEm = this.agora;
    this.eventos.push({ t: "dano", em: heroi.id, ...dano, ...heroi.corpo.posicao });
    if (heroi.vida > 0) return;
    heroi.corpo.corpo = { ...heroi.corpo.corpo, vivo: false, golpe: null, impulso: null, preso: 0, fator: 1 };
    heroi.caidoAte = this.agora + SEGUNDOS_CAIDO * 1000;
    heroi.marcas.limpar();
    heroi.provas = [];
    this.eventos.push({ t: "morte", quem: heroi.id, de: dano.de, ...heroi.corpo.posicao });
    for (const bicho of this.bichos.values()) bicho.esquecer(heroi.id);
  }

  private levantar(heroi: Heroi) {
    const { x, y } = this.mapa.nascer;
    heroi.corpo.corpo = corpoNovo({ x, y }, heroi.corpo.corpo.arma);
    heroi.vida = VIDA_MAXIMA;
    heroi.feridoEm = -Infinity;
    heroi.protegidoAte = this.agora + PROTECAO_AO_LEVANTAR_MS;
  }

  private agir(heroi: Heroi, { fase, qual, arma, mira, de, visto }: Acerto) {
    const aqui = heroi.corpo.posicao;
    if (fase === "comeco") {
      this.eventos.push({ t: "golpe", de: heroi.id, qual, arma, mx: mira.x, my: mira.y, ...aqui });
      return;
    }
    const nome = qual === ESQUIVA ? undefined : kitDaArma(arma)[qual];
    if (!nome) return;
    const h = habilidade(nome);
    const { alcance } = h;
    const causa = heroi.marcas.causa;
    const instante = Math.max(this.agora - PASSADO_MAXIMO_MS, Math.min(visto, this.agora));
    const atraso = this.agora - instante;

    if (alcance.tipo === "projetil") {
      const { velocidade, raio, distancia: maximo } = alcance;
      for (const para of rumosDoTiro(mira, alcance.quantos, alcance.leque)) {
        const tiro: TiroDeHeroi = {
          id: this.novoId(), origem: aqui, rumo: para, velocidade, raio, distancia: voo(this.mapa, aqui, para, maximo), inicio: this.agora, de: heroi.id,
          habilidade: h, causa, atraso, jaPegou: new Set(),
        };
        this.tirosDosHerois.push(tiro);
        this.anunciarTiro(tiro, h.elemento, true);
      }
      return;
    }
    if (alcance.tipo === "alvo") {
      const longe = Math.hypot(mira.x, mira.y);
      const parte = Math.min(1, alcance.distancia / (longe || 1));
      const centro = { x: aqui.x + mira.x * parte, y: aqui.y + mira.y * parte };
      const fim = this.agora + alcance.demora * 1000;
      this.quedas.push({ fim, centro, raio: alcance.raio, heroi: heroi.id, habilidade: h, causa, atraso });
      this.eventos.push({
        t: "aviso", id: this.novoId(), de: heroi.id, forma: { tipo: "circulo", raio: alcance.raio }, mx: 0, my: 1, inicio: this.agora, fim,
        elemento: h.elemento, amigo: true, ...centro,
      });
      return;
    }
    const rastro = alcance.tipo === "rastro";
    const forma: Forma = rastro ? { tipo: "linha", comprimento: distancia(de, aqui), largura: alcance.largura } : alcance.forma;
    const [origem, direcao] = rastro ? [de, { x: aqui.x - de.x, y: aqui.y - de.y }] : [aqui, mira];
    for (const bicho of this.bichos.values()) {
      if (bicho.vivo && dentro(forma, origem, direcao, bicho.onde(instante), bicho.ficha.raio)) this.ferirBicho(bicho, heroi.id, h, causa, origem);
    }
  }

  // ---------------------------------------------------------------- tiros e quedas

  private novoId() {
    this.numero += 1;
    return `e${this.numero}`;
  }

  private anunciarTiro({ id, de, rumo: { x: rx, y: ry }, velocidade, distancia: d, inicio, origem }: Tiro, elemento: Elemento, amigo: boolean) {
    this.eventos.push({ t: "projetil", id, de, vx: rx * velocidade, vy: ry * velocidade, distancia: d, elemento, inicio, amigo, ...origem });
  }

  private voarTiros(segundos: number) {
    this.tirosDosHerois = this.tirosDosHerois.filter((tiro) => {
      const ate = Math.min(tiro.distancia, ((this.agora - tiro.inicio) / 1000) * tiro.velocidade);
      const desde = Math.max(0, ate - tiro.velocidade * Math.max(segundos, 0.05) * 1.5);
      const alvos = [...this.bichos.values()]
        .filter((b) => b.vivo && !tiro.jaPegou.has(b.id))
        .map((bicho) => {
          const p = bicho.onde(this.agora - tiro.atraso);
          const [dx, dy] = [p.x - tiro.origem.x, p.y - tiro.origem.y];
          return { bicho, frente: dx * tiro.rumo.x + dy * tiro.rumo.y, lado: Math.abs(dy * tiro.rumo.x - dx * tiro.rumo.y), folga: tiro.raio + bicho.ficha.raio };
        })
        .filter(({ frente, lado, folga }) => lado <= folga && frente >= desde - folga && frente <= ate + folga)
        .sort((a, b) => a.frente - b.frente);
      for (const { bicho, frente } of alvos) {
        tiro.jaPegou.add(bicho.id);
        this.ferirBicho(bicho, tiro.de, tiro.habilidade, tiro.causa, tiro.origem);
        if (tiro.habilidade.alcance.tipo === "projetil" && tiro.habilidade.alcance.atravessa) continue;
        const parou = Math.max(0, frente);
        this.eventos.push({ t: "some", id: tiro.id, x: tiro.origem.x + tiro.rumo.x * parou, y: tiro.origem.y + tiro.rumo.y * parou });
        return false;
      }
      return ate < tiro.distancia;
    });
    // Contra pessoas, quem decide é `provar`; aqui só se esquece o que já passou para todo mundo.
    this.tirosDosBichos = this.tirosDosBichos.filter(
      (t) => ((this.agora - ATRASO_MAXIMO_MS - t.inicio) / 1000) * t.velocidade < t.distancia,
    );
  }

  private cair({ centro, raio, heroi, habilidade: h, causa, atraso }: Queda) {
    for (const bicho of this.bichos.values()) {
      if (bicho.vivo && distancia(centro, bicho.onde(this.agora - atraso)) <= raio + bicho.ficha.raio) this.ferirBicho(bicho, heroi, h, causa, centro);
    }
  }

  // ---------------------------------------------------------------- inimigos

  private marcarGolpe(quem: string, fim: number): boolean {
    const heroi = this.herois.get(quem);
    if (!heroi) return false;
    heroi.golpesMarcados = heroi.golpesMarcados.filter((outro) => outro > this.agora - REVEZAMENTO_MS);
    if (heroi.golpesMarcados.some((outro) => Math.abs(outro - fim) < REVEZAMENTO_MS)) return false;
    heroi.golpesMarcados.push(fim);
    return true;
  }

  private viverBichos(segundos: number) {
    const alvos = [...this.herois.values()].filter((h) => h.corpo.corpo.vivo).map((h) => ({ id: h.id, ...h.corpo.posicao }));
    for (const bicho of this.bichos.values()) {
      if (!bicho.vivo) {
        if (bicho.ficha.renasce > 0 && this.agora >= bicho.renasceEm) bicho.renascer();
        else continue;
      }
      for (const { elemento, quanto, de } of bicho.estados.avancar(this.agora)) {
        this.tirarVida(bicho, de, { quanto, elemento, critico: false, relacao: 0, continuo: true });
        if (!bicho.vivo) break;
      }
      if (!bicho.vivo) continue;
      const decisao = bicho.viver(this.agora, segundos, alvos);
      if (decisao?.fazer === "preparar") {
        const { ataque, indice, alvo } = decisao;
        // Fora da vez, o bicho espera ao lado e tenta na próxima batida.
        if (!this.marcarGolpe(alvo.id, this.agora + ataque.preparo * 1000)) {
          bicho.lembrar(this.agora);
          continue;
        }
        const mira = { x: Math.round(alvo.x - bicho.posicao.x), y: Math.round(alvo.y - bicho.posicao.y) || 1 };
        const origem = ataque.onde === "no-alvo" ? { x: alvo.x, y: alvo.y } : bicho.posicao;
        const fim = this.agora + ataque.preparo * 1000;
        const aviso = this.novoId();
        bicho.preparar({ ataque, aviso, origem, mira, fim }, indice);
        this.eventos.push({
          t: "aviso", id: aviso, de: bicho.id, forma: ataque.forma, mx: mira.x, my: mira.y, inicio: this.agora, fim, elemento: ataque.elemento,
          amigo: false, ...origem,
        });
      } else if (decisao?.fazer === "golpear") {
        this.golpear(bicho, decisao.preparo);
      }
      bicho.lembrar(this.agora);
    }
  }

  private golpear(bicho: Bicho, { ataque, origem, mira, fim }: Preparo) {
    bicho.golpear(this.agora);
    const { dano, elemento, forma, projetil } = ataque;
    if (projetil) {
      const para = rumo(mira);
      const tiro: TiroDeBicho = {
        id: this.novoId(), origem, rumo: para, velocidade: projetil.velocidade, raio: projetil.raio, inicio: this.agora, de: bicho.id, dano, elemento,
        distancia: voo(this.mapa, origem, para, projetil.distancia),
      };
      this.tirosDosBichos.push(tiro);
      this.anunciarTiro(tiro, elemento, false);
      return;
    }
    for (const heroi of this.herois.values()) {
      if (heroi.corpo.corpo.vivo && !naArea(this.refugio, heroi.corpo.posicao) && distancia(heroi.corpo.posicao, origem) < ALCANCE_DE_TUDO) {
        heroi.provas.push({ fim, forma, origem, mira, dano, elemento, de: bicho.id });
      }
    }
  }

  private ferirBicho(bicho: Bicho, de: string, h: Habilidade, causa: number, origem: Ponto) {
    const critico = this.acaso() < CHANCE_DE_CRITICO;
    const { quanto, relacao } = medirDano({
      dano: h.dano * causa * bicho.estados.sofre, elemento: h.elemento, fraquezas: bicho.ficha.fraquezas, resistencias: bicho.ficha.resistencias,
      sorte: this.acaso(), critico,
    });
    bicho.empurrar({ x: bicho.posicao.x - origem.x, y: bicho.posicao.y - origem.y }, h.empurrao, this.agora);
    this.tirarVida(bicho, de, { quanto, elemento: h.elemento, critico, relacao, continuo: false });
    if (!h.semMarca && relacao !== -1) this.marcar(bicho.id, h.elemento, quanto, de);
  }

  private tirarVida(bicho: Bicho, de: string, dano: { quanto: number; elemento: Elemento; critico: boolean; relacao: -1 | 0 | 1; continuo: boolean }) {
    this.eventos.push({ t: "dano", em: bicho.id, de, ...dano, ...bicho.posicao });
    if (bicho.ficha.velocidade === 0) return;
    if (this.herois.has(de)) bicho.provocar(de, dano.quanto);
    bicho.vida -= dano.quanto;
    if (bicho.vida > 0) return;
    this.cancelar(bicho);
    for (const quem of bicho.odio.keys()) {
      const heroi = this.herois.get(quem);
      if (!heroi?.corpo.corpo.vivo || distancia(heroi.corpo.posicao, bicho.posicao) > ALCANCE_DE_TUDO) continue;
      heroi.vida = Math.min(VIDA_MAXIMA, heroi.vida + CURA_POR_VITORIA);
      this.eventos.push({ t: "cura", em: quem, quanto: CURA_POR_VITORIA, ...heroi.corpo.posicao });
    }
    bicho.morrer(this.agora);
    this.eventos.push({ t: "morte", quem: bicho.id, de, ...bicho.posicao });
  }

  private cancelar(bicho: Bicho) {
    if (bicho.preparo) this.eventos.push({ t: "cancela", id: bicho.preparo.aviso, ...bicho.preparo.origem });
  }
}
