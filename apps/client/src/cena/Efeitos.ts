import * as Phaser from "phaser";
import {
  APARAR, type Acerto, ARVORES, bencao, bencaosDe, dentro, type Elemento, ESPACOS, ESQUIVA, type Evento, type Forma, type GolpeDeInimigo, type Habilidade, habilidade, habilidadeDe, item, moldeDe, RARIDADES, type Raridade, MARCAS, type NomeDeHabilidade,
  JANELA_DO_APARAR, PASSO, type Ponto, pontosDaChuva, PULO, rumo, rumosDoTiro, voo,
} from "@arrebol/shared";
import { carimbar } from "../arte/carimbos.ts";
import { COR_DA_BENCAO, COR_DO_ELEMENTO, emTexto } from "../arte/elementos.ts";
import { desenharNome } from "../arte/letras.ts";
import { type NomeDeSom, sons, temSom } from "../arte/som.ts";
import { ajustes } from "../jogo/ajustes.ts";
import type { ConexaoDoVale } from "../rede/vale.ts";
import type { Ameaca } from "./Bichos.ts";
import {
  abencoado, aparado, erguido, almas, anel, BRILHAM, type Palco, derrota, desenharCampo, desenharQueda, desenharTiro, escapou, espinhos, type Gesto, gestoDe, impacto, impactoDaQueda, lua, novoNivel, risco,
} from "./golpes.ts";
import { feiticoDe, temperar, temperarDano, temperarImpacto } from "./feiticos.ts";
import { RAMPA } from "./enxame.ts";
import { Particulas } from "./Particulas.ts";
import type { Luz } from "./Penumbra.ts";

/** Os avisos ficam no chão, embaixo de todo mundo; os números, por cima de tudo. */
const PROFUNDIDADE = { chaoDosOutros: -16, chao: -15, brilhoDosOutros: 1_040_000, porCima: 1_020_000, numero: 1_150_000, brilho: 1_050_000 } as const;
/** Puxa para o rosa de propósito: vermelho puro sumiria no meio do outono do vale. */
const PERIGO = 0xff1450;
const SOBE_MS = 750;
const ALTURA_DO_TIRO = 18;
const VEZES_PARA_ENSINAR = 3;
/** Distância em que um som ainda se ouve. */
const OUVIDO = 420;

interface Aviso {
  id: string;
  onde: Ponto;
  forma: Forma;
  mira: Ponto;
  inicio: number;
  fim: number;
  elemento: Elemento;
  amigo: boolean;
  /** De quem é. */
  de: string;
  habilidade?: NomeDeHabilidade;
  /** Só nos golpes de inimigo. */
  golpe?: GolpeDeInimigo;
}

interface Tiro {
  id: string | null;
  origem: Ponto;
  vx: number;
  vy: number;
  distancia: number;
  elemento: Elemento;
  /** Vazio nos tiros de inimigo. */
  habilidade?: NomeDeHabilidade | undefined;
  /** Cor do caminho de quem atirou. */
  tom?: number | undefined;
  /** No relógio de quem o anima: o da página, para os próprios; o do servidor, para os outros. */
  inicio: number;
  meu: boolean;
  amigo: boolean;
}

/** Armadilha, chão sagrado, nuvem: até acabar ou alguém pisar. */
interface Campo {
  id: string;
  onde: Ponto;
  habilidade: NomeDeHabilidade;
  raio: number;
  inicio: number;
  fim: number;
}

interface Raio {
  pontos: Ponto[];
  cor: number;
  inicio: number;
}

/** Quem está com bênção ou escudo aparece com um halo nos pés. */
export interface Abencoado {
  onde: Ponto;
  bencaos: number;
  /** Escudo como parte da vida inteira. */
  escudo: number;
}

const RAIO_MS = 280;

interface GestoEmCurso {
  gesto: Gesto;
  inicio: number;
  meu: boolean;
}

/** O que cada texto da luta quer dizer: cada um tem lugar, tamanho e movimento próprios. */
type Assunto = "causei" | "sofri" | "cura" | "escudo" | "palavra";

interface Numero {
  desenho: Phaser.GameObjects.Image;
  x: number;
  y: number;
  inicio: number;
  lado: number;
  assunto: Assunto;
  escala: 1 | 2;
  /** Salta grande e encolhe logo: só os números do dano causado. */
  salta: boolean;
  /** O que é sobre a própria pessoa anda junto com ela; x e y passam a ser a distância até ela. */
  comigo: boolean;
}

/** Tudo o que a luta mostra além dos corpos: avisos no chão, tiros, rastros, números e tremor. */
export class Efeitos {
  private readonly chao: Phaser.GameObjects.Graphics;
  /** Golpes dos outros, em camadas próprias, para se apagarem sem sumir. */
  private readonly deOutros: Palco;
  private readonly meu: Palco;
  private readonly luz: Phaser.GameObjects.Graphics;
  private readonly particulas: Particulas;
  private readonly brilho: Phaser.GameObjects.Graphics;
  /** Repete o contorno do perigo por cima de árvores e casas, para nenhum golpe ficar escondido. */
  private readonly porCima: Phaser.GameObjects.Graphics;
  private readonly fagulhas: Phaser.GameObjects.Particles.ParticleEmitter;
  private avisos: Aviso[] = [];
  private tiros: Tiro[] = [];
  private gestos: GestoEmCurso[] = [];
  private vez = 0;
  /** Onde o próprio personagem aparece na tela; quem cuida disso é a cena. */
  heroi: Ponto = { x: 0, y: 0 };
  private numeros: Numero[] = [];
  private campos: Campo[] = [];
  private raios: Raio[] = [];
  private forcaDoTremor = 0;
  /** Quantas vezes cada palavra já apareceu: depois de aprendida, o desenho basta. */
  private readonly ensinadas = new Map<string, number>();
  private readonly calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(
    private readonly cena: Phaser.Scene,
    private readonly vale: ConexaoDoVale,
  ) {
    this.chao = cena.add.graphics().setDepth(PROFUNDIDADE.chao);
    this.porCima = cena.add.graphics().setDepth(PROFUNDIDADE.porCima);
    this.brilho = cena.add.graphics().setDepth(PROFUNDIDADE.brilho);
    this.luz = cena.add.graphics().setDepth(PROFUNDIDADE.brilho + 5).setBlendMode(Phaser.BlendModes.ADD);
    this.particulas = new Particulas(cena, this.calmo);
    this.meu = { chao: this.chao, ar: this.brilho, luz: this.luz, p: this.particulas };
    // Dos outros, menos faíscas: o que importa na tela é a luta de quem joga.
    const poucas = { soltar: (j: Parameters<Particulas["soltar"]>[0]) => this.particulas.soltar({ ...j, quantas: Math.ceil(j.quantas * 0.4), alfa: (j.alfa ?? 1) * 0.6 }), clarao: () => undefined };
    this.deOutros = {
      chao: cena.add.graphics().setDepth(PROFUNDIDADE.chaoDosOutros), ar: cena.add.graphics().setDepth(PROFUNDIDADE.brilhoDosOutros),
      luz: cena.add.graphics().setDepth(PROFUNDIDADE.brilhoDosOutros + 1).setBlendMode(Phaser.BlendModes.ADD), p: poucas,
    };
    if (!cena.textures.exists("fagulha")) {
      const g = cena.make.graphics({}, false);
      g.fillStyle(0xffffff, 1).fillRect(0, 0, 2, 2);
      g.generateTexture("fagulha", 2, 2);
      g.destroy();
    }
    this.fagulhas = cena.add
      .particles(0, 0, "fagulha", { emitting: false, lifespan: { min: 180, max: 460 }, speed: { min: 30, max: 130 }, alpha: { start: 1, end: 0 }, gravityY: 90 })
      .setDepth(PROFUNDIDADE.brilho + 1);
  }

