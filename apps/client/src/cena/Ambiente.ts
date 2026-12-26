import * as Phaser from "phaser";
import { type Bioma, biomaEm, BIOMAS, BLOCO, type Mapa, type Objeto, type Ponto, sorteio, Terreno, terrenoEm, tipoDe } from "@arrebol/shared";
import { type Chao, naFolha, VAZIO } from "../arte/chao.ts";
import recortes from "../arte/gerado/cenario.json";
import { limiar, Pincel } from "../arte/pincel.ts";
import { PEDACO, Perto } from "./perto.ts";

/** Para onde a luz do fim da tarde empurra as sombras, por pixel de altura do objeto. */
const SOMBRA = { paraDireita: 0.55, paraCima: 0.26, cor: "rgba(29,15,53,0.34)", contato: "rgba(24,12,44,0.42)" } as const;
/** Quantas fileiras de baixo do desenho contam como o pé dele. */
const PE = 10;
const PROFUNDIDADE = { chao: -25, ceu: 890_000, brilho: 1_000_001 } as const;
const LADO = PEDACO;
const quadroDe = (nome: string) => (recortes as Record<string, { x: number; y: number; l: number; a: number }>)[nome];

/** Ruído suave que se repete sem emenda. Vai mais ou menos de -1 a 1. */
export function manchasSemEmenda(semente: number, ondas: readonly (readonly [cx: number, cy: number, forca: number])[]) {
  const acaso = sorteio(semente);
  const fases = ondas.map(() => acaso() * Math.PI * 2);
  return (x: number, y: number) => ondas.reduce((soma, [cx, cy, forca], i) => soma + Math.sin(((x * cx + y * cy) / LADO) * Math.PI * 2 + (fases[i] ?? 0)) * forca, 0);
}

const CHAMINES: Readonly<Record<string, readonly [dx: number, dy: number, tamanho: number]>> = {
  "casa-de-pedra": [86, -188, 1], caldeirao: [0, -24, 0.5], fumarola: [0, -34, 1.2],
};
const BRASAS: Readonly<Record<string, readonly [dy: number, largura: number]>> = { fogueira: [-14, 8], braseiro: [-24, 8], forja: [-40, 30], caldeirao: [-4, 9], fumarola: [-20, 10] };
/** Onde moram os vaga-lumes. */
const BREJO = /^(junco|vitoria-regia|lapide|cogumelo-azul|circulo-de-fadas)/;
/** Onde não há borboleta que aguente. */
const SEM_BORBOLETA: readonly Bioma[] = ["neve", "cinza", "bruma", "crepusculo"];
/** De que lado do bloco entra o chão do vizinho: direita, esquerda, baixo e cima. */
const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

type Bicho = { desenho: Phaser.GameObjects.Image; casa: Ponto; fase: number };
/** Até onde a grama avança num bloco de margem, em pixels. */
const BEIRA = 18;

