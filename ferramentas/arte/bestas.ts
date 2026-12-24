// Inimigos que não têm forma de gente, e as cabeças, asas e caudas que se põem no corpo de quem tem.
// Tudo desenhado para o Arrebol, com o mesmo pincel dos ícones, nas quatro direções e em todos os movimentos.
import { arco, disco, estrela, type Forma, type Gravura, juntas, type Material, menos, poligono, type Ponto, posta, traco } from "../../apps/client/src/arte/gravura.ts";

/** Um quadro da folha. Direções: 0 de costas, 1 para a esquerda, 2 de frente. A direita é o espelho da esquerda. */
export interface Quadro {
  dir: 0 | 1 | 2;
  mov: "andar" | "parado" | "corte" | "queda";
  q: number;
  n: number;
}
type Pintar = (forma: Forma, cor: string, material?: Material) => void;
const SEM: Material = { contorno: null };
const ACESO: Material = { aceso: true, contorno: null };
const BREU = "#1a1228";
const tri = (...p: Ponto[]) => poligono(...p);

// ------------------------------------------------------------------ cabeças e enfeites, em volta do meio da cabeça

interface Canino {
  pelo: string;
  claro: string;
  olho?: string;
  /** Quanto o focinho avança, de lado. */
  focinho?: number;
  orelha?: "ponta" | "alta" | "redonda" | "nada";
  dentes?: boolean;
  pintas?: string;
  chifres?: string;
}
function canino(p: Pintar, dir: Quadro["dir"], { pelo, claro, olho = "#ffd45a", focinho = 9, orelha = "ponta", dentes, pintas, chifres }: Canino) {
  const alto = orelha === "alta" ? 9 : 5;
  const orelhas = (xs: readonly number[]) => {
    for (const x of xs) {
      if (orelha === "nada") continue;
      if (orelha === "redonda") { p(disco(x, -9, 3.6), pelo, { relevo: 2 }); p(disco(x, -8.6, 1.8), claro, SEM); continue; }
      const s = Math.sign(x) || 1;
      p(tri([x - 3.6, -6], [x + s * 1.6, -9 - alto], [x + 3.6, -5]), pelo, { relevo: 2 });
      p(tri([x - 1.4, -7], [x + s * 1, -7 - alto * 0.7], [x + 1.6, -6]), claro, { ...SEM, tom: -1 });
    }
  };
  const chifrar = (xs: readonly number[]) => { if (chifres) for (const x of xs) p(traco([[x, -7], [x + Math.sign(x) * 4, -11], [x + Math.sign(x) * 3, -16]], 2, 0.6), chifres, { relevo: 1.4 }); };
  if (dir === 1) {
    chifrar([4]);
    orelhas([4]);
    p(disco(1, -1, 9.4, 9), pelo, { relevo: 4 });
    p(tri([3, 2], [11, 4], [7, 8], [2, 9], [-3, 6]), pelo, { relevo: 2, contorno: null });
    p(traco([[-3, 2.4], [-4 - focinho, 4]], 4.6, 3), claro, { relevo: 2.4 });
    p(disco(-5 - focinho, 2.6, 1.8, 1.5), BREU, SEM);
    p(traco([[-3 - focinho, 6], [-3, 6.4]], 0.6), BREU, SEM);
    if (dentes) for (const x of [-3 - focinho, -focinho]) p(tri([x, 6], [x + 1.8, 6], [x + 0.9, 9]), "#fff8e0", SEM);
    p(disco(-3.6, -2, 1.9, 1.5), olho, ACESO);
    p(disco(-4.2, -2, 0.8, 1.3), BREU, SEM);
    if (pintas) for (const [x, y] of [[3, -5], [6, -1], [1, 1], [5, 4], [-1, -6]] as const) p(disco(x, y, 1.1), pintas, SEM);
    return;
  }
  chifrar([-6, 6]);
  orelhas([-6.4, 6.4]);
  for (const s of [-1, 1]) p(tri([s * 7, -2], [s * 13, 4], [s * 8, 5], [s * 8, 9], [s * 3, 6]), pelo, { relevo: 2 });
  p(disco(0, -1, 10, 9.4), pelo, { relevo: 4 });
  if (pintas) for (const [x, y] of [[-5, -6], [5, -6], [0, -7], [-8, -1], [8, -1], [-3, dir ? -5 : 2], [4, dir ? -4 : 3]] as const) p(disco(x, y, 1.1), pintas, SEM);
  if (dir === 0) return;
  p(disco(0, 5, 5.6, 4.6), claro, { relevo: 2.4 });
  p(disco(0, 2.6, 2, 1.4), BREU, SEM);
  p(traco([[-3, 6.6], [0, 5.4], [3, 6.6]], 0.6), BREU, SEM);
  if (dentes) for (const x of [-2.6, 2.6]) p(tri([x - 1, 6.6], [x + 1, 6.6], [x, 9.4]), "#fff8e0", SEM);
  for (const s of [-1, 1]) { p(disco(s * 4.4, -1.6, 2, 1.5), olho, ACESO); p(disco(s * 4.2, -1.6, 0.8, 1.3), BREU, SEM); }
}

function touro(p: Pintar, dir: Quadro["dir"]) {
  const [PELO, CLARO, CHIFRE] = ["#6a3a28", "#c08a68", "#f0e2c0"];
  const chifre = (s: number, x = 7) => { p(traco([[s * x, -5], [s * (x + 8), -7], [s * (x + 10), -15]], 3, 0.8), CHIFRE, { relevo: 2 }); };
  if (dir === 1) {
    chifre(1, 1);
    p(disco(2, -1, 10, 10), PELO, { relevo: 4 });
    p(traco([[-3, 3], [-13, 6]], 6, 5), CLARO, { relevo: 3 });
    p(disco(-16, 4, 1.2, 1.6), BREU, SEM);
    p(menos(disco(-15, 9.6, 3), disco(-15, 9.4, 1.8)), "#e6ad3c", { lustro: true });
    p(tri([7, -4], [15, -2], [8, 1]), PELO, { relevo: 2 });
    p(disco(-3, -3, 1.9, 1.5), "#ff5a3c", ACESO);
    p(traco([[-8, -6], [0, -6]], 1.4, 1), PELO, { tom: -2, contorno: null });
    chifre(-1, 1);
    return;
  }
  for (const s of [-1, 1]) { chifre(s); p(tri([s * 7, -4], [s * 15, -1], [s * 8, 2]), PELO, { relevo: 2 }); }
  p(disco(0, -1, 10.4, 10), PELO, { relevo: 4 });
  p(traco([[0, -11], [0, -6]], 4, 2.4), PELO, { relevo: 2, tom: -1.2, contorno: null });
  if (dir === 0) return;
  p(disco(0, 6.4, 7, 5.4), CLARO, { relevo: 3 });
  for (const s of [-1, 1]) { p(disco(s * 2.8, 5.4, 1.2, 1), BREU, SEM); p(disco(s * 4.8, -2, 2, 1.5), "#ff5a3c", ACESO); p(traco([[s * 2, -3.4], [s * 7.4, -5.6]], 1.1), PELO, { tom: -2.4, contorno: null }); }
  p(menos(disco(0, 9.4, 3), disco(0, 9, 1.8)), "#e6ad3c", { lustro: true });
}

