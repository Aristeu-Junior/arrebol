import * as Phaser from "phaser";
import type { Elemento, Ponto } from "@arrebol/shared";
import { FIGURAS_DE_CARIMBO, type NomeDeCarimbo } from "../arte/carimbos.ts";
import { ajustes } from "../jogo/ajustes.ts";

/** Do nascer ao apagar: a partícula anda por estas cores. */
export type Rampa = readonly number[];
export const RAMPA: Readonly<Record<Elemento, Rampa>> = {
  fisico: [0xffffff, 0xfff0d0, 0xd9b98a, 0x8a6a50],
  fogo: [0xffffff, 0xfff3a8, 0xffb13c, 0xff6a2a, 0xb0281e, 0x4a1a24],
  gelo: [0xffffff, 0xdff6ff, 0x8fdcff, 0x4fa0e8, 0x2f5fb0],
  raio: [0xffffff, 0xfff8c0, 0xffe45e, 0xc79aff, 0x6a4ad0],
  natureza: [0xffffff, 0xe6ffb8, 0x9be86a, 0x4c9a3a, 0x1f5a2a],
  sombra: [0xffffff, 0xe6d0ff, 0xb98aff, 0x6a3ab0, 0x2a1448],
  luz: [0xffffff, 0xfffbe0, 0xffe88a, 0xffc23c, 0xc77a1e],
};
export const SANGUE: Rampa = [0xffffff, 0xffc0c8, 0xff3b52, 0xb01030, 0x4a0a1c];
export const MUSICA: Rampa = [0xffffff, 0xffd8f6, 0xf59ae0, 0xb45ad0, 0x4a2a7a];
export const POEIRA: Rampa = [0xf0dcb8, 0xd9b98a, 0xa88460, 0x6a5040];
export const FUMO: Rampa = [0x8a7a94, 0x5a4a68, 0x3a2e4a, 0x241c34];

export type Figura = "ponto" | "risco" | "brilho" | "luz" | NomeDeCarimbo;

/** Um punhado de partículas saindo juntas. Tempos em milissegundos, velocidades em pixels por segundo. */
export interface Jorro extends Ponto {
  quantas: number;
  cores: Rampa;
  figura?: Figura | undefined;
  vida?: readonly [number, number] | undefined;
  vel?: readonly [number, number] | undefined;
  /** Para onde vão, em radianos, e quanto abrem. Sem rumo, para todo lado. */
  rumo?: number | undefined;
  abre?: number | undefined;
  gravidade?: number | undefined;
  /** Quanto da velocidade se perde por segundo, de 0 em diante. */
  freio?: number | undefined;
  /** Nascem espalhadas até esta distância; com `borda`, só na beira. */
  raio?: number | undefined;
  borda?: boolean | undefined;
  /** O chão visto de cima e de lado: a altura do espalhado. */
  achata?: number | undefined;
  /** Giram em volta do ponto, em radianos por segundo. */
  giro?: number | undefined;
  /** Vão para lá; quem chega, some. */
  para?: (() => Ponto) | undefined;
  /** Tamanho ao nascer e ao morrer. */
  tamanho?: readonly [number, number] | undefined;
  /** Soma luz em vez de cobrir. */
  luz?: boolean | undefined;
  /** Fica embaixo dos corpos. */
  chao?: boolean | undefined;
  /** Demora para nascer, até tanto. */
  espera?: number | undefined;
  alfa?: number | undefined;
}

interface Particula {
  x: number; y: number; vx: number; vy: number;
  cx: number; cy: number; giro: number;
  idade: number; vida: number;
  gravidade: number; freio: number;
  cores: Rampa; figura: Figura; t0: number; t1: number; alfa: number;
  para: (() => Ponto) | null;
}

/** Só a conta, sem tela: assim dá para testar. */
export class Enxame {
  readonly vivas: Particula[] = [];
  private readonly livres: Particula[] = [];
  constructor(readonly maximo: number, private readonly acaso: () => number = Math.random) {}