/** O que dá profundidade e vida ao lugar sem mudar nada do jogo: sombras, manchas no chão, nuvens, fumaça e bichinhos. */
export class Ambiente {
  private nuvens: Phaser.GameObjects.TileSprite | null = null;
  private borboletas: Bicho[] = [];
  private vagalumes: Bicho[] = [];
  /** O chão pintado e o que vive em cada pedaço do mundo, só enquanto está perto. */
  private readonly pedacos = new Map<string, { chao: Phaser.GameObjects.Image; borboletas: Bicho[]; vagalumes: Bicho[]; ares: Phaser.GameObjects.GameObject[] }>();
  private readonly paisagem: Perto<Objeto>;
  private readonly tons: { outono: HTMLCanvasElement; outros: HTMLCanvasElement };
  private readonly mascaras: HTMLCanvasElement[] = [];
  private readonly passaros: Phaser.GameObjects.Image[] = [];
  private revoada = { comecou: -Infinity, proxima: 5000, y: 0, sentido: 1 };
  /** De que lado da tela o bando entrou. */
  private xInicial = 0;
  private readonly acaso = sorteio(404);
  private readonly parado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(
    private readonly cena: Phaser.Scene,
    private readonly mapa: Mapa,
    private readonly chao: Chao,
  ) {
    this.paisagem = new Perto(mapa.objetos, { lados: 40, cima: 40, baixo: 40 });
    this.tons = { outono: this.tomDoChao("rgba(104,56,24,0.26)", "rgba(255,232,130,0.22)"), outros: this.tomDoChao("rgba(24,20,56,0.15)", "rgba(255,250,214,0.13)") };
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
  private tomDoChao(escuro: string, claro: string): HTMLCanvasElement {
    const p = new Pincel(LADO, LADO);
    const manchas = manchasSemEmenda(31, [[1, 2, 0.4], [3, -1, 0.34], [-2, 3, 0.3], [5, 4, 0.2], [-7, 5, 0.14]]);
    for (let y = 0; y < LADO; y++) {
      for (let x = 0; x < LADO; x++) {
        const n = manchas(x, y);
        if ((n - 0.12) * 1.7 > limiar(x, y)) p.ponto(x, y, escuro);
        else if ((-n - 0.3) * 1.5 > limiar(x, y)) p.ponto(x, y, claro);
      }
    }
    return p.canvas;
  }

  /** Por onde o chão do vizinho entra num bloco: pontilhado, cada vez mais ralo. */
  private mascara(lado: number): HTMLCanvasElement {
    let feita = this.mascaras[lado];
    if (feita) return feita;
    const p = new Pincel(BLOCO, BLOCO);
    const [dx, dy] = LADOS[lado] ?? [1, 0];
    for (let y = 0; y < BLOCO; y++) {
      for (let x = 0; x < BLOCO; x++) {
        const longe = dx > 0 ? BLOCO - 1 - x : dx < 0 ? x : dy > 0 ? BLOCO - 1 - y : y;
        // Moitas de dois pixels: ponto a ponto viraria chuvisco.
        if (0.52 * (1 - longe / 26) > limiar(x >> 1, y >> 1)) p.ponto(x, y, "#fff");
      }
    }
    feita = p.canvas;
    this.mascaras[lado] = feita;
    return feita;
  }
  private readonly rascunho = new Pincel(BLOCO, BLOCO).canvas;

  /** O mesmo bloco, com o chão do outro bioma, só onde a máscara deixa. */
  private mistura(bioma: Bioma, lado: number, bx: number, by: number): HTMLCanvasElement {
    const ctx = this.rascunho.getContext("2d");
    if (!ctx) return this.rascunho;
    const folha = this.cena.textures.get(`chao-${bioma}`).getSourceImage() as HTMLImageElement;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, BLOCO, BLOCO);
    for (const camada of [this.chao.base, this.chao.grama]) {
      const numero = camada[by]?.[bx] ?? VAZIO;
      if (numero === VAZIO) continue;
      const { x, y } = naFolha(numero);
      ctx.drawImage(folha, x, y, BLOCO, BLOCO, 0, 0, BLOCO, BLOCO);
    }
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(this.mascara(lado), 0, 0);
    return this.rascunho;
  }

  /**
   * Um pedaço do chão: as sombras compridas, que assim não escurecem em dobro onde se encontram,
   * por baixo delas as manchas do gramado, menos dentro d'água, e a mistura de dois biomas na divisa.
   */
  private pintarPedaco(chave: string): Phaser.GameObjects.Image {
    const { mapa } = this;
    const [cx, cy] = chave.split(",").map(Number) as [number, number];
    const [ox, oy] = [cx * LADO, cy * LADO];
    const textura = this.textura(`chao-pintado:${chave}`, LADO, LADO, (p) => {
      const ctx = p.canvas.getContext("2d");
      const folha = this.cena.textures.get("cenario").getSourceImage() as HTMLImageElement;
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      // A sombra vai para a direita e para cima: vale também a do vizinho.
      for (const dx of [-1, 0]) for (const dy of [0, 1]) for (const objeto of this.paisagem.em(`${cx + dx},${cy + dy}`)) this.sombraDe(ctx, folha, { ...objeto, x: objeto.x - ox, y: objeto.y - oy });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "source-in";
      ctx.fillStyle = SOMBRA.cor;
      ctx.fillRect(0, 0, LADO, LADO);
      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(this.contato(cx, cy, folha), 0, 0);
      ctx.globalCompositeOperation = "destination-over";
      const tons = { outono: ctx.createPattern(this.tons.outono, "repeat") ?? "transparent", outros: ctx.createPattern(this.tons.outros, "repeat") ?? "transparent" };
      const biomaDo = (x: number, y: number) => mapa.bioma[y * mapa.largura + x];
      const blocos = LADO / BLOCO;
      const mistos: (readonly [x: number, y: number, bioma: Bioma, lado: number, bx: number, by: number])[] = [];
      for (let by = cy * blocos; by < Math.min(mapa.altura, (cy + 1) * blocos); by++) {
        for (let bx = cx * blocos; bx < Math.min(mapa.largura, (cx + 1) * blocos); bx++) {
          const [x, y] = [bx * BLOCO - ox, by * BLOCO - oy];
          const cantos = ([[0, 0], [1, 0], [0, 1], [1, 1]] as const).map(([dx, dy]) => ({ dx, dy, t: terrenoEm(mapa, bx + dx, by + dy) }));
          // Na beira, só o lado da grama recebe a mancha: a água tem cor própria.
          const secos = cantos.filter(({ t }) => t !== Terreno.Agua);
          const meu = biomaDo(bx, by);
          ctx.fillStyle = BIOMAS[meu ?? 0] === "outono" ? tons.outono : tons.outros;
          ctx.beginPath();
          if (secos.length === 4) ctx.rect(x, y, BLOCO, BLOCO);
          else for (const { dx, dy } of secos) ctx.rect(x + dx * (BLOCO - BEIRA), y + dy * (BLOCO - BEIRA), BEIRA, BEIRA);
          ctx.fill();
          if (secos.length < 4 || by < (mapa.paredao ?? -9) + 5) continue;
          LADOS.forEach(([dx, dy], lado) => {
            const outro = biomaDo(bx + dx, by + dy);
            const nome = outro === undefined || outro === meu || bx + dx < 0 || bx + dx >= mapa.largura ? undefined : BIOMAS[outro];
            if (nome) mistos.push([x, y, nome, lado, bx, by]);
          });
        }
      }
      for (const [x, y, nome, lado, bx, by] of mistos) ctx.drawImage(this.mistura(nome, lado, bx, by), x, y);
    });
    return this.cena.add.image(ox, oy, textura).setOrigin(0).setDepth(PROFUNDIDADE.chao);
  }

