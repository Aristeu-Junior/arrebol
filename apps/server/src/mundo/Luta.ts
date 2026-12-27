import {
  aparando, daParaAparar, type JeitoDoGolpe, premiarGuarda,
  type Acerto, afinar, aprender, arrumarBarra, type Combo, combosDe, habilidadeDe, JANELA_DO_COMBO_MS, montarBarra, type Passivas, RACA, passivasDaFicha, RUMO_DA_DIRECAO, SEM_CAMINHO, ataquePesado, type Classe, corpoNovo, type Covil, danoDaRaca, dentro, distribuir, type Efeito, type Elemento, experienciaDoBicho, type Evento, type Ficha, type Vestido,
  fichaNova, forcaDoBicho, type Forma, FURIA_ABAIXO_DE, ganharExperiencia, GOLPES_ATE_A_BRASA, type Habilidade, invulneravel, jeitoDoAtaque, type Mapa, MARCAS, medirDano, type NomeDeBencao, type NomeDeHabilidade,
  type Numeros, numerosDe, PASSO, type Ponto, pontosDaChuva, resisteDaRaca, rumo, rumosDoTiro, SEGUNDOS_CAIDO, SEM_PONTOS, voo, type Zona,
} from "@arrebol/shared";
import type { Andarilho } from "./Andarilho.ts";
import { Bencaos } from "./Bencaos.ts";
import { Bicho, naArea, type Preparo } from "./Bicho.ts";
import { Marcas, type Reforco } from "./Marcas.ts";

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
/** Partes da vida inteira. */
const DESCANSO_POR_SEGUNDO = 0.07;
const CURA_POR_VITORIA = 0.13;
const ESCUDO_MS = 9000;
const ARMADILHAS_POR_PESSOA = 2;
/** Quão longe da mira a corrente de raios ainda acha um inimigo. */
const FOLGA_DA_CORRENTE = 90;
/** Quanto da dor que continua sobra em quem resiste ao elemento dela. */
const DOR_DE_QUEM_RESISTE = 0.5;
/** Quantas vezes o atordoado comum dura para quem teve o golpe aparado. */
const ATORDOA_AO_APARAR = 2;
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
  golpe: string;
  jeito: JeitoDoGolpe;
  /** Estava dentro da área quando o golpe começou: se não estiver no fim, foi porque saiu. */
  ameacava: boolean;
}

export interface Heroi {
  id: string;
  corpo: Andarilho;
  ficha: Ficha;
  /** O que a ficha vira na luta. */
  numeros: Numeros;
  /** O que os talentos dela ligam para sempre. */
  passivas: Passivas;
  vida: number;
  escudo: number;
  escudoAte: number;
  marcas: Marcas;
  bencaos: Bencaos;
  /** Golpes comuns já dados, para o fogo dos dracônicos e os talentos que contam golpes. */
  seguidos: number;
  provas: Prova[];
  /** Quando ergueu e baixou a arma pela última vez, no relógio dela. */
  guarda: { desde: number; ate: number };
  combos: readonly Combo[];
  /** A última habilidade que ela soltou, para os combos. */
  ultima: { nome: NomeDeHabilidade; quando: number } | null;
  /** Quanto o relógio desta pessoa anda atrás do servidor. */
  atraso: number;
  feridoEm: number;
  caidoAte: number;
  protegidoAte: number;
  /** Instantes dos golpes inimigos já marcados contra ela. */
  golpesMarcados: number[];
}

/** Tudo o que vale para um golpe, do jeito que a pessoa estava ao soltá-lo. */
interface Forca {
  de: string;
  habilidade: Habilidade;
  causa: number;
  critico: number;
  danoCritico: number;
  passivas: Passivas;
  /** O que o golpe deixa em quem acerta, e com que força. */
  marcas: Elemento[];
  reforco: Reforco;
  /** O alvo vale onde a pessoa o via quando bateu. */
  atraso: number;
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
  habilidade: NomeDeHabilidade;
  forca: Forca;
  jaPegou: Set<string>;
}
interface TiroDeBicho extends Tiro {
  golpe: string;
  /** Quem já o atravessou esquivando. */
  esquivaram: Set<string>;
  dano: number;
  elemento: Elemento;
}
interface Queda {
  fim: number;
  forma: Forma;
  centro: Ponto;
  mira: Ponto;
  forca: Forca;
}
/** Armadilha ou chão sagrado. */
interface Campo {
  id: string;
  tipo: "armadilha" | "campo";
  centro: Ponto;
  raio: number;
  gatilho: number;
  fim: number;
  cada: number;
  proximo: number;
  forca: Forca;
}

const distancia = (a: Ponto, b: Ponto) => Math.hypot(a.x - b.x, a.y - b.y);

/** Toda a luta de um mapa. Não conhece rede nem tela: recebe passos e devolve acontecimentos. */
export class Luta {
  readonly bichos = new Map<string, Bicho>();
  readonly herois = new Map<string, Heroi>();
  /** Relógio da luta, em milissegundos. */
  agora = 0;
  /** Chamado para cada pessoa que ajudou a derrubar um inimigo. */
  aoVencer: (heroi: Heroi, bicho: Bicho) => void = () => undefined;
  private eventos: Evento[] = [];
  private tirosDosHerois: TiroDeHeroi[] = [];
  private tirosDosBichos: TiroDeBicho[] = [];
  private quedas: Queda[] = [];
  private campos: Campo[] = [];
  private numero = 0;

