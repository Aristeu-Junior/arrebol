import * as Phaser from "phaser";
import { BLOCO, type Mapa, type Objeto, type Ponto, sorteio, Terreno, terrenoEm, tipoDe } from "@arrebol/shared";
import recortes from "../arte/gerado/cenario.json";
import { limiar, Pincel } from "../arte/pincel.ts";

/** Para onde a luz do fim da tarde empurra as sombras, por pixel de altura do objeto. */
const SOMBRA = { paraDireita: 0.55, paraCima: 0.26, cor: "rgba(29,15,53,0.34)" } as const;
const PROFUNDIDADE = { chao: -25, ceu: 890_000, brilho: 1_000_001 } as const;
const LADO = 512;
const quadroDe = (nome: string) => (recortes as Record<string, { x: number; y: number; l: number; a: number }>)[nome];

/** Ruído suave que se repete sem emenda. Vai mais ou menos de -1 a 1. */
export function manchasSemEmenda(semente: number, ondas: readonly (readonly [cx: number, cy: number, forca: number])[]) {
  const acaso = sorteio(semente);
  const fases = ondas.map(() => acaso() * Math.PI * 2);
  return (x: number, y: number) => ondas.reduce((soma, [cx, cy, forca], i) => soma + Math.sin(((x * cx + y * cy) / LADO) * Math.PI * 2 + (fases[i] ?? 0)) * forca, 0);
}

type Bicho = { desenho: Phaser.GameObjects.Image; casa: Ponto; fase: number };
/** Até onde a grama avança num bloco de margem, em pixels. */
const BEIRA = 18;

/** O que dá profundidade e vida ao lugar sem mudar nada do jogo: sombras, manchas no chão, nuvens, fumaça e bichinhos. */
export class Ambiente {
  private nuvens: Phaser.GameObjects.TileSprite | null = null;
  private readonly borboletas: Bicho[] = [];
  private readonly vagalumes: Bicho[] = [];
  private readonly passaros: Phaser.GameObjects.Image[] = [];
  private revoada = { comecou: -Infinity, proxima: 5000, y: 0, sentido: 1 };
  /** De que lado da tela o bando entrou. */
  private xInicial = 0;
  private readonly acaso = sorteio(404);
  private readonly parado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(
    private readonly cena: Phaser.Scene,
    private readonly mapa: Mapa,
  ) {
    this.pintarChao();
    this.acenderVida();
  }

  /** Cada imagem é feita uma vez só: mudar o tamanho da janela recria a cena, não a arte. */
  private textura(chave: string, largura: number, altura: number, pintar: (p: Pincel) => void): string {
    if (!this.cena.textures.exists(chave)) {
      const p = new Pincel(largura, altura);
      pintar(p);
      this.cena.textures.addCanvas(chave, p.canvas);
    }
    return chave;
  }

  /** Manchas claras e escuras do gramado, num quadrado que se repete sem emenda. */
  private tomDoChao(): HTMLCanvasElement {
    const p = new Pincel(LADO, LADO);
    const manchas = manchasSemEmenda(31, [[1, 2, 0.4], [3, -1, 0.34], [-2, 3, 0.3], [5, 4, 0.2], [-7, 5, 0.14]]);
    for (let y = 0; y < LADO; y++) {
      for (let x = 0; x < LADO; x++) {
        const n = manchas(x, y);
        if ((n - 0.12) * 1.7 > limiar(x, y)) p.ponto(x, y, "rgba(104,56,24,0.26)");
        else if ((-n - 0.3) * 1.5 > limiar(x, y)) p.ponto(x, y, "rgba(255,232,130,0.22)");
      }
    }
    return p.canvas;
  }

  /**
   * Uma camada só com o vale inteiro: as sombras compridas, que assim não escurecem em dobro
   * onde se encontram, e por baixo delas as manchas do chão, menos dentro d'água.
   */
  private pintarChao() {
    const { largura, altura } = this.mapa;
    const [l, a] = [largura * BLOCO, altura * BLOCO];
    const chave = this.textura(`chao-pintado:${this.mapa.nome}`, l, a, (p) => {
      const ctx = p.canvas.getContext("2d");
      const folha = this.cena.textures.get("cenario").getSourceImage() as HTMLImageElement;
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      for (const objeto of this.mapa.objetos) this.sombraDe(ctx, folha, objeto);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "source-in";
      ctx.fillStyle = SOMBRA.cor;
      ctx.fillRect(0, 0, l, a);
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = ctx.createPattern(this.tomDoChao(), "repeat") ?? "transparent";
      for (let y = 0; y < altura; y++) {
        for (let x = 0; x < largura; x++) {
          // Na beira, só o lado da grama recebe a mancha: a água tem cor própria.
          const secos = ([[0, 0], [1, 0], [0, 1], [1, 1]] as const).filter(([dx, dy]) => terrenoEm(this.mapa, x + dx, y + dy) !== Terreno.Agua);
          ctx.beginPath();
          if (secos.length === 4) ctx.rect(x * BLOCO, y * BLOCO, BLOCO, BLOCO);
          else for (const [dx, dy] of secos) ctx.rect(x * BLOCO + dx * (BLOCO - BEIRA), y * BLOCO + dy * (BLOCO - BEIRA), BEIRA, BEIRA);
          ctx.fill();
        }
      }
    });
    this.cena.add.image(0, 0, chave).setOrigin(0).setDepth(PROFUNDIDADE.chao);
  }