function tengu(p: Pintar, dir: Quadro["dir"]) {
  const [ROSTO, CABELO] = ["#c8382c", "#2a2438"];
  p(disco(0, -2, 11, 10.4), CABELO, { relevo: 4 });
  for (const s of dir === 1 ? [1] : [-1, 1]) p(tri([s * 8, -4], [s * 14, 4], [s * 10, 10], [s * 6, 5]), CABELO, { relevo: 2 });
  if (dir === 0) return;
  const x = dir === 1 ? -3 : 0;
  p(disco(x, 1.6, dir === 1 ? 7 : 8.4, 8), ROSTO, { relevo: 3 });
  for (const s of dir === 1 ? [-1] : [-1, 1]) { p(disco(x + s * 3.8, -0.6, 1.9, 1.5), "#ffe95e", ACESO); p(disco(x + s * 3.8, -0.6, 0.7), BREU, SEM); p(traco([[x + s * 1.6, -3], [x + s * 7, -5.6]], 1.3, 0.8), "#f4eee0", SEM); }
  p(dir === 1 ? traco([[-8, 2], [-20, 0.6]], 2.4, 1.7) : traco([[0, 2], [0, 7]], 2.4, 3), ROSTO, { relevo: 2, tom: 0.8 });
  p(traco([[x - 3.6, 8], [x + 3.6, 8]], 0.8), BREU, SEM);
  p(tri([x - 4, -9], [x, -16], [x + 4, -9], [x, -7]), "#3a3348", { relevo: 1.6 });
  p(traco([[x - 9, -7], [x + 9, -7]], 1), "#e6ad3c", SEM);
}

function abobora(p: Pintar, dir: Quadro["dir"]) {
  const COR = "#e8782a";
  for (const [x, l] of [[-6, 6], [6, 6], [0, 6.6]] as const) p(disco(x, 0, l, 10), COR, { relevo: 3.4, ...(x ? {} : { contorno: null }) });
  p(traco([[0, -9], [2, -14]], 2, 1.4), "#5f8a3e", { relevo: 1.4 });
  p(disco(0, -10, 15, 3), "#c89a4a", { relevo: 1.8 });
  p(tri([-7, -11], [-4, -20], [5, -21], [7, -11]), "#c89a4a", { relevo: 3 });
  p(traco([[-7, -12], [7, -12]], 1.2), "#8a3440", SEM);
  if (dir === 0) return;
  const x = dir === 1 ? -5 : 0;
  for (const s of dir === 1 ? [-0.6, 0.7] : [-1, 1]) p(tri([x + s * 5 - 2.4, 0], [x + s * 5, -4.6], [x + s * 5 + 2.4, 0]), "#fff0a0", ACESO);
  p(tri([x - 7, 3], [x - 3, 4.4], [x, 3], [x + 3, 4.4], [x + 7, 3], [x + 3, 8], [x, 6.4], [x - 3, 8]), "#fff0a0", ACESO);
}

function nemes(p: Pintar, dir: Quadro["dir"]) {
  const [OURO, AZUL] = ["#e6ad3c", "#2f55b8"];
  const pano = dir === 1 ? tri([-6, -10], [4, -12], [12, -5], [13, 14], [3, 16], [1, 2], [-6, -4]) : tri([-9, -10], [0, -13], [9, -10], [14, 0], [13, 15], [6, 16], [5, 6], [-5, 6], [-6, 16], [-13, 15], [-14, 0]);
  if (dir === 0) p(tri([-9, -10], [0, -13], [9, -10], [13, 2], [9, 12], [3, 20], [-3, 20], [-9, 12], [-13, 2]), OURO, { relevo: 4 });
  else p(pano, OURO, { relevo: 3 });
  for (let y = -8; y < 16; y += 4) p(menos(traco([[-14, y], [14, y]], 0.9), (x, yy) => -(dir === 0 ? tri([-9, -10], [0, -13], [9, -10], [13, 2], [9, 12], [3, 20], [-3, 20], [-9, 12], [-13, 2]) : pano)(x, yy) + 1), AZUL, SEM);
  if (dir === 0) return;
  const x = dir === 1 ? -3 : 0;
  p(disco(x, 0.6, dir === 1 ? 6.4 : 7.6, 8.4), OURO, { relevo: 3, lustro: true, tom: 0.8 });
  for (const s of dir === 1 ? [-1] : [-1, 1]) { p(disco(x + s * 3.6, -1, 2.2, 1.1), "#f6f2e0", SEM); p(disco(x + s * 3.4, -1, 1, 1.2), BREU, SEM); p(traco([[x + s * 5.4, -1], [x + s * 7.4, 0.4]], 0.7), AZUL, SEM); p(traco([[x + s * 1.6, -3.4], [x + s * 6, -4]], 0.7), AZUL, SEM); }
  p(traco([[x - 2, 5], [x + 2, 5]], 0.7), "#8a4a1c", SEM);
  p(traco([[x, 8], [x, 15]], 1.6, 1), AZUL, { relevo: 1.2 });
  p(traco([[x, -9], [x - 1, -15], [x + 2, -16]], 1.4, 0.8), "#4cc48a", { relevo: 1.2 });
}

function mascara(p: Pintar, dir: Quadro["dir"]) {
  if (dir === 0) return;
  const x = dir === 1 ? -4 : 0;
  p(disco(x, 1.4, dir === 1 ? 6 : 7.8, 8.6), "#f2ece0", { relevo: 3, lustro: true });
  for (const s of dir === 1 ? [-0.6] : [-1, 1]) p(disco(x + s * 3.4, 0, 1.6, 0.9), BREU, SEM);
  p(traco([[x + 2, -7], [x + 0.6, -3], [x + 3, 0], [x + 1.6, 4]], 0.5), "#8a5a6a", SEM);
}

/** Cobras no lugar do cabelo. Mexem um pouco a cada passo. */
function cobras(p: Pintar, dir: Quadro["dir"], q: number) {
  const [A, B] = ["#4c9a4a", "#7ab84a"];
  const cobra = (x: number, y: number, dx: number, dy: number, i: number) => {
    const o = Math.sin(q * 1.6 + i * 1.9) * 1.8;
    const fim = [x + dx, y + dy] as const;
    p(traco([[x, y], [x + dx * 0.4 - o, y + dy * 0.45 + o], fim], 1.9, 1.4), i % 2 ? A : B, { relevo: 1.4 });
    p(disco(fim[0], fim[1], 2.4, 2), i % 2 ? A : B, { relevo: 1.4, tom: 0.6 });
    p(disco(fim[0] + Math.sign(dx || 1) * 0.8, fim[1] - 0.4, 0.7), "#ff4a3c", SEM);
  };
  if (dir === 0) p(disco(0, -1, 11, 10), A, { relevo: 4 });
  else if (dir === 1) p(menos(disco(2, -3, 11, 10), disco(-5, 3, 8, 8.6)), A, { relevo: 3 });
  else p(menos(disco(0, -3, 11, 10), disco(0, 4, 7.6, 8.4)), A, { relevo: 3 });
  const pontas = dir === 1
    ? [[-3, -10, -5, -7], [2, -11, 1, -8], [7, -8, 7, -6], [10, -3, 7, 0], [10, 2, 6, 7], [8, 6, 2, 10]] as const
    : [[-8, -7, -7, -5], [-4, -10, -4, -8], [0, -11, 1, -8], [5, -10, 5, -7], [9, -6, 7, -4], [-10, 0, -6, 4], [10, 0, 6, 4], [-9, 5, -3, 9], [9, 5, 3, 9]] as const;
  pontas.forEach(([x, y, dx, dy], i) => cobra(x, y, dx, dy, i));
}