  constructor(
    private readonly mapa: Mapa,
    covis: readonly Covil[],
    private readonly refugio: Omit<Zona, "nome"> | null,
    private readonly acaso: () => number = Math.random,
  ) {
    covis.forEach(({ tipo, x, y, nivel }, i) => {
      const id = `b${i}`;
      this.bichos.set(id, new Bicho(id, tipo, { x, y }, mapa, refugio, acaso, nivel));
    });
  }

  entrar(id: string, corpo: Andarilho, ficha: Ficha = fichaNova(corpo.corpo.classe, "humano")): Heroi {
    const numeros = numerosDe(ficha);
    const heroi: Heroi = {
      id, corpo, ficha, numeros, passivas: passivasDaFicha(ficha), vida: numeros.vida, escudo: 0, escudoAte: 0, marcas: new Marcas(), bencaos: new Bencaos(), seguidos: 0, combos: combosDe(ficha.classe, ficha.caminhos), ultima: null, provas: [], guarda: { desde: -Infinity, ate: -Infinity }, atraso: 0,
      feridoEm: -Infinity, caidoAte: 0, protegidoAte: 0, golpesMarcados: [],
    };
    corpo.corpo = afinar(corpo.corpo, ficha, numeros);
    this.herois.set(id, heroi);
    return heroi;
  }

  // ---------------------------------------------------------------- ficha

  /** Põe pontos livres nos atributos. Devolve se o pedido valeu. */
  distribuir(id: string, pedido: unknown): boolean {
    const heroi = this.herois.get(id);
    const ficha = heroi && distribuir(heroi.ficha, pedido);
    if (!heroi || !ficha) return false;
    this.mudarFicha(heroi, ficha);
    return true;
  }

  /** Devolve todos os pontos. Não vale no meio da luta, senão a cada inimigo se trocaria tudo. */
  redistribuir(id: string): boolean {
    const heroi = this.herois.get(id);
    if (!heroi || this.lutando(heroi)) return false;
    this.mudarFicha(heroi, { ...heroi.ficha, pontos: SEM_PONTOS });
    return true;
  }

  /** Acende um nó do floco. `feitos` vem da bolsa, nunca do pedido. Vale em qualquer lugar: subir de nível no meio da luta já pode ajudar. */
  aprender(id: string, no: unknown, feitos: number): boolean {
    const heroi = this.herois.get(id);
    const ficha = heroi && aprender(heroi.ficha, no, feitos);
    if (!heroi || !ficha) return false;
    this.mudarFicha(heroi, ficha);
    return true;
  }

  /** Escolhe as habilidades dos botões. Fora da luta, senão cinco virariam seis. */
  montarBarra(id: string, pedida: unknown): boolean {
    const heroi = this.herois.get(id);
    const ficha = heroi && !this.lutando(heroi) && montarBarra(heroi.ficha, pedida);
    if (!heroi || !ficha) return false;
    this.mudarFicha(heroi, ficha);
    return true;
  }

  trocarClasse(id: string, classe: Classe): boolean {
    const heroi = this.herois.get(id);
    if (!heroi || this.lutando(heroi) || !heroi.corpo.corpo.vivo) return false;
    heroi.bencaos.limpar();
    heroi.escudo = 0;
    const { x, y } = heroi.corpo.posicao;
    heroi.corpo.corpo = { ...corpoNovo({ x, y }, classe), direcao: heroi.corpo.direcao };
    const nova = { ...heroi.ficha, classe, pontos: SEM_PONTOS, caminhos: SEM_CAMINHO };
    this.mudarFicha(heroi, { ...nova, barra: arrumarBarra(nova, null, true) });
    heroi.vida = heroi.numeros.vida;
    return true;
  }

  trocarRaca(id: string, raca: Ficha["raca"]) {
    const heroi = this.herois.get(id);
    if (heroi) this.mudarFicha(heroi, { ...heroi.ficha, raca });
  }

  /** Troca o que a pessoa veste. A vida continua na mesma proporção: vestir não cura. */
  equipar(heroi: Heroi, vestido: Vestido) {
    const parte = heroi.vida / heroi.numeros.vida;
    this.mudarFicha(heroi, { ...heroi.ficha, vestido });
    if (heroi.corpo.corpo.vivo) heroi.vida = Math.max(1, Math.round(heroi.numeros.vida * parte));
  }

  lutando(heroi: Heroi) {
    return this.agora - heroi.feridoEm < CALMA_MS || [...this.bichos.values()].some((b) => b.alvo === heroi.id);
  }

  private ritmoDe({ numeros, bencaos }: Heroi) {
    return numeros.ritmo * bencaos.vezes("ritmo");
  }

  private mudarFicha(heroi: Heroi, ficha: Ficha) {
    const antes = heroi.numeros.vida;
    heroi.ficha = ficha;
    heroi.numeros = numerosDe(ficha);
    heroi.passivas = passivasDaFicha(ficha);
    heroi.combos = combosDe(ficha.classe, ficha.caminhos);
    // Vigor novo já vem cheio; o que diminuir não deixa vida sobrando.
    if (heroi.corpo.corpo.vivo) heroi.vida = Math.min(heroi.numeros.vida, heroi.vida + Math.max(0, heroi.numeros.vida - antes));
    // Já com as bênçãos: até a próxima batida, o navegador dela continua contando com a rapidez que tinha.
    heroi.corpo.corpo = { ...afinar(heroi.corpo.corpo, ficha, heroi.numeros), ritmo: this.ritmoDe(heroi) };
  }

  private ensinar(heroi: Heroi, bicho: Bicho) {
    const { ficha } = heroi;
    const quanto = Math.round(experienciaDoBicho(bicho.tipo, bicho.nivel, ficha.nivel) * (RACA[ficha.raca].experiencia ?? 1));
    this.premiar(heroi, quanto, bicho.posicao);
  }