  private get eu(): Ponto {
    return this.vale.eu?.posicao ?? { x: 0, y: 0 };
  }

  som(nome: NomeDeSom, onde: Ponto, volume = 1) {
    const longe = Math.hypot(onde.x - this.eu.x, onde.y - this.eu.y);
    sons.tocar(nome, volume * Math.max(0, 1 - longe / OUVIDO));
  }

  tremer(forca: number) {
    this.forcaDoTremor = Math.max(this.forcaDoTremor, (forca * ajustes.ler().tremor) / 2);
  }

  /** Quanto a câmera sai do lugar neste quadro, em pixels inteiros. */
  desvioDaCamera(): Ponto {
    const f = this.forcaDoTremor;
    if (f < 0.5) return { x: 0, y: 0 };
    return { x: Math.round((Math.random() - 0.5) * 2 * f), y: Math.round((Math.random() - 0.5) * 2 * f) };
  }

  /** O próprio golpe aparece na hora; o servidor só confirma o dano. */
  meuGolpe({ fase, qual, habilidade: nome, mira, de }: Acerto) {
    const aqui = { ...this.eu };
    if (qual === APARAR) return this.erguer(() => this.heroi, aqui, true);
    if (qual >= ESPACOS) return this.som(qual === ESQUIVA ? "esquiva" : "pulo", aqui);
    if (!nome) return;
    const { classe, caminhos } = this.vale.ficha;
    const h = habilidadeDe(classe, caminhos, nome);
    if (fase === "acerto") this.mostrarGolpe(nome, h, aqui, mira, de, this.vale.id ?? "");
  }

  private erguer(segue: () => Ponto, onde: Ponto, meu: boolean) {
    this.fazer(erguido(segue, JANELA_DO_APARAR * PASSO * 1000), meu);
    this.som("erguer", onde, meu ? 1 : 0.4);
  }

  /** Mostra uma habilidade sem usá-la de verdade: é o personagem se exibindo depois de aprender. */
  demonstrar(nome: NomeDeHabilidade, mira: Ponto, alvo: Ponto) {
    const { classe, caminhos } = this.vale.ficha;
    const h = habilidadeDe(classe, caminhos, nome);
    const aqui = { ...this.heroi };
    const eu = this.vale.id ?? "";
    this.mostrarGolpe(nome, h, aqui, mira, h.alcance.tipo === "rastro" ? { x: aqui.x - mira.x, y: aqui.y - mira.y } : aqui, eu);
    const la = this.vale.agoraLa();
    if (h.alcance.tipo === "campo" || h.alcance.tipo === "armadilha") {
      const longe = h.alcance.tipo === "campo" && h.alcance.distancia;
      this.campos.push({ id: `mostra${la}`, onde: longe ? alvo : aqui, habilidade: nome, raio: h.alcance.raio, inicio: la, fim: la + 2600 });
    }
    if (h.alcance.tipo === "corrente") this.receber({ t: "corrente", de: eu, habilidade: nome, pontos: [aqui, alvo, { x: alvo.x + 40, y: alvo.y - 70 }, { x: alvo.x + 80, y: alvo.y + 10 }], ...aqui });
    if (h.dano > 0) this.cena.time.delayedCall(h.alcance.tipo === "alvo" ? h.alcance.demora * 1000 : h.alcance.tipo === "projetil" ? 260 : 60, () => temperarDano(this.meu, h.elemento, alvo, true, mira));
  }

  private fazer(gesto: Gesto | null, meu: boolean, espera = 0) {
    if (!gesto || (!meu && ajustes.ler().outros === "escondidos")) return;
    this.gestos.push({ gesto, inicio: performance.now() + espera, meu });
  }

  /** Acompanha uma pessoa enquanto o desenho dura. */
  private seguir(id: string, senao: Ponto): () => Ponto {
    if (id === this.vale.id) return () => this.heroi;
    return () => this.vale.verOutros(performance.now()).get(id)?.pose ?? senao;
  }

  /** Cor do caminho da árvore de alguém, para o golpe comum dizer de longe quem ele é. */
  private tomDe(quem: string): number | undefined {
    const { classe, caminho } = (quem === this.vale.id ? this.vale.minha : this.vale.verOutros(performance.now()).get(quem)) ?? { classe: "guardiao", caminho: 0 };
    return ARVORES[classe][caminho - 1]?.cor;
  }