function galhada(p: Pintar, dir: Quadro["dir"]) {
  const COR = "#a8804a";
  const lado = (s: number, x: number) => {
    p(traco([[x, -8], [x + s * 7, -14], [x + s * 9, -24]], 2, 1), COR, { relevo: 1.4 });
    p(traco([[x + s * 6, -13], [x + s * 13, -17]], 1.5, 0.8), COR, { relevo: 1.2 });
    p(traco([[x + s * 8, -18], [x + s * 3, -24]], 1.4, 0.7), COR, { relevo: 1.2 });
  };
  if (dir === 1) { lado(1, 3); lado(-1, -1); } else { lado(-1, -6); lado(1, 6); }
  for (const [x, y] of [[-8, -7], [-3, -10], [3, -10], [8, -7]] as const) p(disco(x, y, 3.4, 2.4), "#5fae4a", { relevo: 1.4 });
}

const coroa = (p: Pintar) => { p(tri([-8, -7], [-9, -15], [-4.6, -11], [0, -17], [4.6, -11], [9, -15], [8, -7]), "#e6ad3c", { relevo: 2, lustro: true }); for (const [x, c] of [[-5, "#c22a3e"], [0, "#3f6fd0"], [5, "#c22a3e"]] as const) p(disco(x, -9, 1.3), c, SEM); };

/** Asas presas às costas: `tras` quando o bicho está de frente, por cima quando está de costas. */
function asas(p: Pintar, dir: Quadro["dir"], q: number, cor: string, couro = false) {
  const bate = Math.sin(q * 0.8) * 3;
  const uma = (s: number, x: number, vezes: number) => {
    if (couro) {
      p(tri([x, 10], [x + s * 12 * vezes, -12 - bate], [x + s * 30 * vezes, -8 - bate], [x + s * 26 * vezes, 6], [x + s * 20 * vezes, 4], [x + s * 17 * vezes, 16], [x + s * 10 * vezes, 12], [x + s * 6, 22]), cor, { relevo: 2 });
      for (const [px, py] of [[30, -8 - bate], [26, 6], [17, 16]] as const) p(traco([[x + s * 12 * vezes, -12 - bate], [x + s * px * vezes, py]], 0.9), cor, { tom: -1.8, contorno: null });
      return;
    }
    for (let i = 5; i >= 0; i--) p(traco([[x + s * 2, 10], [x + s * (10 + i) * vezes, 2 - i * 2 - bate], [x + s * (28 - i * 2.6) * vezes, -10 + i * 7 - bate]], 3, 2.2), cor, { relevo: 1.8, tom: i % 2 ? -0.5 : 0.4 });
  };
  if (dir === 1) uma(1, 4, 0.9);
  else for (const s of [-1, 1]) uma(s, s * 3, 1);
}

function caudas(p: Pintar, dir: Quadro["dir"], q: number, cor: string, ponta: string) {
  const uma = (graus: number, i: number) => {
    const a = ((graus + Math.sin(q * 0.8 + i) * 5) * Math.PI) / 180;
    const [dx, dy] = [Math.sin(a), -Math.cos(a)];
    const base = [dir === 1 ? 7 : 0, 28] as const;
    p(traco([base, [base[0] + dx * 12, base[1] + dy * 10 + 5], [base[0] + dx * 26, base[1] + dy * 22]], 2.6, 5), cor, { relevo: 2.4 });
    p(disco(base[0] + dx * 28, base[1] + dy * 24, 4.2, 4.6), ponta, { relevo: 2, contorno: null });
  };
  (dir === 1 ? [118, 88, 58] : [-78, 78, -48, 48, 0]).forEach(uma);
}

/** A caldeira acesa atrás da viseira e a engrenagem que gira no alto do elmo. */
function engrenagem(p: Pintar, dir: Quadro["dir"], q: number) {
  p(estrela(0, -14, 6, 4, 8, q * 14), "#e6ad3c", { relevo: 1.4, lustro: true });
  p(disco(0, -14, 1.8), "#5a3020", SEM);
  if (dir === 0) return;
  for (const s of dir === 1 ? [-1.4] : [-1, 1]) p(disco(s * 3.6, -1, 2, 1.3), "#ff9a3c", ACESO);
}
/** Um aro de estrelas que roda em volta da cabeça. */
function constelacao(p: Pintar, dir: Quadro["dir"], q: number) {
  p(menos(disco(0, -11, 15, 5), disco(0, -11, 13.4, 3.8)), "#c3b6ff", { lustro: true });
  for (let i = 0; i < 5; i++) { const a = q * 0.35 + (i / 5) * Math.PI * 2; p(estrela(Math.cos(a) * 14.4, -11 + Math.sin(a) * 4.6, 3.6, 1.5, 5, q * 9), "#ffe98a", { aceso: true, relevo: 1.2 }); }
  if (dir !== 0) p(estrela(dir === 1 ? -4 : 0, -7, 2.6, 1, 4), "#fffbe0", ACESO);
}

export interface Enfeite { cor?: string; ponta?: string }
export const ENFEITES: Readonly<Record<string, (p: Pintar, dir: Quadro["dir"], q: number, e: Enfeite) => void>> = {
  lobo: (p, d) => canino(p, d, { pelo: "#6e7488", claro: "#c4c8d4", olho: "#8fe0ff", dentes: true }),
  raposa: (p, d) => canino(p, d, { pelo: "#f4efe6", claro: "#ffffff", olho: "#ff4a3c", orelha: "alta", focinho: 8 }),
  chacal: (p, d) => { canino(p, d, { pelo: "#2f2a40", claro: "#3e3852", olho: "#ffd45a", orelha: "alta", focinho: 12 }); if (d !== 0) p(traco([[d === 1 ? -2 : -9, 9], [d === 1 ? 9 : 9, 9]], 1.8), "#e6ad3c", { relevo: 1.4, lustro: true }); },
  onca: (p, d) => canino(p, d, { pelo: "#dc9a3a", claro: "#f6e6c4", olho: "#7fe05a", orelha: "redonda", focinho: 5, dentes: true, pintas: "#4a2a1c" }),
  "morcego-rei": (p, d) => canino(p, d, { pelo: "#4a2c3c", claro: "#8a5a5e", olho: "#ff3c3c", orelha: "alta", focinho: 4, dentes: true, chifres: "#e6ad3c" }),
  yeti: (p, d) => { canino(p, d, { pelo: "#eaf2fa", claro: "#8fb4d8", olho: "#ffe95e", orelha: "nada", focinho: 3, dentes: true, chifres: "#8a90a8" }); if (d !== 0) p(disco(d === 1 ? -4 : 0, 1, 1, 1), "#8fb4d8", SEM); },
  gargula: (p, d) => canino(p, d, { pelo: "#7e8294", claro: "#a2a6b4", olho: "#ff7a2c", orelha: "ponta", focinho: 5, dentes: true, chifres: "#5a5e70" }),
  touro, tengu, abobora, nemes, mascara, cobras, galhada, coroa, engrenagem, constelacao,
  asas: (p, d, q, { cor = "#f4f0e6" }) => asas(p, d, q, cor),
  "asas-de-couro": (p, d, q, { cor = "#5a2a3a" }) => asas(p, d, q, cor, true),
  caudas: (p, d, q, { cor = "#f4efe6", ponta = "#ff9a4a" }) => caudas(p, d, q, cor, ponta),
};

// ------------------------------------------------------------------ corpo inteiro