  /** Soma experiência e, se couber, sobe de nível com a vida cheia. */
  premiar(heroi: Heroi, quanto: number, onde: Ponto) {
    const { ficha } = heroi;
    const depois = ganharExperiencia(ficha, quanto);
    if (depois === ficha) return;
    this.eventos.push({ t: "experiencia", em: heroi.id, quanto, ...onde });
    this.mudarFicha(heroi, depois);
    if (depois.nivel === ficha.nivel) return;
    heroi.vida = heroi.numeros.vida;
    this.eventos.push({ t: "nivel", em: heroi.id, nivel: depois.nivel, ...heroi.corpo.posicao });
  }

  /** Um acontecimento que nasce fora da luta e aparece junto com os dela. */
  anunciar(evento: Evento) {
    this.eventos.push(evento);
  }

  sair(id: string) {
    for (const { id: campo, centro } of this.campos.filter((c) => c.forca.de === id)) this.eventos.push({ t: "some", id: campo, ...centro });
    this.campos = this.campos.filter((c) => c.forca.de !== id);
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
  marcar(id: string, elemento: Elemento, dano: number, de: string, reforco: Reforco = {}) {
    const bicho = this.bichos.get(id);
    if (!bicho?.vivo || !bicho.estados.por(elemento, dano, de, this.agora, reforco) || !bicho.estados.preso) return;
    this.cancelar(bicho, true);
    bicho.interromper(this.agora);
  }

  avancar(agora: number, segundos: number) {
    this.agora = agora;
    for (const heroi of this.herois.values()) this.viverHeroi(heroi, segundos);
    this.voarTiros(segundos);
    for (const queda of this.quedas) if (agora >= queda.fim) this.cair(queda);
    this.quedas = this.quedas.filter((q) => agora < q.fim);
    this.viverCampos();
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
    if (!corpo.corpo.vivo) return;
    const { bencaos, numeros, ficha } = heroi;
    if (ficha.raca === "orc" && heroi.vida < numeros.vida * FURIA_ABAIXO_DE) bencaos.por("furia", this.agora);
    const volta = bencaos.avancar(this.agora);
    if (volta > 0) this.curar(heroi, volta);
    if (this.agora >= heroi.escudoAte) heroi.escudo = 0;
    const fator = marcas.passo * bencaos.vezes("passo") * numeros.passo;
    const ritmo = this.ritmoDe(heroi);
    if (corpo.corpo.fator !== fator || corpo.corpo.ritmo !== ritmo) corpo.corpo = { ...corpo.corpo, fator, ritmo };
    if (heroi.vida < numeros.vida && this.agora - heroi.feridoEm > CALMA_MS) {
      heroi.vida = Math.min(numeros.vida, heroi.vida + numeros.vida * DESCANSO_POR_SEGUNDO * segundos);
    }
  }

  /** Decide os golpes e tiros de inimigos contra onde a pessoa estava naquele instante, na tela dela. */
  private provar(heroi: Heroi, relogio: number) {
    const { corpo } = heroi.corpo;
    const guardando = aparando(corpo);
    if (guardando) heroi.guarda = { desde: relogio - heroi.guarda.ate > PASSO * 1500 ? relogio : heroi.guarda.desde, ate: relogio };
    const intocavel = invulneravel(corpo) || this.agora < heroi.protegidoAte;
    const vencidas = heroi.provas.filter((p) => p.fim <= relogio);
    if (vencidas.length > 0) heroi.provas = heroi.provas.filter((p) => p.fim > relogio);
    const esquivando = invulneravel(corpo);
    for (const { forma, origem, mira, dano, elemento, de, golpe, jeito, ameacava, fim } of vencidas) {
      const pega = dentro(forma, origem, mira, corpo, RAIO_DO_HEROI);
      // O golpe pode chegar aqui um instante depois de valer: conta se a arma estava erguida na hora dele.
      const aparou = guardando || (fim >= heroi.guarda.desde && fim <= heroi.guarda.ate);
      if (pega && aparou && !intocavel && daParaAparar(jeito)) this.aparou(heroi, de, golpe, null);
      else if (pega && !intocavel) this.ferirPorBicho(heroi, dano, elemento, de, golpe);
      else if (pega ? esquivando : ameacava) this.esquivou(heroi, de, golpe);
    }
    if (intocavel && !esquivando) return;
    for (const tiro of this.tirosDosBichos) {
      const andado = ((relogio - tiro.inicio) / 1000) * tiro.velocidade;
      if (andado < 0 || andado > tiro.distancia) continue;
      const onde = { x: tiro.origem.x + tiro.rumo.x * andado, y: tiro.origem.y + tiro.rumo.y * andado };
      if (distancia(onde, corpo) > tiro.raio + RAIO_DO_HEROI) continue;
      if (esquivando) {
        if (!tiro.esquivaram.has(heroi.id)) this.esquivou(heroi, tiro.de, tiro.golpe);
        tiro.esquivaram.add(heroi.id);
        continue;
      }
      this.tirosDosBichos = this.tirosDosBichos.filter((t) => t !== tiro);
      this.eventos.push({ t: "some", id: tiro.id, ...onde });
      if (guardando) this.aparou(heroi, tiro.de, tiro.golpe, tiro);
      else this.ferirPorBicho(heroi, tiro.dano, tiro.elemento, tiro.de, tiro.golpe);
    }
  }

  private esquivou(heroi: Heroi, de: string, golpe: string) {
    this.eventos.push({ t: "esquivou", em: heroi.id, de, golpe, ...heroi.corpo.posicao });
    for (const bencao of heroi.passivas.aoEsquivar) this.darBencao(heroi, bencao);
  }

  /** O golpe não fere. De perto, quem bateu fica atordoado e exposto; de longe, o tiro volta para quem atirou. */
  private aparou(heroi: Heroi, de: string, golpe: string, tiro: TiroDeBicho | null) {
    heroi.corpo.corpo = premiarGuarda(heroi.corpo.corpo);
    heroi.feridoEm = this.agora;
    this.eventos.push({ t: "aparou", em: heroi.id, de, golpe, tiro: tiro !== null, ...heroi.corpo.posicao });
    const bicho = this.bichos.get(de);
    if (!bicho?.vivo) return;
    if (!tiro) {
      this.marcar(de, "raio", 0, heroi.id, { duracao: ATORDOA_AO_APARAR });
      this.marcar(de, "luz", 0, heroi.id);
      return;
    }
    const quanto = Math.max(1, Math.round(tiro.dano * forcaDoBicho(bicho.nivel)));
    this.tirarVida(bicho, heroi.id, { quanto, elemento: tiro.elemento, critico: false, relacao: 0, continuo: false });
  }

  darBencao(heroi: Heroi, qual: NomeDeBencao) {
    heroi.bencaos.por(qual, this.agora);
    this.eventos.push({ t: "bencao", em: heroi.id, qual, ...heroi.corpo.posicao });
  }

  /** O que muda quando a pessoa está com pouca vida, se ela tem um talento para isso. */
  private acuado({ passivas: { acuado }, vida, numeros }: Heroi) {
    const [causa, sofre] = acuado.reduce(([c, s], a) => (vida < numeros.vida * a.abaixo ? [c * a.causa, s * a.sofre] : [c, s]), [1, 1]);
    return { causa, sofre };
  }

  curar(heroi: Heroi, quanto: number) {
    const cabe = Math.min(Math.round(quanto * (RACA[heroi.ficha.raca].curado ?? 1)), Math.ceil(heroi.numeros.vida - heroi.vida));
    if (cabe <= 0 || !heroi.corpo.corpo.vivo) return;
    heroi.vida = Math.min(heroi.numeros.vida, heroi.vida + cabe);
    this.eventos.push({ t: "cura", em: heroi.id, quanto: cabe, ...heroi.corpo.posicao });
  }

  private ferirPorBicho(heroi: Heroi, dano: number, elemento: Elemento, de: string, golpe: string) {
    if (!heroi.corpo.corpo.vivo) return;
    const bicho = this.bichos.get(de);
    const { numeros, ficha, marcas, bencaos } = heroi;
    if (bencaos.tirar("pedra")) {
      this.eventos.push({ t: "segurou", em: heroi.id, quanto: Math.round(dano * forcaDoBicho(bicho?.nivel ?? 1)), ...heroi.corpo.posicao });
      return;
    }
    const sofre = marcas.sofre * bencaos.vezes("sofre") * (elemento === "fisico" ? numeros.sofreFisico : numeros.sofreElemento) * resisteDaRaca(ficha.raca, elemento) * this.acuado(heroi).sofre;
    const cheio = dano * forcaDoBicho(bicho?.nivel ?? 1) * (bicho?.estados.causa ?? 1);
    const { quanto } = medirDano({
      dano: cheio * sofre, elemento, fraquezas: [], resistencias: [], sorte: this.acaso(), critico: 1,
    });
    if (!(ficha.raca === "anao" && elemento === "raio")) marcas.por(elemento, quanto, de, this.agora);
    this.ferirHeroi(heroi, { quanto, elemento, de, critico: false, relacao: 0, continuo: false, golpe });
    // Volta uma parte do golpe inteiro: quem se defende bem não devolve menos.
    const volta = Math.round(cheio * (heroi.passivas.devolve + bencaos.soma("devolve")));
    if (!bicho?.vivo || volta <= 0) return;
    this.eventos.push({ t: "devolveu", de: heroi.id, em: bicho.id, ...bicho.posicao });
    this.tirarVida(bicho, heroi.id, { quanto: volta, elemento: "luz", critico: false, relacao: 0, continuo: false });
  }

  private ferirHeroi(heroi: Heroi, dano: { quanto: number; elemento: Elemento; de: string; critico: boolean; relacao: -1 | 0 | 1; continuo: boolean; golpe?: string }) {
    if (!heroi.corpo.corpo.vivo) return;
    heroi.feridoEm = this.agora;
    const segurou = Math.min(heroi.escudo, dano.quanto);
    if (segurou > 0) {
      heroi.escudo -= segurou;
      this.eventos.push({ t: "segurou", em: heroi.id, quanto: Math.round(segurou), ...heroi.corpo.posicao });
    }
    const passou = Math.round(dano.quanto - segurou);
    if (passou <= 0) return;
    heroi.vida = Math.max(0, heroi.vida - passou);
    this.eventos.push({ t: "dano", em: heroi.id, ...dano, quanto: passou, ...heroi.corpo.posicao });
    if (heroi.vida > 0) return;
    heroi.corpo.corpo = { ...heroi.corpo.corpo, vivo: false, golpe: null, impulso: null, preso: 0, pulo: 0, guarda: 0, esperaDaGuarda: 0 };
    heroi.caidoAte = this.agora + SEGUNDOS_CAIDO * 1000;
    heroi.marcas.limpar();
    heroi.bencaos.limpar();
    heroi.escudo = 0;
    heroi.provas = [];
    this.eventos.push({ t: "morte", quem: heroi.id, de: dano.de, ...heroi.corpo.posicao });
    for (const bicho of this.bichos.values()) bicho.esquecer(heroi.id);
  }

  private levantar(heroi: Heroi) {
    const { x, y } = this.mapa.nascer;
    heroi.corpo.corpo = afinar(corpoNovo({ x, y }, heroi.ficha.classe), heroi.ficha, heroi.numeros);
    heroi.vida = heroi.numeros.vida;
    heroi.feridoEm = -Infinity;
    heroi.protegidoAte = this.agora + PROTECAO_AO_LEVANTAR_MS;
  }

  private forcaDe(heroi: Heroi, h: Habilidade, comum: boolean, atraso: number): Forca {
    const { numeros, bencaos, marcas: feridas, ficha, passivas } = heroi;
    let marca: Elemento | null = h.semMarca ? null : (h.marca ?? h.elemento);
    const extras: Elemento[] = [];
    if (comum) {
      marca = bencaos.marca ?? marca;
      heroi.seguidos += 1;
      if (ficha.raca === "draconico" && heroi.seguidos % GOLPES_ATE_A_BRASA === 0) marca = "fogo";
      for (const { marca: outra, cada } of passivas.comum) if (heroi.seguidos % cada === 0) extras.push(outra);
    }
    const desespero = 1 + (h.desespero ?? 0) * (1 - heroi.vida / numeros.vida);
    return {
      de: heroi.id, habilidade: h, atraso, passivas, danoCritico: numeros.danoCritico,
      marcas: [...new Set([marca, h.tambem, ...extras])].filter((m) => m !== null && m !== undefined),
      reforco: { duracao: numeros.marcas, dor: passivas.dor, acumula: passivas.acumula },
      causa: numeros.dano * bencaos.vezes("causa") * feridas.causa * danoDaRaca(ficha.raca, h.elemento) * (passivas.elemento[h.elemento] ?? 1) * this.acuado(heroi).causa * desespero,
      // Quem ataca enquanto está sumido aparece, e pega o inimigo de surpresa.
      critico: h.dano > 0 && bencaos.tirar("sumido") ? 1 : numeros.critico + bencaos.soma("critico"),
    };
  }

  /** Curas, escudos e bênçãos em quem está em volta de `centro`. */
  private abencoar(heroi: Heroi, { em, raio = 0, cura, escudo, bencao }: Efeito, centro: Ponto) {
    const { cura: vezes } = heroi.numeros;
    for (const amigo of this.herois.values()) {
      if (!amigo.corpo.corpo.vivo || (amigo !== heroi && (em === "mim" || distancia(amigo.corpo.posicao, centro) > raio))) continue;
      if (amigo === heroi && em === "aliados" && distancia(heroi.corpo.posicao, centro) > raio) continue;
      const onde = amigo.corpo.posicao;
      if (cura) this.curar(amigo, cura * vezes);
      if (escudo) {
        amigo.escudo = Math.max(amigo.escudo, Math.round(escudo * vezes));
        amigo.escudoAte = this.agora + ESCUDO_MS;
        this.eventos.push({ t: "escudo", em: amigo.id, quanto: amigo.escudo, ...onde });
      }
      if (bencao) this.darBencao(amigo, bencao);
      if (amigo === heroi) continue;
      // Quem ajuda também está na luta: aprende com ela e pode virar alvo.
      for (const bicho of this.bichos.values()) if (bicho.vivo && bicho.odio.has(amigo.id)) bicho.provocar(heroi.id, 2);
    }
  }

  private agir(heroi: Heroi, { fase, qual, habilidade: nome, mira, de, visto }: Acerto) {
    const aqui = heroi.corpo.posicao;
    if (fase === "comeco") {
      this.eventos.push({ t: "golpe", de: heroi.id, qual, habilidade: nome, mx: mira.x, my: mira.y, ...aqui });
      return;
    }
    if (!nome) return;
    const h = habilidadeDe(heroi.ficha.classe, heroi.ficha.caminhos, nome);
    const { alcance } = h;
    const instante = Math.max(this.agora - PASSADO_MAXIMO_MS, Math.min(visto, this.agora));
    const forca = this.forcaDe(heroi, h, qual === 0, this.agora - instante);
    if (qual !== 0) this.combinar(heroi, nome, forca);
    if (h.provoca) {
      for (const bicho of this.bichos.values()) if (bicho.vivo && distancia(bicho.posicao, aqui) <= h.provoca) bicho.desafiar(heroi.id);
    }
    if (h.efeito && alcance.tipo !== "campo") this.abencoar(heroi, h.efeito, aqui);
    if (alcance.tipo === "mim") return;
    if (alcance.tipo === "corrente") return this.soltarCorrente(nome, aqui, mira, alcance, forca);
    if (alcance.tipo === "armadilha" || alcance.tipo === "campo") {
      const armadilha = alcance.tipo === "armadilha";
      if (armadilha) {
        const minhas = this.campos.filter((c) => c.tipo === "armadilha" && c.forca.de === heroi.id);
        if (minhas[0] && minhas.length >= ARMADILHAS_POR_PESSOA) this.tirarCampo(minhas[0]);
      }
      const centro = alcance.tipo === "campo" && alcance.distancia ? this.naMira(aqui, mira, alcance.distancia) : aqui;
      const campo: Campo = {
        id: this.novoId(), tipo: alcance.tipo, centro, raio: alcance.raio, gatilho: armadilha ? alcance.gatilho : 0, fim: this.agora + alcance.dura * 1000,
        cada: armadilha ? 0 : alcance.cada * 1000, proximo: this.agora + (armadilha ? 500 : 0), forca,
      };
      this.campos.push(campo);
      this.eventos.push({
        t: "campo", id: campo.id, de: heroi.id, tipo: campo.tipo, raio: campo.raio, inicio: this.agora, fim: campo.fim, elemento: h.elemento, habilidade: nome, ...centro,
      });
      return;
    }

    if (alcance.tipo === "projetil") {
      const { velocidade, raio, distancia: maximo } = alcance;
      for (const para of rumosDoTiro(mira, alcance.quantos, alcance.leque)) {
        const tiro: TiroDeHeroi = {
          id: this.novoId(), origem: aqui, rumo: para, velocidade, raio, distancia: voo(this.mapa, aqui, para, maximo), inicio: this.agora, de: heroi.id,
          habilidade: nome, forca, jaPegou: new Set(),
        };
        this.tirosDosHerois.push(tiro);
        this.anunciarTiro(tiro, h.elemento, true, nome);
      }
      return;
    }
    if (alcance.tipo === "alvo") {
      const meio = this.naMira(aqui, mira, alcance.distancia);
      const { quantas, espalha, cada } = alcance.chuva ?? { quantas: 1, espalha: 0, cada: 0 };
      const forma: Forma = { tipo: "circulo", raio: alcance.raio };
      for (const [i, centro] of pontosDaChuva(meio, quantas, espalha).entries()) {
        const inicio = this.agora + i * cada * 1000;
        const fim = inicio + alcance.demora * 1000;
        this.quedas.push({ fim, centro, forma, mira: { x: 0, y: 1 }, forca });
        this.eventos.push({ t: "aviso", id: this.novoId(), de: heroi.id, forma, mx: 0, my: 1, inicio, fim, elemento: h.elemento, amigo: true, habilidade: nome, ...centro });
      }
      return;
    }
    const rastro = alcance.tipo === "rastro";
    const forma: Forma = rastro ? { tipo: "linha", comprimento: distancia(de, aqui), largura: alcance.largura } : alcance.forma;
    const [origem, direcao] = rastro ? [de, { x: aqui.x - de.x, y: aqui.y - de.y }] : [aqui, mira];
    for (const bicho of this.bichos.values()) {
      if (bicho.vivo && dentro(forma, origem, direcao, bicho.onde(instante), bicho.ficha.raio)) this.ferirBicho(bicho, forca, origem);
    }
    if (h.ecos) {
      // Os ecos são do lugar, não da pessoa: valem onde o golpe caiu, sem olhar para trás no tempo.
      const eco = { ...forca, atraso: 0 };
      for (let i = 1; i <= h.ecos.vezes; i++) this.quedas.push({ fim: this.agora + i * h.ecos.cada * 1000, forma, centro: origem, mira: direcao, forca: eco });
    }
  }

  /** Completou um combo? A segunda habilidade bate mais forte. */
  private combinar(heroi: Heroi, nome: NomeDeHabilidade, forca: Forca) {
    const { ultima } = heroi;
    heroi.ultima = { nome, quando: this.agora };
    if (!ultima || this.agora - ultima.quando > JANELA_DO_COMBO_MS) return;
    const combo = heroi.combos.find((c) => c.usa === nome && c.depois === ultima.nome);
    if (!combo) return;
    forca.causa *= combo.dano;
    if (combo.cura) this.curar(heroi, heroi.numeros.vida * combo.cura);
    this.eventos.push({ t: "combo", de: heroi.id, nome: combo.nome, ...heroi.corpo.posicao });
  }

  /** O ponto mirado, ou o mais longe que dá para chegar na direção dele. */
  private naMira(aqui: Ponto, mira: Ponto, longe: number): Ponto {
    const parte = Math.min(1, longe / (Math.hypot(mira.x, mira.y) || 1));
    return { x: aqui.x + mira.x * parte, y: aqui.y + mira.y * parte };
  }

  /** O raio sai para o inimigo mais perto da mira e vai saltando para o vizinho mais próximo. */
  private soltarCorrente(nome: NomeDeHabilidade, aqui: Ponto, mira: Ponto, { distancia: longe, salto, alvos }: { distancia: number; salto: number; alvos: number }, forca: Forca) {
    const onde = (b: Bicho) => b.onde(this.agora - forca.atraso);
    let centro = this.naMira(aqui, mira, longe);
    const livres = new Set([...this.bichos.values()].filter((b) => b.vivo && distancia(onde(b), aqui) <= longe + b.ficha.raio));
    const pontos: Ponto[] = [aqui];
    let folga = FOLGA_DA_CORRENTE;
    while (pontos.length <= alvos) {
      const proximo = [...livres].filter((b) => distancia(onde(b), centro) <= folga).sort((a, b) => distancia(onde(a), centro) - distancia(onde(b), centro))[0];
      if (!proximo) break;
      const de = centro;
      centro = onde(proximo);
      pontos.push(centro);
      livres.delete(proximo);
      this.ferirBicho(proximo, forca, de);
      folga = salto;
    }
    // Sem ninguém por perto, o raio aparece e morre na mira.
    if (pontos.length === 1) pontos.push(centro);
    this.eventos.push({ t: "corrente", de: forca.de, habilidade: nome, pontos: pontos.map(({ x, y }) => ({ x: Math.round(x), y: Math.round(y) })), ...aqui });
  }

  private tirarCampo(campo: Campo) {
    this.campos = this.campos.filter((c) => c !== campo);
    this.eventos.push({ t: "some", id: campo.id, ...campo.centro });
  }

  private viverCampos() {
    for (const campo of [...this.campos]) {
      const { tipo, centro, raio, gatilho, forca, cada } = campo;
      if (this.agora >= campo.fim) {
        this.campos = this.campos.filter((c) => c !== campo);
        continue;
      }
      if (this.agora < campo.proximo) continue;
      const dentroDele = (r: number) => [...this.bichos.values()].filter((b) => b.vivo && distancia(b.posicao, centro) <= r + b.ficha.raio);
      if (tipo === "armadilha") {
        if (!dentroDele(gatilho).some((b) => b.ficha.velocidade > 0)) continue;
        for (const bicho of dentroDele(raio)) this.ferirBicho(bicho, forca, centro);
        this.tirarCampo(campo);
        continue;
      }
      campo.proximo += cada;
      if (forca.habilidade.dano > 0) for (const bicho of dentroDele(raio)) this.ferirBicho(bicho, forca, centro);
      const dono = this.herois.get(forca.de);
      if (dono && forca.habilidade.efeito) this.abencoar(dono, forca.habilidade.efeito, centro);
    }
  }

  // ---------------------------------------------------------------- tiros e quedas

  private novoId() {
    this.numero += 1;
    return `e${this.numero}`;
  }

  private anunciarTiro({ id, de, rumo: { x: rx, y: ry }, velocidade, distancia: d, inicio, origem }: Tiro, elemento: Elemento, amigo: boolean, nome?: NomeDeHabilidade) {
    this.eventos.push({ t: "projetil", ...(nome ? { habilidade: nome } : {}), id, de, vx: rx * velocidade, vy: ry * velocidade, distancia: d, elemento, inicio, amigo, ...origem });
  }

  /** Um tiro parou em `onde`. Alguns explodem, mesmo sem acertar ninguém. */
  private explodir({ de, forca, habilidade: nome }: TiroDeHeroi, onde: Ponto) {
    const { alcance } = forca.habilidade;
    if (alcance.tipo !== "projetil" || !alcance.explode) return;
    this.eventos.push({ t: "explodiu", de, raio: alcance.explode, habilidade: nome, ...onde });
    this.cair({ centro: onde, forma: { tipo: "circulo", raio: alcance.explode }, mira: { x: 0, y: 1 }, forca });
  }

  private voarTiros(segundos: number) {
    this.tirosDosHerois = this.tirosDosHerois.filter((tiro) => {
      const ate = Math.min(tiro.distancia, ((this.agora - tiro.inicio) / 1000) * tiro.velocidade);
      const desde = Math.max(0, ate - tiro.velocidade * Math.max(segundos, 0.05) * 1.5);
      const alvos = [...this.bichos.values()]
        .filter((b) => b.vivo && !tiro.jaPegou.has(b.id))
        .map((bicho) => {
          const p = bicho.onde(this.agora - tiro.forca.atraso);
          const [dx, dy] = [p.x - tiro.origem.x, p.y - tiro.origem.y];
          return { bicho, frente: dx * tiro.rumo.x + dy * tiro.rumo.y, lado: Math.abs(dy * tiro.rumo.x - dx * tiro.rumo.y), folga: tiro.raio + bicho.ficha.raio };
        })
        .filter(({ frente, lado, folga }) => lado <= folga && frente >= desde - folga && frente <= ate + folga)
        .sort((a, b) => a.frente - b.frente);
      for (const { bicho, frente } of alvos) {
        tiro.jaPegou.add(bicho.id);
        const { alcance } = tiro.forca.habilidade;
        if (alcance.tipo !== "projetil") continue;
        // Quem explode fere na explosão; quem atravessa fere já na passagem.
        if (alcance.atravessa || !alcance.explode) this.ferirBicho(bicho, tiro.forca, tiro.origem);
        if (alcance.atravessa) continue;
        const parou = Math.max(0, frente);
        const onde = { x: tiro.origem.x + tiro.rumo.x * parou, y: tiro.origem.y + tiro.rumo.y * parou };
        this.eventos.push({ t: "some", id: tiro.id, ...onde });
        this.explodir(tiro, onde);
        return false;
      }
      if (ate < tiro.distancia) return true;
      this.explodir(tiro, { x: tiro.origem.x + tiro.rumo.x * ate, y: tiro.origem.y + tiro.rumo.y * ate });
      return false;
    });
    // Contra pessoas, quem decide é `provar`; aqui só se esquece o que já passou para todo mundo.
    this.tirosDosBichos = this.tirosDosBichos.filter(
      (t) => ((this.agora - ATRASO_MAXIMO_MS - t.inicio) / 1000) * t.velocidade < t.distancia,
    );
  }

  private cair({ centro, forma, mira, forca }: Omit<Queda, "fim">) {
    for (const bicho of this.bichos.values()) {
      if (bicho.vivo && dentro(forma, centro, mira, bicho.onde(this.agora - forca.atraso), bicho.ficha.raio)) this.ferirBicho(bicho, forca, centro);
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
    const alvos = [...this.herois.values()].filter((h) => h.corpo.corpo.vivo).map((h) => ({ id: h.id, ...h.corpo.posicao, sumido: h.bencaos.tem("sumido") }));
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
        const ameacados = new Set(alvos.filter((a) => dentro(ataque.forma, origem, mira, a, RAIO_DO_HEROI)).map((a) => a.id));
        bicho.preparar({ ataque, aviso, origem, mira, fim, ameacados }, indice);
        this.eventos.push({
          t: "aviso", id: aviso, de: bicho.id, forma: ataque.forma, mx: mira.x, my: mira.y, inicio: this.agora, fim, elemento: ataque.elemento,
          amigo: false, golpe: ataque.nome, jeito: jeitoDoAtaque(ataque), pesado: ataquePesado(ataque), em: alvo.id, ...origem,
        });
      } else if (decisao?.fazer === "golpear") {
        this.golpear(bicho, decisao.preparo);
      }
      bicho.lembrar(this.agora);
    }
  }