  private mostrarGolpe(nome: NomeDeHabilidade, h: Habilidade, aqui: Ponto, mira: Ponto, de: Ponto, quem: string) {
    const { alcance, elemento } = h;
    const meu = quem === this.vale.id;
    const agora = performance.now();
    const queda = alcance.tipo === "alvo";
    const comum: NomeDeSom = queda ? (elemento === "natureza" ? "disparo" : "magia") : elemento === "gelo" ? "gelo" : elemento === "luz" ? "luz" : h.dano > 18 ? "pesado" : "corte";
    // O que cai do céu só faz o próprio som quando chega ao chão.
    this.som(!queda && temSom(nome) ? nome : comum, aqui, meu ? 1 : 0.35);
    this.vez += 1;
    const tom = this.tomDe(quem);
    this.fazer(gestoDe(nome, { aqui, de, mira, segue: this.seguir(quem, aqui), vez: this.vez, ...(tom ? { tom } : {}) }), meu);
    // Os feitiços novos já trazem as suas partículas; os outros ganham as do elemento.
    if (!feiticoDe(nome) && (meu || ajustes.ler().outros !== "escondidos")) temperar(meu ? this.meu : this.deOutros, elemento, nome, aqui, de, mira);
    if (meu && h.recarga >= 40 * 60) this.tremer(5);
    else if (meu && h.dano > 40) this.tremer(2.5);
    // Os tiros e as quedas dos outros chegam pelo servidor, com a distância certa.
    if (!meu) return;
    if (alcance.tipo === "projetil") {
      for (const { x, y } of rumosDoTiro(mira, alcance.quantos, alcance.leque)) {
        this.tiros.push({
          habilidade: nome, id: null, origem: aqui, vx: x * alcance.velocidade, vy: y * alcance.velocidade, distancia: voo(this.vale.mapa, aqui, { x, y }, alcance.distancia),
          elemento, inicio: agora, meu: true, amigo: true, tom,
        });
      }
    } else if (alcance.tipo === "alvo") {
      const parte = Math.min(1, alcance.distancia / (Math.hypot(mira.x, mira.y) || 1));
      const la = this.vale.agoraLa();
      const { quantas, espalha, cada } = alcance.chuva ?? { quantas: 1, espalha: 0, cada: 0 };
      pontosDaChuva({ x: aqui.x + mira.x * parte, y: aqui.y + mira.y * parte }, quantas, espalha).forEach((onde, i) => {
        const inicio = la + i * cada * 1000;
        this.avisos.push({ id: `meu${agora}:${i}`, onde, forma: { tipo: "circulo", raio: alcance.raio }, mira, inicio, fim: inicio + alcance.demora * 1000, elemento, amigo: true, de: quem, habilidade: nome });
      });
    }
  }

  /** O que cada inimigo está preparando agora, para o sinal em cima da cabeça dele. */
  ameacas(): ReadonlyMap<string, Ameaca> {
    const la = this.vale.agoraLa();
    return new Map(
      this.avisos.flatMap(({ de, golpe: g, inicio, fim }) =>
        g && la < fim ? [[de, { golpe: g.golpe, jeito: g.jeito, pesado: g.pesado, contraMim: g.em === this.vale.id, inicio, fim }] as const] : [],
      ),
    );
  }