/** Põe o desenho no quadro: pé em (0, 0), bote para a frente ao atacar e corpo que desaba ao cair. */
function corpo(g: Gravura, lado: number, { dir, mov, q, n }: Quadro, bote = 8): { p: Pintar; ataque: number; fase: number; anda: boolean } {
  const pe = lado / 2 + 29;
  const golpe = mov === "corte" ? ([-0.6, -1, 1, 0.8, 0.4, 0][q] ?? 0) : 0;
  const t = mov === "queda" ? q / (n - 1) : 0;
  const [dx, dy] = dir === 1 ? [-1, 0] : dir === 0 ? [0, -0.7] : [0, 0.7];
  const respira = mov === "parado" ? (q ? 0.97 : 1) : golpe < 0 ? 1 + golpe * 0.1 : 1;
  const sy = (1 - t * 0.55) * respira;
  const p: Pintar = (forma, cor, material) => {
    const f = posta((x, y) => forma(x, y / sy) * Math.min(1, sy), lado / 2 + dx * golpe * bote, pe + dy * golpe * bote, t * (dir === 1 ? -14 : 10));
    g.forma(f, cor, material);
  };
  return { p, ataque: golpe, fase: mov === "andar" && q > 0 ? ((q - 1) / 8) * Math.PI * 2 : mov === "queda" ? 0.7 : 0, anda: mov === "andar" && q > 0 };
}