  private golpear(bicho: Bicho, { ataque, origem, mira, fim, ameacados }: Preparo) {
    bicho.golpear(this.agora);
    const { nome: golpe, dano, elemento, forma, projetil } = ataque;
    if (projetil) {
      const para = rumo(mira);
      const tiro: TiroDeBicho = {
        id: this.novoId(), origem, rumo: para, velocidade: projetil.velocidade, raio: projetil.raio, inicio: this.agora, de: bicho.id, dano, elemento, golpe, esquivaram: new Set(),
        distancia: voo(this.mapa, origem, para, projetil.distancia),
      };
      this.tirosDosBichos.push(tiro);
      this.anunciarTiro(tiro, elemento, false);
      return;
    }
    for (const heroi of this.herois.values()) {
      if (heroi.corpo.corpo.vivo && !naArea(this.refugio, heroi.corpo.posicao) && distancia(heroi.corpo.posicao, origem) < ALCANCE_DE_TUDO) {
        heroi.provas.push({ fim, forma, origem, mira, dano, elemento, de: bicho.id, golpe, jeito: jeitoDoAtaque(ataque), ameacava: ameacados.has(heroi.id) });
      }
    }
  }

  /** Pelas costas de quem? Do bicho que olha para o outro lado, ou do que está atordoado e não olha para nenhum. */
  private pelasCostas(bicho: Bicho, origem: Ponto) {
    const olha = RUMO_DA_DIRECAO[bicho.direcao];
    const de = rumo({ x: origem.x - bicho.posicao.x, y: origem.y - bicho.posicao.y });
    return bicho.estados.preso || olha.x * de.x + olha.y * de.y < -0.35;
  }