  soltar(j: Jorro) {
    const { quantas, cores, figura = "ponto", vida = [260, 620], vel = [20, 120], rumo = 0, abre = Math.PI * 2, gravidade = 0, freio = 2.2, raio = 0, borda = false, achata = 0.7, giro = 0, para = null, tamanho = [3, 1], espera = 0, alfa = 1 } = j;
    const { acaso } = this;
    const entre = ([a, b]: readonly [number, number]) => a + (b - a) * acaso();
    for (let i = 0; i < quantas && this.vivas.length < this.maximo; i++) {
      const a = rumo + (acaso() - 0.5) * abre;
      const onde = acaso() * Math.PI * 2;
      const longe = borda ? raio : Math.sqrt(acaso()) * raio;
      const v = entre(vel);
      const p = this.livres.pop() ?? ({} as Particula);
      p.x = j.x + Math.cos(onde) * longe;
      p.y = j.y + Math.sin(onde) * longe * achata;
      p.vx = Math.cos(a) * v;
      p.vy = Math.sin(a) * v;
      p.cx = j.x;
      p.cy = j.y;
      p.giro = giro;
      p.idade = -acaso() * espera;
      p.vida = entre(vida);
      p.gravidade = gravidade;
      p.freio = freio;
      p.cores = cores;
      p.figura = figura;
      [p.t0, p.t1] = tamanho;
      p.alfa = alfa;
      p.para = para;
      this.vivas.push(p);
    }
  }

  avancar(ms: number) {
    const s = ms / 1000;
    const { vivas } = this;
    for (let i = vivas.length - 1; i >= 0; i--) {
      const p = vivas[i];
      if (!p) continue;
      p.idade += ms;
      if (p.idade < 0) continue;
      if (p.idade >= p.vida) {
        this.apagar(i);
        continue;
      }
      if (p.para) {
        const { x, y } = p.para();
        // Quanto mais velha, mais depressa vai: todas chegam no fim da vida.
        const parte = Math.min(1, ms / Math.max(ms, p.vida - p.idade)) ** 0.8;
        p.x += (x - p.x) * parte * 1.4 + p.vx * s;
        p.y += (y - p.y) * parte * 1.4 + p.vy * s;
      } else if (p.giro) {
        const [dx, dy] = [p.x - p.cx, (p.y - p.cy) / 0.6];
        const a = Math.atan2(dy, dx) + p.giro * s;
        const longe = Math.max(0, Math.hypot(dx, dy) + p.vx * s);
        p.cy += p.vy * s;
        p.x = p.cx + Math.cos(a) * longe;
        p.y = p.cy + Math.sin(a) * longe * 0.6;
      } else {
        p.x += p.vx * s;
        p.y += p.vy * s;
        p.vy += p.gravidade * s;
      }
      const f = Math.max(0, 1 - p.freio * s);
      p.vx *= f;
      p.vy = p.giro ? p.vy : p.vy * (p.gravidade ? 1 : f);
    }
  }

  private apagar(i: number) {
    const [p] = this.vivas.splice(i, 1, ...this.vivas.splice(-1, i === this.vivas.length - 1 ? 0 : 1));
    if (p) this.livres.push(p);
  }
}

const CHAVE = "particulas";
const TAMANHOS = [1, 2, 3, 4, 5, 6, 7, 8] as const;
const LUZES = [8, 12, 18, 26, 38, 54, 76, 108] as const;

/** Uma folha só, em branco: a cor vem depois, por tinta. */
function criarFolha(cena: Phaser.Scene) {
  if (cena.textures.exists(CHAVE)) return;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const c = canvas.getContext("2d");
  if (!c) return;
  const textura = cena.textures.addCanvas(CHAVE, canvas);
  if (!textura) return;
  let [x, y, linha] = [0, 0, 0];
  const lugar = (nome: string, l: number, a: number, desenhar: (x: number, y: number) => void) => {
    if (x + l + 1 > canvas.width) [x, y, linha] = [0, y + linha + 1, 0];
    desenhar(x, y);
    textura.add(nome, 0, x, y, l, a);
    x += l + 1;
    linha = Math.max(linha, a);
  };
  c.fillStyle = "#fff";
  for (const t of TAMANHOS) {
    lugar(`ponto${t}`, t, t, (px, py) => (t < 4 ? c.fillRect(px, py, t, t) : (c.fillRect(px + 1, py, t - 2, t), c.fillRect(px, py + 1, t, t - 2))));
    // Estrela de quatro pontas: o miolo cheio e braços finos.
    const l = t * 2 + 1;
    lugar(`brilho${t}`, l, l, (px, py) => {
      c.globalAlpha = 0.75;
      c.fillRect(px + t, py, 1, l);
      c.fillRect(px, py + t, l, 1);
      c.globalAlpha = 1;
      const m = Math.max(1, Math.floor(t / 2));
      c.fillRect(px + t - m + 1, py + t - m + 1, m * 2 - 1, m * 2 - 1);
    });
    lugar(`risco${t}`, 2, t * 3, (px, py) => c.fillRect(px, py, t > 4 ? 2 : 1, t * 3));
  }
  for (const [nome, { tiras, largura, altura }] of Object.entries(FIGURAS_DE_CARIMBO)) {
    for (const escala of [1, 2, 3]) {
      lugar(`${nome}${escala}`, largura * escala, altura * escala, (px, py) => {
        for (const t of tiras) {
          c.globalAlpha = t.claro ? 1 : 0.86;
          c.fillRect(px + t.x * escala, py + t.y * escala, t.l * escala, escala);
        }
        c.globalAlpha = 1;
      });
    }
  }
  // Luz em degraus, para continuar sendo pixel art.
  LUZES.forEach((d, i) =>
    lugar(`luz${i + 1}`, d, d, (px, py) => {
      for (const [parte, alfa] of [[1, 0.1], [0.78, 0.14], [0.56, 0.2], [0.34, 0.3]] as const) {
        c.globalAlpha = alfa;
        const r = (d / 2) * parte;
        for (let k = 0; k < d; k++) {
          const dy = k + 0.5 - d / 2;
          if (Math.abs(dy) >= r) continue;
          const meia = Math.round(Math.sqrt(r * r - dy * dy));
          c.fillRect(px + d / 2 - meia, py + k, meia * 2, 1);
        }
      }
      c.globalAlpha = 1;
    }),
  );
  textura.refresh();
}

