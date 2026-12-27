import * as Phaser from "phaser";
import { daParaAparar, type Direcao, type Elemento, ELEMENTOS, type Evento, fichaDe, type JeitoDoGolpe, type Ponto, rumo, vidaDoBicho } from "@arrebol/shared";
import { carimbarComBorda } from "../arte/carimbos.ts";
import { COR_DO_ELEMENTO } from "../arte/elementos.ts";
import { desenharBoneco, desenharFogoFatuo, FATUO, QUADROS_DO_FATUO } from "../arte/criaturas.ts";
import folhas from "../arte/gerado/bichos.json";
import { desenharNome } from "../arte/letras.ts";
import type { BichoNaTela, ConexaoDoVale } from "../rede/vale.ts";
import { desenharMarcas } from "./golpes.ts";
import type { Luz } from "./Penumbra.ts";

const LINHA: Record<Direcao, number> = { cima: 0, esquerda: 1, baixo: 2, direita: 3 };
const { andar, parado, corte, queda } = folhas.colunas;
const COLUNAS = andar + parado + corte + queda;
const PASSADA = 10;
const CLARAO_MS = 90;
const GOLPE_MS = 260;
const QUEDA_MS = 480;
/** Depois de caído, some devagar. */
const SUMIR = { espera: 900, dura: 700 } as const;
const BARRAS = 1_090_000;
const JANELA_DO_BONECO_MS = 5000;
const RECUO_MS = 130;
/** O corpo de quem cai ainda voa um pouco. */
const VOO_DA_QUEDA = { pixels: 26, dura: 320 } as const;
/** Cor do sinal: contra você, ou contra outra pessoa. */
const CONTRA_MIM = 0xff2f63;
const CONTRA_OUTRO = 0xb98a78;

/** Hora de aparar. Aparece um pouco antes da janela, para dar tempo de o dedo chegar. */
const HORA_DE_APARAR = 0xffd84a;
const AVISO_DO_APARAR_MS = 340;

/** O golpe que um inimigo está preparando agora. */
export interface Ameaca {
  golpe: string;
  jeito: JeitoDoGolpe;
  pesado: boolean;
  contraMim: boolean;
  inicio: number;
  fim: number;
}

const enderecos = import.meta.glob<string>("../arte/gerado/bichos/*.png", { query: "?url", import: "default", eager: true });
type ComFolha = keyof typeof folhas.bichos;
const temFolha = (tipo: string): tipo is ComFolha => tipo in folhas.bichos;
/** Quem flutua: não pisa, então sobe e desce no ar. */
const VOADORES: readonly string[] = ["fogo-fatuo"];
/** Do pé até o alto da cabeça, em pixels. */
export const altoDoBicho = (tipo: string): number => (temFolha(tipo) ? folhas.bichos[tipo].alto + 6 : tipo === "fogo-fatuo" ? 54 : 52);
/** Barra e nome dos chefes. */
const CHEFE = { largura: 64, cor: "#ffd45a" } as const;

export const elementosDe = (bits: number): Elemento[] => ELEMENTOS.filter((_, i) => bits & (1 << i));

/** Do ponto de vista de quem joga: fácil, justo, difícil. */
const corDoNivel = (dele: number, meu: number) => (dele - meu >= 3 ? "#ff7a6b" : dele - meu >= 1 ? "#ffd08a" : meu - dele >= 4 ? "#a894b0" : "#ffeccf");

interface Desenhado {
  desenho: Phaser.GameObjects.Image;
  /** Número do nível, por cima da cabeça. */
  nivel: { texto: string; desenho: Phaser.GameObjects.Image } | null;
  marcas: number;
  andado: number;
  anterior: Ponto;
  estado: BichoNaTela["estado"];
  mudouEm: number;
  nasceuEm: number;
  clarao: number;
  /** Última vez que apanhou, para mostrar a barra de vida por um tempo. */
  feridoEm: number;
  /** Para que lado o último golpe o jogou, e com quanta força. */
  recuo: Ponto;
  sinal: { texto: string; desenho: Phaser.GameObjects.Image } | null;
}