  private ferirBicho(bicho: Bicho, { de, habilidade: h, causa, critico: chance, danoCritico, passivas, marcas, reforco }: Forca, origem: Ponto) {
    const costas = passivas.costas > 0 && this.pelasCostas(bicho, origem) ? passivas.costas : 0;
    const critico = this.acaso() < chance + costas;
    const resta = bicho.vida / bicho.vidaMaxima;
    let vezes = h.executa && resta < h.executa.abaixo ? h.executa.vezes : 1;
    for (const { abaixo, vezes: mais } of passivas.finaliza) if (resta < abaixo) vezes *= mais;
    for (const elemento of bicho.estados.lista) vezes *= passivas.contra[elemento] ?? 1;
    const { fraquezas, resistencias } = bicho.ficha;
    const { quanto, relacao } = medirDano({
      dano: h.dano * causa * vezes * bicho.estados.sofre, elemento: h.elemento, fraquezas, resistencias, sorte: this.acaso(), critico: critico ? danoCritico : 1,
    });
    bicho.empurrar({ x: bicho.posicao.x - origem.x, y: bicho.posicao.y - origem.y }, h.empurrao, this.agora);
    const heroi = this.herois.get(de);
    const rouba = heroi ? heroi.bencaos.soma("rouba") + passivas.rouba + (h.rouba ?? 0) : 0;
    if (heroi && rouba > 0) this.curar(heroi, Math.min(quanto, bicho.ficha.velocidade === 0 ? quanto : bicho.vida) * rouba);
    this.tirarVida(bicho, de, { quanto, elemento: h.elemento, critico, relacao, continuo: false });
    if (h.assusta && bicho.vivo) {
      this.cancelar(bicho, true);
      bicho.assustar(origem, this.agora + h.assusta * 1000);
    }
    for (const marca of marcas) {
      if (!resistencias.includes(marca)) this.marcar(bicho.id, marca, quanto, de, reforco);
      // Quem resiste não escapa de todo da dor, senão um caminho inteiro não serviria contra ele.
      else if (MARCAS[marca]?.continua) this.marcar(bicho.id, marca, quanto, de, { ...reforco, dor: (reforco.dor ?? 1) * DOR_DE_QUEM_RESISTE });
    }
  }