  private sombraDe(ctx: CanvasRenderingContext2D, folha: HTMLImageElement, { tipo, x, y }: Objeto) {
    const ficha = tipoDe(tipo);
    const quadro = quadroDe(tipo) ?? quadroDe(`${tipo}-0`);
    if (!quadro || ficha.semSombra) return;
    const { l, a } = quadro;
    if (tipo.startsWith("plato-")) {
      // O platô não é uma figura em pé: a sombra é a beirada de pedra deitada no chão.
      const [direita, topo, alto] = [x + l / 2, y - a, tipo === "plato-pequeno" ? 32 : 64];
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.beginPath();
      for (const [px, py] of [[direita, topo + 6], [direita + alto * 0.7, topo + alto], [direita + alto * 0.7, y - 4], [direita - 4, y + 4], [x - l / 2 + 4, y + 4], [x - l / 2 + 2, y - 3], [direita, y - 3]] as const) ctx.lineTo(px, py);
      ctx.fill();
      return;
    }
    if (ficha.rasteiro) return;
    const { paraDireita: k, paraCima } = SOMBRA;
    ctx.setTransform(1, 0, -k, paraCima, Math.round(x - l / 2) + k * a, Math.round(y - 2 - paraCima * a));
    ctx.drawImage(folha, quadro.x, quadro.y, l, a, 0, 0, l, a);
  }

  private acenderVida() {
    const { cena, parado } = this;
    const { width, height } = cena.scale;
    const nuvem = this.textura("sombra-de-nuvem", LADO, LADO, (p) => {
      const manchas = manchasSemEmenda(8, [[1, 1, 0.5], [2, -1, 0.42], [-1, 3, 0.26], [4, 3, 0.12]]);
      for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) if ((manchas(x, y) - 0.42) * 4 > limiar(x, y)) p.ponto(x, y, "#2a1440");
    });
    this.nuvens = cena.add.tileSprite(0, 0, width, height, nuvem).setOrigin(0).setScrollFactor(0).setAlpha(0.15).setDepth(PROFUNDIDADE.ceu);
    if (parado) return;

    this.soltarFumaca();
    const flores = this.mapa.objetos.filter(({ tipo }) => tipo.startsWith("flor"));
    const asa = (nome: string, larga: number) =>
      this.textura(nome, 5, 4, (p) => {
        p.ret(2, 0, 1, 4, "#2a1a30");
        p.ret(2 - larga, 0, larga, 2, "#ffffff");
        p.ret(3, 0, larga, 2, "#ffffff");
        if (larga > 1) for (const x of [1, 3]) p.ret(x, 2, 1, 1, "#e0d8f0");
      });
    asa("borboleta-0", 2);
    asa("borboleta-1", 1);
    for (let i = 0; i < flores.length; i += 9) {
      const flor = flores[i];
      if (!flor) continue;
      const cor = [0xffd24a, 0xff8a5a, 0xa8d8ff, 0xffffff, 0xf0a0e0][i % 5] ?? 0xffffff;
      this.borboletas.push({ desenho: cena.add.image(0, 0, "borboleta-0").setTint(cor), casa: flor, fase: i });
    }

    const ponto = this.textura("vagalume", 5, 5, (p) => {
      p.ret(1, 1, 3, 3, "rgba(200,255,120,0.4)");
      p.ret(2, 0, 1, 5, "rgba(200,255,120,0.4)");
      p.ret(0, 2, 5, 1, "rgba(200,255,120,0.4)");
      p.ponto(2, 2, "#fbffd8");
    });
    const brejo = this.mapa.objetos.filter(({ tipo }) => tipo === "junco" || tipo === "vitoria-regia" || tipo.startsWith("lapide"));
    brejo.forEach((casa, i) => {
      for (let k = 0; k < 2; k++) {
        const desenho = cena.add.image(0, 0, ponto).setDepth(PROFUNDIDADE.brilho).setBlendMode(Phaser.BlendModes.ADD);
        this.vagalumes.push({ desenho, casa: { x: casa.x + k * 34 - 17, y: casa.y - 14 }, fase: i * 1.7 + k * 3.1 });
      }
    });