/** Desenha os inimigos e o boneco de treino. */
export class Bichos {
  private readonly desenhados = new Map<string, Desenhado>();
  private readonly barras: Phaser.GameObjects.Graphics;
  private readonly anel: Phaser.GameObjects.Graphics;
  private vistos = new Map<string, BichoNaTela>();
  private readonly pancadas: { em: string; quando: number; quanto: number }[] = [];
  /** Nomes de golpe já postos neste quadro, para um não cair em cima do outro. */
  private nomes: { x: number; y: number; largura: number }[] = [];
  private contagem: { texto: string; desenho: Phaser.GameObjects.Image } | null = null;

  /** Os do vale vêm com o jogo; a folha dos outros só é buscada quando alguém chega perto deles. */
  static preload(cena: Phaser.Scene) {
    for (const tipo of ["javali", "draugr"] as const) Bichos.pedir(cena, tipo);
  }

  private static pedir(cena: Phaser.Scene, tipo: ComFolha) {
    const endereco = enderecos[`../arte/gerado/bichos/${tipo}.png`];
    const { celula } = folhas.bichos[tipo];
    if (endereco && !cena.textures.exists(`bicho-${tipo}`)) cena.load.spritesheet(`bicho-${tipo}`, endereco, { frameWidth: celula, frameHeight: celula });
  }

  private readonly pedidas = new Set<string>();
  /** A folha está pronta? Se não, manda buscar. */
  private temArte(tipo: string): boolean {
    if (this.cena.textures.exists(`bicho-${tipo}`)) return true;
    if (temFolha(tipo) && !this.pedidas.has(tipo)) {
      this.pedidas.add(tipo);
      Bichos.pedir(this.cena, tipo);
      if (!this.cena.load.isLoading()) this.cena.load.start();
    }
    return false;
  }

  /** Uma marca nova pegou num inimigo. */
  aoMarcar: (onde: Ponto, elemento: Elemento) => void = () => undefined;

  constructor(
    private readonly cena: Phaser.Scene,
    private readonly vale: ConexaoDoVale,
  ) {
    if (!cena.textures.exists("bicho-fogo-fatuo")) {
      const textura = cena.textures.addCanvas("bicho-fogo-fatuo", desenharFogoFatuo());
      for (let i = 0; textura && i < QUADROS_DO_FATUO; i++) textura.add(i, 0, i * FATUO.largura, 0, FATUO.largura, FATUO.altura);
      cena.textures.addCanvas("bicho-boneco", desenharBoneco());
    }
    this.barras = cena.add.graphics().setDepth(BARRAS);
    this.anel = cena.add.graphics().setDepth(-14);
  }

  /** Onde o bicho está na tela, se estiver vivo e à vista. */
  onde(id: string): Ponto | null {
    const visto = this.vistos.get(id);
    return visto && visto.estado !== "morto" ? visto.pose : null;
  }

  ver(id: string): BichoNaTela | null {
    return this.vistos.get(id) ?? null;
  }

  /** O bicho que está debaixo de um ponto da tela, com folga para o dedo. */
  em(ponto: Ponto): string | null {
    let melhor: string | null = null;
    let menor = Infinity;
    for (const [id, { pose, estado, tipo }] of this.vistos) {
      if (estado === "morto") continue;
      const largo = fichaDe(tipo).raio + 16;
      if (Math.abs(ponto.x - pose.x) > largo || ponto.y > pose.y + 14 || ponto.y < pose.y - altoDoBicho(tipo) - 4) continue;
      const longe = Math.hypot(ponto.x - pose.x, ponto.y - (pose.y - altoDoBicho(tipo) * 0.4));
      if (longe < menor) [melhor, menor] = [id, longe];
    }
    return melhor;
  }

  maisPerto(de: Ponto, alcance: number): string | null {
    let melhor: string | null = null;
    let menor = alcance;
    for (const [id, { pose, estado, tipo }] of this.vistos) {
      // O boneco só vira alvo sozinho se estiver encostado.
      const longe = Math.hypot(pose.x - de.x, pose.y - de.y) + (tipo === "boneco" ? 120 : 0);
      if (estado !== "morto" && longe < menor) [melhor, menor] = [id, longe];
    }
    return melhor;
  }