  /** Acontecimentos que chegaram do servidor. */
  receber(e: Evento) {
    const { vale } = this;
    const onde = { x: e.x, y: e.y };
    switch (e.t) {
      case "golpe": {
        if (e.de === vale.id) return;
        if (e.qual === PULO) return;
        if (e.qual === ESQUIVA) return this.som("esquiva", onde, 0.5);
        if (e.qual === APARAR) return this.erguer(this.seguir(e.de, onde), onde, false);
        const nome = e.habilidade;
        if (!nome) return;
        const h = habilidade(nome);
        const mira = { x: e.mx, y: e.my };
        // O corpo dos outros anda um pouco atrás do servidor; o clarão espera o braço descer.
        this.cena.time.delayedCall((h.acerto / 60) * 1000, () => this.mostrarGolpe(nome, h, onde, mira, onde, e.de));
        return;
      }
      case "aviso": {
        if (e.de === vale.id) return;
        const { golpe, jeito, pesado, em, habilidade: nome } = e;
        const g = golpe && jeito && em ? { golpe, jeito, pesado: pesado ?? false, em } : undefined;
        this.avisos.push({
          id: e.id, onde, forma: e.forma, mira: { x: e.mx, y: e.my }, inicio: e.inicio, fim: e.fim, elemento: e.elemento, amigo: e.amigo, de: e.de,
          ...(nome ? { habilidade: nome } : {}), ...(g ? { golpe: g } : {}),
        });
        if (g?.em === vale.id && g.jeito === "area") this.som("aviso-area", onde, 0.8);
        else if (g?.em === vale.id && g.pesado) this.som("aviso-pesado", onde, 0.8);
        return;
      }
      case "cancela":
        this.avisos = this.avisos.filter((a) => a.id !== e.id);
        if (e.interrompido) {
          this.escrever("Interrompido!", "#ffe45e", { x: e.x, y: e.y - 10 }, "palavra");
          this.som("interrompeu", onde);
        }
        return;
      case "esquivou":
        if (e.em !== vale.id) return;
        this.fazer(escapou(() => this.heroi), true);
        this.escrever("Esquivou!", "#a9f0ff", this.heroi, "palavra");
        this.som("esquivou", onde);
        return;
      case "aparou": {
        const meu = e.em === vale.id;
        const aqui = meu ? { ...this.heroi } : onde;
        this.fazer(aparado(aqui), meu);
        this.particulas.soltar({ x: aqui.x, y: aqui.y - 24, quantas: meu ? 26 : 10, figura: "brilho", cores: RAMPA.luz, vel: [90, 300], freio: 3.6, vida: [160, 480], tamanho: [3, 1], luz: true });
        this.som("aparou", onde, meu ? 1 : 0.4);
        if (!meu) return;
        this.escrever(e.tiro ? "Devolveu o tiro!" : "Aparou!", "#ffd84a", { x: aqui.x, y: aqui.y - 6 }, "palavra", 2);
        this.tremer(3);
        return;
      }
      case "projetil": {
        // O próprio tiro já está voando: só ganha o nome que o servidor deu a ele.
        const meu = e.de === vale.id ? this.tiros.find((t) => t.meu && t.id === null) : undefined;
        if (meu) meu.id = e.id;
        else if (e.de !== vale.id) {
          this.tiros.push({ habilidade: e.habilidade, id: e.id, origem: onde, vx: e.vx, vy: e.vy, distancia: e.distancia, elemento: e.elemento, inicio: e.inicio, meu: false, amigo: e.amigo, tom: e.amigo ? this.tomDe(e.de) : undefined });
          if (!e.amigo) this.som("magia", onde, 0.7);
        }
        return;
      }
      case "some":
        this.tiros = this.tiros.filter((t) => t.id !== e.id);
        if (this.campos.some((c) => c.id === e.id)) {
          this.campos = this.campos.filter((c) => c.id !== e.id);
          this.som("pesado", onde);
        }
        this.particulas.soltar({ x: e.x, y: e.y - ALTURA_DO_TIRO, quantas: 10, cores: RAMPA.fisico, vel: [40, 200], vida: [140, 380], tamanho: [3, 1], luz: true });
        return;
      case "cura":
        if (e.em === vale.id) {
          this.escrever(`+${e.quanto}`, "#8fe388", this.heroi, "cura");
          this.som("cura", onde);
        }
        return;
      case "escudo":
        this.fazer(abencoado(this.seguir(e.em, onde), 0xbfe6ff), e.em === vale.id);
        if (e.em === vale.id) this.escrever(`Escudo ${e.quanto}`, "#bfe6ff", this.heroi, "palavra");
        return;
      case "segurou":
        this.estourar({ x: e.x, y: e.y - 22 }, 0xbfe6ff, 10);
        if (e.em === vale.id) {
          this.escrever(`Escudo -${e.quanto}`, "#bfe6ff", this.heroi, "escudo");
          this.som("bloqueio", onde);
        }
        return;
      case "bencao": {
        const cor = COR_DA_BENCAO[e.qual];
        this.fazer(abencoado(this.seguir(e.em, onde), cor), e.em === vale.id);
        if (e.em === vale.id) this.escrever(bencao(e.qual).nome, emTexto(cor), this.heroi, "palavra");
        return;
      }
      case "corrente":
        this.raios.push({ pontos: e.pontos, inicio: performance.now(), cor: { praga: 0xb98aff, enxame: 0xffc83a, "teia-eletrica": 0xc79aff }[e.habilidade as string] ?? 0xffe45e });
        for (const p of e.pontos.slice(1)) this.particulas.soltar({ x: p.x, y: p.y - 20, quantas: 12, cores: RAMPA[habilidade(e.habilidade).elemento], vel: [40, 220], vida: [160, 460], tamanho: [4, 1], luz: true });
        if (habilidade(e.habilidade).elemento === "raio") this.som("raio", onde);
        return;
      case "combo":
        this.fazer(novoNivel(this.seguir(e.de, onde)), e.de === vale.id);
        this.particulas.soltar({ x: e.x, y: e.y - 24, quantas: 40, figura: "brilho", cores: RAMPA.luz, vel: [80, 320], freio: 3.6, vida: [300, 800], tamanho: [4, 1], luz: true });
        if (e.de === vale.id) {
          this.escrever(`Combo! ${e.nome}`, "#ffd84a", { x: this.heroi.x, y: this.heroi.y - 12 }, "palavra", 2);
          this.som("critico", onde);
          this.tremer(2);
        }
        return;
      case "campo":
        this.campos.push({ id: e.id, onde, habilidade: e.habilidade, raio: e.raio, inicio: e.inicio, fim: e.fim });
        return;
      case "devolveu":
        this.fazer(espinhos(this.seguir(e.de, onde), onde), e.de === vale.id);
        if (e.de === vale.id) this.ensinar("Devolveu!", "#ffa05a", { x: e.x, y: e.y - 28 });
        return;
      case "explodiu": {
        const meu = e.de === vale.id;
        this.fazer(impactoDaQueda(e.habilidade, onde, e.raio), meu);
        if (!feiticoDe(e.habilidade)) temperarImpacto(meu ? this.meu : this.deOutros, habilidade(e.habilidade).elemento, onde, e.raio);
        this.som("explosao", onde, meu ? 0.8 : 0.3);
        if (meu) this.tremer(2);
        return;
      }
      case "achou":
        if (e.peca) this.despojo(e.peca, onde);
        this.cena.time.delayedCall(1250, () => {
          this.escrever(`+${e.ouro} de ouro`, "#ffd24a", this.heroi, "palavra");
          if (e.item) this.escrever(item(e.item).nome, "#9fe8c8", { x: this.heroi.x, y: this.heroi.y - 13 }, "palavra");
        });
        return;
      case "experiencia":
        this.fazer(almas(onde, () => this.heroi), true, 180);
        this.cena.time.delayedCall(820, () => {
          this.escrever(`+${e.quanto} exp`, "#d9b3ff", this.heroi, "palavra");
          this.som("almas", this.heroi);
        });
        return;
      case "nivel":
        this.cena.time.delayedCall(900, () => {
          this.fazer(novoNivel(this.seguir(e.em, onde)), true);
          this.particulas.soltar({ ...this.heroi, quantas: 90, figura: "brilho", cores: RAMPA.luz, raio: 34, rumo: -Math.PI / 2, abre: 1, vel: [80, 360], freio: 1.6, vida: [600, 1500], tamanho: [4, 1], luz: true });
          this.particulas.clarao(this.heroi, 110, 0xffd84a, 700);
          this.escrever(`Nível ${e.nivel}!`, "#ffd84a", { x: this.heroi.x, y: this.heroi.y - 14 }, "palavra", 2);
          this.som("nivel", onde);
        });
        return;
      default:
    }
  }

  /** O que pegou num inimigo, por extenso: a pessoa precisa saber que a habilidade funcionou. */
  marca(onde: Ponto, elemento: Elemento) {
    const nome = MARCAS[elemento]?.nome;
    if (nome) this.ensinar(nome, emTexto(COR_DO_ELEMENTO[elemento]), { x: onde.x, y: onde.y - 28 });
  }

  /** Escreve a palavra nas primeiras vezes; depois ela só ocuparia a tela. */
  private ensinar(texto: string, cor: string, onde: Ponto) {
    const vezes = this.ensinadas.get(texto) ?? 0;
    this.ensinadas.set(texto, vezes + 1);
    if (vezes < VEZES_PARA_ENSINAR) this.escrever(texto, cor, onde, "palavra");
  }

  /** Alguém caiu. */
  derrubado(onde: Ponto) {
    this.fazer(derrota(onde), true);
    this.particulas.soltar({ x: onde.x, y: onde.y - 16, quantas: 26, cores: [0xffffff, 0xffe0b0, 0xc79aff, 0x6a3ab0, 0x2a1448], raio: 12, rumo: -Math.PI / 2, abre: 2.6, vel: [30, 180], gravidade: -40, vida: [400, 1100], tamanho: [5, 1], luz: true });
  }

