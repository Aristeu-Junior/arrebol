import type { Golpe, Movimento } from "./boneco.ts";
import { CORES } from "./forja.ts";
import cabecas from "./gerado/cabecas.json" with { type: "json" };
import { disco, estrela, type Forma, Gravura, juntas, type Material, menos, poligono, type Ponto, posta, traco } from "./gravura.ts";

/**
 * O que faz uma armadura ter forma própria: chifres, peles, cristais, golas, saiotes e asas presos ao
 * corpo, quadro a quadro. O acervo tem poucas formas de roupa; estes são desenhados para o Arrebol, com o
 * mesmo pincel das armas. Só números, sem canvas, para poder ser testado fora do navegador.
 *
 * Tudo é medido a partir da base do pescoço: ombros em (±9, 2), peito em (0, 6), cintura em 13, pés em 29.
 */
type Direcao = 0 | 1 | 2;
interface Cena {
  /** Na frente do corpo. */
  p: (forma: Forma, cor: string, material?: Material) => void;
  /** Atrás do corpo. */
  t: (forma: Forma, cor: string, material?: Material) => void;
  /** 0 de costas, 1 para a esquerda, 2 de frente. A direita é o espelho da esquerda. */
  dir: Direcao;
  /** O passo, de 0 a 1, para o que balança. */
  passo: number;
  cor: string;
  metal: string;
  pano: string;
}
type Onde = "cabeca" | "ombros" | "corpo" | "cintura" | "pes";
/** Altura em que cada lugar é desenhado, na mesma régua das camadas do acervo. */
const ALTURA: Readonly<Record<Onde, number>> = { cabeca: 137, ombros: 88, corpo: 73, cintura: 74, pes: 27 };
const ATRAS = 7;

const SEM: Material = { contorno: null };
const FINO: Material = { relevo: 1.4 };
const METAL: Material = { relevo: 1.8, lustro: true };
const ACESO: Material = { aceso: true, contorno: null, relevo: 2 };
const BREU = "#1a1228";
const onda = (passo: number, de = 0) => Math.sin((passo + de) * Math.PI * 2);

/** Os ombros que se veem: os dois de frente e de costas; de lado, só o de cá. `s` diz para que lado é fora. */
const ombros = (dir: Direcao): readonly (readonly [s: number, x: number, y: number])[] => (dir === 1 ? [[1, 1, 3]] : [[-1, -9, 3], [1, 9, 3]]);
const faixaDe = (x0: number, x1: number, y0: number, y1: number, abre = 0) => poligono([x0, y0], [x1, y0], [x1 + abre, y1], [x0 - abre, y1]);
/** A largura do tronco em cada direção. */
const meia = (dir: Direcao) => (dir === 1 ? 4.6 : 7);

