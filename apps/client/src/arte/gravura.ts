import { type Cor, limiar, type Ponto } from "./pincel.ts";

export type { Ponto };

/**
 * Pinta ícones com volume: cada forma ganha relevo nas bordas, luz vinda do alto à esquerda,
 * tons que puxam para o frio na sombra e para o quente no claro, e um contorno próprio.
 * Trabalha só com números, sem canvas, para poder ser testada fora do navegador.
 */
export type Forma = (x: number, y: number) => number;
type Rgb = readonly [number, number, number];

const LUZ = { x: -0.62, y: -0.78 };
const TONS = 7;
const PEDACO = 8;
const LONGE = PEDACO * 1.4 + 2;

const lerCor = (cor: Cor): Rgb => [1, 3, 5].map((i) => Number.parseInt(cor.slice(i, i + 2), 16)) as unknown as Rgb;
const misturar = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => (a[i] ?? 0) + ((b[i] ?? 0) - (a[i] ?? 0)) * t) as unknown as Rgb;
const entre = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

const rampas = new Map<string, readonly Rgb[]>();
/** Do mais escuro ao mais claro, com a cor pedida no meio. */
function rampa(cor: Cor): readonly Rgb[] {
  let pronta = rampas.get(cor);
  if (!pronta) {
    const base = lerCor(cor);
    const [sombra, luz]: Rgb[] = [[24, 12, 52], [255, 250, 222]];
    pronta = Array.from({ length: TONS }, (_, i) => {
      const t = i / (TONS - 1) - 0.5;
      return t < 0 ? misturar(base, sombra ?? base, -t * 1.36) : misturar(base, luz ?? base, t * 1.3);
    });
    rampas.set(cor, pronta);
  }
  return pronta;
}

/** Uma cor qualquer em tantos tons quantos se pedir, da sombra à luz. */
export const tonsDe = (cor: Cor, quantos: number): string[] =>
  Array.from({ length: quantos }, (_, i) => `#${(rampa(cor)[Math.round((i * (TONS - 1)) / Math.max(1, quantos - 1))] ?? [0, 0, 0]).map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`);

// ------------------------------------------------------------------ formas: distância até a borda, positiva por dentro

export const disco = (cx: number, cy: number, rx: number, ry = rx): Forma => (x, y) => (1 - Math.hypot((x - cx) / rx, (y - cy) / ry)) * Math.min(rx, ry);

export function poligono(...pontos: Ponto[]): Forma {
  return (x, y) => {
    let [perto, dentro] = [Infinity, false];
    for (let i = 0, j = pontos.length - 1; i < pontos.length; j = i++) {
      const [ax, ay] = pontos[i] ?? [0, 0];
      const [bx, by] = pontos[j] ?? [0, 0];
      const [dx, dy] = [bx - ax, by - ay];
      const t = entre(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      perto = Math.min(perto, Math.hypot(x - ax - dx * t, y - ay - dy * t));
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) dentro = !dentro;
    }
    return dentro ? perto : -perto;
  };
}