const PROFUNDIDADE = { chao: -13, ar: 1_050_010, luz: 1_050_020 } as const;

/** Partículas na tela. Tudo sai da mesma imagem, em três lotes: chão, ar e luz. */
export class Particulas {
  private readonly lotes;
  private readonly calmo: boolean;

  constructor(cena: Phaser.Scene, calmo: boolean) {
    this.calmo = calmo;
    criarFolha(cena);
    const lote = (profundidade: number, maximo: number, luz: boolean) => {
      const blitter = cena.add.blitter(0, 0, CHAVE).setDepth(profundidade);
      if (luz) blitter.setBlendMode(Phaser.BlendModes.ADD);
      return { blitter, enxame: new Enxame(maximo), bobs: [] as Phaser.GameObjects.Bob[], quadros: [] as string[] };
    };
    this.lotes = { chao: lote(PROFUNDIDADE.chao, 260, false), ar: lote(PROFUNDIDADE.ar, 620, false), luz: lote(PROFUNDIDADE.luz, 620, true) };
  }

  soltar(j: Jorro) {
    const quanto = ajustes.ler().particulas;
    if (quanto === 0) return;
    const { chao, ar, luz } = this.lotes;
    const parte = (this.calmo ? 0.3 : 1) * (quanto === 1 ? 0.45 : 1);
    (j.chao ? chao : j.luz ? luz : ar).enxame.soltar(parte === 1 ? j : { ...j, quantas: Math.ceil(j.quantas * parte) });
  }

  /** Um clarão que cresce e some. `raio` em pixels. */
  clarao(onde: Ponto, raio: number, cor: number, vida = 240) {
    const t = Math.max(1, LUZES.findIndex((d) => d >= raio * 2) + 1 || LUZES.length);
    this.soltar({ ...onde, quantas: 1, figura: "luz", cores: [0xffffff, cor], vida: [vida, vida], vel: [0, 0], tamanho: [t, Math.max(1, t - 2)], luz: true });
  }

  atualizar(ms: number) {
    for (const lote of Object.values(this.lotes)) {
      const { enxame, blitter, bobs, quadros } = lote;
      enxame.avancar(Math.min(ms, 50));
      const { vivas } = enxame;
      for (let i = 0; i < vivas.length; i++) {
        const p = vivas[i];
        if (!p) continue;
        const u = Math.max(0, p.idade / p.vida);
        const t = Math.round(p.t0 + (p.t1 - p.t0) * u);
        const maximo = p.figura in FIGURAS_DE_CARIMBO ? 3 : 8;
        const quadro = `${p.figura}${Math.max(1, Math.min(maximo, t))}`;
        const bob = bobs[i] ?? (bobs[i] = blitter.create(0, 0, quadro));
        if (quadros[i] !== quadro) {
          bob.setFrame(quadro);
          quadros[i] = quadro;
        }
        const { width, height } = bob.frame;
        bob.setPosition(Math.round(p.x - width / 2), Math.round(p.y - height / 2));
        const n = p.cores.length;
        bob.setTint(p.cores[Math.min(n - 1, Math.floor(u * n))] ?? 0xffffff);
        bob.setAlpha(p.idade < 0 ? 0 : p.alfa * (u > 0.7 ? (1 - u) / 0.3 : 1));
        bob.setVisible(p.idade >= 0);
      }
      for (let i = vivas.length; i < bobs.length; i++) bobs[i]?.setVisible(false);
    }
  }
}
