import { type Bioma, BIOMAS } from "./biomas.ts";
import { type NomeDeObjeto, type Objeto, tipoDe } from "./objetos.ts";

/** Lado de um bloco do chão, em pixels de arte. */
export const BLOCO = 32;
/** Lado de uma célula de colisão. Metade do bloco: fino o bastante para contornar uma árvore. */
export const CELULA = 16;

export const Terreno = { Grama: 0, Terra: 1, Agua: 2 } as const;
export type Terreno = (typeof Terreno)[keyof typeof Terreno];

export interface Zona {
  nome: string;
  x: number;
  y: number;
  largura: number;
  altura: number;
  /** Faixa de níveis de quem vive ali. */
  niveis?: readonly [number, number];
  /** O que se diz de quem chega. */
  chegada?: string;
}

export interface Mapa {
  nome: string;
  /** Tamanho em blocos. */
  largura: number;
  altura: number;
  /**
   * O terreno mora nos cantos dos blocos, não no meio: são (largura + 1) x (altura + 1) pontos.
   * Cada bloco olha seus quatro cantos para escolher o desenho da borda.
   */
  terreno: Uint8Array;
  /** Bioma de cada bloco: posição em `BIOMAS`. */
  bioma: Uint8Array;
  /** Linha de blocos em que começa o paredão do norte, ou null. */
  paredao: number | null;
  objetos: Objeto[];
  /** 1 onde não se passa, por célula de colisão. */
  bloqueio: Uint8Array;
  nascer: { x: number; y: number };
  zonas: Zona[];
}

export const ALTURA_DO_PAREDAO = 4;

export class Construtor {
  readonly terreno: Uint8Array;
  readonly bioma: Uint8Array;
  readonly objetos: Objeto[] = [];
  readonly zonas: Zona[] = [];
  private readonly livres: { x: number; y: number; largura: number; altura: number }[] = [];
  paredao: number | null = null;

  constructor(
    readonly largura: number,
    readonly altura: number,
  ) {
    this.terreno = new Uint8Array((largura + 1) * (altura + 1));
    this.bioma = new Uint8Array(largura * altura);
  }

  em(vx: number, vy: number): Terreno {
    const x = Math.min(this.largura, Math.max(0, vx));
    const y = Math.min(this.altura, Math.max(0, vy));
    return this.terreno[y * (this.largura + 1) + x] as Terreno;
  }

  pintar(vx: number, vy: number, tipo: Terreno) {
    if (vx < 0 || vy < 0 || vx > this.largura || vy > this.altura) return;
    this.terreno[vy * (this.largura + 1) + vx] = tipo;
  }

  area(x: number, y: number, largura: number, altura: number, tipo: Terreno) {
    for (let vy = y; vy < y + altura; vy++) for (let vx = x; vx < x + largura; vx++) this.pintar(vx, vy, tipo);
  }

  mancha(cx: number, cy: number, raioX: number, raioY: number, tipo: Terreno) {
    for (let vy = Math.floor(cy - raioY); vy <= cy + raioY; vy++) {
      for (let vx = Math.floor(cx - raioX); vx <= cx + raioX; vx++) {
        if (((vx - cx) / raioX) ** 2 + ((vy - cy) / raioY) ** 2 <= 1) this.pintar(vx, vy, tipo);
      }
    }
  }