  /** Halos de bênção e bolhas de escudo. Chamado a cada quadro, depois de `atualizar`. */
  halos(pessoas: readonly Abencoado[], agora: number) {
    const giro = this.calmo ? 0 : agora / 700;
    for (const { onde, bencaos, escudo } of pessoas) {
      const ativas = bencaosDe(bencaos);
      const fatia = (Math.PI * 2) / Math.max(1, ativas.length);
      const [x, y] = [Math.round(onde.x), Math.round(onde.y) - 1];
      ativas.forEach((nome, i) => {
        const cor = COR_DA_BENCAO[nome];
        this.chao.fillStyle(cor, 0.16).fillEllipse(x, y, 40, 18);
        // Cada bênção ocupa uma fatia do anel, que gira devagar.
        for (let k = 0; k < 8; k++) {
          const a = giro + i * fatia + (k / 8) * fatia * 0.86;
          this.chao.fillStyle(cor, 0.95).fillRect(Math.round(x + Math.cos(a) * 20) - 1, Math.round(y + Math.sin(a) * 9) - 1, 2, 2);
        }
      });
      if (ativas.includes("pedra")) {
        // Lascas rodando em volta: enquanto estão ali, o próximo golpe não entra.
        for (let k = 0; k < 6; k++) {
          const a = giro * 1.6 + (k / 6) * Math.PI * 2;
          const [px, py] = [Math.round(x + Math.cos(a) * 24), Math.round(y - 22 + Math.sin(a) * 10 + (k % 3) * 9 - 9)];
          const g = Math.sin(a) < 0 ? this.chao : this.brilho;
          g.fillStyle(0x4a463e, 1).fillRect(px - 5, py - 4, 10, 9);
          g.fillStyle(0x9a9588, 1).fillRect(px - 4, py - 3, 8, 7);
          g.fillStyle(0xd6d1c4, 1).fillRect(px - 4, py - 3, 8, 2);
        }
      }
      if (escudo > 0) {
        const alfa = 0.35 + 0.4 * Math.min(1, escudo * 2.5);
        this.brilho.lineStyle(1, 0xbfe6ff, alfa).strokeEllipse(x, y - 20, 38, 54);
        this.brilho.fillStyle(0xbfe6ff, alfa * 0.18).fillEllipse(x, y - 20, 38, 54);
      }
    }
  }

  /**
   * O que a pessoa causou sobe de quem apanhou; o que ela sofreu cai ao lado dela, em vermelho e com o nome do golpe.
   * `origem` é onde estava quem bateu.
   */
  dano(e: Extract<Evento, { t: "dano" }>, onde: Ponto, origem: Ponto, vidaMaxima: number) {
    const meu = e.de === this.vale.id;
    const emMim = e.em === this.vale.id;
    const { numeros } = ajustes.ler();
    const para = { x: onde.x - origem.x, y: onde.y - origem.y || 1 };
    if (!e.continuo) this.fazer(impacto(onde, e.elemento, e.critico || (emMim && e.quanto > vidaMaxima * 0.12), para), meu || emMim);
    if (!e.continuo) temperarDano(meu || emMim ? this.meu : this.deOutros, e.elemento, onde, e.critico, para);
    else if (Math.random() < 0.6) this.particulas.soltar({ x: onde.x, y: onde.y - 18, quantas: 4, cores: RAMPA[e.elemento], raio: 10, rumo: -Math.PI / 2, abre: 0.8, vel: [20, 70], vida: [300, 700], tamanho: [3, 1], luz: true });
    if (emMim) {
      const grande = e.quanto >= vidaMaxima * 0.12;
      if (numeros !== "nenhum" && (numeros === "todos" || !e.continuo)) {
        this.escrever(`-${e.quanto}`, "#ff5a5a", this.heroi, "sofri", grande ? 2 : 1);
        if (e.golpe) this.escrever(e.golpe, "#ffb0a8", { x: this.heroi.x, y: this.heroi.y + (grande ? 22 : 13) }, "sofri");
      }
      if (e.continuo) return;
      this.som("ferido", onde);
      this.tremer(Math.min(6, 1.5 + (e.quanto / vidaMaxima) * 22));
      return;
    }
    if (!e.continuo) this.som(e.critico ? "critico" : "impacto", onde, meu ? 1 : 0.3);
    if (!meu) return;
    if (e.critico) this.tremer(2.5);
    if (numeros === "nenhum" || (numeros === "importantes" && !e.critico && e.relacao !== 1)) return;
    const cor = e.critico ? "#ffd84a" : e.relacao === -1 ? "#a894b0" : emTexto(COR_DO_ELEMENTO[e.elemento]);
    this.escrever(`${e.quanto}${e.critico ? "!" : ""}`, cor, onde, "causei", !e.continuo && (e.critico || e.relacao === 1) ? 2 : 1, !e.continuo);
    if (!e.continuo && e.relacao !== 0) this.ensinar(e.relacao === 1 ? "Ponto fraco!" : "Resiste", e.relacao === 1 ? "#ffd84a" : "#a894b0", { x: onde.x, y: onde.y - 28 });
  }

  atualizar(delta: number): Luz[] {
    this.forcaDoTremor = Math.max(0, this.forcaDoTremor - delta / 28);
    const agora = performance.now();
    const alfa = ajustes.ler().outros === "inteiros" ? 1 : 0.35;
    for (const g of [this.deOutros.chao, this.deOutros.ar, this.deOutros.luz]) g.clear().setAlpha(alfa);
    this.brilho.clear();
    this.luz.clear();
    this.desenharAvisos();
    this.desenharCampos();
    this.desenharGestos(agora);
    this.desenharRaios(agora);
    const luzes = this.desenharTiros(agora);
    this.particulas.atualizar(delta);
    this.moverTextos(agora);
    return luzes;
  }

