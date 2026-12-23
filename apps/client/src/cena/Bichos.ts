import * as Phaser from "phaser";
import { type Direcao, type Elemento, ELEMENTOS, type Evento, fichaDe, type Ponto, vidaDoBicho } from "@arrebol/shared";
import { COR_DO_ELEMENTO } from "../arte/elementos.ts";
import { desenharBoneco, desenharFogoFatuo, FATUO, QUADROS_DO_FATUO } from "../arte/criaturas.ts";
import folhas from "../arte/gerado/bichos.json";
import enderecoDoDraugr from "../arte/gerado/bichos/draugr.png?url";
import enderecoDoJavali from "../arte/gerado/bichos/javali.png?url";
import { desenharNome } from "../arte/letras.ts";
import type { BichoNaTela, ConexaoDoVale } from "../rede/vale.ts";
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

const FOLHAS = { javali: enderecoDoJavali, draugr: enderecoDoDraugr } as const;
const temFolha = (tipo: string): tipo is keyof typeof FOLHAS => tipo in FOLHAS;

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
}

/** Desenha os inimigos e o boneco de treino. */
export class Bichos {
  private readonly desenhados = new Map<string, Desenhado>();
  private readonly barras: Phaser.GameObjects.Graphics;
  private readonly anel: Phaser.GameObjects.Graphics;
  private vistos = new Map<string, BichoNaTela>();
  private readonly pancadas: { em: string; quando: number; quanto: number }[] = [];
  private contagem: { texto: string; desenho: Phaser.GameObjects.Image } | null = null;