interface Quadrupede {
  comp: number; r: number; alt: number; cab: number; focinho: number; pescoco: number;
  pelo: string; claro: string; olho: string;
  orelha?: "ponta" | "redonda"; cauda: { comp: number; r: number; alta: number; cor?: string; ponta?: string };
  dentes?: boolean; crina?: string; espinhos?: string; chifres?: string; asas?: string; coroa?: boolean; chamas?: boolean; barriga?: string;
}
function quadrupede(o: Quadrupede) {
  return (g: Gravura, lado: number, quadro: Quadro) => {
    const { p, ataque, fase, anda } = corpo(g, lado, quadro, o.r * 0.8);
    const { comp, r, alt, cab, focinho, pescoco, pelo, claro, olho } = o;
    const y0 = -(alt + r * 0.8);
    const passo = (off: number) => (anda ? Math.sin(fase + off) : 0);
    const sobe = (off: number) => (anda ? Math.max(0, Math.cos(fase + off)) * alt * 0.25 : 0);
    const bate = Math.sin(fase * 1 + quadro.q * 0.9) * r * 0.5;
    const orelhar = (x: number, y: number, s: number) => {
      if (o.orelha === "redonda") { p(disco(x, y - cab * 0.3, cab * 0.5), pelo, { relevo: 1.6 }); p(disco(x, y - cab * 0.25, cab * 0.26), "#e0a0a0", SEM); }
      else if (o.orelha === "ponta") p(tri([x - cab * 0.36, y], [x + s * cab * 0.2, y - cab * 0.95], [x + cab * 0.36, y + cab * 0.1]), pelo, { relevo: 1.6 });
    };
    const chifrar = (x: number, y: number, s: number) => { if (o.chifres) p(traco([[x, y], [x + s * cab * 0.5, y - cab * 0.6], [x + s * cab * 0.4, y - cab * 1.2]], cab * 0.24, 0.7), o.chifres, { relevo: 1.6 }); };
    const chama = (x: number, y: number, t: number) => { p(tri([x - 3 * t, y], [x - 2.6 * t, y - 5 * t], [x + Math.sin(quadro.q * 2 + x) * 2, y - 12 * t], [x + 3 * t, y - 5 * t], [x + 3 * t, y]), "#ff7a2c", { aceso: true, relevo: 2 }); p(disco(x, y - 2 * t, 1.5 * t, 2.6 * t), "#fff0a0", ACESO); };
    const coroar = (x: number, y: number) => { if (o.coroa) { const k = cab * 0.085; p(posta(tri([-8, 0], [-9, -8], [-4.6, -4], [0, -10], [4.6, -4], [9, -8], [8, 0]), x, y, 0, k), "#e6ad3c", { relevo: 1.6, lustro: true }); p(disco(x, y - 2 * k, 1.3 * k), "#c22a3e", SEM); } };
    const c = o.cauda;
    const asa = (s: number, x: number, k: number) => {
      if (!o.asas) return;
      const [ax, ay] = [x, y0 - r * 0.4];
      const topo = [ax + s * r * 1.3 * k, ay - r * 1.9 - bate] as const;
      const pontas = [[r * 3.1, -r * 1.5 - bate], [r * 2.9, -r * 0.2 - bate * 0.6], [r * 2.1, r * 0.5]] as const;
      p(tri([ax, ay], topo, ...pontas.flatMap(([px, py], i) => [[ax + s * px * k, ay + py] as const, ...(i < 2 ? [[ax + s * (px * 0.78) * k, ay + py + r * 0.55] as const] : [])]), [ax + s * r * 0.8 * k, ay + r * 0.4]), o.asas, { relevo: 2.6 });
      for (const [px, py] of pontas) p(traco([topo, [ax + s * px * k, ay + py]], 1.4, 0.7), o.asas, { tom: -1.8, contorno: null });
      p(traco([[ax, ay], topo], 2.4, 1.4), pelo, { relevo: 1.6 });
    };
    if (quadro.dir === 1) {
      const pernas = [[-0.72, 0], [0.62, Math.PI], [-0.5, Math.PI], [0.84, 0]] as const;
      const perna = (x: number, off: number, longe: boolean) => {
        const [px, sw, up] = [x * comp, passo(off) * alt * 0.55, sobe(off)];
        p(traco([[px, y0 + r * 0.3], [px + sw * 0.3 + (x > 0 ? alt * 0.14 : 0), -alt * 0.5 - up], [px + sw, -r * 0.16 - up]], r * 0.4, r * 0.24), pelo, { relevo: 2, tom: longe ? -1.3 : 0 });
        p(disco(px + sw - r * 0.12, -r * 0.14 - up, r * 0.34, r * 0.2), claro, { relevo: 1.2, tom: longe ? -1.3 : 0 });
      };
      asa(1, -comp * 0.3, 0.7);
      p(traco([[comp * 0.8, y0 - r * 0.2], [comp + c.comp * 0.5, y0 - c.alta * 0.2 + bate * 0.3], [comp + c.comp, y0 - c.alta + bate * 0.6]], c.r, c.r * (c.ponta ? 1 : 0.35)), c.cor ?? pelo, { relevo: 2 });
      if (c.ponta) p(disco(comp + c.comp, y0 - c.alta + bate * 0.6, c.r * 1.1), c.ponta, { relevo: 1.6, contorno: null });
      pernas.slice(0, 2).forEach(([x, off]) => perna(x, off, true));
      p(juntas(traco([[-comp * 0.55, y0], [comp * 0.6, y0]], r, r * 0.9), disco(-comp * 0.55, y0 - r * 0.08, r * 1.12)), pelo, { relevo: r * 0.5 });
      p(traco([[-comp * 0.5, y0 + r * 0.6], [comp * 0.5, y0 + r * 0.55]], r * 0.34), o.barriga ?? claro, { relevo: 2, contorno: null, tom: -0.6 });
      if (o.espinhos) for (let i = 0; i < 7; i++) { const x = -comp * 0.8 + i * comp * 0.28; p(tri([x - r * 0.16, y0 - r * 0.85], [x + r * 0.14, y0 - r * 1.5 + Math.abs(i - 2) * r * 0.05], [x + r * 0.26, y0 - r * 0.8]), o.espinhos, { relevo: 1.4 }); }
      if (o.crina) for (let i = 0; i < 6; i++) { const x = -comp * 0.95 + i * comp * 0.22; p(tri([x - r * 0.2, y0 - r * 0.6], [x + r * 0.34, y0 - r * 1.36], [x + r * 0.4, y0 - r * 0.5]), o.crina, { relevo: 1.6 }); }
      if (o.chamas) for (let i = 0; i < 5; i++) chama(-comp * 0.6 + i * comp * 0.34, y0 - r * 0.6, 0.8 + (i % 2) * 0.3);
      pernas.slice(2).forEach(([x, off]) => perna(x, off, false));
      const [hx, hy] = [-comp - cab * 0.6 - pescoco * 0.35 - Math.max(0, ataque) * 3, y0 - pescoco + (ataque < 0 ? 3 : 0)];
      p(traco([[-comp * 0.6, y0 - r * 0.1], [hx + cab * 0.2, hy]], r * 0.8, cab * 0.78), pelo, { relevo: 3 });
      if (pescoco > r && o.barriga) p(traco([[-comp * 0.8, y0 + r * 0.36], [hx + cab * 0.1, hy + cab * 0.6]], r * 0.3, cab * 0.26), o.barriga, { relevo: 1.4, contorno: null });
      if (o.espinhos && pescoco > r) for (let i = 0; i < 4; i++) { const t = i / 4; const [x, y] = [-comp * 0.6 + (hx + comp * 0.6) * t + r * 0.5, y0 - r * 0.7 + (hy - y0 + r * 0.1) * t]; p(tri([x - 2, y + 3], [x + r * 0.4, y - r * 0.3], [x + 3, y + 5]), o.espinhos, { relevo: 1.2 }); }
      chifrar(hx + cab * 0.5, hy - cab * 0.6, 1);
      orelhar(hx + cab * 0.35, hy - cab * 0.6, 1);
      const abre = ataque > 0 ? cab * 0.5 : 0;
      p(traco([[hx - cab * 0.2, hy + cab * 0.5], [hx - cab * 0.5 - focinho * 0.9, hy + cab * 0.62 + abre]], cab * 0.34, cab * 0.22), claro, { relevo: 1.6, tom: -0.8 });
      if (abre) p(disco(hx - cab * 0.6 - focinho * 0.4, hy + cab * 0.55, focinho * 0.5, abre * 0.5), "#8a2030", SEM);
      p(disco(hx, hy, cab, cab * 0.92), pelo, { relevo: cab * 0.45 });
      p(traco([[hx - cab * 0.3, hy + cab * 0.16], [hx - cab * 0.6 - focinho, hy + cab * 0.26]], cab * 0.5, cab * 0.32), pelo, { relevo: 2 });
      if (o.dentes) for (const k of [0.3, 0.7, 1]) { const x = hx - cab * 0.5 - focinho * k; p(tri([x - 1, hy + cab * 0.5], [x + 1.2, hy + cab * 0.5], [x, hy + cab * 0.5 + 3]), "#fff8e0", SEM); }
      p(disco(hx - cab * 0.62 - focinho - cab * 0.2, hy + cab * 0.14, cab * 0.17), BREU, SEM);
      p(disco(hx - cab * 0.34, hy - cab * 0.2, Math.max(1.3, cab * 0.2), Math.max(1.1, cab * 0.16)), olho, ACESO);
      p(disco(hx - cab * 0.4, hy - cab * 0.2, Math.max(0.6, cab * 0.08), Math.max(0.9, cab * 0.14)), BREU, SEM);
      coroar(hx + cab * 0.1, hy - cab * 0.8);
      if (ataque > 0 && o.chamas) chama(hx - cab - focinho - 4, hy + cab * 0.9, 1);
      return;
    }
    const costas = quadro.dir === 0;
    const patas = (xs: readonly (readonly [number, number])[], tom: number, dy = 0) => {
      for (const [x, off] of xs) {
        const up = sobe(off) * 1.4;
        p(traco([[x * r, y0 + r * 0.3], [x * r * 1.08, -r * 0.16 - up + dy]], r * 0.36, r * 0.28), pelo, { relevo: 2, tom });
        p(disco(x * r * 1.08, -r * 0.14 - up + dy, r * 0.34, r * 0.22), claro, { relevo: 1.2, tom });
      }
    };
    const hy = costas ? y0 - r * 0.7 - pescoco * 0.7 : y0 - pescoco * 0.55 + r * 0.16 + (ataque < 0 ? 3 : 0);
    const cabeca = () => {
      for (const s of [-1, 1]) { chifrar(s * cab * 0.55, hy - cab * 0.6, s); orelhar(s * cab * 0.7, hy - cab * 0.5, s); }
      p(disco(0, hy, cab * 1.04, cab * 0.94), pelo, { relevo: cab * 0.45 });
      if (!costas) {
        if (ataque > 0) p(disco(0, hy + cab * 0.8, cab * 0.42, cab * 0.4), "#8a2030", { relevo: 1 });
        // Bicho de escama tem o focinho da cor do corpo e duas narinas.
        const escama = Boolean(o.barriga);
        p(disco(0, hy + cab * (escama ? 0.56 : 0.5) + focinho * 0.1, cab * (escama ? 0.72 : 0.56), cab * (escama ? 0.5 : 0.42)), escama ? pelo : claro, { relevo: 2, tom: escama ? 0.7 : 0 });
        if (escama) for (const s of [-1, 1]) p(disco(s * cab * 0.28, hy + cab * 0.5, cab * 0.11, cab * 0.09), BREU, SEM);
        else p(disco(0, hy + cab * 0.32, cab * 0.18, cab * 0.13), BREU, SEM);
        if (o.dentes) for (const s of [-1, 1]) p(tri([s * cab * 0.3 - 1, hy + cab * 0.78], [s * cab * 0.3 + 1, hy + cab * 0.78], [s * cab * 0.3, hy + cab * 0.78 + 3.4]), "#fff8e0", SEM);
        for (const s of [-1, 1]) { p(disco(s * cab * 0.44, hy - cab * 0.14, Math.max(1.3, cab * 0.2), Math.max(1.1, cab * 0.16)), olho, ACESO); p(disco(s * cab * 0.42, hy - cab * 0.14, Math.max(0.6, cab * 0.08), Math.max(0.9, cab * 0.14)), BREU, SEM); }
      }
      coroar(0, hy - cab * 0.7);
    };
    if (!costas) for (const s of [-1, 1]) asa(s, s * r * 0.5, 1);
    if (!costas) p(traco([[0, y0 - r * 0.3], [bate * 0.8 + r * 0.8, y0 - r - c.alta * 0.6]], c.r, c.r * (c.ponta ? 1 : 0.5)), c.cor ?? pelo, { relevo: 2 });
    if (costas) { p(traco([[0, y0 - r * 0.2], [0, hy]], r * 0.7, cab * 0.7), pelo, { relevo: 3 }); cabeca(); }
    patas([[-0.72, Math.PI], [0.72, 0]], costas ? -0.6 : -1.3, costas ? 0 : -r * 0.28);
    p(disco(0, y0, r * 1.12, r * 1.08), pelo, { relevo: r * 0.5 });
    if (!costas) p(disco(0, y0 + r * 0.4, r * 0.62, r * 0.6), o.barriga ?? claro, { relevo: 2, contorno: null, tom: -0.4 });
    if (o.crina) for (const s of [-1, -0.4, 0.4, 1]) p(tri([s * r * 0.8 - r * 0.2, y0 - r * 0.3], [s * r * 1.2, y0 - r * 1.2], [s * r * 0.8 + r * 0.24, y0 - r * 0.3]), o.crina, { relevo: 1.6 });
    if (costas) for (const s of [-1, 1]) asa(s, s * r * 0.4, 1);
    if (o.espinhos && costas) for (let i = 0; i < 4; i++) p(tri([-r * 0.2, y0 - r * 0.8 + i * r * 0.5], [0, y0 - r * 1.3 + i * r * 0.5], [r * 0.2, y0 - r * 0.8 + i * r * 0.5]), o.espinhos, { relevo: 1.4 });
    if (o.chamas) for (const x of costas ? [-r * 0.5, 0, r * 0.5] : [-r * 0.7, r * 0.7]) chama(x, y0 - r * 0.6, 1);
    patas([[-0.5, 0], [0.5, Math.PI]], 0);
    if (costas) { p(traco([[0, y0 + r * 0.3], [bate * 0.5, y0 + r * 0.3 + c.comp * 0.3], [bate * 1.2, Math.min(-2, y0 + r * 0.5 + c.comp * 0.55)]], c.r, c.r * (c.ponta ? 1 : 0.35)), c.cor ?? pelo, { relevo: 2 }); if (c.ponta) p(disco(bate * 1.2, Math.min(-2, y0 + r * 0.5 + c.comp * 0.55), c.r * 1.1), c.ponta, { relevo: 1.6, contorno: null }); }
    else { if (pescoco > r * 0.6) p(traco([[0, y0 - r * 0.3], [0, hy]], r * 0.6, cab * 0.7), pelo, { relevo: 3 }); cabeca(); }
    if (ataque > 0 && o.chamas && !costas) chama(0, hy + cab * 1.9, 1.1);
  };
}