  private moverTextos(agora: number) {
    this.numeros = this.numeros.filter((n) => {
      const { desenho, assunto, escala } = n;
      const dura = assunto === "palavra" ? 1000 : assunto === "sofri" ? 950 : SOBE_MS;
      const passou = agora - n.inicio;
      const t = passou / dura;
      if (t >= 1) {
        const { key } = desenho.texture;
        desenho.destroy();
        this.cena.textures.remove(key);
        return false;
      }
      const freia = 1 - (1 - t) ** 3;
      // Causado salta para cima; sofrido despenca; cura sobe devagar.
      const sobe = assunto === "sofri" ? -16 * t * t + 6 * Math.sin(Math.min(1, t * 4) * Math.PI) : freia * (assunto === "causei" ? 18 : 14);
      const tamanho = n.salta && passou < 70 ? escala + 1 : escala;
      const [largura, altura] = [desenho.width * tamanho, desenho.height * tamanho];
      const [ax, ay] = n.comigo ? [n.x + this.heroi.x, n.y + this.heroi.y] : [n.x, n.y];
      const x = assunto === "sofri" ? ax - largura : assunto === "cura" ? ax : ax - largura / 2 + n.lado * t * 8;
      desenho.setScale(tamanho).setPosition(Math.round(x), Math.round(ay - sobe - altura / 2)).setAlpha(t > 0.7 ? (1 - t) / 0.3 : 1);
      return true;
    });
  }

  private desenharGestos(agora: number) {
    this.gestos = this.gestos.filter(({ gesto, inicio, meu }) => {
      const t = (agora - inicio) / gesto.dura;
      if (t >= 1) return false;
      if (t >= 0) gesto.desenhar(meu ? this.meu : this.deOutros, t);
      return true;
    });
  }

  /** Uma peça caiu: a coluna de luz diz de longe a raridade, e depois ela voa para a pessoa. */
  private despojo({ molde, raridade }: { molde: string; raridade: number }, onde: Ponto) {
    const { cor, nome } = RARIDADES[raridade as Raridade];
    const grande = raridade >= 3;
    const branco = 0xfffbe8;
    this.fazer({
      dura: 1500 + raridade * 260,
      desenhar: (p, t) => {
        const abre = Math.min(1, t * 6) * Math.min(1, (1 - t) * 4);
        const largo = (5 + raridade * 2.4) * abre;
        const alto = 60 + raridade * 26;
        for (const [parte, tom, alfa] of [[1, cor, 0.3], [0.55, cor, 0.5], [0.2, branco, 0.85]] as const) p.luz.fillStyle(tom, alfa * abre).fillRect(Math.round(onde.x - (largo * parte) / 2), Math.round(onde.y - alto * abre), Math.max(1, Math.round(largo * parte)), Math.round(alto * abre));
        p.chao.fillStyle(cor, 0.34 * abre).fillEllipse(onde.x, onde.y, 40 + raridade * 12, 18 + raridade * 5);
        p.p.soltar({ x: onde.x, y: onde.y, quantas: grande ? 3 : 1, cores: [branco, cor], raio: 10 + raridade * 3, rumo: -Math.PI / 2, abre: 0.5, vel: [40, 130 + raridade * 24], vida: [400, 1000], tamanho: [3, 1], figura: grande ? "brilho" : "ponto", luz: true });
      },
    }, true);
    this.som(grande ? "nivel" : "almas", onde);
    if (raridade >= 4) {
      this.tremer(3);
      this.particulas.soltar({ ...onde, quantas: 80, figura: "brilho", cores: [branco, cor], rumo: -Math.PI / 2, abre: 2.4, vel: [90, 340], gravidade: 240, vida: [600, 1500], tamanho: [4, 1], luz: true });
    }
    this.cena.time.delayedCall(900, () => {
      this.escrever(moldeDe(molde)?.nome ?? "", `#${cor.toString(16).padStart(6, "0")}`, { x: this.heroi.x, y: this.heroi.y - 30 }, "palavra", grande ? 2 : 1);
      if (raridade >= 2) this.escrever(nome, "#fff3cf", { x: this.heroi.x, y: this.heroi.y - 46 }, "palavra");
    });
  }

  destruir() {
    for (const { desenho } of this.numeros) {
      const { key } = desenho.texture;
      desenho.destroy();
      this.cena.textures.remove(key);
    }
    this.numeros = [];
  }

  estourar({ x, y }: Ponto, cor: number, quantas: number) {
    this.fagulhas.setParticleTint(cor);
    this.fagulhas.explode(this.calmo ? Math.ceil(quantas / 3) : quantas, x, y);
  }

  private escrever(texto: string, cor: string, onde: Ponto, assunto: Assunto, escala: 1 | 2 = 1, salta = false) {
    const chave = `numero:${++contador}`;
    this.cena.textures.addCanvas(chave, desenharNome(texto, cor));
    const desenho = this.cena.add.image(-999, -999, chave).setOrigin(0).setDepth(PROFUNDIDADE.numero + (assunto === "sofri" ? 50_000 : 0) + contador);
    // Números seguidos no mesmo lugar abrem para os lados.
    const comigo = Math.abs(onde.x - this.heroi.x) < 1 && assunto !== "causei";
    const base = comigo ? this.heroi : { x: 0, y: 0 };
    const lado = assunto === "causei" ? ((contador % 3) - 1) * 1.4 : 0;
    const agora = performance.now();
    // O que se sofre fica à esquerda do corpo, a cura à direita, e o resto em cima da cabeça.
    const x = onde.x + (assunto === "sofri" ? -14 : assunto === "cura" ? 14 : assunto === "escudo" ? 22 : lado * 6);
    let y = onde.y - (assunto === "sofri" ? 34 : assunto === "cura" ? 36 : assunto === "escudo" ? 20 : 58);
    // Dois textos ao mesmo tempo ficariam um em cima do outro: o novo sobe até achar lugar.
    if (assunto !== "sofri") {
      const recentes = this.numeros
        .map((n) => (n.comigo ? { ...n, x: n.x + this.heroi.x, y: n.y + this.heroi.y } : n))
        .filter((n) => agora - n.inicio < 450 && n.assunto !== "sofri" && Math.abs(n.x - x) < (n.desenho.width * n.escala + desenho.width * escala) / 2);
      for (let vez = 0; vez < 6 && recentes.some((n) => Math.abs(n.y - y) < 6 * (n.escala + escala)); vez++) y -= 12;
    }
    this.numeros.push({ desenho, x: x - base.x, y: y - base.y, inicio: agora, lado, assunto, escala, salta, comigo });
  }