  static preload(cena: Phaser.Scene) {
    for (const [tipo, endereco] of Object.entries(FOLHAS)) {
      const { celula } = folhas.bichos[tipo as keyof typeof FOLHAS];
      if (!cena.textures.exists(`bicho-${tipo}`)) cena.load.spritesheet(`bicho-${tipo}`, endereco, { frameWidth: celula, frameHeight: celula });
    }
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
      if (Math.abs(ponto.x - pose.x) > largo || ponto.y > pose.y + 14 || ponto.y < pose.y - 56) continue;
      const longe = Math.hypot(ponto.x - pose.x, ponto.y - (pose.y - 20));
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

  ferir({ em, quanto, de }: Extract<Evento, { t: "dano" }>, agora: number) {
    const d = this.desenhados.get(em);
    if (d) Object.assign(d, { clarao: agora + CLARAO_MS, feridoEm: agora });
    if (de === this.vale.id && this.vistos.get(em)?.tipo === "boneco") this.pancadas.push({ em, quando: agora, quanto });
  }

  /** Devolve as luzes dos que brilham. */
  atualizar(agora: number, alvo: string | null): Luz[] {
    this.vistos = this.vale.verBichos(performance.now());
    for (const [id, d] of this.desenhados) {
      if (this.vistos.has(id)) continue;
      d.desenho.destroy();
      this.apagarNivel(d);
      this.desenhados.delete(id);
    }
    this.barras.clear();
    this.anel.clear();
    const luzes: Luz[] = [];
    for (const [id, visto] of this.vistos) {
      const d = this.desenhados.get(id) ?? this.criar(id, visto, agora);
      if (visto.estado !== d.estado) {
        if (d.estado === "morto") d.nasceuEm = agora;
        Object.assign(d, { estado: visto.estado, mudouEm: agora });
      }
      this.desenhar(d, visto, agora);
      const { x, y } = visto.pose;
      if (visto.estado === "morto") {
        this.apagarNivel(d);
        d.marcas = 0;
        continue;
      }
      if (visto.tipo === "fogo-fatuo") luzes.push({ x, y: y - 26, raio: 56, cor: "fogo", fase: x });
      if (id === alvo) this.anel.lineStyle(2, 0xffd08a, 1).strokeEllipse(Math.round(x), Math.round(y) - 1, 36, 16);
      const vida = vidaDoBicho(visto.tipo, visto.nivel);
      const alto = y - (visto.tipo === "fogo-fatuo" ? 54 : 56);
      if (visto.tipo !== "boneco") {
        if (visto.vida < vida || id === alvo || visto.marcas) this.barra(x, alto, visto.vida / vida, 0xe2513f, visto.marcas);
        this.mostrarNivel(d, visto.nivel, x, alto);
      }
      const novas = visto.marcas & ~d.marcas;
      d.marcas = visto.marcas;
      if (novas) for (const elemento of elementosDe(novas)) this.aoMarcar(visto.pose, elemento);
    }
    this.contar(agora);
    return luzes;
  }

  /** Barra fina de vida, com um ponto da cor de cada marca. Serve também para as pessoas. */
  barra(x: number, y: number, parte: number, cor: number, marcas: number, escudo = 0) {
    const [bx, by, largura] = [Math.round(x) - 14, Math.round(y), 28];
    this.barras.fillStyle(0x17112b, 1).fillRect(bx - 1, by - 1, largura + 2, 5);
    this.barras.fillStyle(0x4a3264, 1).fillRect(bx, by, largura, 3);
    this.barras.fillStyle(cor, 1).fillRect(bx, by, Math.max(parte > 0 ? 1 : 0, Math.round(largura * parte)), 3);
    if (escudo > 0) this.barras.fillStyle(0xbfe6ff, 1).fillRect(bx, by, Math.max(1, Math.round(largura * Math.min(1, escudo))), 1);
    elementosDe(marcas).forEach((elemento, i) => {
      this.barras.fillStyle(0x17112b, 1).fillRect(bx + i * 6 - 1, by - 7, 5, 5);
      this.barras.fillStyle(COR_DO_ELEMENTO[elemento], 1).fillRect(bx + i * 6, by - 6, 3, 3);
    });
  }

  private mostrarNivel(d: Desenhado, nivel: number, x: number, y: number) {
    const cor = corDoNivel(nivel, this.vale.minha.nivel);
    const texto = `${nivel}${cor}`;
    if (d.nivel?.texto !== texto) {
      this.apagarNivel(d);
      const chave = `nivel:${texto}`;
      // Poucos números e quatro cores: cada desenho serve para todos.
      if (!this.cena.textures.exists(chave)) this.cena.textures.addCanvas(chave, desenharNome(String(nivel), cor));
      d.nivel = { texto, desenho: this.cena.add.image(0, 0, chave).setOrigin(1, 0.5).setDepth(BARRAS + 1) };
    }
    d.nivel?.desenho.setPosition(Math.round(x) - 16, Math.round(y) + 1);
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
      const { celula } = folhas.bichos[visto.tipo];
      desenho.setOrigin(0.5, ((celula - 64) / 2 + 61) / celula);
    } else desenho.setOrigin(0.5, visto.tipo === "boneco" ? 56 / 58 : 1);
    const d: Desenhado = { desenho, nivel: null, marcas: visto.marcas, andado: 0, anterior: visto.pose, estado: visto.estado, mudouEm: agora, nasceuEm: agora, clarao: 0, feridoEm: -Infinity };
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
    } else if (tipo === "fogo-fatuo") {
      desenho.setFrame(Math.floor(agora / (estado === "preparando" ? 55 : 110)) % QUADROS_DO_FATUO);
      dy = -6 + Math.round(Math.sin(agora / 420 + pose.x) * 3);
      if (estado === "golpeando") dy -= 4;
      if (estado === "morto") dy += Math.min(10, passou / 40);
    } else if (agora < d.clarao + 120) dx = agora % 80 < 40 ? 1 : -1;
    // Preparando o golpe, treme: o corpo avisa junto com o chão.
    if (estado === "preparando" && tipo !== "fogo-fatuo") dx = agora % 90 < 45 ? 0 : 1;

    const alfa = Phaser.Math.Clamp(estado === "morto" ? 1 - (passou - SUMIR.espera) / SUMIR.dura : (agora - d.nasceuEm) / 300, 0, 1);
    desenho.setPosition(Math.round(pose.x) + dx, Math.round(pose.y) + dy).setDepth(estado === "morto" ? pose.y - 6 : pose.y).setAlpha(alfa);
    const [marca] = elementosDe(marcas);
    if (agora < d.clarao) desenho.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else if (estado === "preparando") desenho.setTint(0xffb0a0).setTintMode(Phaser.TintModes.MULTIPLY);
    else if (marca) desenho.setTint(Phaser.Display.Color.IntegerToColor(COR_DO_ELEMENTO[marca]).lighten(20).color).setTintMode(Phaser.TintModes.MULTIPLY);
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