const DESENHOS = {
  // ---------------------------------------------------------------- ombros
  espinhos: ["ombros", ({ p, dir, cor }) => {
    for (const [s, x, y] of ombros(dir)) for (const [dx, alto, giro] of [[-2.6, 6, -8], [0.6, 9, 16], [3.2, 6, 44]] as const) p(posta(poligono([-1.9, 1.6], [0, -alto], [1.9, 1.6]), x + dx * s, y - 1, giro * s), cor, METAL);
  }],
  chifres: ["ombros", ({ p, dir, cor }) => {
    for (const [s, x, y] of ombros(dir)) p(traco([[x + s, y], [x + 6 * s, y - 2], [x + 7 * s, y - 9]], 2.4, 0.6), cor, FINO);
  }],
  pele: ["ombros", ({ p, dir, cor }) => {
    const xs = dir === 1 ? [-5, -2, 1, 4, 6] : [-11, -8, -5, -2, 1, 4, 7, 10];
    for (const [i, x] of xs.entries()) p(poligono([x - 2.6, 0], [x + 2.6, 0], [x + 1.4, 5 + (i % 2) * 2], [x, 7 + (i % 3)], [x - 1.8, 4.6]), cor, { relevo: 1.6 });
    p(traco(dir === 1 ? [[-5, -0.6], [6, 0.4]] : [[-10, 1], [-4, -1], [4, -1], [10, 1]], 2.4), cor, { relevo: 2, tom: 0.8 });
  }],
  juba: ["ombros", ({ p, dir, cor }) => {
    const n = dir === 1 ? 9 : 13;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (i / (n - 1));
      const [rx, ry] = dir === 1 ? [7, 8] : [13, 9];
      p(poligono([Math.cos(a) * rx * 0.5 - 2.6, 0], [Math.cos(a) * rx * 0.5 + 2.6, 0], [Math.cos(a) * rx, 1 + Math.sin(a) * ry + (i % 2) * 2]), i % 2 ? "#a8682a" : cor, { relevo: 1.6 });
    }
    // A cabeça do leão descansa num ombro.
    const [x, y] = dir === 1 ? [1, 4] : [9, 2];
    if (dir) {
      p(disco(x, y, 4.4, 4), cor, { relevo: 2.2 });
      p(disco(x + (dir === 1 ? -2 : 1), y + 1.6, 2, 1.6), "#f4dca0", SEM);
      for (const d of [-1.6, 1.4]) p(disco(x + d, y - 0.8, 0.7), BREU, SEM);
      for (const d of [-3, 3]) p(disco(x + d, y - 3.4, 1.4), cor, FINO);
    }
  }],
  cristais: ["ombros", ({ p, dir, cor }) => {
    for (const [s, x, y] of ombros(dir)) for (const [dx, alto, giro] of [[-3, 7, -14], [0, 11, 6], [3, 8, 34], [4.6, 5, 64]] as const) p(posta(poligono([-1.7, 2], [-1.5, -alto * 0.6], [0, -alto], [1.7, -alto * 0.5], [1.7, 2]), x + dx * s, y, giro * s), cor, { relevo: 1.4, lustro: true, tom: 0.6 });
  }],
  folhas: ["ombros", ({ p, dir, cor }) => {
    for (const [s, x, y] of ombros(dir)) for (const [dx, dy, giro, tom] of [[-4, 1, -60, -0.8], [0, -1, -20, 0.4], [3, 0, 40, 0], [5, 3, 100, -0.6], [1, 3, 150, 0.8]] as const) p(posta(poligono([0, 1], [-2.4, -2.4], [0, -7.4], [2.4, -2.4]), x + dx * s, y + dy, giro * s), cor, { relevo: 1.4, tom });
  }],
  penas: ["ombros", ({ p, dir, cor, pano }) => {
    for (const [s, x, y] of ombros(dir)) for (const [i, giro] of [120, 96, 72, 48, 24].entries()) p(posta(juntas(disco(0, -5, 1.9, 5.4), poligono([-1, 0], [1, 0], [0.6, -4], [-0.6, -4])), x - 2 * s, y, giro * s), i % 2 ? pano : cor, { relevo: 1.4 });
  }],
  asinhas: ["ombros", ({ p, t, dir, cor }) => {
    const asa = (s: number, x: number, y: number) => juntas(...[[0, 12, -34], [1.6, 11, -8], [3.2, 9, 18], [4.6, 7, 42]].map(([dy = 0, alto = 9, giro = 0]) => posta(poligono([-1.8, 0], [-1.6, -alto * 0.7], [0.4, -alto], [1.9, -alto * 0.5], [1.6, 0.6]), x, y + dy, (giro + 34) * s)));
    for (const [s, x, y] of ombros(dir)) (dir === 1 ? p : t)(asa(s, x + 2 * s, y), cor, { relevo: 1.6 });
  }],
  chamas: ["ombros", ({ p, dir, cor, passo }) => {
    for (const [s, x, y] of ombros(dir)) for (const [i, dx] of [-3, 0.4, 3.4].entries()) {
      const alto = 7 + onda(passo * 2, i / 3) * 2 + (i === 1 ? 3 : 0);
      p(poligono([x + (dx - 2) * s, y + 1], [x + (dx - 1.4) * s, y - alto * 0.5], [x + (dx + 0.6 + onda(passo * 2, i * 0.4)) * s, y - alto], [x + (dx + 1.8) * s, y - alto * 0.4], [x + (dx + 2) * s, y + 1]), cor, ACESO);
      p(poligono([x + (dx - 1) * s, y + 1], [x + dx * s, y - alto * 0.5], [x + (dx + 1) * s, y + 1]), "#ffe58a", ACESO);
    }
  }],
  escamas: ["ombros", ({ p, dir, cor }) => {
    for (const [s, x, y] of ombros(dir)) for (const [dx, dy, r] of [[2.4, 5, 3], [1.2, 2.4, 3.8], [-0.6, -0.4, 4.4]] as const) p(poligono([x + (dx - r) * s, y + dy - 2], [x + (dx + r * 0.4) * s, y + dy - 3], [x + (dx + r + 2) * s, y + dy + 0.6], [x + (dx + r * 0.2) * s, y + dy + 2.4], [x + (dx - r) * s, y + dy + 1.4]), cor, METAL);
  }],
  engrenagem: ["ombros", ({ p, dir, cor, passo }) => {
    for (const [, x, y] of ombros(dir)) {
      p(menos(estrela(x, y, 6.4, 4.6, 8, passo * 45), disco(x, y, 1.8)), cor, METAL);
      p(disco(x, y, 1.5), "#ffcf6a", ACESO);
    }
  }],
  caveira: ["ombros", ({ p, dir, cor }) => {
    for (const [, x, y] of ombros(dir)) {
      p(juntas(disco(x, y - 1, 4.4, 4), faixaDe(x - 2.2, x + 2.2, y + 1, y + 4.6)), cor, { relevo: 2 });
      if (dir) for (const d of [-1.6, 1.6]) p(disco(x + d, y - 0.8, 1.1, 1.3), BREU, SEM);
    }
  }],
  // ---------------------------------------------------------------- gola e peito
  gola: ["corpo", ({ p, t, dir, cor, metal }) => {
    if (dir === 0) p(poligono([-9, -9], [0, -6], [9, -9], [7, 3], [-7, 3]), cor, { relevo: 2 });
    else if (dir === 2) for (const s of [-1, 1]) { t(poligono([2 * s, 2], [11 * s, -10], [10 * s, 0], [5 * s, 5]), cor, { relevo: 2 }); p(poligono([1 * s, 4], [6 * s, -1], [9.4 * s, -6], [7 * s, 3], [3 * s, 7]), cor, FINO); }
    else { t(poligono([1, 2], [9, -10], [7, 3]), cor, { relevo: 2 }); p(poligono([-2, 4], [4, -3], [8.4, -8], [6, 3]), cor, FINO); }
    if (dir === 2) p(disco(0, 4.6, 1.5), metal, METAL);
  }],
  "gola-larga": ["corpo", ({ p, dir, cor, pano }) => {
    const [rx, ry] = dir === 1 ? [6, 6.4] : [10, 6.8];
    for (const [k, c] of [[1, cor], [0.78, pano], [0.56, cor]] as const) p(menos(disco(0, 0.6, rx * k, ry * k), faixaDe(-12, 12, -12, -1.4)), c, { relevo: 1.2, ...(k < 1 ? SEM : {}) });
  }],
  sol: ["corpo", ({ p, dir, cor }) => {
    if (dir === 1) return;
    p(estrela(0, 7, 5.4, 3, 8), cor, FINO);
    p(disco(0, 7, 2.4), "#fff0b0", ACESO);
  }],
  lua: ["corpo", ({ p, dir, cor }) => {
    if (dir !== 1) p(menos(disco(0, 7, 4.4), disco(1.8, 6, 3.6)), cor, { relevo: 1.4, lustro: true });
  }],
  gema: ["corpo", ({ p, dir, cor, metal }) => {
    if (dir !== 2) return;
    p(poligono([-4, 5], [0, 1.6], [4, 5], [0, 11]), metal, METAL);
    p(poligono([-2.2, 5.4], [0, 3.4], [2.2, 5.4], [0, 9]), cor, ACESO);
  }],
  cruzadas: ["corpo", ({ p, dir, cor, metal }) => {
    const w = meia(dir);
    p(traco([[-w, 1], [w, 13]], 1.1), cor, FINO);
    if (dir === 1) return;
    p(traco([[w, 1], [-w, 13]], 1.1), cor, FINO);
    p(disco(0, 7, 2.2), metal, METAL);
  }],
  bandoleira: ["corpo", ({ p, dir, cor, metal }) => {
    const w = meia(dir);
    p(traco([[w - 1, 0], [-w, 12]], 1.6), cor, FINO);
    for (const t of dir === 0 ? [] : [0.3, 0.55, 0.8]) p(disco(w - 1 - (2 * w - 1) * t, 12 * t, 1), metal, METAL);
  }],
  dentes: ["corpo", ({ p, dir, cor }) => {
    const xs = dir === 1 ? [-3, 0] : dir === 0 ? [] : [-5, -2.6, 0, 2.6, 5];
    if (dir) p(traco(dir === 1 ? [[-4, 2], [2, 3]] : [[-6, 1], [0, 4], [6, 1]], 0.6), "#6e4028", SEM);
    for (const x of xs) p(poligono([x - 1.2, 3.6 - Math.abs(x) * 0.4], [x + 1.2, 3.6 - Math.abs(x) * 0.4], [x, 8.4 - Math.abs(x) * 0.4]), cor, FINO);
  }],
  costelas: ["corpo", ({ p, dir, cor }) => {
    const w = meia(dir) - 0.6;
    if (dir !== 1) p(traco([[0, 2], [0, 12]], 1), cor, FINO);
    for (const y of [3, 6, 9]) for (const s of dir === 1 ? [0] : [-1, 1]) p(traco(s ? [[s, y], [w * s, y + 1.4]] : [[-w, y], [w * 0.6, y + 1]], 0.9), cor, FINO);
  }],
  cristas: ["corpo", ({ p, t, dir, cor }) => {
    if (dir === 2) return;
    for (const y of [1, 5, 9, 13]) (dir === 0 ? p : t)(dir === 0 ? poligono([-2.2, y + 2.4], [0, y - 2.6], [2.2, y + 2.4]) : poligono([3, y - 1.6], [10 - y * 0.2, y - 3], [3, y + 2.6]), cor, METAL);
  }],
  runas: ["corpo", ({ p, dir, cor, passo }) => {
    if (dir === 1) return;
    const tom = onda(passo) * 0.8;
    p(juntas(traco([[0, 3], [0, 11]], 0.6), traco([[-3, 4], [0, 7], [3, 4]], 0.6)), cor, { ...ACESO, tom });
    for (const s of [-1, 1]) p(traco([[4.6 * s, 5], [4.6 * s, 9]], 0.55), cor, { ...ACESO, tom });
  }],
  engrenado: ["corpo", ({ p, dir, cor, passo }) => {
    if (dir === 1) return;
    p(menos(estrela(0, 7, 5.6, 4, 8, passo * 90), disco(0, 7, 2.2)), cor, METAL);
    p(disco(0, 7, 2), "#8ff0ff", ACESO);
  }],
  // ---------------------------------------------------------------- da cintura para baixo
  cinto: ["cintura", ({ p, dir, cor, metal }) => {
    const w = meia(dir) + 0.4;
    p(faixaDe(-w, w, 12, 15), cor, FINO);
    if (dir === 2) p(menos(faixaDe(-2.4, 2.4, 11, 16), faixaDe(-0.9, 0.9, 12.6, 14.4)), metal, METAL);
    if (dir === 1) p(faixaDe(-1, 3, 14, 18), cor, FINO);
  }],
  tabardo: ["cintura", ({ p, dir, cor, metal, passo }) => {
    const b = onda(passo) * 1.2;
    const w = dir === 1 ? 2.6 : 4.2;
    const x = dir === 1 ? -3 : 0;
    p(poligono([x - w, 0.6], [x + w, 0.6], [x + w, 13], [x + w + 0.8 + b, 25], [x + b, 27.6], [x - w - 0.8 + b, 25], [x - w, 13]), cor, { relevo: 1.6 });
    p(traco([[x - w + 0.6, 24 + b * 0.2], [x + b, 26.2], [x + w - 0.4, 24 + b * 0.2]], 0.7), metal, SEM);
    p(faixaDe(-meia(dir), meia(dir), 12, 14.2), metal, FINO);
  }],
  abas: ["cintura", ({ p, t, dir, cor, metal, passo }) => {
    const b = onda(passo) * 1.6;
    if (dir === 0) for (const s of [-1, 1]) p(poligono([0.4 * s, 12], [7 * s, 12], [(8.6 + b * 0.3) * s, 26], [(3.4 + b * 0.3) * s, 28]), cor, { relevo: 1.8 });
    else if (dir === 2) for (const s of [-1, 1]) { t(poligono([4 * s, 11], [8 * s, 11], [(11 + b * 0.3) * s, 27], [5 * s, 27]), cor, { relevo: 1.6 }); p(poligono([3.6 * s, 12], [7.4 * s, 12], [(9 + b * 0.3) * s, 23], [6 * s, 24]), cor, FINO); p(traco([[3.8 * s, 12], [6 * s, 23.4]], 0.5), metal, SEM); }
    else { p(poligono([-1, 12], [5.4, 11], [9 + b, 26], [2 + b, 27.4]), cor, { relevo: 1.8 }); p(traco([[-0.6, 12.6], [2.4 + b, 27]], 0.5), metal, SEM); }
  }],
  penacho: ["cintura", ({ p, dir, cor, pano, passo }) => {
    const w = meia(dir) + 1;
    for (let i = 0; i <= 6; i++) { const x = -w + (i * w) / 3; p(posta(disco(0, 5, 2, 5.6), x, 13, -x * 2.4 + onda(passo, i / 6) * 5), i % 2 ? pano : cor, { relevo: 1.4 }); }
    p(faixaDe(-w, w, 12, 14.4), "#e6ad3c", FINO);
  }],
  folhagem: ["cintura", ({ p, dir, cor, passo }) => {
    const w = meia(dir) + 1.4;
    for (const [fila, y] of [[0, 17], [1, 13]] as const) for (let i = 0; i <= 5; i++) { const x = -w + (i * 2 * w) / 5 + fila; p(posta(poligono([-2, 0], [0, 7.4], [2, 0], [0, -2]), x, y, -x * 2 + onda(passo, i / 5) * 5), cor, { relevo: 1.4, tom: fila ? 0.6 : -0.6 }); }
  }],
  ataduras: ["corpo", ({ p, dir, cor, passo }) => {
    const w = meia(dir);
    for (const [y, d] of [[2, 1.6], [6, -1.4], [10, 1.6], [14, -1.2]] as const) p(traco([[-w, y + d], [w, y - d]], 1.1), cor, { relevo: 1.2, contorno: "#5a4636" });
    const b = onda(passo);
    for (const s of dir === 1 ? [1] : [-1, 1]) p(traco([[w * s, 13], [(w + 3 + b) * s, 18], [(w + 2 - b) * s, 24]], 1.2, 0.8), cor, { relevo: 1.2, contorno: "#5a4636" });
  }],
  correntes: ["cintura", ({ p, dir, cor }) => {
    const w = meia(dir) + 0.6;
    for (const fundo of [18, 21.6]) for (let i = 0; i <= 7; i++) { const t = i / 7; p(disco(-w + 2 * w * t, 13 + Math.sin(t * Math.PI) * (fundo - 13), 1.05), cor, { relevo: 1, lustro: true, contorno: i % 2 ? null : "#150d24" }); }
  }],
  placas: ["cintura", ({ p, dir, cor }) => {
    for (const s of dir === 1 ? [0.2] : [-1, 1]) for (const y of [20.6, 16.8, 13]) p(poligono([5.6 * s - 3.6, y], [5.6 * s + 3.6, y], [6.6 * s + 4, y + 4.6], [6.6 * s - 3.8, y + 4.6]), cor, METAL);
  }],
  // ---------------------------------------------------------------- cabeça
  coroa: ["cabeca", ({ p, dir, cor }) => {
    const xs = dir === 1 ? [-6, -2, 2, 6] : [-8, -4, 0, 4, 8];
    for (const x of xs) p(poligono([x - 1.8, -13], [x, -20 + Math.abs(x) * 0.3], [x + 1.8, -13]), cor, { relevo: 1.4, lustro: true });
    p(traco(dir === 1 ? [[-7, -12], [7, -12.4]] : [[-9, -12], [0, -11.4], [9, -12]], 1.3), cor, METAL);
  }],
  geada: ["cabeca", ({ p, dir, cor }) => {
    for (const [x, alto, giro] of [[-7, 7, -34], [-3.6, 10, -12], [0.4, 13, 3], [4, 9, 18], [7.4, 6, 40]] as const) p(posta(poligono([-1.7, 1], [-1.3, -alto * 0.6], [0, -alto], [1.7, -alto * 0.5], [1.7, 1]), x * (dir === 1 ? 0.8 : 1), -14 + Math.abs(x) * 0.36, giro), cor, { relevo: 1.4, lustro: true, tom: 0.6 });
  }],
  labareda: ["cabeca", ({ p, dir, cor, passo }) => {
    for (const [i, x] of (dir === 1 ? [-4, -1, 2, 5, 8] : [-5, -2.4, 0, 2.4, 5]).entries()) {
      const alto = 10 - Math.abs(i - 2) * 1.8 + onda(passo * 2, i / 5) * 2;
      const puxa = dir === 1 ? 4 : onda(passo * 2, i / 5);
      p(poligono([x - 2.2, -14], [x - 1.4 + puxa * 0.4, -14 - alto * 0.6], [x + puxa, -15 - alto], [x + 2 + puxa * 0.3, -14 - alto * 0.4], [x + 2.2, -14]), cor, ACESO);
      p(poligono([x - 1, -14], [x + puxa * 0.4, -14 - alto * 0.6], [x + 1, -14]), "#ffe58a", ACESO);
    }
  }],
  "orelhas-de-raposa": ["cabeca", ({ p, dir, cor }) => {
    for (const x of dir === 1 ? [3] : [-6, 6]) { const s = Math.sign(x); p(poligono([x - 3.4, -12], [x + s * 1.4, -22], [x + 3.4, -11]), cor, { relevo: 1.8 }); if (dir) p(poligono([x - 1.4, -13], [x + s * 0.9, -18.6], [x + 1.6, -12.6]), "#ffe6d8", SEM); }
  }],
  "orelhas-de-onca": ["cabeca", ({ p, dir, cor }) => {
    for (const x of dir === 1 ? [3] : [-7, 7]) { p(disco(x, -14, 3.6), cor, { relevo: 1.8 }); if (dir) p(disco(x, -13.4, 1.7), BREU, SEM); }
    if (dir === 2) for (const x of [-4.6, 4.6]) p(poligono([x - 1, -5.4], [x + 1, -5.4], [x, -1.6]), "#fff8e0", SEM);
  }],
  leque: ["cabeca", ({ p, t, dir, cor, pano }) => {
    for (const [i, giro] of (dir === 1 ? [70, 48, 26, 4] : [-60, -36, -12, 12, 36, 60]).entries()) (dir === 0 ? p : t)(posta(juntas(disco(0, -11, 2.2, 6), traco([[0, 0], [0, -8]], 0.8)), dir === 1 ? 2 : 0, -9, giro), i % 2 ? pano : cor, { relevo: 1.4 });
  }],
  galhada: ["cabeca", ({ p, dir, cor }) => {
    for (const s of dir === 1 ? [0.5] : [-1, 1]) { p(traco([[4 * s, -13], [9 * s, -18], [10 * s, -25]], 1.5, 0.8), cor, FINO); p(traco([[8 * s, -17], [14 * s, -20]], 1.1, 0.7), cor, FINO); p(traco([[9.6 * s, -21], [6 * s, -25]], 1, 0.6), cor, FINO); }
  }],
  chifrinhos: ["cabeca", ({ p, dir, cor }) => {
    for (const s of dir === 1 ? [0.4] : [-1, 1]) p(traco([[6 * s, -11], [9 * s, -15], [7 * s, -21]], 2.2, 0.6), cor, FINO);
  }],
  "engrenagem-na-testa": ["cabeca", ({ p, dir, cor, passo }) => {
    const x = dir === 1 ? 2 : 0;
    p(menos(estrela(x, -15, 6, 4.4, 8, passo * 90), disco(x, -15, 1.8)), cor, METAL);
    p(disco(x, -15, 1.6), "#8ff0ff", ACESO);
  }],
  joia: ["cabeca", ({ p, dir, cor, metal }) => {
    if (dir === 0) return;
    const x = dir === 1 ? -7 : 0;
    p(disco(x, -9.6, dir === 1 ? 1.8 : 2.8, 2.8), metal, METAL);
    p(disco(x, -9.6, dir === 1 ? 1 : 1.6, 1.6), cor, ACESO);
  }],
  // ---------------------------------------------------------------- pés
  "asas-nos-pes": ["pes", ({ p, dir, cor, passo }) => {
    const b = onda(passo * 2) * 10;
    for (const s of dir === 1 ? [1] : [-1, 1]) for (const [giro, alto] of [[24, 7], [52, 6], [80, 4.6]] as const) p(posta(disco(0, -alto / 2, 1.3, alto / 2), (dir === 1 ? 3 : 5) * s, 26, (giro + b) * s), cor, { relevo: 1.2 });
  }],
  felpudo: ["pes", ({ p, dir, cor }) => {
    for (const x of dir === 1 ? [-2, 1, 4] : [-6, -3.4, 3.4, 6]) p(poligono([x - 1.9, 20], [x + 1.9, 20], [x + 0.8, 24.6], [x - 1.2, 23.6]), cor, { relevo: 1.4 });
  }],
} as const satisfies Readonly<Record<string, readonly [Onde, (cena: Cena) => void]>>;
export type NomeDeAdorno = keyof typeof DESENHOS;
export const ehAdorno = (nome: string): nome is NomeDeAdorno => nome in DESENHOS;
export const ondeFica = (nome: NomeDeAdorno): Onde => DESENHOS[nome][0];

