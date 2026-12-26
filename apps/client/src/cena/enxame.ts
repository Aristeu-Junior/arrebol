import type { Elemento, Ponto } from "@arrebol/shared";
import type { NomeDeCarimbo } from "../arte/carimbos.ts";

/** Do nascer ao apagar: a partícula anda por estas cores. */
export type Rampa = readonly number[];
export const RAMPA: Readonly<Record<Elemento, Rampa>> = {
  fisico: [0xffffff, 0xfff0d0, 0xd9b98a, 0x8a6a50],
  fogo: [0xfff8d0, 0xffe07a, 0xffa030, 0xff6a2a, 0xd23a1e, 0x7a1e24],
  gelo: [0xffffff, 0xdff6ff, 0x8fdcff, 0x4fa0e8, 0x2f5fb0],
  raio: [0xffffff, 0xfff08a, 0xffe45e, 0xb98aff, 0x6a4ad0],
  natureza: [0xffffff, 0xe6ffb8, 0x9be86a, 0x4c9a3a, 0x1f5a2a],
  sombra: [0xffffff, 0xe6d0ff, 0xb98aff, 0x6a3ab0, 0x2a1448],
  luz: [0xffffff, 0xfff3a8, 0xffd84a, 0xffb02c, 0xc7641e],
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