  /** A beirada escura onde cada coisa encosta no chão: é ela que assenta um prédio no terreno. */
  private contato(cx: number, cy: number, folha: HTMLImageElement): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = LADO;
    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas;
    for (const dx of [-1, 0, 1]) for (const dy of [0, 1]) for (const { tipo, x, y } of this.paisagem.em(`${cx + dx},${cy + dy}`)) {
      const ficha = tipoDe(tipo);
      const quadro = quadroDe(tipo) ?? quadroDe(`${tipo}-0`);
      if (!quadro || ficha.semSombra || ficha.rasteiro || tipo.startsWith("plato-")) continue;
      const { l, a } = quadro;
      const pe = Math.min(PE, a);
      const [px, py] = [Math.round(x - l / 2) - cx * LADO, Math.round(y) - pe - cy * LADO];
      for (const [ox, oy] of [[0, 4], [-2, 3], [3, 3], [5, 1], [-3, 1]] as const) ctx.drawImage(folha, quadro.x, quadro.y + a - pe, l, pe, px + ox, py + oy, l, pe);
    }
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = SOMBRA.contato;
    ctx.fillRect(0, 0, LADO, LADO);
    return canvas;
  }

  /** Só o chão perto da câmera fica pintado: o mundo inteiro não caberia na memória. */
  private trazerDePerto() {
    const camera = this.cena.cameras.main;
    let mudou = false;
    this.paisagem.atualizar(
      camera,
      (chave, objetos) => {
        mudou = true;
        const [cx, cy] = chave.split(",").map(Number) as [number, number];
        if (cx < 0 || cy < 0 || cx * LADO >= this.mapa.largura * BLOCO || cy * LADO >= this.mapa.altura * BLOCO) return;
        this.pedacos.set(chave, { chao: this.pintarPedaco(chave), borboletas: [], vagalumes: [], ares: [], ...(this.parado ? {} : this.darVida(objetos)) });
      },
      (chave) => {
        mudou = true;
        const pedaco = this.pedacos.get(chave);
        if (!pedaco) return;
        for (const coisa of [pedaco.chao, ...pedaco.ares, ...[...pedaco.borboletas, ...pedaco.vagalumes].map((b) => b.desenho)]) coisa.destroy();
        this.cena.textures.remove(`chao-pintado:${chave}`);
        this.pedacos.delete(chave);
      },
    );
    if (!mudou) return;
    this.borboletas = [...this.pedacos.values()].flatMap((p) => p.borboletas);
    this.vagalumes = [...this.pedacos.values()].flatMap((p) => p.vagalumes);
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

    const asa = (nome: string, larga: number) =>
      this.textura(nome, 5, 4, (p) => {
        p.ret(2, 0, 1, 4, "#2a1a30");
        p.ret(2 - larga, 0, larga, 2, "#ffffff");
        p.ret(3, 0, larga, 2, "#ffffff");
        if (larga > 1) for (const x of [1, 3]) p.ret(x, 2, 1, 1, "#e0d8f0");
      });
    asa("borboleta-0", 2);
    asa("borboleta-1", 1);
    this.textura("vagalume", 5, 5, (p) => {
      p.ret(1, 1, 3, 3, "rgba(200,255,120,0.4)");
      p.ret(2, 0, 1, 5, "rgba(200,255,120,0.4)");
      p.ret(0, 2, 5, 1, "rgba(200,255,120,0.4)");
      p.ponto(2, 2, "#fbffd8");
    });
    for (const [nome, ponta] of [["passaro-0", 0], ["passaro-1", 3]] as const) {
      this.textura(nome, 9, 4, (p) => {
        p.traco([[0, ponta], [4, 1.5], [8, ponta]], 0.6, 0.6, "#2a1a36");
        p.ret(4, 1, 1, 2, "#2a1a36");
      });
    }
    this.textura("fumaca", 9, 9, (p) => {
      p.disco(4.5, 4.5, 4.5, "#cfc4d8");
      p.disco(3.6, 3.6, 2.6, "#efe6f0");
    });
    this.textura("fagulha", 1, 1, (p) => p.ponto(0, 0, "#ffffff"));
    for (let i = 0; i < 7; i++) this.passaros.push(cena.add.image(0, 0, "passaro-0").setDepth(PROFUNDIDADE.ceu + 1).setVisible(false));
  }

  /** Borboletas nas flores, vaga-lumes no brejo e nas lápides, fumaça das chaminés e fagulhas de tudo que queima. */
  private darVida(objetos: readonly Objeto[]) {
    const { cena } = this;
    const flores = objetos.filter(({ tipo, x, y }) => tipo.startsWith("flor") && !SEM_BORBOLETA.includes(biomaEm(this.mapa, x, y)));
    const borboletas = flores.filter((_, i) => i % 9 === 0).map((casa, i): Bicho => {
      const cor = [0xffd24a, 0xff8a5a, 0xa8d8ff, 0xffffff, 0xf0a0e0][Math.floor(casa.x) % 5] ?? 0xffffff;
      return { desenho: cena.add.image(0, 0, "borboleta-0").setTint(cor).setVisible(false), casa, fase: i * 9 + casa.x };
    });
    const vagalumes = objetos.filter(({ tipo }) => BREJO.test(tipo)).flatMap((casa, i) =>
      [0, 1].map((k): Bicho => ({
        desenho: cena.add.image(0, 0, "vagalume").setDepth(PROFUNDIDADE.brilho).setBlendMode(Phaser.BlendModes.ADD).setVisible(false),
        casa: { x: casa.x + k * 34 - 17, y: casa.y - 14 }, fase: i * 1.7 + k * 3.1 + casa.y,
      })),
    );
    const ares: Phaser.GameObjects.GameObject[] = [];
    for (const { tipo, x, y } of objetos) {
      const boca = CHAMINES[tipo];
      if (boca) {
        const [dx, dy, tamanho] = boca;
        ares.push(
          cena.add
            .particles(x + dx, y + dy, "fumaca", {
              speedX: { min: 4, max: 11 }, speedY: { min: -20, max: -11 }, lifespan: 4200, frequency: 380, advance: 4000,
              scale: { start: 0.5 * tamanho, end: 1.7 * tamanho }, alpha: { values: [0, 0.5, 0.3, 0] }, x: { min: -2, max: 2 },
            })
            .setDepth(y + 260),
        );
      }
      const { luz } = tipoDe(tipo);
      const fogo = BRASAS[tipo] ?? (luz?.cor === "fogo" && !luz.dx ? ([-luz.altura, 5] as const) : undefined);
      if (fogo) {
        ares.push(
          cena.add
            .particles(x, y + fogo[0], "fagulha", {
              x: { min: -fogo[1], max: fogo[1] }, speedX: { min: -8, max: 12 }, speedY: { min: -46, max: -18 }, lifespan: { min: 600, max: 1500 },
              tint: [0xffe45e, 0xff9a3c, 0xff6a2a], alpha: { start: 1, end: 0 }, scale: { min: 1, max: 2 }, frequency: BRASAS[tipo] ? 150 : 320,
            })
            .setDepth(PROFUNDIDADE.brilho),
        );
      }
    }
    return { borboletas, vagalumes, ares };
  }

  atualizar(tempo: number) {
    this.trazerDePerto();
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