/** Um adorno pedido por uma peça: o nome e as cores, já escritas em hexadecimal. */
export interface Adorno {
  nome: NomeDeAdorno;
  cor: string;
  metal: string;
  pano: string;
}

/** Lê "espinhos:osso". Sem cor, o adorno é do metal da peça. Aceita as cores da forja ou uma já pronta. */
export function lerAdorno(pedido: string, metal: string, pano: string): Adorno | null {
  const [nome = "", cor] = pedido.split(":");
  if (!ehAdorno(nome)) return null;
  return { nome, cor: cor === "pano" ? pano : (CORES[cor ?? ""] ?? metal), metal, pano };
}

/** Pinta um adorno num quadro, com a base do pescoço em `centro`. */
export function pintarAdorno({ nome, ...cores }: Adorno, dir: Direcao, passo: number, [cx, cy]: Ponto, vezes: number, frente: Gravura, tras: Gravura) {
  const em = (g: Gravura) => (forma: Forma, cor: string, material?: Material) => void g.forma(posta(forma, cx, cy, 0, vezes), cor, material);
  DESENHOS[nome][1]({ p: em(frente), t: em(tras), dir, passo, ...cores });
}

const LADO = 64;
/** Do alto da cabeça à base do pescoço. */
export const PESCOCO = 18;
/** O alto e o meio da cabeça em cada quadro de um movimento. */
export const cabecasEm = (movimento: Movimento) => (cabecas as unknown as Record<"andar" | Golpe, ([number, number] | null)[][]>)[movimento];
/** Na queda, só os primeiros quadros ainda estão de pé. */
const DE_PE = 3;