  proximo(de: Ponto, alcance: number, atual: string | null): string | null {
    const perto = [...this.vistos]
      .filter(([, { estado, pose }]) => estado !== "morto" && Math.hypot(pose.x - de.x, pose.y - de.y) < alcance)
      .sort(([, a], [, b]) => Math.hypot(a.pose.x - de.x, a.pose.y - de.y) - Math.hypot(b.pose.x - de.x, b.pose.y - de.y))
      .map(([id]) => id);
    return perto[(perto.indexOf(atual ?? "") + 1) % perto.length] ?? null;
  }

  /** `de` é onde estava quem bateu: o corpo se dobra para o lado contrário. */
  ferir({ em, quanto, de, critico, continuo }: Extract<Evento, { t: "dano" }>, origem: Ponto, agora: number) {
    const d = this.desenhados.get(em);
    const pose = this.vistos.get(em)?.pose;
    if (d && pose && !continuo) {
      const { x, y } = rumo({ x: pose.x - origem.x, y: pose.y - origem.y });
      const forca = critico ? 6 : 4;
      Object.assign(d, { clarao: agora + CLARAO_MS, feridoEm: agora, recuo: { x: x * forca, y: y * forca } });
    }
    if (de === this.vale.id && this.vistos.get(em)?.tipo === "boneco") this.pancadas.push({ em, quando: agora, quanto });
  }

  /** Devolve as luzes dos que brilham. */
  atualizar(agora: number, alvo: string | null, ameacas: ReadonlyMap<string, Ameaca>): Luz[] {
    this.vistos = this.vale.verBichos(performance.now());
    for (const [id, d] of this.desenhados) {
      if (this.vistos.has(id)) continue;
      d.desenho.destroy();
      this.apagarNivel(d);
      this.apagarSinal(d);
      this.desenhados.delete(id);
    }
    this.barras.clear();
    this.anel.clear();
    this.nomes = [];
    const luzes: Luz[] = [];
    for (const [id, visto] of this.vistos) {
      if (!this.temArte(visto.tipo)) continue;
      const d = this.desenhados.get(id) ?? this.criar(id, visto, agora);
      if (visto.estado !== d.estado) {
        if (d.estado === "morto") d.nasceuEm = agora;
        Object.assign(d, { estado: visto.estado, mudouEm: agora });
      }
      this.desenhar(d, visto, agora);
      const { x, y } = visto.pose;
      if (visto.estado === "morto") {
        this.apagarNivel(d);
        this.apagarSinal(d);
        d.marcas = 0;
        continue;
      }
      if (visto.tipo === "fogo-fatuo") luzes.push({ x, y: y - 26, raio: 56, cor: "fogo", fase: x });
      if (id === alvo) this.marcarAlvo(x, y, agora, fichaDe(visto.tipo).raio);
      const vida = vidaDoBicho(visto.tipo, visto.nivel);
      const alto = y - altoDoBicho(visto.tipo);
      const { chefe, raio } = fichaDe(visto.tipo);
      if (chefe) {
        luzes.push({ x, y: y - (y - alto) * 0.5, raio: raio * 2 + 60, cor: "pessoa", fase: x });
        this.barraDoChefe(d, visto, x, alto, visto.vida / vida);
      } else if (visto.tipo !== "boneco") {
        if (visto.vida < vida || id === alvo || visto.marcas) this.barra(x, alto, visto.vida / vida, 0xe2513f);
        this.mostrarNivel(d, visto.nivel, x, alto);
      }
      if (visto.marcas) desenharMarcas({ chao: this.anel, ar: this.barras }, elementosDe(visto.marcas), { x, y }, y - alto, agora);
      const ameaca = visto.estado === "preparando" ? ameacas.get(id) : undefined;
      if (ameaca) this.mostrarSinal(d, ameaca, x, alto, agora);
      else this.apagarSinal(d);
      const novas = visto.marcas & ~d.marcas;
      d.marcas = visto.marcas;
      if (novas) for (const elemento of elementosDe(novas)) this.aoMarcar(visto.pose, elemento);
    }
    this.contar(agora);
    return luzes;
  }