  private tracar(g: Phaser.GameObjects.Graphics, forma: Forma, { x, y }: Ponto, mira: Ponto, parte: number, contorno: boolean) {
    if (forma.tipo === "circulo") {
      if (contorno) g.strokeCircle(x, y, forma.raio * parte);
      else g.fillCircle(x, y, forma.raio * parte);
      return;
    }
    const { x: rx, y: ry } = rumo(mira);
    if (forma.tipo === "cone") {
      const [meio, metade] = [Math.atan2(ry, rx), (forma.abertura * Math.PI) / 360];
      g.slice(x, y, forma.alcance * parte, meio - metade, meio + metade);
      if (contorno) g.strokePath();
      else g.fillPath();
      return;
    }
    const [lx, ly] = [(-ry * forma.largura) / 2, (rx * forma.largura) / 2];
    const [fx, fy] = [x + rx * forma.comprimento * parte, y + ry * forma.comprimento * parte];
    const canto = (cx: number, cy: number) => new Phaser.Math.Vector2(cx, cy);
    const cantos = [canto(x + lx, y + ly), canto(fx + lx, fy + ly), canto(fx - lx, fy - ly), canto(x - lx, y - ly)];
    if (contorno) g.strokePoints(cantos, true, true);
    else g.fillPoints(cantos, true, true);
  }

  /** A área toda aparece logo, clara; uma mancha mais forte cresce de dentro e a completa no instante do golpe. */
  private desenharAvisos() {
    const la = this.vale.agoraLa();
    this.chao.clear();
    this.porCima.clear();
    this.avisos = this.avisos.filter((a) => {
      if (la >= a.fim) {
        this.terminarAviso(a);
        return false;
      }
      const parte = Phaser.Math.Clamp((la - a.inicio) / (a.fim - a.inicio), 0, 1);
      if (a.amigo) this.desenharQuedaAmiga(a, parte);
      else this.desenharPerigo(a, parte, a.fim - la < 130, la);
      return true;
    });
  }

  private desenharQuedaAmiga(a: Aviso, parte: number) {
    const meu = a.de === this.vale.id;
    if (!meu && ajustes.ler().outros === "escondidos") return;
    if (this.vale.agoraLa() < a.inicio - 60) return;
    const camadas = meu ? this.meu : this.deOutros;
    const cor = a.habilidade === "acalanto" ? 0xd9c6ff : COR_DO_ELEMENTO[a.elemento];
    camadas.chao.fillStyle(cor, 0.16);
    this.tracar(camadas.chao, a.forma, a.onde, a.mira, 1, false);
    if (a.forma.tipo !== "circulo") return;
    anel(camadas.chao, a.onde, a.forma.raio, cor, 0.9, 3, this.calmo ? 0 : parte);
    if (a.habilidade) desenharQueda(camadas, a.habilidade, a.onde, a.forma.raio, parte);
  }

  /** Cada jeito de golpe tem uma textura no chão, além da cor: dá para ler sem distinguir vermelho. */
  private desenharPerigo(a: Aviso, parte: number, quase: boolean, la: number) {
    const g = this.chao;
    const { golpe, forma, onde, mira } = a;
    const pesado = golpe?.pesado ?? true;
    g.fillStyle(PERIGO, pesado ? 0.34 : 0.22);
    this.tracar(g, forma, onde, mira, 1, false);
    g.fillStyle(quase ? 0xffe0c0 : PERIGO, quase ? 0.75 : pesado ? 0.55 : 0.4);
    this.tracar(g, forma, onde, mira, parte, false);
    const { x: dx, y: dy } = rumo(mira);
    if (golpe?.jeito === "investida" && forma.tipo === "linha") {
      // Setas correndo no rumo da investida.
      const corre = this.calmo ? 0 : (la / 6) % 28;
      for (let d = corre + 8; d < forma.comprimento - 4; d += 28) {
        const ponta = { x: onde.x + dx * d, y: onde.y + dy * d };
        for (const lado of [-1, 1]) risco(g, { x: ponta.x - dx * 11 - dy * 10 * lado, y: ponta.y - dy * 11 + dx * 10 * lado }, ponta, 2.5, 0xffd9e2, 0.95);
      }
    } else if (golpe?.jeito === "area" && forma.tipo === "circulo") {
      // Um anel de fora fecha até a borda: quando encostar, já foi.
      anel(g, onde, forma.raio * (1.45 - 0.45 * parte), 0xffd9e2, 0.9, 3);
      for (let i = 0; i < 8; i++) {
        const v = (i / 8) * Math.PI * 2;
        const [c, s] = [Math.cos(v), Math.sin(v)];
        risco(g, { x: onde.x + c * forma.raio * 0.98, y: onde.y + s * forma.raio * 0.98 }, { x: onde.x + c * forma.raio * 0.72, y: onde.y + s * forma.raio * 0.72 }, 3, 0xffd9e2, 0.7);
      }
    } else if (golpe?.jeito === "tiro") {
      // Pontilhado até onde o tiro deve ir.
      for (let d = 14; d < 190; d += 13) g.fillStyle(0xffd9e2, 0.95 - d / 240).fillRect(Math.round(onde.x + dx * d) - 2, Math.round(onde.y + dy * d) - 2, 4, 4);
    }
    g.lineStyle(pesado ? 3 : 2, PERIGO, 1);
    this.tracar(g, forma, onde, mira, 1, true);
    this.porCima.lineStyle(1, 0xffd9e2, 0.9);
    this.tracar(this.porCima, forma, onde, mira, 1, true);
  }

  private desenharCampos() {
    const la = this.vale.agoraLa();
    this.campos = this.campos.filter((c) => la < c.fim);
    for (const { onde, habilidade: nome, raio, inicio, fim } of this.campos) {
      desenharCampo(this.meu, nome, onde, raio, Math.min(1, (fim - la) / (fim - inicio)), this.calmo ? 300 : la);
    }
  }