export interface FolhaDeAdorno {
  z: number;
  pixels: Uint8ClampedArray<ArrayBuffer>;
  largura: number;
  altura: number;
}

/** As folhas de um adorno num movimento, na frente e atrás do corpo, no mesmo formato das do acervo. */
export function folhasDoAdorno(adorno: Adorno, movimento: Movimento): FolhaDeAdorno[] {
  const linhas = cabecasEm(movimento);
  const colunas = linhas[0]?.length ?? 0;
  const [largura, altura] = [colunas * LADO, linhas.length * LADO];
  const [frente, tras] = [new Uint8ClampedArray(largura * altura * 4), new Uint8ClampedArray(largura * altura * 4)];
  linhas.forEach((linha, l) => linha.forEach((cabeca, c) => {
    if (!cabeca || (movimento === "queda" && c >= DE_PE)) return;
    const virado = linhas.length > 1 && l === 3;
    const dir = (linhas.length === 1 ? 2 : virado ? 1 : l) as Direcao;
    const [x, y] = [virado ? LADO - cabeca[0] : cabeca[0], cabeca[1] + PESCOCO];
    const [f, t] = [new Gravura(LADO), new Gravura(LADO)];
    pintarAdorno(adorno, dir, c < 9 ? (c % 8) / 8 : 0, [x, y], 1, f, t);
    for (const [g, folha] of [[f, frente], [t, tras]] as const) {
      for (let py = 0; py < LADO; py++) for (let px = 0; px < LADO; px++) {
        const i = (py * LADO + px) * 4;
        if ((g.pixels[i + 3] ?? 0) < 128) continue;
        const j = ((l * LADO + py) * largura + c * LADO + (virado ? LADO - 1 - px : px)) * 4;
        for (let k = 0; k < 3; k++) folha[j + k] = g.pixels[i + k] ?? 0;
        folha[j + 3] = 255;
      }
    }
  }));
  return [{ z: ALTURA[ondeFica(adorno.nome)], pixels: frente, largura, altura }, { z: ATRAS, pixels: tras, largura, altura }];
}