    for (const [nome, ponta] of [["passaro-0", 0], ["passaro-1", 3]] as const) {
      this.textura(nome, 9, 4, (p) => {
        p.traco([[0, ponta], [4, 1.5], [8, ponta]], 0.6, 0.6, "#2a1a36");
        p.ret(4, 1, 1, 2, "#2a1a36");
      });
    }
    for (let i = 0; i < 7; i++) this.passaros.push(cena.add.image(0, 0, "passaro-0").setDepth(PROFUNDIDADE.ceu + 1).setVisible(false));
  }

  /** Fumaça das chaminés e panelas, e fagulhas de tudo que queima. */
  private soltarFumaca() {
    this.textura("fumaca", 9, 9, (p) => {
      p.disco(4.5, 4.5, 4.5, "#cfc4d8");
      p.disco(3.6, 3.6, 2.6, "#efe6f0");
    });
    this.textura("fagulha", 1, 1, (p) => p.ponto(0, 0, "#ffffff"));
    const chamines: Readonly<Record<string, readonly [dx: number, dy: number, tamanho: number]>> = {
      "casa-de-pedra": [86, -188, 1], caldeirao: [0, -24, 0.5],
    };
    const brasas: Readonly<Record<string, readonly [dy: number, largura: number]>> = { fogueira: [-14, 8], braseiro: [-24, 8], forja: [-40, 30], caldeirao: [-4, 9] };
    for (const { tipo, x, y } of this.mapa.objetos) {
      const boca = chamines[tipo];
      if (boca) {
        const [dx, dy, tamanho] = boca;
        this.cena.add
          .particles(x + dx, y + dy, "fumaca", {
            speedX: { min: 4, max: 11 }, speedY: { min: -20, max: -11 }, lifespan: 4200, frequency: 380, advance: 4000,
            scale: { start: 0.5 * tamanho, end: 1.7 * tamanho }, alpha: { values: [0, 0.5, 0.3, 0] }, x: { min: -2, max: 2 },
          })
          .setDepth(y + 260);
      }
      const fogo = brasas[tipo];
      if (fogo) {
        this.cena.add
          .particles(x, y + fogo[0], "fagulha", {
            x: { min: -fogo[1], max: fogo[1] }, speedX: { min: -8, max: 12 }, speedY: { min: -46, max: -18 }, lifespan: { min: 600, max: 1500 },
            tint: [0xffe45e, 0xff9a3c, 0xff6a2a], alpha: { start: 1, end: 0 }, scale: { min: 1, max: 2 }, frequency: 150,
          })
          .setDepth(PROFUNDIDADE.brilho);
      }
    }
  }

  atualizar(tempo: number) {
    const { scrollX, scrollY, width, height } = this.cena.cameras.main;
    this.nuvens?.setTilePosition(scrollX - (this.parado ? 0 : Math.floor(tempo / 90)), scrollY - (this.parado ? 0 : Math.floor(tempo / 210)));
    const naTela = ({ x, y }: Ponto) => x > scrollX - 60 && x < scrollX + width + 60 && y > scrollY - 60 && y < scrollY + height + 60;
    for (const { desenho, casa, fase } of this.borboletas) {
      const perto = naTela(casa);
      desenho.setVisible(perto);
      if (!perto) continue;
      const t = tempo / 1000 + fase;
      const x = casa.x + Math.sin(t * 0.7) * 26 + Math.sin(t * 1.9) * 9;
      const y = casa.y + Math.cos(t * 0.5) * 14;
      desenho.setTexture(Math.floor(tempo / 110 + fase) % 2 ? "borboleta-1" : "borboleta-0");
      desenho.setPosition(Math.round(x) + 0.5, Math.round(y - 16 - Math.abs(Math.sin(t * 2.3)) * 7)).setDepth(y + 8);
    }
    for (const { desenho, casa, fase } of this.vagalumes) {
      const perto = naTela(casa);
      desenho.setVisible(perto);
      if (!perto) continue;
      const t = tempo / 1000 + fase;
      desenho.setPosition(Math.round(casa.x + Math.sin(t * 0.43) * 22) + 0.5, Math.round(casa.y + Math.sin(t * 0.61) * 13) + 0.5).setAlpha(Math.max(0, Math.sin(t * 1.3)));
    }
    this.voar(tempo, { scrollX, scrollY, width, height });
  }

  /** De tempos em tempos, um bando cruza o céu. */
  private voar(tempo: number, tela: { scrollX: number; scrollY: number; width: number; height: number }) {
    if (this.passaros.length === 0) return;
    const { revoada } = this;
    if (tempo > revoada.proxima) {
      this.revoada = { comecou: tempo, proxima: tempo + 16_000 + this.acaso() * 16_000, y: tela.scrollY + tela.height * (0.1 + this.acaso() * 0.6), sentido: this.acaso() < 0.5 ? 1 : -1 };
      this.xInicial = this.revoada.sentido > 0 ? tela.scrollX - 60 : tela.scrollX + tela.width + 60;
    }
    const passou = (tempo - this.revoada.comecou) / 1000;
    this.passaros.forEach((p, i) => {
      const lado = i % 2 ? 1 : -1;
      const atras = Math.ceil(i / 2);
      const x = this.xInicial + this.revoada.sentido * (passou * 92 - atras * 15);
      p.setVisible(passou < 16).setPosition(Math.round(x), Math.round(this.revoada.y + lado * atras * 9 + Math.sin(passou * 1.4 + i) * 4 - passou * 6));
      p.setTexture(Math.floor(tempo / 150 + i * 0.7) % 3 === 0 ? "passaro-1" : "passaro-0");
    });
  }
}