  private desenharRaios(agora: number) {
    this.raios = this.raios.filter(({ pontos, inicio, cor }) => {
      const t = (agora - inicio) / RAIO_MS;
      if (t >= 1) return false;
      for (let i = 1; i < pontos.length; i++) {
        // Cada salto começa um pouco depois do anterior.
        if (t < (i - 1) * 0.12) break;
        const [a, b] = [pontos[i - 1], pontos[i]];
        if (!a || !b) continue;
        const passos = Math.max(2, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 16));
        const linha = Array.from({ length: passos + 1 }, (_, k) => {
          const solta = k === 0 || k === passos ? 0 : 9;
          return new Phaser.Math.Vector2(
            Math.round(a.x + ((b.x - a.x) * k) / passos + (Math.random() - 0.5) * solta), Math.round(a.y - 20 + ((b.y - a.y) * k) / passos + (Math.random() - 0.5) * solta),
          );
        });
        this.brilho.lineStyle(5, cor, 0.5 * (1 - t)).strokePoints(linha);
        this.brilho.lineStyle(2, 0xfffbe0, 1 - t * 0.6).strokePoints(linha);
      }
      return true;
    });
  }

  private terminarAviso({ onde, forma, mira, elemento, amigo, habilidade: nome, golpe, de }: Aviso) {
    if (nome && forma.tipo === "circulo") {
      const meu = de === this.vale.id;
      this.fazer(impactoDaQueda(nome, onde, forma.raio), meu);
      if (!feiticoDe(nome)) temperarImpacto(meu ? this.meu : this.deOutros, elemento, onde, forma.raio);
      this.som(temSom(nome) ? nome : "explosao", onde, meu ? 1 : 0.35);
      if (meu) this.tremer(nome === "acalanto" ? 0 : Math.min(7, 1.5 + habilidade(nome).dano / 14));
      return;
    }
    if (amigo) return;
    const cor = elemento === "fisico" ? 0xff7a6b : COR_DO_ELEMENTO[elemento];
    const { x: dx, y: dy } = rumo(mira);
    const meio = Math.atan2(dy, dx);
    this.fazer(
      {
        dura: 260,
        desenhar: ({ chao, ar }, t) => {
          const alfa = t < 0.35 ? 1 : 1 - (t - 0.35) / 0.65;
          if (forma.tipo === "cone") {
            const metade = (forma.abertura * Math.PI) / 360;
            const ate = meio - metade + metade * 2 * Math.min(1, t * 2);
            // Três garras lado a lado: não se parece com o corte de uma pessoa.
            for (const parte of [0.6, 0.8, 1]) lua(ar, { x: onde.x, y: onde.y - 12 }, forma.alcance * parte, meio - metade, ate, 6, parte === 0.8 ? 0xffffff : cor, alfa);
          } else if (forma.tipo === "linha") {
            for (const lado of [-0.3, 0, 0.3]) {
              const [ox, oy] = [-dy * forma.largura * lado, dx * forma.largura * lado - 12];
              risco(ar, { x: onde.x + ox + dx * forma.comprimento * t, y: onde.y + oy + dy * forma.comprimento * t }, { x: onde.x + ox + dx * forma.comprimento, y: onde.y + oy + dy * forma.comprimento }, lado ? 3 : 5, lado ? cor : 0xffffff, alfa * 0.8);
            }
          } else {
            anel(ar, { x: onde.x, y: onde.y - 6 }, forma.raio * (0.5 + 0.5 * Math.min(1, t * 2)), cor, alfa, 5);
            chao.fillStyle(cor, alfa * 0.5).fillCircle(onde.x, onde.y, forma.raio);
            for (let i = 0; i < 12; i++) {
              const v = (i / 12) * Math.PI * 2 + 0.2;
              const longe = forma.raio * (0.4 + 0.6 * Math.min(1, t * 1.6));
              if (elemento === "fogo") carimbar(ar, "chama", onde.x + Math.cos(v) * longe, onde.y + Math.sin(v) * longe - 8 - 14 * t, cor, alfa, 2, 0xfff3a8);
              else risco(ar, { x: onde.x + Math.cos(v) * longe * 0.5, y: onde.y + Math.sin(v) * longe * 0.5 }, { x: onde.x + Math.cos(v) * longe, y: onde.y + Math.sin(v) * longe }, 4, cor, alfa);
            }
          }
        },
      },
      true,
    );
    // O tiro ainda vai voar: quem faz barulho é ele.
    if (golpe?.jeito === "tiro") return;
    this.som(forma.tipo === "circulo" ? "explosao" : "pesado", onde, 0.7);
    if (forma.tipo === "circulo" && dentro({ tipo: "circulo", raio: 220 }, onde, mira, this.heroi, 0)) this.tremer(3);
  }

  private desenharTiros(agora: number): Luz[] {
    const la = this.vale.agoraLa();
    const luzes: Luz[] = [];
    this.tiros = this.tiros.filter((tiro) => {
      const segundos = ((tiro.meu ? agora : la) - tiro.inicio) / 1000;
      const velocidade = Math.hypot(tiro.vx, tiro.vy);
      if (segundos * velocidade >= tiro.distancia) return false;
      if (segundos < 0) return true;
      const x = Math.round(tiro.origem.x + tiro.vx * segundos);
      const y = Math.round(tiro.origem.y + tiro.vy * segundos) - ALTURA_DO_TIRO;
      const [dx, dy] = [tiro.vx / velocidade, tiro.vy / velocidade];
      const cor = COR_DO_ELEMENTO[tiro.elemento];
      const palco = tiro.meu || !tiro.amigo ? this.meu : this.deOutros;
      const g = palco.ar;
      const nome = tiro.habilidade;
      if (!nome) {
        // Tiro de inimigo: bola de fogo com um anel cor de perigo, e a sombra no chão para medir onde passa.
        const pulso = Math.floor(agora / 70) % 2;
        for (const d of [26, 19, 12]) carimbar(g, "chama", x - dx * d, y - dy * d, cor, 0.9 - d / 40, 1, 0xfff3a8);
        g.fillStyle(PERIGO, 1).fillCircle(x, y, 8 + pulso);
        g.fillStyle(cor, 1).fillCircle(x, y, 6);
        g.fillStyle(0xfffbe0, 1).fillCircle(x, y, 3);
        this.chao.fillStyle(PERIGO, 0.5).fillEllipse(x, y + ALTURA_DO_TIRO, 16, 8);
        this.particulas.soltar({ x, y, quantas: 1, cores: RAMPA[tiro.elemento], raio: 5, vel: [5, 40], vida: [200, 460], tamanho: [5, 1], luz: true });
        luzes.push({ x, y, raio: 46, cor: "fogo", fase: 0 });
        return true;
      }
      desenharTiro(palco, nome, { x, y }, { x: dx, y: dy }, agora, segundos * velocidade, tiro.tom);
      if (!feiticoDe(nome)) palco.p.soltar({ x, y, quantas: 1, cores: RAMPA[tiro.elemento], raio: 4, vel: [4, 30], vida: [160, 420], tamanho: [habilidade(nome).dano > 18 ? 5 : 3, 1], luz: true });
      if (BRILHAM.includes(nome)) luzes.push({ x, y, raio: 48, cor: "fogo", fase: 0 });
      return true;
    });
    return luzes;
  }
}

let contador = 0;