  private tirarVida(bicho: Bicho, de: string, dano: { quanto: number; elemento: Elemento; critico: boolean; relacao: -1 | 0 | 1; continuo: boolean }) {
    this.eventos.push({ t: "dano", em: bicho.id, de, ...dano, ...bicho.posicao });
    if (bicho.ficha.velocidade === 0) return;
    if (this.herois.has(de)) bicho.provocar(de, dano.quanto);
    bicho.vida -= dano.quanto;
    if (bicho.vida > 0) return;
    this.cancelar(bicho, false);
    const algoz = this.herois.get(de);
    if (algoz?.corpo.corpo.vivo) {
      for (const premio of algoz.passivas.aoDerrubar) {
        this.darBencao(algoz, premio.bencao);
        this.curar(algoz, algoz.numeros.vida * premio.cura);
      }
    }
    for (const quem of bicho.odio.keys()) {
      const heroi = this.herois.get(quem);
      if (!heroi?.corpo.corpo.vivo || distancia(heroi.corpo.posicao, bicho.posicao) > ALCANCE_DE_TUDO) continue;
      this.curar(heroi, heroi.numeros.vida * CURA_POR_VITORIA);
      this.ensinar(heroi, bicho);
      this.aoVencer(heroi, bicho);
    }
    bicho.morrer(this.agora);
    this.eventos.push({ t: "morte", quem: bicho.id, de, ...bicho.posicao });
  }

  private cancelar(bicho: Bicho, interrompido: boolean) {
    if (bicho.preparo) this.eventos.push({ t: "cancela", id: bicho.preparo.aviso, de: bicho.id, interrompido, ...bicho.preparo.origem });
  }
}