  /** Trilha de dois pontos de largura, em trechos retos na horizontal ou na vertical. */
  trilha(pontos: readonly (readonly [number, number])[], tipo: Terreno = Terreno.Terra) {
    pontos.slice(1).forEach(([x2, y2], i) => {
      const [x1, y1] = pontos[i] ?? [x2, y2];
      this.area(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1) + 2, Math.abs(y2 - y1) + 2, tipo);
    });
  }

  por(tipo: NomeDeObjeto, x: number, y: number) {
    this.objetos.push({ tipo, x: Math.round(x), y: Math.round(y) });
  }

  /** Abre passagem por cima de qualquer bloqueio, em pixels. Usado nas pontes. */
  liberar(x: number, y: number, largura: number, altura: number) {
    this.livres.push({ x, y, largura, altura });
  }

  /**
   * O jogo de blocos não tem desenho para dois cantos opostos iguais, nem para terra
   * encostada em água. Aqui o terreno é ajustado até não sobrar nenhum desses casos.
   */
  acertarBordas() {
    for (let volta = 0; volta < 8; volta++) {
      let mudou = false;
      for (let vy = 0; vy <= this.altura; vy++) {
        for (let vx = 0; vx <= this.largura; vx++) {
          if (this.em(vx, vy) !== Terreno.Terra) continue;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (this.em(vx + dx, vy + dy) === Terreno.Agua) {
                this.pintar(vx, vy, Terreno.Grama);
                mudou = true;
              }
            }
          }
        }
      }
      for (let y = 0; y < this.altura; y++) {
        for (let x = 0; x < this.largura; x++) {
          const [a, b, c, d] = [this.em(x, y), this.em(x + 1, y), this.em(x, y + 1), this.em(x + 1, y + 1)];
          if (a === d && b === c && a !== b) {
            const forte = a === Terreno.Grama ? b : a;
            this.pintar(x, y, forte);
            this.pintar(x + 1, y, forte);
            mudou = true;
          }
        }
      }
      if (!mudou) return;
    }
    throw new Error("O terreno do mapa não se acertou: há bordas impossíveis de desenhar.");
  }

  terminar(nome: string, nascer: { x: number; y: number }): Mapa {
    this.acertarBordas();
    const colunas = this.largura * 2;
    const linhas = this.altura * 2;
    const bloqueio = new Uint8Array(colunas * linhas);
    const marcar = (x: number, y: number, largura: number, altura: number, valor: number) => {
      // Uma célula conta quando o retângulo cobre o meio dela.
      const de = (inicio: number) => Math.max(0, Math.ceil((inicio - CELULA / 2) / CELULA));
      for (let cy = de(y); cy < linhas && cy * CELULA + CELULA / 2 < y + altura; cy++) {
        for (let cx = de(x); cx < colunas && cx * CELULA + CELULA / 2 < x + largura; cx++) {
          bloqueio[cy * colunas + cx] = valor;
        }
      }
    };

    for (let cy = 0; cy < linhas; cy++) {
      for (let cx = 0; cx < colunas; cx++) {
        // Cada ponto do terreno responde pelas quatro células em volta dele.
        if (this.em((cx + 1) >> 1, (cy + 1) >> 1) === Terreno.Agua) bloqueio[cy * colunas + cx] = 1;
      }
    }
    if (this.paredao !== null) {
      marcar(0, 0, this.largura * BLOCO, (this.paredao + ALTURA_DO_PAREDAO) * BLOCO, 1);
    }
    for (const { tipo, x, y } of this.objetos) {
      const ficha = tipoDe(tipo);
      for (const base of [ficha.base, ficha.outraBase]) {
        if (!base) continue;
        const largura = Math.max(CELULA, base.largura);
        const altura = Math.max(CELULA, base.altura);
        marcar(x + (base.dx ?? 0) - largura / 2, y + (base.dy ?? 0) - altura, largura, altura, 1);
      }
    }
    for (const l of this.livres) marcar(l.x, l.y, l.largura, l.altura, 0);

    return {
      nome,
      largura: this.largura,
      altura: this.altura,
      terreno: this.terreno,
      bioma: this.bioma,
      paredao: this.paredao,
      objetos: this.objetos,
      bloqueio,
      nascer,
      zonas: this.zonas,
    };
  }
}

export function terrenoEm(mapa: Mapa, vx: number, vy: number): Terreno {
  const x = Math.min(mapa.largura, Math.max(0, vx));
  const y = Math.min(mapa.altura, Math.max(0, vy));
  return mapa.terreno[y * (mapa.largura + 1) + x] as Terreno;
}

/** Fora do mapa também conta como bloqueado. */
export function celulaBloqueada(mapa: Mapa, cx: number, cy: number): boolean {
  if (cx < 0 || cy < 0 || cx >= mapa.largura * 2 || cy >= mapa.altura * 2) return true;
  return mapa.bloqueio[cy * mapa.largura * 2 + cx] === 1;
}

export function zonaEm(mapa: Mapa, x: number, y: number): Zona | null {
  return mapa.zonas.find((z) => x >= z.x && y >= z.y && x < z.x + z.largura && y < z.y + z.altura) ?? null;
}

/** O bioma do bloco em que cai um ponto do mundo, em pixels. */
export function biomaEm(mapa: Mapa, x: number, y: number): Bioma {
  const bx = Math.min(mapa.largura - 1, Math.max(0, Math.floor(x / BLOCO)));
  const by = Math.min(mapa.altura - 1, Math.max(0, Math.floor(y / BLOCO)));
  return BIOMAS[mapa.bioma[by * mapa.largura + bx] ?? 0] ?? "outono";
}