/** Linha que engrossa ou afina de uma ponta à outra. */
export function traco(pontos: readonly Ponto[], raio: number, raioFinal = raio): Forma {
  const trechos = Math.max(1, pontos.length - 1);
  return (x, y) => {
    let melhor = -Infinity;
    for (let i = 0; i + 1 < pontos.length; i++) {
      const [ax, ay] = pontos[i] ?? [0, 0];
      const [bx, by] = pontos[i + 1] ?? [0, 0];
      const [dx, dy] = [bx - ax, by - ay];
      const t = entre(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      melhor = Math.max(melhor, raio + (raioFinal - raio) * ((i + t) / trechos) - Math.hypot(x - ax - dx * t, y - ay - dy * t));
    }
    return melhor;
  };
}

/** Pedaço de anel, em graus; 0 aponta para a direita e o giro segue o relógio. */
export function arco(cx: number, cy: number, raio: number, de: number, ate: number, grosso: number, grossoFinal = grosso): Forma {
  const passos = Math.max(6, Math.ceil(Math.abs(ate - de) / 14));
  return traco(Array.from({ length: passos + 1 }, (_, i) => {
    const a = ((de + ((ate - de) * i) / passos) * Math.PI) / 180;
    return [cx + Math.cos(a) * raio, cy + Math.sin(a) * raio] as const;
  }), grosso, grossoFinal);
}

export const juntas = (...formas: Forma[]): Forma => (x, y) => Math.max(...formas.map((f) => f(x, y)));
export const menos = (a: Forma, b: Forma): Forma => (x, y) => Math.min(a(x, y), -b(x, y));
/** Move, gira (em graus) e aumenta uma forma desenhada em volta de (0, 0). */
export function posta(forma: Forma, x0: number, y0: number, graus = 0, vezes = 1): Forma {
  const a = (graus * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return (x, y) => {
    const [dx, dy] = [(x - x0) / vezes, (y - y0) / vezes];
    return forma(dx * c + dy * s, -dx * s + dy * c) * vezes;
  };
}
export const estrela = (cx: number, cy: number, fora: number, dentro: number, pontas: number, giro = -90): Forma =>
  poligono(...Array.from({ length: pontas * 2 }, (_, i) => {
    const a = ((giro + (i * 180) / pontas) * Math.PI) / 180;
    const r = i % 2 ? dentro : fora;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
  }));

export type Fundo = "liso" | "raios" | "riscos" | "chao" | "espiral" | "ondas" | "estrelas" | "brasas";

export interface Material {
  /** Largura da borda chanfrada. */
  relevo?: number;
  /** Desloca todos os tons: positivo clareia. */
  tom?: number;
  /** Reflexo forte no lado da luz, para metal, vidro e gelo. */
  lustro?: boolean;
  /** Sem sombra nenhuma: luz, fogo e magia. */
  aceso?: boolean;
  contorno?: Cor | null;
}

export class Gravura {
  readonly pixels: Uint8ClampedArray;

  constructor(readonly lado: number) {
    this.pixels = new Uint8ClampedArray(lado * lado * 4);
  }

  private por(x: number, y: number, [r, g, b]: Rgb, alfa = 1) {
    if (x < 0 || y < 0 || x >= this.lado || y >= this.lado) return;
    const i = (y * this.lado + x) * 4;
    const p = this.pixels;
    const antes = (p[i + 3] ?? 0) / 255;
    const total = alfa + antes * (1 - alfa);
    [r, g, b].forEach((v, k) => (p[i + k] = (v * alfa + (p[i + k] ?? 0) * antes * (1 - alfa)) / (total || 1)));
    p[i + 3] = total * 255;
  }

  /** Só se pinta dentro daqui: poupa muito quando o desenho é pequeno numa folha grande. */
  janela: readonly [x0: number, y0: number, x1: number, y1: number] = [0, 0, Infinity, Infinity];

  private cada(fazer: (x: number, y: number, mx: number, my: number) => void) {
    const [x0, y0, x1, y1] = this.janela;
    const [fimX, fimY] = [Math.min(this.lado, x1), Math.min(this.lado, y1)];
    for (let y = Math.max(0, y0); y < fimY; y++) for (let x = Math.max(0, x0); x < fimX; x++) fazer(x, y, x + 0.5, y + 0.5);
  }

  /** O fundo do quadro: claro no meio, escuro nos cantos, com um desenho que diz de que tipo é. */
  fundo(claro: Cor, escuro: Cor, tipo: Fundo = "liso", [cx, cy]: Ponto = [this.lado / 2, this.lado / 2]): this {
    const [a, b] = [lerCor(claro), lerCor(escuro)];
    const L = this.lado;
    this.cada((x, y, mx, my) => {
      const [dx, dy] = [mx - cx, my - cy];
      const [longe, giro] = [Math.hypot(dx, dy) / (L * 0.72), Math.atan2(dy, dx)];
      let luz = 1 - longe;
      if (tipo === "raios") luz += Math.cos(giro * 9) > 0.1 ? 0.2 : -0.12;
      else if (tipo === "riscos") luz += Math.sin((mx + my) * 0.55 + Math.sin((mx - my) * 0.3)) > 0.62 ? 0.28 : 0;
      else if (tipo === "chao") luz = my > L * 0.68 ? 0.62 - (my - L * 0.68) / L + (Math.abs((dx / (my - L * 0.5)) % 1) < 0.12 ? -0.14 : 0) : 1 - longe * 1.2;
      else if (tipo === "espiral") luz += Math.sin(giro * 2 + longe * 13) > 0.3 ? 0.2 : -0.08;
      else if (tipo === "ondas") luz += Math.sin(longe * 24) > 0.45 ? 0.24 : -0.04;
      else if (tipo === "estrelas") luz += (x * 7 + y * 13 + ((x * y) % 11)) % 41 === 0 ? 0.7 : -0.12;
      else if (tipo === "brasas") luz = 0.25 + (my / L) * 0.75 + Math.sin(mx * 0.7 + Math.sin(my * 0.5) * 2) * 0.16 - Math.abs(dx) / L * 0.5;
      const degraus = 6;
      const t = Math.floor(entre(luz, 0, 1) * degraus + limiar(x, y)) / degraus;
      this.por(x, y, misturar(b, a, entre(t, 0, 1)));
    });
    return this;
  }

  /** Clarão que se soma ao que está embaixo. */
  brilho(cx: number, cy: number, raio: number, cor: Cor, forca = 0.8): this {
    const c = lerCor(cor);
    this.cada((x, y, mx, my) => {
      const t = 1 - Math.hypot(mx - cx, my - cy) / raio;
      if (t <= 0) return;
      const a = Math.floor(t * t * forca * 5 + limiar(x, y)) / 5;
      if (a > 0) this.por(x, y, c, Math.min(0.92, a));
    });
    return this;
  }

  /**
   * Como toda forma diz a distância até a borda, um olhar no meio de cada quadradinho basta para pular
   * os que estão longe dela. A folga cobre as formas esticadas, em que a distância não é exata.
   */
  private perto(forma: Forma, fazer: (x: number, y: number, mx: number, my: number) => void) {
    const [x0, y0, x1, y1] = this.janela;
    const [fimX, fimY] = [Math.min(this.lado, x1), Math.min(this.lado, y1)];
    for (let by = Math.max(0, y0); by < fimY; by += PEDACO) {
      for (let bx = Math.max(0, x0); bx < fimX; bx += PEDACO) {
        if (forma(bx + PEDACO / 2, by + PEDACO / 2) < -LONGE) continue;
        const [ateX, ateY] = [Math.min(fimX, bx + PEDACO), Math.min(fimY, by + PEDACO)];
        for (let y = by; y < ateY; y++) for (let x = bx; x < ateX; x++) fazer(x, y, x + 0.5, y + 0.5);
      }
    }
  }

  forma(forma: Forma, cor: Cor, { relevo = 2.4, tom = 0, lustro = false, aceso = false, contorno = "#150d24" }: Material = {}): this {
    const tons = rampa(cor);
    if (contorno) {
      const borda = lerCor(contorno);
      this.perto(forma, (x, y, mx, my) => {
        const d = forma(mx, my);
        if (d <= 0 && d > -1.15) this.por(x, y, borda, aceso ? 0.55 : 1);
      });
    }
    this.perto(forma, (x, y, mx, my) => {
      const d = forma(mx, my);
      if (d <= 0) return;
      let nivel = (TONS - 1) / 2 + tom;
      if (aceso) nivel += entre(d / relevo, 0, 1) * 2.4 - 0.6;
      else {
        // O lado da borda mais perto diz para onde a superfície está virada.
        const [gx, gy] = [forma(mx + 0.6, my) - forma(mx - 0.6, my), forma(mx, my + 0.6) - forma(mx, my - 0.6)];
        const tamanho = Math.hypot(gx, gy) || 1;
        const inclina = 1 - entre(d / relevo, 0, 1);
        const batida = (-(gx * LUZ.x + gy * LUZ.y) / tamanho) * inclina;
        nivel += batida * 2.6;
        // Corpo levemente mais escuro para baixo, como tudo que é iluminado do alto.
        nivel += (0.5 - my / this.lado) * 0.9;
        if (lustro && batida > 0.42) nivel += 1.6;
      }
      const i = Math.floor(nivel + limiar(x, y) * 0.9);
      this.por(x, y, tons[entre(i, 0, TONS - 1)] ?? [0, 0, 0]);
    });
    return this;
  }

  /** Faísca em cruz. */
  faisca(x: number, y: number, tamanho: number, cor: Cor = "#fffbe0"): this {
    const c = lerCor(cor);
    for (let d = -tamanho; d <= tamanho; d++) {
      const alfa = 1 - Math.abs(d) / (tamanho + 1);
      this.por(Math.round(x) + d, Math.round(y), c, alfa);
      this.por(Math.round(x), Math.round(y) + d, c, alfa);
    }
    return this;
  }

  /** Moldura fina: clara em cima, escura embaixo. */
  moldura(): this {
    const L = this.lado - 1;
    for (let i = 0; i <= L; i++) {
      this.por(i, 0, [255, 244, 220], 0.3);
      this.por(0, i, [255, 244, 220], 0.2);
      this.por(i, L, [10, 4, 24], 0.5);
      this.por(L, i, [10, 4, 24], 0.4);
    }
    return this;
  }
}