type Besta = { celula: number; desenhar: (g: Gravura, lado: number, quadro: Quadro) => void };
const olhos = (p: Pintar, y: number, abertura: number, cor: string, t = 1.8, dir: Quadro["dir"] = 2) => { if (dir !== 0) for (const s of dir === 1 ? [-1.5, -0.1] : [-1, 1]) { p(disco(s * abertura, y, t, t * 1.2), cor, ACESO); p(disco(s * abertura - (dir === 1 ? 0.5 : 0), y, t * 0.45, t * 0.8), BREU, SEM); } };

export const BESTAS: Readonly<Record<string, Besta>> = {
  rato: { celula: 64, desenhar: quadrupede({ comp: 8, r: 6.4, alt: 4, cab: 5.4, focinho: 5, pescoco: 0, pelo: "#7a6a68", claro: "#d8a8a0", olho: "#ff4a3c", orelha: "redonda", cauda: { comp: 14, r: 1.3, alta: 2, cor: "#d8a0a0" }, dentes: true }) },
  "rei-rato": { celula: 128, desenhar: quadrupede({ comp: 19, r: 16, alt: 9, cab: 12, focinho: 11, pescoco: 5, pelo: "#5e5460", claro: "#d8a8a0", olho: "#ffd45a", orelha: "redonda", cauda: { comp: 26, r: 2.6, alta: 12, cor: "#d8a0a0" }, dentes: true, coroa: true, crina: "#8a2a3c" }) },
  lobo: { celula: 96, desenhar: quadrupede({ comp: 15, r: 8.6, alt: 13, cab: 7.4, focinho: 8, pescoco: 7, pelo: "#5c6480", claro: "#c8ccd8", olho: "#8fe0ff", orelha: "ponta", cauda: { comp: 16, r: 4, alta: -4, ponta: "#c8ccd8" }, dentes: true, crina: "#3e4460" }) },
  salamandra: { celula: 128, desenhar: quadrupede({ comp: 19, r: 9.4, alt: 5, cab: 8.4, focinho: 7, pescoco: 2, pelo: "#c23a2a", claro: "#ff9a3c", olho: "#fff0a0", cauda: { comp: 26, r: 5, alta: 6 }, dentes: true, chamas: true, barriga: "#ffb84a" }) },
  fafnir: { celula: 176, desenhar: quadrupede({ comp: 27, r: 17, alt: 13, cab: 11.4, focinho: 13, pescoco: 25, pelo: "#8a2434", claro: "#c8803a", olho: "#ffe95e", cauda: { comp: 36, r: 7, alta: 6 }, dentes: true, espinhos: "#3a2438", chifres: "#f0e2c0", asas: "#c0482a", barriga: "#e6ad4a" }) },
  morcego: {
    celula: 80,
    desenhar: (g, lado, m) => {
      const { p, ataque } = corpo(g, lado, m, 10);
      const [PELO, ASA] = ["#4a3a5a", "#7a3a56"];
      const bate = [0, -9, -5, 3, 9, 3, -5, -9, 0][m.mov === "parado" ? m.q * 4 : m.q % 9] ?? 0;
      const y = m.mov === "queda" ? -20 + m.q * 3 : -27 + Math.sin(m.q) * 1.4;
      for (const s of [-1, 1]) {
        p(tri([s * 3, y - 1], [s * 11, y - 8 + bate * 0.6], [s * 22, y - 4 + bate], [s * 19, y + 6 + bate * 0.7], [s * 14.5, y + 3 + bate * 0.4], [s * 11, y + 8], [s * 7, y + 4], [s * 3, y + 6]), ASA, { relevo: 2 });
        p(traco([[s * 3, y - 1], [s * 11, y - 8 + bate * 0.6], [s * 22, y - 4 + bate]], 1.1, 0.7), PELO, { relevo: 1 });
        p(traco([[s * 11, y - 8 + bate * 0.6], [s * 11, y + 7]], 0.6), PELO, SEM);
        p(tri([s * 1.4, y - 6], [s * 5.4, y - 14], [s * 6, y - 4]), PELO, { relevo: 1.4 });
      }
      p(disco(0, y + 1, 6.4, 7), PELO, { relevo: 3 });
      olhos(p, y - 1, 2.6, "#ff4a3c", 1.4, m.dir);
      if (m.dir !== 0) for (const x of [-1.6, 1.6]) p(tri([x - 0.9, y + 3], [x + 0.9, y + 3], [x, y + (ataque > 0 ? 7 : 5.6)]), "#fff8e0", SEM);
    },
  },
  alma: {
    celula: 80,
    desenhar: (g, lado, m) => {
      const { p, ataque } = corpo(g, lado, m, 6);
      const [VEU, FUNDO] = ["#b8d8ec", "#6a90c0"];
      const y = -9 + Math.sin(m.q * 0.9) * 1.6;
      const onda = (i: number) => Math.sin(m.q * 1.1 + i * 1.7) * 2.4;
      const tomba = m.dir === 1 ? 5 : 0;
      p(tri([-9 , y - 27], [-6, y - 36], [0, y - 39], [6, y - 36], [9, y - 27], [12 + tomba, y - 8], [13 + tomba, y + 2 + onda(0)], [8 + tomba, y - 3], [5 + tomba, y + 6 + onda(1)], [0 + tomba, y - 1], [-4 + tomba, y + 5 + onda(2)], [-8 + tomba * 0.6, y - 3], [-12, y + 1 + onda(3)], [-11, y - 10]), VEU, { relevo: 4 });
      for (const [x, a] of [[-4, 0], [3, 2], [8, 4]] as const) p(traco([[x, y - 18], [x + tomba * 0.7 + onda(a) * 0.3, y - 2]], 0.9), FUNDO, SEM);
      for (const s of m.dir === 1 ? [-1] : [-1, 1]) p(traco([[s * 8, y - 22], [s * 14, y - 18 - Math.max(0, ataque) * 8], [s * 16 - (ataque > 0 ? s * 4 : 0), y - 12 - Math.max(0, ataque) * 16]], 2.6, 1.4), VEU, { relevo: 1.8 });
      if (m.dir === 0) return;
      const x = m.dir === 1 ? -3 : 0;
      p(disco(x, y - 28, 6.4, 7.4), "#3a4a78", { relevo: 2, contorno: null });
      for (const s of [-1, 1]) p(disco(x + s * 2.7, y - 29.4, 1.6, 2.1), "#dffaff", ACESO);
      p(disco(x, y - 24, 1.6, ataque > 0 ? 3.4 : 1.8), BREU, SEM);
    },
  },
  limo: {
    celula: 80,
    desenhar: (g, lado, m) => {
      const { p, ataque, fase, anda } = corpo(g, lado, m, 9);
      const [COR, FUNDO] = ["#6abf3a", "#3f7a34"];
      const pulo = anda ? Math.sin(fase * 2) : m.mov === "parado" ? m.q * 0.5 : ataque;
      const [l, a] = [16 - pulo * 2.4, 13 + pulo * 3];
      p(disco(0, -3, l + 2, 5), FUNDO, { relevo: 2 });
      p(menos(disco(0, -a * 0.72, l, a), (_, y) => y - 0.5), COR, { relevo: 6, lustro: true });
      p(disco(3, -a * 0.6, l * 0.4, a * 0.34), FUNDO, { relevo: 3, contorno: null });
      for (const [x, y, r] of [[-7, -9, 1.8], [8, -14, 1.3], [-2, -17, 1.2], [10, -6, 1.6]] as const) p(disco(x, (y * a) / 13, r), "#d8ff8a", ACESO);
      p(traco([[-9, -a * 1.1], [-4, -a * 1.42]], 1.4, 0.8), "#f4ffd8", ACESO);
      if (m.dir === 0) return;
      olhos(p, -a * 0.86, 4.6, "#fff6c8", 2.4, m.dir);
      const x = m.dir === 1 ? -4 : 0;
      p(disco(x, -a * 0.48, 4, ataque > 0 ? 3.4 : 1), "#1f3a24", SEM);
    },
  },
  cogumelo: {
    celula: 80,
    desenhar: (g, lado, m) => {
      const { p, ataque, fase, anda } = corpo(g, lado, m, 5);
      const [CHAPEU, PE] = ["#b8344a", "#ecdcc0"];
      const [ginga, sobe] = [anda ? Math.sin(fase) * 1.6 : 0, (s: number) => (anda ? Math.max(0, Math.sin(fase) * s) * 3 : 0)];
      for (const s of [-1, 1]) p(disco(s * 5, -2 - sobe(s), 4.6, 3), "#8a5a3c", { relevo: 2 });
      p(juntas(traco([[0, -20], [0, -8]], 7.4, 9), disco(0, -8, 9.4, 6)), PE, { relevo: 4 });
      for (const s of [-1, 1]) p(traco([[s * 8, -13], [s * 13, -10 - Math.max(0, ataque) * 6]], 2.4, 2), PE, { relevo: 1.6 });
      const cx = ginga;
      p(menos(disco(cx, -19, 19, 16 + (ataque < 0 ? -3 : ataque * 2)), (_, y) => y + 19), CHAPEU, { relevo: 6 });
      p(disco(cx, -19, 18, 3.4), "#e8c8a0", { relevo: 1.4 });
      for (const [x, y, r] of [[-10, -25, 2.8], [2, -30, 3.4], [11, -24, 2.4], [-3, -23, 1.8]] as const) p(disco(cx + x, y, r, r * 0.8), "#fbf0dc", { relevo: 1.2, contorno: null });
      if (m.dir === 0) return;
      olhos(p, -13, 3.4, "#ffe07a", 1.7, m.dir);
      p(traco([[m.dir === 1 ? -6 : -2.6, -8.6], [m.dir === 1 ? -2 : 2.6, -8.6]], 0.8), BREU, SEM);
    },
  },
  escaravelho: {
    celula: 96,
    desenhar: (g, lado, m) => {
      const { p, ataque, fase, anda } = corpo(g, lado, m, 9);
      const [CASCO, OURO, PATA] = ["#2f6fb0", "#e6ad3c", "#2a2444"];
      const passo = (i: number) => (anda ? Math.sin(fase + i * 2.1) * 2.6 : 0);
      if (m.dir === 1) {
        for (let i = 0; i < 3; i++) p(traco([[-9 + i * 9, -10], [-12 + i * 11 + passo(i), -8], [-14 + i * 13 + passo(i), 0]], 1.9, 1.1), PATA, { relevo: 1.2 });
        p(menos(disco(4, -8, 19, 17), (_, y) => y + 5), CASCO, { relevo: 6, lustro: true });
        p(traco([[-8, -19], [6, -24], [20, -12]], 0.9), OURO, SEM);
        p(traco([[-13, -7], [22, -7]], 1.6), OURO, { relevo: 1.2 });
        p(disco(-16, -11, 7, 6.4), "#24528a", { relevo: 3, lustro: true });
        p(traco([[-20, -14], [-27, -20 - Math.max(0, ataque) * 5], [-26, -27]], 2.6, 1), OURO, { relevo: 1.6, lustro: true });
        p(disco(-19, -11.6, 1.6), "#ff5a3c", ACESO);
        return;
      }
      const vira = m.dir === 0 ? -1 : 1;
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p(traco([[s * 10, -16 + i * 5], [s * 19, -18 + i * 6 + passo(i + s)], [s * 21, -9 + i * 5 + passo(i + s)]], 1.8, 1), PATA, { relevo: 1.2 });
      const cabeca = () => { p(disco(0, -14 + vira * 12, 8.4, 6), "#24528a", { relevo: 3, lustro: true }); for (const s of [-1, 1]) p(traco([[s * 3, -14 + vira * 15], [s * 7, -14 + vira * (20 + Math.max(0, ataque) * 4)], [s * 3, -14 + vira * (23 + Math.max(0, ataque) * 4)]], 2, 0.9), OURO, { relevo: 1.4, lustro: true }); if (vira > 0) for (const s of [-1, 1]) p(disco(s * 4.6, -1, 1.5), "#ff5a3c", ACESO); };
      if (vira < 0) cabeca();
      p(disco(0, -15, 15, 15), CASCO, { relevo: 6, lustro: true });
      p(traco([[0, -28], [0, -3]], 0.9), OURO, SEM);
      p(arco(0, -15 + vira * 16, 13, vira > 0 ? 205 : 25, vira > 0 ? 335 : 155, 1.1), OURO, SEM);
      if (m.dir === 0) p(disco(0, -14, 4, 4), OURO, { relevo: 2, lustro: true });
      if (vira > 0) cabeca();
    },
  },
  caranguejo: {
    celula: 96,
    desenhar: (g, lado, m) => {
      const { p, ataque, fase, anda } = corpo(g, lado, m, 6);
      const [CASCO, CLARO] = ["#d8482c", "#ffb07a"];
      const passo = (i: number) => (anda ? Math.sin(fase + i * 1.8) * 2.4 : 0);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p(traco([[s * 11, -10 + i], [s * (20 + i), -14 + i * 4 + passo(i + s)], [s * (23 - i * 3), 0]], 2, 1), CASCO, { relevo: 1.4, tom: -0.8 });
      const garra = (s: number) => {
        const sobe = Math.max(0, ataque) * 6 - Math.min(0, ataque) * 9;
        const [x, y] = [s * 23, -23 - sobe];
        p(traco([[s * 12, -14], [s * 21, -15 - sobe * 0.4], [x, y]], 2.8, 2.6), CASCO, { relevo: 1.6 });
        p(menos(disco(x, y - 5, 7, 8), tri([x - 2, y - 5], [x - 3 - s, y - 15], [x + 3 - s, y - 15])), CASCO, { relevo: 3, lustro: true });
      };
      if (m.dir === 0) for (const s of [-1, 1]) garra(s);
      p(disco(0, -12, 17, 11), CASCO, { relevo: 5, lustro: true });
      p(disco(0, -7, 12, 4), CLARO, { relevo: 2, contorno: null });
      for (const [x, y] of [[-8, -16], [0, -19], [8, -16]] as const) p(disco(x, y, 1.8), CLARO, { relevo: 1.2, contorno: null });
      p(tri([-8, -21], [-9, -29], [-4.6, -25], [0, -31], [4.6, -25], [9, -29], [8, -21]), "#e6ad3c", { relevo: 1.8, lustro: true });
      if (m.dir !== 0) {
        const dx = m.dir === 1 ? -4 : 0;
        for (const s of [-1, 1]) { p(traco([[dx + s * 5, -16], [dx + s * 5.6, -22]], 1.1), CASCO, { relevo: 1 }); p(disco(dx + s * 5.6, -23, 2.4), "#fff8e0", { relevo: 1.2 }); p(disco(dx + s * 5.6 - (m.dir === 1 ? 0.8 : 0), -23, 1.1), BREU, SEM); }
        p(traco([[dx - 3, -7], [dx + 3, -7]], 0.8), BREU, SEM);
        for (const s of [-1, 1]) garra(s);
      }
    },
  },
  estrela: {
    celula: 80,
    desenhar: (g, lado, m) => {
      const { p, ataque } = corpo(g, lado, m, 6);
      const y = m.mov === "queda" ? -22 + m.q * 3 : -25 + Math.sin(m.q * 0.9) * 2;
      const [giro, t] = [m.q * 9 - 90, 1 + Math.max(0, ataque) * 0.25 - Math.max(0, -ataque) * 0.15];
      // Rastro que ficou para trás na queda.
      for (const [dx, dy, r] of m.dir === 1 ? [[13, -7, 4], [20, -12, 2.6], [26, -16, 1.6]] as const : m.dir === 0 ? [[0, 14, 4], [2, 20, 2.4]] as const : [[4, -16, 4], [8, -23, 2.6], [11, -29, 1.6]] as const) p(disco(dx, y + dy, r), "#9a8aff", ACESO);
      p(estrela(0, y, 17 * t, 8 * t, 5, giro), "#ffd45a", { relevo: 5, lustro: true });
      p(estrela(0, y, 9 * t, 5 * t, 5, giro + 36), "#fff4c0", ACESO);
      if (m.dir !== 0) { olhos(p, y - 0.6, 3.4, "#3a2a6a", 1.7, m.dir); p(disco(m.dir === 1 ? -3 : 0, y + 4, 1.8, ataque > 0 ? 2.4 : 0.8), BREU, SEM); }
    },
  },
  serpente: {
    celula: 96,
    desenhar: (g, lado, m) => {
      const { p, ataque, fase, anda } = corpo(g, lado, m, 9);
      const [COR, VENTRE] = ["#2f9a6a", "#e8d06a"];
      const PLUMAS = ["#d8344a", "#ffb43c", "#3f8fe0"] as const;
      const o = (i: number) => Math.sin((anda ? fase : m.q * 0.8) + i) * 3;
      const lateral = m.dir === 1;
      // O corpo enrolado no chão e o pescoço que se ergue.
      p(traco([[lateral ? 26 : 16 + o(3), -5], [lateral ? 18 : 4, -4 + o(0) * 0.4], [lateral ? 8 : -12, -7], [lateral ? -2 : -6, -11]], 3, 6.6), COR, { relevo: 3 });
      p(traco([[14, -9], [0, -5 + o(1) * 0.3], [-13, -9]], 6, 6.4), COR, { relevo: 3, tom: -0.4 });
      for (const [i, x] of [-10, -4, 2, 8].entries()) p(disco(x, -8 - (i % 2), 1.8), PLUMAS[i % 3] ?? "#fff", SEM);
      const [hx, hy] = lateral ? [-11 - Math.max(0, ataque) * 6, -38 + (ataque < 0 ? 5 : 0) + o(0) * 0.4] : [o(0) * 0.6, -38 + (ataque < 0 ? 5 : Math.max(0, ataque) * 7)];
      p(traco([[0, -9], [lateral ? 9 : 4 + o(2), -20], [hx, hy]], 6.6, 5), COR, { relevo: 3 });
      if (m.dir !== 0) p(traco([[lateral ? -3 : 0, -11], [lateral ? 5 : 3 + o(2), -20], [hx + (lateral ? 1 : 0), hy + 6]], 2.6, 2.2), VENTRE, { relevo: 1.6, contorno: null });
      const plumas = lateral ? [150, 120, 90, 60, 30, 0, -30] : [-170, -140, -110, -90, -70, -40, -10, 20, 160];
      plumas.forEach((graus, i) => { const a = ((lateral ? -graus * 0.9 + 40 : graus) * Math.PI) / 180; p(traco([[hx, hy], [hx + Math.cos(a) * 15, hy + Math.sin(a) * 14]], 3, 1.4), PLUMAS[i % 3] ?? "#fff", { relevo: 1.4 }); });
      p(disco(hx, hy, 7.4, 6.8), COR, { relevo: 3 });
      if (lateral) {
        p(traco([[hx - 3, hy + 1], [hx - 13, hy + 2]], 4.4, 3), COR, { relevo: 2 });
        if (ataque > 0) p(traco([[hx - 3, hy + 5], [hx - 11, hy + 8]], 2.6, 1.6), VENTRE, { relevo: 1.4 });
        p(traco([[hx - 15, hy + 4], [hx - 20, hy + 5]], 0.7), "#d8344a", SEM);
        p(disco(hx - 3, hy - 1.6, 2, 1.7), "#fff0a0", ACESO); p(disco(hx - 3.4, hy - 1.6, 0.8, 1.4), BREU, SEM);
      } else if (m.dir === 2) {
        p(disco(0 + hx, hy + 4, 5, 4), COR, { relevo: 2, tom: 0.5 });
        for (const s of [-1, 1]) { p(disco(hx + s * 4, hy - 1.4, 2, 1.7), "#fff0a0", ACESO); p(disco(hx + s * 3.8, hy - 1.4, 0.8, 1.4), BREU, SEM); p(tri([hx + s * 2 - 0.8, hy + 6], [hx + s * 2 + 0.8, hy + 6], [hx + s * 2, hy + 9.4]), "#fff8e0", SEM); }
        p(traco([[hx, hy + 7.6], [hx, hy + 12]], 0.7), "#d8344a", SEM);
      }
    },
  },
};