  /** Quatro cantos que apertam e soltam em volta dos pés: não se confunde com área de golpe. */
  private marcarAlvo(x: number, y: number, agora: number, raio: number) {
    const folga = agora % 700 < 350 ? 0 : 1;
    const [cx, cy, l, a] = [Math.round(x), Math.round(y) - 1, Math.max(18, raio + 6) + folga, Math.max(8, Math.round(raio * 0.5)) + folga];
    for (const [cor, borda] of [[0x17112b, 1], [0xffd08a, 0]] as const) {
      this.anel.fillStyle(cor, 1);
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
        this.anel.fillRect(cx + sx * l - (sx > 0 ? 7 : 0) - borda, cy + sy * a - 1 - borda, 7 + borda * 2, 2 + borda * 2);
        this.anel.fillRect(cx + sx * l - (sx > 0 ? 2 : 0) - borda, cy + sy * a - (sy > 0 ? 5 : 0) - borda, 2 + borda * 2, 5 + borda * 2);
      }
    }
  }

  /** Em cima da cabeça: que tipo de golpe vem, o nome dele se for dos perigosos, e quanto falta. */
  private mostrarSinal(d: Desenhado, { golpe, jeito, pesado, contraMim, inicio, fim }: Ameaca, x: number, y: number, agora: number) {
    const cor = contraMim ? CONTRA_MIM : CONTRA_OUTRO;
    const parte = Phaser.Math.Clamp((this.vale.agoraLa() - inicio) / (fim - inicio), 0, 1);
    const comNome = pesado || jeito !== "corte";
    const salto = agora - d.mudouEm < 90 ? 3 : 0;
    const [cx, cy] = [Math.round(x), Math.round(y) - 4 - salto];
    const escala = contraMim ? 2 : 1;
    // Nos últimos instantes o sinal pisca: é a hora de sair.
    const falta = fim - this.vale.agoraLa();
    const pisca = contraMim && falta < 220 && agora % 90 < 45;
    // Tiro se apara quando chega, e não quando sai.
    const aparavel = contraMim && jeito !== "tiro" && daParaAparar(jeito) && falta < AVISO_DO_APARAR_MS;
    carimbarComBorda(this.barras, jeito, cx, cy - 4 * escala, aparavel ? HORA_DE_APARAR : pisca ? 0xffffff : cor, contraMim ? 1 : 0.7, escala, aparavel ? 0xffffff : 0xffe6ec);
    const texto = comNome ? `${golpe}|${contraMim}` : "";
    if (d.sinal?.texto !== texto) {
      this.apagarSinal(d);
      if (texto) {
        const chave = `sinal:${texto}`;
        if (!this.cena.textures.exists(chave)) this.cena.textures.addCanvas(chave, desenharNome(golpe, contraMim ? "#ff8fab" : "#c9a698"));
        d.sinal = { texto, desenho: this.cena.add.image(0, 0, chave).setOrigin(0).setDepth(BARRAS + 2) };
      }
    }
    if (!d.sinal) return;
    const { desenho } = d.sinal;
    let topo = cy - 9 * escala - desenho.height;
    while (this.nomes.some((n) => Math.abs(n.x - cx) < (n.largura + desenho.width) / 2 && Math.abs(n.y - topo) < 20)) topo -= 20;
    this.nomes.push({ x: cx, y: topo, largura: desenho.width });
    desenho.setPosition(Math.round(cx - desenho.width / 2), topo).setAlpha(contraMim ? 1 : 0.7);
    const largura = desenho.width - 2;
    const esquerda = Math.round(cx - largura / 2);
    this.barras.fillStyle(0x17112b, 0.9).fillRect(esquerda - 1, topo + desenho.height - 2, largura + 2, 4);
    this.barras.fillStyle(cor, 1).fillRect(esquerda, topo + desenho.height - 1, Math.round(largura * (1 - parte)), 2);
  }

  private apagarSinal(d: Desenhado) {
    d.sinal?.desenho.destroy();
    d.sinal = null;
  }

  /** Um corpo no lugar de quem está sofrendo as marcas, para quem não é bicho. */
  marcasEm(onde: Ponto, marcas: number, agora: number) {
    if (marcas) desenharMarcas({ chao: this.anel, ar: this.barras }, elementosDe(marcas), onde, 52, agora);
  }

  /** Barra fina de vida. Serve também para as pessoas. */
  barra(x: number, y: number, parte: number, cor: number, escudo = 0) {
    const [bx, by, largura] = [Math.round(x) - 14, Math.round(y), 28];
    this.barras.fillStyle(0x17112b, 1).fillRect(bx - 1, by - 1, largura + 2, 5);
    this.barras.fillStyle(0x4a3264, 1).fillRect(bx, by, largura, 3);
    this.barras.fillStyle(cor, 1).fillRect(bx, by, Math.max(parte > 0 ? 1 : 0, Math.round(largura * parte)), 3);
    if (escudo > 0) this.barras.fillStyle(0xbfe6ff, 1).fillRect(bx, by, Math.max(1, Math.round(largura * Math.min(1, escudo))), 1);
  }

  /** O chefe tem nome, coroa no nome e uma barra que se vê de longe. */
  private barraDoChefe(d: Desenhado, { tipo, nivel }: BichoNaTela, x: number, y: number, parte: number) {
    const { largura } = CHEFE;
    const [bx, by] = [Math.round(x - largura / 2), Math.round(y) - 2];
    this.barras.fillStyle(0x17112b, 1).fillRect(bx - 2, by - 2, largura + 4, 9);
    this.barras.fillStyle(0xe0a83a, 1).fillRect(bx - 1, by - 1, largura + 2, 7);
    this.barras.fillStyle(0x3a1c3c, 1).fillRect(bx, by, largura, 5);
    this.barras.fillStyle(0xc8283c, 1).fillRect(bx, by, Math.max(parte > 0 ? 1 : 0, Math.round(largura * parte)), 5);
    this.barras.fillStyle(0xff8a7a, 1).fillRect(bx, by, Math.max(parte > 0 ? 1 : 0, Math.round(largura * parte)), 1);
    this.escreverEmCima(d, `${fichaDe(tipo).nome}  ${nivel}`, CHEFE.cor);
    d.nivel?.desenho.setOrigin(0.5, 1).setPosition(Math.round(x), by - 2);
  }

  private mostrarNivel(d: Desenhado, nivel: number, x: number, y: number) {
    this.escreverEmCima(d, String(nivel), corDoNivel(nivel, this.vale.minha.nivel));
    d.nivel?.desenho.setPosition(Math.round(x) - 16, Math.round(y) + 1);
  }

  private escreverEmCima(d: Desenhado, escrito: string, cor: string) {
    const texto = `${escrito}${cor}`;
    if (d.nivel?.texto !== texto) {
      this.apagarNivel(d);
      const chave = `nivel:${texto}`;
      // Poucos números e quatro cores: cada desenho serve para todos.
      if (!this.cena.textures.exists(chave)) this.cena.textures.addCanvas(chave, desenharNome(escrito, cor));
      d.nivel = { texto, desenho: this.cena.add.image(0, 0, chave).setOrigin(1, 0.5).setDepth(BARRAS + 1) };
    }
  }

  private apagarNivel(d: Desenhado) {
    d.nivel?.desenho.destroy();
    d.nivel = null;
  }

  destruir() {
    this.contagem?.desenho.destroy();
    this.desenhados.clear();
  }

  private criar(id: string, visto: BichoNaTela, agora: number): Desenhado {
    const desenho = this.cena.add.image(0, 0, `bicho-${visto.tipo}`, 0);
    if (temFolha(visto.tipo)) {
      const { celula, porte } = folhas.bichos[visto.tipo];
      desenho.setOrigin(0.5, 0.5 + (29 * porte) / celula);
    } else desenho.setOrigin(0.5, visto.tipo === "boneco" ? 56 / 58 : 1);
    const d: Desenhado = { desenho, nivel: null, marcas: visto.marcas, andado: 0, anterior: visto.pose, estado: visto.estado, mudouEm: agora, nasceuEm: agora, clarao: 0, feridoEm: -Infinity, recuo: { x: 0, y: 0 }, sinal: null };
    this.desenhados.set(id, d);
    return d;
  }

  private desenhar(d: Desenhado, { tipo, pose, marcas }: BichoNaTela, agora: number) {
    const { desenho, estado } = d;
    const passou = agora - d.mudouEm;
    const andou = Math.hypot(pose.x - d.anterior.x, pose.y - d.anterior.y);
    d.andado = pose.andando ? d.andado + andou : 0;
    d.anterior = pose;
    let [dx, dy] = [0, 0];

    if (temFolha(tipo)) {
      let coluna = andar + (agora % 1500 < 1050 ? 0 : 1);
      if (estado === "morto") coluna = andar + parado + corte + Math.min(queda - 1, Math.floor((passou / QUEDA_MS) * queda));
      else if (estado === "golpeando") coluna = andar + parado + 2 + Math.min(corte - 3, Math.floor((passou / GOLPE_MS) * (corte - 2)));
      else if (estado === "preparando") coluna = andar + parado + (passou < 160 ? 0 : 1);
      else if (pose.andando) coluna = 1 + (Math.floor(d.andado / PASSADA) % (andar - 1));
      desenho.setFrame(LINHA[pose.direcao] * COLUNAS + coluna);
    } else if (VOADORES.includes(tipo)) {
      desenho.setFrame(Math.floor(agora / (estado === "preparando" ? 55 : 110)) % QUADROS_DO_FATUO);
      dy = -6 + Math.round(Math.sin(agora / 420 + pose.x) * 3);
      if (estado === "golpeando") dy -= 4;
      if (estado === "morto") dy += Math.min(10, passou / 40);
    } else if (agora < d.clarao + 120) dx = agora % 80 < 40 ? 1 : -1;
    // Preparando o golpe, treme: o corpo avisa junto com o chão.
    if (estado === "preparando" && !VOADORES.includes(tipo)) dx = agora % 90 < 45 ? 0 : 1;

    const dobra = (agora - d.feridoEm) / RECUO_MS;
    if (dobra < 1 && tipo !== "boneco") {
      dx += Math.round(d.recuo.x * (1 - dobra));
      dy += Math.round(d.recuo.y * (1 - dobra));
    }
    if (estado === "morto") {
      const { x: rx, y: ry } = rumo(d.recuo);
      const voo = VOO_DA_QUEDA.pixels * (1 - (1 - Math.min(1, passou / VOO_DA_QUEDA.dura)) ** 2);
      if (d.recuo.x || d.recuo.y) [dx, dy] = [dx + Math.round(rx * voo), dy + Math.round(ry * voo * 0.7)];
    }
    const alfa = Phaser.Math.Clamp(estado === "morto" ? 1 - (passou - SUMIR.espera) / SUMIR.dura : (agora - d.nasceuEm) / 300, 0, 1);
    desenho.setPosition(Math.round(pose.x) + dx, Math.round(pose.y) + dy).setDepth(estado === "morto" ? pose.y - 6 : pose.y).setAlpha(alfa);
    if (agora < d.clarao) desenho.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else if (estado === "preparando") desenho.setTint(0xffb0a0).setTintMode(Phaser.TintModes.MULTIPLY);
    else if (elementosDe(marcas).includes("gelo")) desenho.setTint(Phaser.Display.Color.IntegerToColor(COR_DO_ELEMENTO.gelo).lighten(20).color).setTintMode(Phaser.TintModes.MULTIPLY);
    else if (desenho.isTinted) desenho.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
  }

  /** Dano por segundo no boneco de treino, nos últimos segundos. */
  private contar(agora: number) {
    while (this.pancadas[0] && this.pancadas[0].quando < agora - JANELA_DO_BONECO_MS) this.pancadas.shift();
    const ultima = this.pancadas.at(-1);
    const onde = ultima && this.vistos.get(ultima.em)?.pose;
    const desde = this.pancadas[0]?.quando ?? agora;
    const soma = this.pancadas.reduce((total, p) => total + p.quanto, 0);
    const texto = onde ? `${Math.round(soma / Math.max(1, (agora - desde) / 1000))} por segundo` : "";
    if (texto !== (this.contagem?.texto ?? "")) {
      this.contagem?.desenho.destroy();
      this.contagem = null;
      if (this.cena.textures.exists("contagem")) this.cena.textures.remove("contagem");
      if (texto) {
        this.cena.textures.addCanvas("contagem", desenharNome(texto, "#ffd08a"));
        this.contagem = { texto, desenho: this.cena.add.image(0, 0, "contagem").setOrigin(0).setDepth(BARRAS + 1) };
      }
    }
    if (onde && this.contagem) {
      const { desenho } = this.contagem;
      desenho.setPosition(Math.round(onde.x - desenho.width / 2), Math.round(onde.y + 6));
    }
  }
}
