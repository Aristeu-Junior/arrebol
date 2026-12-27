import type { Aparencia, NomeDeHabilidade, NomeDeItem } from "@arrebol/shared";
import { desenharArma as arma, type NomeDeArma } from "./armas.ts";
import { ICONES_NOVOS } from "./iconesNovos.ts";
import { arco, disco, estrela, type Forma, Gravura, juntas, menos, poligono, type Ponto, posta, traco } from "./gravura.ts";

export type NomeDeIcone = NomeDeHabilidade | "esquiva" | "aparar" | "pulo" | "talento" | "combo" | "vazio" | NomeDeTalento;
/** Os talentos que não mexem em habilidade nenhuma, pelo que ligam. */
export type NomeDeTalento =
  | "t-vida" | "t-dano" | "t-devolve" | "t-rouba" | "t-acuado" | "t-dor" | "t-acumula" | "t-comum" | "t-contra" | "t-critico" | "t-costas" | "t-esquivar" | "t-derrubar" | "t-finaliza"
  | "t-elemento" | "t-cura" | "t-passo" | "t-marcas";
export const LADO_DO_ICONE = 40;
export const LADO_DA_COISA = 20;

export const [ACO, OURO, OSSO, BREU] = ["#aeb7cf", "#e0a83e", "#e8dfc6", "#150d24"];

/** Flecha que aponta para cima, em volta de (0, 0). */
export function flecha(g: Gravura, x: number, y: number, graus: number, { haste = "#a06a3a", ponta = ACO, pena = "#d8d2c4", vezes = 1 } = {}) {
  const p = (f: Forma) => posta(f, x, y, graus, vezes);
  g.forma(p(traco([[0, 14], [0, -9]], 0.95)), haste, { relevo: 1 });
  for (const s of [-1, 1]) g.forma(p(poligono([0.6 * s, 8], [4 * s, 12], [4 * s, 17], [0.6 * s, 14])), pena, { relevo: 1.2, tom: s });
  g.forma(p(poligono([0, -16], [4, -7], [0, -9], [-4, -7])), ponta, { relevo: 2, lustro: true });
}

export function chama(g: Gravura, x: number, y: number, alto: number, graus = 0, cor = "#f0642a") {
  const v = alto / 20;
  const lingua = (k: number) => posta(poligono([-6 * k, 4 * k], [-7 * k, -2 * k], [-3 * k, -7 * k], [-2 * k, -15 * k], [3 * k, -8 * k], [4 * k, -11 * k], [7 * k, -2 * k], [5 * k, 4 * k], [0, 7 * k]), x, y, graus, v);
  g.forma(lingua(1), cor, { aceso: true, relevo: 4 }).forma(lingua(0.62), "#ffb53a", { aceso: true, contorno: null, relevo: 3 }).forma(lingua(0.32), "#fff2b0", { aceso: true, contorno: null });
}

export const gota = (x: number, y: number, v = 1, graus = 0) => posta(juntas(disco(0, 2, 4.4), poligono([0, -7], [4, 0.4], [-4, 0.4])), x, y, graus, v);
export const cristal = (x: number, y: number, graus: number, v = 1) => posta(poligono([0, -13], [4, -4], [3, 9], [0, 12], [-3, 9], [-4, -4]), x, y, graus, v);
export const raio = (x: number, y: number, v = 1, graus = 0) => posta(poligono([3, -16], [-8, 2], [-1.5, 2], [-5, 16], [8, -4], [1.5, -4], [7, -16]), x, y, graus, v);
export const nuvem = (x: number, y: number, v = 1) => posta(juntas(disco(-8, 2, 6), disco(0, -2, 8), disco(8, 2, 6.5), traco([[-9, 5], [9, 5]], 3.4)), x, y, 0, v);
export const escudo = (x: number, y: number, v = 1) => posta(poligono([-11, -12], [0, -14], [11, -12], [11, 0], [7, 9], [0, 15], [-7, 9], [-11, 0]), x, y, 0, v);

export function caveira(g: Gravura, x: number, y: number, v: number, cor: string, olhos = BREU) {
  const p = (f: Forma) => posta(f, x, y, 0, v);
  g.forma(p(juntas(disco(0, -3, 10, 9.5), poligono([-6, 2], [6, 2], [5, 11], [-5, 11]))), cor, { relevo: 4 });
  for (const s of [-1, 1]) g.forma(p(disco(4.2 * s, -2, 3, 3.4)), olhos, { contorno: null, aceso: olhos !== BREU });
  g.forma(p(poligono([0, 2], [1.6, 5], [-1.6, 5])), BREU, { contorno: null });
  for (const d of [-2.4, 0.6]) g.forma(p(traco([[d + 0.9, 8], [d + 0.9, 11]], 0.55)), BREU, { contorno: null });
}

/** Uma nota musical com a haste para cima. */
export function nota(g: Gravura, x: number, y: number, v: number, cor: string, dupla = false) {
  const p = (f: Forma) => posta(f, x, y, 0, v);
  if (dupla) {
    g.forma(p(poligono([-6, -11], [8, -14], [8, -9], [-6, -6])), cor);
    g.forma(p(traco([[-5.2, -8], [-5.2, 7]], 1.2)), cor).forma(p(traco([[7, -11], [7, 4]], 1.2)), cor);
    g.forma(p(posta(disco(0, 0, 4.4, 3.4), -8.4, 8, -20)), cor, { lustro: true }).forma(p(posta(disco(0, 0, 4.4, 3.4), 3.8, 5, -20)), cor, { lustro: true });
  } else {
    g.forma(p(traco([[2, -12], [2, 6]], 1.3)), cor);
    g.forma(p(poligono([2, -13], [9, -8], [10, -1], [7, -4], [2, -6])), cor);
    g.forma(p(posta(disco(0, 0, 5, 3.8), -1.6, 7, -20)), cor, { lustro: true });
  }
}

/** Figura encapuzada, de meio corpo. */
export function vulto(g: Gravura, x: number, y: number, v: number, cor: string, olhos: string | null = "#ffe45e") {
  const p = (f: Forma) => posta(f, x, y, 0, v);
  g.forma(p(poligono([0, -14], [7, -8], [8, 0], [13, 14], [-13, 14], [-8, 0], [-7, -8])), cor, { relevo: 4 });
  g.forma(p(disco(0, -4, 4.6, 5.4)), BREU, { contorno: null });
  if (olhos) for (const s of [-1, 1]) g.forma(p(disco(1.9 * s, -4, 1.1)), olhos, { contorno: null, aceso: true });
}

const DESENHOS: Readonly<Record<NomeDeIcone, (g: Gravura) => void>> = {
  soco(g) {
    g.fundo("#d08a4a", "#3a1a2a", "raios");
    g.forma(poligono([8, 14], [28, 11], [32, 17], [31, 28], [26, 31], [10, 30], [7, 24]), "#d99a70", { relevo: 5 });
    for (const y of [16, 20.5, 25]) g.forma(traco([[25, y], [31, y]], 0.6), "#7a4030", { contorno: null });
    g.forma(poligono([2, 16], [9, 15], [9, 30], [2, 31]), "#8a3b2a");
  },
  "golpe-de-brasa"(g) {
    g.fundo("#a83a1c", "#200a14", "brasas");
    chama(g, 20, 21, 30);
    for (const d of [-9, 0, 9]) g.forma(traco([[13 + d, 6], [18 + d, 20], [16 + d, 35]], 0.5, 1.8), "#fff2b0", { aceso: true });
  },
  // ---- Guardião
  "corte-de-espada"(g) {
    g.fundo("#6f86b8", "#1c1c3a", "riscos");
    g.forma(arco(14, 28, 20, -100, 10, 0.6, 3), "#eef4ff", { aceso: true, contorno: null });
    arma(g, "espada", 20, 20, 45, 1.12);
  },
  investida(g) {
    g.fundo("#e09a4a", "#4a1a2a", "riscos");
    for (const [x, y, l] of [[2, 9, 14], [1, 18, 9], [3, 31, 12], [8, 36, 10]] as const) g.forma(traco([[x, y], [x + l, y - l * 0.3]], 1.3, 0.3), "#fff0c0", { aceso: true, contorno: null });
    g.forma(escudo(26, 20, 1), "#a8362e", { relevo: 3 }).forma(escudo(26, 20, 0.66), OURO, { relevo: 2 });
    arma(g, "espada", 13, 23, 74, 0.86);
  },
  "golpe-de-escudo"(g) {
    g.fundo("#ffd45a", "#5a2a1a", "raios", [29, 11]);
    g.forma(estrela(29, 11, 13, 5, 8), "#fff3a8", { aceso: true });
    g.forma(posta(escudo(0, 0), 16, 23, -18), "#7c8aa8", { relevo: 3, lustro: true }).forma(posta(escudo(0, 0, 0.7), 16, 23, -18), "#a8362e", { relevo: 2.4 });
    g.forma(disco(16, 22, 3.6), OURO, { lustro: true });
  },
  muralha(g) {
    g.fundo("#7ba4e0", "#1c2450", "chao");
    for (const [y, xs] of [[13, [2, 13.5, 25]], [21.5, [-4, 7.5, 19, 30.5]], [30, [2, 13.5, 25]]] as const) {
      for (const x of xs) g.forma(poligono([x, y], [x + 10.6, y], [x + 10.6, y + 7.6], [x, y + 7.6]), "#8b93ad", { relevo: 1.8, tom: ((x * 7) % 3) * 0.4 - 0.4 });
    }
    for (const x of [2, 15.5, 29]) g.forma(poligono([x, 5], [x + 8, 5], [x + 8, 12], [x, 12]), "#a2abc6", { relevo: 1.8 });
  },
  redemoinho(g) {
    g.fundo("#8fa8d0", "#1a2040", "espiral");
    for (const a of [0, 120, 240]) g.forma(arco(20, 20, 15, a, a + 92, 0.4, 3.4), "#f2f6ff", { aceso: true });
    for (const a of [30, 150, 270]) arma(g, "espada", 20 + Math.sin((a * Math.PI) / 180) * 7, 20 - Math.cos((a * Math.PI) / 180) * 7, a, 0.5);
    g.forma(disco(20, 20, 3), OURO, { lustro: true });
  },
  "grito-de-guerra"(g) {
    g.fundo("#ff9a4a", "#4a1420", "ondas", [10, 24]);
    // Trompa de guerra, com as ondas saindo da boca dela.
    g.forma(poligono([4, 31], [8, 34], [20, 27], [30, 18], [35, 6], [22, 8], [15, 18]), OSSO, { relevo: 5 });
    g.forma(posta(disco(0, 0, 8.4, 3.6), 29, 8, -28), "#4a2a20").forma(traco([[13, 21], [19, 28]], 1.7), OURO, { lustro: true }).forma(traco([[21, 11], [29, 20]], 1.7), OURO, { lustro: true });
    g.forma(traco([[4, 31], [7, 34]], 1.6), OURO);
  },
  estandarte(g) {
    g.fundo("#86b0f0", "#1c2450", "chao");
    g.forma(traco([[10, 3], [10, 38]], 1.5), "#8a5530", { relevo: 1.5 }).forma(disco(10, 3.6, 2.4), OURO, { lustro: true });
    g.forma(poligono([11.5, 6], [22, 8], [35, 5], [31, 14.5], [35, 24], [22, 27], [11.5, 25]), "#3a5cc4", { relevo: 4 });
    g.forma(estrela(21, 16, 6.4, 2.8, 5), OURO, { relevo: 2, contorno: null });
  },
  terremoto(g) {
    g.fundo("#e0964a", "#3a1c1c", "brasas");
    g.forma(poligono([0, 25], [9, 21], [17, 26], [24, 22], [33, 26], [40, 22], [40, 40], [0, 40]), "#7a4c30", { relevo: 4 });
    g.forma(poligono([18, 24], [22, 24], [20, 29], [26, 33], [21, 40], [15, 40], [19, 34], [14, 30]), "#ffb03a", { aceso: true, contorno: BREU });
    for (const [x, y, r, a] of [[8, 12, 5, 20], [20, 7, 6.4, 50], [32, 13, 4.6, 10]] as const) g.forma(posta(poligono([-1, -1], [0.6, -1.1], [1.1, 0.2], [0.3, 1], [-0.9, 0.8]), x, y, a, r), "#a06c48", { relevo: 3 });
  },
  vinganca(g) {
    g.fundo("#ff6a4a", "#3a0c20", "raios");
    const coracao = juntas(disco(13.5, 15, 7.6), disco(26.5, 15, 7.6), poligono([6.6, 18], [33.4, 18], [20, 35]), disco(20, 18, 7));
    g.forma(coracao, "#b81c38", { relevo: 6, lustro: true });
    g.forma(poligono([21, 6], [15, 17], [22, 21], [16, 35], [25, 20], [19, 16], [25, 7]), "#ffe07a", { aceso: true });
    for (const s of [-1, 1]) arma(g, "adaga", 20 + 14 * s, 27, 45 * s, 0.6);
  },
  // ---- Lâmina
  "corte-de-cimitarra"(g) {
    g.fundo("#a070d8", "#20123c", "riscos");
    g.forma(arco(24, 26, 19, 150, 262, 0.5, 3), "#ead8ff", { aceso: true, contorno: null });
    arma(g, "cimitarra", 19, 20, 32, 1.12);
  },
  "passo-sombrio"(g) {
    g.fundo("#6a4aa8", "#120a26", "riscos");
    vulto(g, 9, 23, 0.8, "#3a2860", null);
    vulto(g, 18, 22, 0.95, "#5a3e92", null);
    vulto(g, 28, 21, 1.1, "#8a62cc", "#ffffff");
  },
  "leque-de-facas"(g) {
    g.fundo("#d8b070", "#33182a", "raios", [20, 38]);
    for (const [a, x, y] of [[-42, 7, 22], [42, 33, 22], [0, 20, 17]] as const) arma(g, "adaga", x, y, a, 1.12);
  },
  "lamina-envenenada"(g) {
    g.fundo("#6cb848", "#12261c", "ondas", [30, 30]);
    arma(g, "adaga", 17, 18, 40, 1.4, { lamina: "#8fdc5a", enfeite: "#7a4fb0" });
    for (const [x, y, v] of [[31, 17, 0.8], [33, 29, 1.05], [23, 32, 0.7]] as const) g.forma(gota(x, y, v), "#7fe03a", { lustro: true });
  },
  execucao(g) {
    g.fundo("#c83a3a", "#1e0a1a", "liso");
    caveira(g, 10, 27, 0.72, "#d8cbb0", "#ff5a3a");
    arma(g, "machado", 24, 19, 24, 1.08);
  },
  "sede-de-sangue"(g) {
    g.fundo("#8a1830", "#1c0614", "ondas");
    g.forma(gota(20, 21, 2), "#c41834", { relevo: 7, lustro: true });
    // Presas mordendo a gota.
    for (const s of [-1, 1]) g.forma(poligono([20 + 4 * s, 3], [20 + 13 * s, 3], [20 + 8 * s, 17]), OSSO, { relevo: 3 });
    g.forma(poligono([2, 0], [38, 0], [36, 5], [4, 5]), "#5a1020");
  },
  "nuvem-toxica"(g) {
    g.fundo("#4f8a30", "#101f18", "espiral");
    g.forma(nuvem(20, 27, 1.15), "#4a8a2c", { relevo: 7 }).forma(nuvem(23, 21, 0.8), "#82cc48", { relevo: 6 });
    caveira(g, 20, 16, 0.92, "#d2f2a0", "#23401a");
  },
  "corte-rubro"(g) {
    g.fundo("#d83048", "#260814", "espiral");
    g.forma(arco(20, 20, 14, 130, 400, 0.6, 4.2), "#ff3a54", { aceso: true });
    g.forma(arco(20, 20, 12.6, 190, 390, 0.3, 1.5), "#ffe0e4", { aceso: true, contorno: null });
    arma(g, "cimitarra", 20, 20, -32, 0.72);
    for (const [x, y] of [[7, 8], [34, 33]] as const) g.forma(gota(x, y, 0.7), "#e02040", { lustro: true });
  },
  fumaca(g) {
    g.fundo("#7a6ab0", "#14102a", "estrelas");
    for (const [x, y, v, cor] of [[13, 30, 0.9, "#4a4070"], [29, 28, 0.95, "#5a4e88"]] as const) g.forma(nuvem(x, y, v), cor, { relevo: 6 });
    vulto(g, 20, 18, 1, "#2e2450");
    g.forma(nuvem(20, 35, 1.05), "#8478b8", { relevo: 6 });
  },
  // ---- Caçador
  flecha(g) {
    g.fundo("#8ab05a", "#1e2c20", "riscos");
    arma(g, "arco", 17, 23, 45, 1.05);
    flecha(g, 22, 18, 45, { vezes: 1.02 });
  },
  "flecha-de-gelo"(g) {
    g.fundo("#8fdcff", "#14305a", "raios", [29, 11]);
    flecha(g, 17, 23, 45, { haste: "#6fb8e0", ponta: "#c8f2ff", pena: "#e8faff", vezes: 1.05 });
    for (const [a, v] of [[20, 0.6], [70, 0.6], [45, 0.86]] as const) g.forma(cristal(29, 11, a, v), "#9fe6ff", { lustro: true });
    g.faisca(9, 10, 3, "#ffffff").faisca(33, 29, 3, "#ffffff");
  },
  "salto-de-tres-flechas"(g) {
    g.fundo("#d8c060", "#2c2a1c", "raios", [20, 40]);
    flecha(g, 9, 18, -34, { vezes: 0.95 });
    flecha(g, 31, 18, 34, { vezes: 0.95 });
    flecha(g, 20, 17, 0, { ponta: "#ffd45a", pena: "#e05a3a", vezes: 1.1 });
  },
  armadilha(g) {
    g.fundo("#a88a5a", "#221a1c", "chao");
    g.forma(menos(disco(20, 26, 16, 9), disco(20, 26, 12, 6)), "#6e7690", { relevo: 2 });
    for (const [x, y, h] of [[6, 24, 11], [12, 20, 14], [20, 18.5, 15], [28, 20, 14], [34, 24, 11]] as const) g.forma(poligono([x - 3, y], [x + 3, y], [x, y - h]), ACO, { lustro: true });
    for (const [x, y, h] of [[10, 33, 9], [20, 35.5, 9], [30, 33, 9]] as const) g.forma(poligono([x - 3, y], [x + 3, y], [x, y - h]), "#8a93ae", { lustro: true });
    g.forma(disco(20, 27, 4, 2.6), "#d23a2a");
  },
  "chuva-de-espinhos"(g) {
    g.fundo("#a8dc70", "#17301e", "chao");
    g.forma(menos(disco(20, 32, 17, 6), disco(20, 32, 14, 4)), "#d6ff9a", { aceso: true });
    for (const [x, y, v] of [[8, 13, 0.85], [20, 18, 1.15], [32, 12, 0.85], [14, 5, 0.6], [27, 4, 0.6]] as const) g.forma(posta(poligono([-3, -12], [3, -12], [1.6, 0], [0, 12], [-1.6, 0]), x, y, 0, v), "#4f9a3a", { relevo: 2 });
  },
  "olho-de-aguia"(g) {
    g.fundo("#f0b84a", "#3a1c1a", "raios");
    g.forma(poligono([1, 21], [11, 11], [24, 9], [39, 19], [30, 29], [14, 30]), OSSO, { relevo: 4 });
    g.forma(disco(21, 20, 8.6), "#e8841c", { relevo: 5 }).forma(disco(21, 20, 4), BREU, { contorno: null });
    g.faisca(18, 16, 2, "#ffffff");
    g.forma(poligono([1, 14], [14, 4], [38, 9], [39, 14], [24, 10], [10, 12], [3, 19]), "#6a3e24", { relevo: 3 });
  },
  "flecha-serpente"(g) {
    g.fundo("#5a9a58", "#102420", "espiral", [28, 12]);
    g.forma(traco([[3, 36], [12, 35], [15, 28], [8, 22], [10, 14], [19, 14], [24, 18]], 1.4, 3.4), "#5fb83a", { relevo: 3 });
    g.forma(posta(poligono([-6, 5], [-7, -2], [-3, -10], [3, -10], [7, -2], [6, 5], [0, 8]), 28, 12, 45), "#84dc4a", { relevo: 4 });
    for (const [x, y] of [[26, 8], [32, 14]] as const) g.forma(disco(x, y, 1.6), "#ffe03a", { aceso: true });
    g.forma(traco([[33, 7], [37, 3], [39, 4]], 0.7), "#ff4a5a", { aceso: true, contorno: null }).forma(traco([[37, 3], [36, 1]], 0.7), "#ff4a5a", { aceso: true, contorno: null });
  },
  "flecha-rubra"(g) {
    g.fundo("#b02840", "#200a18", "ondas", [12, 28]);
    flecha(g, 22, 17, 45, { haste: "#7a1828", ponta: "#ff4a5e", pena: "#ffb0ba", vezes: 1.2 });
    g.forma(gota(10, 11, 1.1), "#e02040", { lustro: true }).forma(gota(33, 31, 0.9), "#e02040", { lustro: true });
  },
  rede(g) {
    g.fundo("#6a90b0", "#162236", "liso");
    for (const d of [-12, -6, 0, 6, 12]) {
      const folga = Math.abs(d) * 0.35;
      g.forma(traco([[20 + d, 4 + folga], [20 + d * 1.15, 20], [20 + d, 36 - folga]], 0.75), "#e0b878", { contorno: null });
      g.forma(traco([[4 + folga, 20 + d], [20, 20 + d * 1.15], [36 - folga, 20 + d]], 0.75), "#c89a58", { contorno: null });
    }
    g.forma(menos(disco(20, 20, 17), disco(20, 20, 15)), "#8a5a30", { relevo: 1.4 });
    for (const a of [0, 60, 120, 180, 240, 300]) g.forma(disco(20 + Math.cos((a * Math.PI) / 180) * 16, 20 + Math.sin((a * Math.PI) / 180) * 16, 2.7), "#7c869e", { lustro: true });
  },
  // ---- Mago
  faisca(g) {
    g.fundo("#5a62c8", "#141238", "estrelas");
    arma(g, "cajado", 14, 25, 28, 0.95, { enfeite: "#ffe45e" });
    g.brilho(27, 12, 12, "#fff3a0", 0.9).forma(raio(28, 13, 0.62, 10), "#ffe45e", { aceso: true });
    g.faisca(35, 25, 3).faisca(14, 7, 2);
  },
  "lanca-de-gelo"(g) {
    g.fundo("#4a9ae0", "#0e1e4a", "riscos");
    g.forma(posta(poligono([0, -19], [6, -6], [4, 6], [1.5, 20], [-1.5, 20], [-4, 6], [-6, -6]), 21, 19, 45, 1.05), "#7fd4ff", { relevo: 5, lustro: true });
    g.forma(posta(poligono([0, -17], [2.4, -5], [0, 12]), 21, 19, 45, 1.05), "#e8fbff", { contorno: null, relevo: 2 });
    for (const [x, y, a] of [[10, 12, 20], [30, 31, 70]] as const) g.forma(cristal(x, y, a, 0.42), "#c0f0ff", { lustro: true });
  },
  clarao(g) {
    g.fundo("#fff0a0", "#a0602a", "raios");
    g.forma(estrela(20, 20, 19, 8, 12), "#ffc83a", { aceso: true, relevo: 6 }).forma(disco(20, 20, 8), "#fff6c8", { aceso: true, contorno: null, relevo: 5 });
  },
  "corrente-de-raios"(g) {
    g.fundo("#4a4ab0", "#0e0c30", "estrelas");
    g.forma(traco([[4, 6], [14, 14], [10, 19], [23, 23], [19, 28], [35, 35]], 2, 1.6), "#ffe45e", { aceso: true });
    g.forma(traco([[14, 14], [27, 7]], 1.1, 0.5), "#b8c8ff", { aceso: true, contorno: null }).forma(traco([[23, 23], [35, 18]], 1.1, 0.5), "#b8c8ff", { aceso: true, contorno: null });
    for (const [x, y, r] of [[5, 7, 4], [28, 7, 3], [35, 18, 3], [35, 34, 4]] as const) g.brilho(x, y, r * 2.4, "#fffbe0").forma(disco(x, y, r), "#fff3a0", { aceso: true });
  },
  "passo-do-vento"(g) {
    g.fundo("#a8e4e8", "#1c4458", "ondas", [34, 30]);
    g.forma(juntas(traco([[2, 13], [24, 13]], 1.4, 1.9), arco(24, 8.5, 4.6, 90, -170, 1.9, 0.8)), "#f0ffff", { aceso: true });
    g.forma(juntas(traco([[6, 21], [32, 21]], 1.2, 2.1), arco(32, 26, 5, -90, 160, 2.1, 0.8)), "#c8f4ff", { aceso: true });
    g.forma(juntas(traco([[1, 29], [17, 29]], 1.1, 1.8), arco(17, 33, 4, -90, 150, 1.8, 0.8)), "#e4fdff", { aceso: true });
  },
  meteoro(g) {
    g.fundo("#ff8a3a", "#30101c", "brasas");
    g.forma(poligono([39, 0], [34, 17], [24, 30], [8, 34], [4, 24], [11, 13], [24, 5]), "#e8481c", { aceso: true, relevo: 6 });
    g.forma(poligono([35, 5], [29, 17], [21, 26], [10, 28], [10, 20], [17, 13], [26, 8]), "#ffb03a", { aceso: true, contorno: null, relevo: 4 });
    g.forma(posta(poligono([-9, -3], [-3, -9], [6, -8], [10, 0], [7, 8], [-2, 10], [-9, 5]), 13, 26, 0, 1.05), "#6a3a30", { relevo: 5 });
    for (const [x, y, r] of [[10, 23, 2.4], [16, 29, 1.8], [17, 21, 1.5]] as const) g.forma(disco(x, y, r), "#ffcf5a", { aceso: true, contorno: "#2a1018" });
  },
  "bola-de-fogo"(g) {
    g.fundo("#e05a2a", "#2a0c1a", "espiral");
    chama(g, 23, 17, 27, 45);
    g.forma(disco(17, 23, 10), "#ff7a24", { aceso: true, relevo: 8 }).forma(disco(15.6, 24.4, 5.4), "#fff0a8", { aceso: true, contorno: null, relevo: 5 });
  },
  "nova-de-gelo"(g) {
    g.fundo("#b0ecff", "#1a3a70", "ondas");
    for (let i = 0; i < 8; i++) {
      const a = i * 45;
      g.forma(cristal(20 + Math.sin((a * Math.PI) / 180) * 11, 20 - Math.cos((a * Math.PI) / 180) * 11, a, i % 2 ? 0.52 : 0.72), i % 2 ? "#5fb8f0" : "#b8f0ff", { lustro: true });
    }
    g.forma(estrela(20, 20, 6.4, 3, 6), "#ffffff", { aceso: true });
  },
  "nuvem-de-trovao"(g) {
    g.fundo("#7078b8", "#12122c", "chao");
    g.forma(raio(14, 28, 0.6, 8), "#ffe45e", { aceso: true }).forma(raio(27, 29, 0.68, -6), "#fff0a0", { aceso: true });
    g.forma(nuvem(20, 13, 1.25), "#5a6290", { relevo: 8 }).forma(nuvem(16, 10, 0.7), "#98a2d0", { relevo: 6, contorno: null });
  },
  // ---- Sacerdote
  "golpe-de-maca"(g) {
    g.fundo("#d0b878", "#2a2030", "riscos");
    g.forma(arco(13, 28, 20, -95, 5, 0.5, 2.6), "#fff6d8", { aceso: true, contorno: null });
    arma(g, "maca", 19, 21, 42, 1.1);
  },
  "lanca-de-luz"(g) {
    g.fundo("#ffd86a", "#5a3420", "riscos");
    g.brilho(27, 13, 16, "#ffffff", 0.7);
    g.forma(posta(poligono([0, -20], [4.6, -9], [1.8, -7], [1.8, 20], [-1.8, 20], [-1.8, -7], [-4.6, -9]), 20, 20, 45, 1.08), "#fff0a0", { aceso: true, relevo: 3 });
    for (const s of [-1, 1]) g.forma(posta(poligono([2 * s, -5], [9 * s, -9], [7 * s, -3], [2 * s, 0]), 20, 20, 45, 1.08), OURO, { relevo: 2 });
  },
  prece(g) {
    g.fundo("#9be88a", "#164030", "raios");
    // Duas mãos em concha segurando a luz.
    g.brilho(20, 14, 15, "#f4ffd8");
    g.forma(poligono([17, 6], [23, 6], [23, 11], [28, 11], [28, 17], [23, 17], [23, 22], [17, 22], [17, 17], [12, 17], [12, 11], [17, 11]), "#f2ffe0", { aceso: true });
    for (const s of [-1, 1]) g.forma(poligono([20 + 2 * s, 36], [20 + 3 * s, 29], [20 + 11 * s, 23], [20 + 16 * s, 15], [20 + 18 * s, 19], [20 + 15 * s, 30], [20 + 8 * s, 37]), "#d99a70", { relevo: 4 });
  },
  "chao-sagrado"(g) {
    g.fundo("#e8c060", "#3a2430", "chao");
    g.forma(menos(disco(20, 29, 17, 8), disco(20, 29, 13.6, 5.6)), "#ffe68a", { aceso: true }).forma(estrela(20, 29, 10, 4, 4, 0), "#fff6c8", { aceso: true });
    for (const [x, h] of [[7, 13], [14, 19], [26, 19], [33, 13]] as const) g.forma(poligono([x - 1.6, 28], [x + 1.6, 28], [x + 0.7, 28 - h], [x - 0.7, 28 - h]), "#fff3b0", { aceso: true, contorno: null });
    g.faisca(20, 8, 4).faisca(8, 7, 2).faisca(32, 7, 2);
  },
  "escudo-de-fe"(g) {
    g.fundo("#8fd0ff", "#1c2c60", "raios");
    g.forma(escudo(20, 20, 1.2), "#dfe8f8", { relevo: 3, lustro: true }).forma(escudo(20, 20, 0.92), "#3f86d0", { relevo: 4 });
    g.forma(juntas(traco([[20, 10], [20, 30]], 2), traco([[13, 17], [27, 17]], 2)), "#ffd860", { relevo: 2, lustro: true });
  },
  julgamento(g) {
    g.fundo("#ffe07a", "#4a2030", "chao");
    g.forma(poligono([13, 0], [27, 0], [32, 32], [8, 32]), "#ffc83a", { aceso: true, relevo: 8 }).forma(poligono([17, 0], [23, 0], [25, 32], [15, 32]), "#fffbe0", { aceso: true, contorno: null });
    g.forma(menos(disco(20, 32, 18, 6), disco(20, 32, 13, 3.4)), "#fff0a0", { aceso: true });
    arma(g, "espada", 20, 18, 180, 0.95, { lamina: "#ffe9a0", enfeite: "#e07a2a" });
  },
  aurora(g) {
    g.fundo("#2a5a8a", "#0c0c2e", "estrelas");
    for (const [x, cor] of [[4, "#4ae0a0"], [15, "#4aa8f0"], [26, "#e070d0"]] as const) g.forma(poligono([x, 8], [x + 4, 4], [x + 9, 7], [x + 8, 20], [x + 10, 32], [x + 4, 27], [x + 1, 33], [x + 2, 20]), cor, { aceso: true, relevo: 5, contorno: null });
    g.forma(poligono([0, 36], [10, 30], [18, 35], [28, 29], [40, 35], [40, 40], [0, 40]), "#1a2448");
  },
  "martelo-celeste"(g) {
    g.fundo("#ffe890", "#6a3a2a", "raios", [20, 34]);
    g.forma(estrela(20, 35, 16, 5, 9), "#fff6c8", { aceso: true });
    arma(g, "martelo", 20, 17, 180, 1, { lamina: "#ffd45a", enfeite: "#b8442a" });
  },
  praga(g) {
    g.fundo("#7a4aa8", "#160a26", "ondas");
    for (const [x, y] of [[6, 32], [34, 31], [33, 7], [6, 8]] as const) g.forma(traco([[20, 19], [x, y]], 1.4, 0.8), "#8fdc4a", { aceso: true });
    for (const [x, y, r] of [[6, 32, 4], [34, 31, 4.6], [33, 7, 3.6], [6, 8, 3]] as const) g.forma(disco(x, y, r), "#7fd03a", { relevo: 3, lustro: true });
    caveira(g, 20, 19, 1.08, "#b48ae8", "#a8ff5a");
  },
  // ---- Bardo
  nota(g) {
    g.fundo("#f08ad0", "#3a1448", "ondas", [15, 26]);
    nota(g, 19, 19, 1.35, "#ffd0f0");
    g.faisca(8, 9, 3).faisca(33, 32, 3);
  },
  "acorde-cortante"(g) {
    g.fundo("#c04a9a", "#280c34", "riscos");
    for (const [r, l, cor] of [[11, 2.2, "#ffe0f6"], [19, 2.8, "#ff9ae0"], [27, 3.2, "#d85ab8"]] as const) g.forma(arco(4, 34, r, -86, -4, l * 0.35, l), cor, { aceso: true });
    nota(g, 10, 29, 0.6, "#ffffff");
  },
  acalanto(g) {
    g.fundo("#4a5ab0", "#0e1034", "estrelas");
    g.forma(menos(disco(17, 21, 14), disco(24, 16, 12)), "#ffe9a0", { relevo: 5 });
    const z = poligono([-5, -5], [5, -5], [5, -2.6], [-1, 2.6], [5, 2.6], [5, 5], [-5, 5], [-5, 2.6], [1, -2.6], [-5, -2.6]);
    for (const [x, y, v] of [[25, 21, 0.7], [31, 13, 0.86], [35, 4, 0.6]] as const) g.forma(posta(z, x, y, -8, v), "#e8f0ff", { relevo: 1 });
  },
  marcha(g) {
    g.fundo("#7fe8d8", "#144048", "riscos");
    // Bota alada.
    g.forma(poligono([12, 8], [23, 8], [23, 21], [34, 26], [35, 32], [10, 32], [11, 20]), "#a8683a", { relevo: 4 });
    g.forma(poligono([9, 31], [36, 31], [36, 35], [9, 35]), "#5a3422", { relevo: 1.6 }).forma(poligono([11, 6], [24, 6], [24, 11], [11, 11]), "#e0b070", { relevo: 2 });
    for (const [y, l] of [[13, 13], [18, 11], [23, 8]] as const) g.forma(poligono([14, y], [14 - l, y - 6], [14 - l + 2, y + 1], [13, y + 4]), "#f0fff8", { relevo: 2 });
  },
  balada(g) {
    g.fundo("#e88a5a", "#3a1438", "raios");
    arma(g, "alaude", 19, 22, 38, 1.1);
    nota(g, 33, 27, 0.5, "#fff0b0", true);
    nota(g, 8, 10, 0.5, "#ffd0f0");
  },
  "grande-final"(g) {
    g.fundo("#ffd04a", "#6a1a58", "raios");
    g.forma(estrela(20, 20, 19, 10, 10), "#ff6ac0", { aceso: true, relevo: 5 }).forma(estrela(20, 20, 13.6, 7.4, 10, -72), "#ffe45e", { aceso: true, relevo: 4 });
    nota(g, 21, 20, 0.86, "#7a1a68", true);
  },
  "passo-de-danca"(g) {
    g.fundo("#58c8c0", "#1a1c48", "espiral");
    const fita = (s: number): Ponto[] => Array.from({ length: 13 }, (_, i) => [2 + i * 3, 20 + Math.sin(i * 0.95) * 9 * s - i * 0.3]);
    g.forma(traco(fita(1), 0.8, 2.4), "#8ff0e0", { aceso: true }).forma(traco(fita(-1), 0.8, 2.4), "#ff9ae0", { aceso: true });
    // Quem dança, no fim das fitas.
    g.forma(disco(29, 9, 3.6), "#ffe0c0").forma(poligono([26, 13], [32, 13], [33, 22], [38, 32], [33, 33], [29, 25], [23, 33], [19, 31], [26, 21]), "#7a2a8a", { relevo: 3 });
  },
  hino(g) {
    g.fundo("#f0c860", "#4a2048", "raios");
    g.forma(escudo(20, 20, 1.18), OURO, { relevo: 3, lustro: true }).forma(escudo(20, 20, 0.9), "#8a2a78", { relevo: 4 });
    nota(g, 20, 20, 0.86, "#fff0b0", true);
  },
  lamento(g) {
    g.fundo("#6a5ac0", "#100a2c", "ondas");
    // Um rosto que chora, dissolvendo embaixo.
    g.forma(poligono([8, 17], [11, 6], [20, 2], [29, 6], [32, 17], [31, 29], [34, 38], [27, 33], [23, 39], [19, 33], [14, 39], [11, 32], [6, 37], [9, 28]), "#a894ec", { relevo: 6 });
    for (const s of [-1, 1]) {
      g.forma(posta(disco(0, 0, 3.2, 4), 20 + 5 * s, 15, 18 * s), BREU, { contorno: null });
      g.forma(traco([[20 + 6 * s, 19], [20 + 7 * s, 27]], 0.9, 1.4), "#7fd4ff", { aceso: true, contorno: null });
    }
    g.forma(disco(20, 25, 3, 4.6), BREU, { contorno: null });
  },
  // ---- Raças
  "segundo-folego"(g) {
    g.fundo("#8ff0d0", "#14483c", "raios", [20, 24]);
    // Pulmões cheios de ar.
    g.forma(traco([[20, 3], [20, 15]], 2), "#e8fff4", { relevo: 2 });
    for (const s of [-1, 1]) g.forma(poligono([20 + 2 * s, 13], [20 + 8 * s, 9], [20 + 14 * s, 17], [20 + 16 * s, 31], [20 + 11 * s, 35], [20 + 3 * s, 29]), "#3fc8a0", { relevo: 6, lustro: true });
    for (const s of [-1, 1]) g.forma(traco([[20, 14], [20 + 8 * s, 20], [20 + 10 * s, 28]], 1.1, 0.6), "#d8fff0", { contorno: null, aceso: true });
  },
  "passo-leve"(g) {
    g.fundo("#a8c8ff", "#1a2458", "estrelas");
    // Uma pena que some aos poucos.
    g.forma(posta(poligono([0, -18], [7, -8], [7, 4], [3, 13], [-3, 13], [-7, 4], [-6, -8]), 21, 18, 40), "#dfeaff", { relevo: 6 });
    g.forma(posta(traco([[0, -14], [0, 21]], 0.9, 0.7), 21, 18, 40), "#7088c8", { contorno: null });
    for (const [a, b] of [[-5, 2], [-1, 6], [3, 10]] as const) for (const s of [-1, 1]) g.forma(posta(traco([[0, b], [6 * s, a]], 0.5), 21, 18, 40), "#8fa4d8", { contorno: null });
    for (const [x, y, r] of [[7, 31, 1.4], [13, 36, 1], [4, 24, 1]] as const) g.forma(disco(x, y, r), "#ffffff", { aceso: true, contorno: null });
  },
  "pele-de-pedra"(g) {
    g.fundo("#a89a80", "#26222c", "liso");
    // Um punho de rocha, rachado.
    const pedra = "#8e8878";
    g.forma(poligono([11, 36], [10, 26], [30, 26], [29, 36]), pedra, { relevo: 3, tom: -0.8 });
    g.forma(poligono([5, 14], [12, 8], [32, 9], [36, 16], [34, 28], [10, 29], [5, 23]), pedra, { relevo: 4 });
    for (const x of [7, 14.5, 22, 29.5]) g.forma(poligono([x, 6], [x + 5, 5], [x + 6.4, 10], [x + 5.6, 17], [x, 17], [x - 0.8, 10]), pedra, { relevo: 2.4, tom: 0.7 });
    g.forma(traco([[17, 18], [21, 22], [18, 26], [22, 31]], 0.7), "#2a2620", { contorno: null }).forma(traco([[21, 22], [28, 24]], 0.6), "#2a2620", { contorno: null });
  },
  urro(g) {
    g.fundo("#ff7a3a", "#360c18", "ondas", [15, 22]);
    g.forma(poligono([2, 14], [8, 5], [20, 4], [28, 11], [30, 18], [25, 21], [25, 25], [29, 28], [24, 36], [10, 36], [3, 28]), "#5a9a4a", { relevo: 5 });
    g.forma(poligono([14, 19], [28, 17], [25, 21], [25, 25], [28, 28], [23, 31], [14, 28]), "#5a0f18", { contorno: BREU });
    for (const [x, y, h] of [[18, 19, 5], [25, 18, 4]] as const) g.forma(poligono([x - 1.8, y], [x + 1.8, y], [x, y + h]), OSSO);
    for (const [x, y, h] of [[17, 29, -7], [23, 30, -5]] as const) g.forma(poligono([x - 1.8, y], [x + 1.8, y], [x, y + h]), OSSO);
    g.forma(disco(17, 12, 2), "#ffe03a", { aceso: true }).forma(traco([[12, 8], [20, 11]], 1.3), "#2f5a2a");
    for (const r of [8, 12]) g.forma(arco(28, 22, r, -40, 40, 0.8, 1.2), "#ffe0a0", { aceso: true, contorno: null });
  },
  "sopro-de-fogo"(g) {
    g.fundo("#d8442a", "#2a0a1c", "brasas");
    chama(g, 26, 20, 34, 90);
    // Cabeça de dragão, de perfil.
    g.forma(poligono([0, 10], [7, 5], [10, 10], [16, 13], [20, 17], [12, 19], [19, 24], [11, 29], [0, 31]), "#8a3a2a", { relevo: 4 });
    g.forma(poligono([3, 7], [0, 0], [8, 6]), OSSO).forma(disco(9, 14, 1.7), "#ffe45e", { aceso: true });
    for (const x of [13, 16.5]) g.forma(poligono([x - 1.2, 18], [x + 1.2, 17], [x, 21]), OSSO, { contorno: null });
  },
  bomba(g) {
    g.fundo("#e0b04a", "#2c1a2c", "raios", [32, 8]);
    g.forma(disco(17, 24, 12.4), "#3a3654", { relevo: 9, lustro: true });
    g.forma(posta(poligono([-4, -3], [4, -3], [4, 3], [-4, 3]), 25.4, 13.6, 42), "#6a6488", { relevo: 2 });
    g.forma(traco([[27, 12], [30, 8], [33, 9]], 0.9), "#b8864a", { contorno: null });
    g.brilho(33, 8, 9, "#ffe45e").forma(estrela(33, 8, 5.4, 2, 6), "#fff3a0", { aceso: true, contorno: null });
    // A cara do Goblin, riscada na lata.
    for (const x of [12.4, 20]) g.forma(disco(x, 23, 1.7), "#ffcf4a", { aceso: true, contorno: null });
    g.forma(arco(16.4, 25.4, 4.6, 20, 160, 0.8), "#ffcf4a", { aceso: true, contorno: null });
  },
  ...ICONES_NOVOS,
  // Talento que não mexe em habilidade nenhuma: só deixa a pessoa mais forte.
  talento(g) {
    g.fundo("#5a4a8a", "#1a1034", "raios");
    g.forma(estrela(20, 20, 16, 6.4, 4), "#ffd24a", { aceso: true, relevo: 5 }).forma(estrela(20, 20, 8.4, 4, 4, -45), "#fff6c8", { aceso: true, contorno: null });
  },
  // Duas correntes que se encontram num clarão: uma coisa logo depois da outra.
  combo(g) {
    g.fundo("#ffb04a", "#5a1430", "raios");
    for (const s of [-1, 1]) g.forma(arco(20, 20, 13, s < 0 ? 200 : 20, s < 0 ? 340 : 160, 1, 3.4), s < 0 ? "#ff5a6e" : "#7fd4ff", { aceso: true });
    for (const [x, y, a] of [[33, 15, 160], [7, 25, -20]] as const) g.forma(posta(poligono([-5, 3], [0, -6], [5, 3]), x, y, a), a > 0 ? "#ff5a6e" : "#7fd4ff", { aceso: true });
    g.forma(estrela(20, 20, 8.4, 3.4, 6), "#fff6c8", { aceso: true });
  },
  vazio(g) {
    g.fundo("#3a2f5c", "#1a1234");
    g.forma(menos(disco(20, 20, 10), disco(20, 20, 8)), "#5a4c84", { relevo: 1 });
  },
  "t-vida"(g) {
    g.fundo("#ff8a8a", "#3a0c20", "raios");
    g.forma(juntas(disco(13, 15, 8.6), disco(27, 15, 8.6), poligono([5.6, 19], [34.4, 19], [20, 37]), disco(20, 18, 8)), "#e02a44", { relevo: 7, lustro: true });
    g.forma(traco([[20, 11], [20, 27]], 1.8), "#ffe0e0", { aceso: true, contorno: null }).forma(traco([[12, 19], [28, 19]], 1.8), "#ffe0e0", { aceso: true, contorno: null });
  },
  "t-dano"(g) {
    g.fundo("#ffa04a", "#3a1218", "riscos");
    // Um braço dobrado, com a força subindo.
    g.forma(poligono([4, 32], [6, 22], [14, 18], [18, 10], [16, 5], [22, 2], [30, 6], [30, 13], [26, 18], [33, 23], [34, 33], [24, 37], [10, 37]), "#d8925e", { relevo: 6 });
    g.forma(arco(23, 27, 7, 200, 330, 1), "#8a4a2a", { contorno: null });
    for (const x of [6, 36]) g.forma(poligono([x - 3, 13], [x, 5], [x + 3, 13]), "#fff0b0", { aceso: true, contorno: null });
  },
  "t-devolve"(g) {
    g.fundo("#c07a4a", "#1e1024", "raios");
    g.forma(disco(20, 20, 11), "#8a5a3a", { relevo: 5 });
    for (let i = 0; i < 8; i++) g.forma(posta(poligono([-3.6, -8], [3.6, -8], [0, -19]), 20, 20, i * 45), OSSO, { relevo: 2.4 });
    g.forma(disco(20, 20, 4.4), OURO, { lustro: true });
  },
  "t-rouba"(g) {
    g.fundo("#a02440", "#14060f", "espiral");
    // Um morcego bebendo.
    for (const s of [-1, 1]) g.forma(poligono([20, 16], [20 + 8 * s, 8], [20 + 19 * s, 6], [20 + 16 * s, 14], [20 + 18 * s, 21], [20 + 11 * s, 18], [20 + 8 * s, 24], [20 + 3 * s, 20]), "#4a2a5a", { relevo: 3 });
    g.forma(disco(20, 16, 6), "#6a3a78", { relevo: 4 });
    for (const s of [-1, 1]) g.forma(poligono([20 + 2 * s, 12], [20 + 5 * s, 5], [20 + 6 * s, 13]), "#6a3a78").forma(disco(20 + 2.4 * s, 15, 1.2), "#ffe03a", { aceso: true, contorno: null }).forma(poligono([20 + 1.2 * s, 19], [20 + 3 * s, 19], [20 + 2 * s, 23]), "#ffffff", { contorno: null });
    g.forma(gota(20, 32, 0.95), "#e02040", { lustro: true });
  },
  "t-acuado"(g) {
    g.fundo("#ff5a3a", "#1a0810", "brasas");
    // Costas na parede: a barra de vida quase vazia, e os olhos acesos.
    g.forma(poligono([4, 28], [36, 28], [36, 35], [4, 35]), "#2a1828", { relevo: 1.4 }).forma(poligono([5.4, 29.4], [13, 29.4], [13, 33.6], [5.4, 33.6]), "#ff3a4a", { aceso: true, contorno: null });
    g.forma(poligono([7, 25], [7, 12], [13, 3], [20, 7], [27, 3], [33, 12], [33, 25]), "#5a2030", { relevo: 4 });
    for (const s of [-1, 1]) g.forma(poligono([20 + 3 * s, 17], [20 + 11 * s, 12], [20 + 10 * s, 18]), "#ffe45e", { aceso: true });
  },
  "t-dor"(g) {
    g.fundo("#6ab03a", "#12201a", "ondas");
    g.forma(poligono([16, 3], [24, 3], [24, 12], [33, 27], [30, 37], [10, 37], [7, 27], [16, 12]), "#b8d8e8", { relevo: 3, lustro: true });
    g.forma(poligono([13, 21], [27, 21], [31, 28], [28.6, 35], [11.4, 35], [9, 28]), "#7fe03a", { aceso: true, contorno: null });
    for (const [x, y, r] of [[16, 27, 1.8], [23, 30, 2.4], [19, 17, 1.4], [22, 12, 1]] as const) g.forma(disco(x, y, r), "#e6ffb8", { aceso: true, contorno: null });
    g.forma(traco([[14, 3], [26, 3]], 1.8), "#8a5530");
  },
  "t-acumula"(g) {
    g.fundo("#4a9a4a", "#0c1a1c", "raios");
    for (const [y, cor] of [[30, "#3a7a2a"], [20, "#5fb03a"], [10, "#a8f05a"]] as const) g.forma(posta(poligono([-15, 0], [0, -7], [15, 0], [0, 7]), 20, y), cor, { relevo: 3, lustro: true });
    g.forma(gota(20, 9, 0.6), "#f0ffd0", { aceso: true });
  },
  "t-comum"(g) {
    g.fundo("#8a7ad0", "#161034", "riscos");
    arma(g, "adaga", 9, 21, 20, 0.9);
    arma(g, "adaga", 19, 20, 20, 0.9);
    arma(g, "adaga", 30, 19, 20, 1.1, { lamina: "#9be86a", enfeite: "#ffe45e" });
    g.faisca(33, 7, 4, "#e6ffb8");
  },
  "t-contra"(g) {
    g.fundo("#d0a04a", "#241420", "ondas");
    g.forma(menos(disco(20, 20, 15), disco(20, 20, 12)), "#d8344a", { relevo: 1.6 }).forma(menos(disco(20, 20, 8.6), disco(20, 20, 6)), "#d8344a", { relevo: 1.4 });
    for (const a of [0, 90, 180, 270]) g.forma(posta(traco([[0, -18], [0, -12]], 1.3), 20, 20, a), "#fff0d0", { relevo: 1 });
    g.forma(raio(20, 20, 0.62), "#ffe45e", { aceso: true });
  },
  "t-critico"(g) {
    g.fundo("#ffc83a", "#4a1a20", "raios");
    g.forma(estrela(20, 20, 18, 8, 5), "#ff5a2a", { aceso: true, relevo: 5 });
    g.forma(poligono([17.4, 6], [22.6, 6], [21.6, 24], [18.4, 24]), "#ffffff", { relevo: 1.6 }).forma(disco(20, 30, 2.8), "#ffffff", { relevo: 1.6 });
  },
  "t-costas"(g) {
    g.fundo("#7a5ab8", "#0e081e", "chao");
    vulto(g, 25, 23, 1.05, "#4a3a70", null);
    arma(g, "adaga", 12, 17, 70, 1.2, { lamina: "#ffd0d8", enfeite: "#c79aff" });
    g.forma(gota(23, 27, 0.6), "#e02040", { lustro: true });
  },
  "t-esquivar"(g) {
    g.fundo("#7fd0ff", "#10204a", "espiral");
    for (const [x, tom] of [[10, "#3a5a90"], [17, "#5a8ac8"], [26, "#e8f8ff"]] as const) { g.forma(disco(x, 10, 4.2), tom).forma(poligono([x - 4, 15], [x + 4, 15], [x + 7, 24], [x + 4, 36], [x, 28], [x - 5, 36], [x - 3, 24]), tom, { relevo: 3 }); }
  },
  "t-derrubar"(g) {
    g.fundo("#d8b04a", "#2a1218", "raios");
    g.forma(poligono([9, 5], [31, 5], [29, 20], [23, 26], [17, 26], [11, 20]), OURO, { relevo: 5, lustro: true });
    for (const s of [-1, 1]) g.forma(arco(20 + 10 * s, 12, 6, s < 0 ? 100 : -100, s < 0 ? 290 : 80, 1.5), OURO, { relevo: 1.4, lustro: true });
    g.forma(traco([[20, 26], [20, 32]], 2), "#b8782a").forma(poligono([11, 32], [29, 32], [31, 37], [9, 37]), "#8a5530", { relevo: 2 });
    caveira(g, 20, 14, 0.5, "#fff3c8");
  },
  "t-finaliza"(g) {
    g.fundo("#b03048", "#0e060e", "liso");
    g.forma(menos(disco(20, 20, 16.6), disco(20, 20, 14)), "#e8dfc6", { relevo: 1.4 });
    // Meia-vida: metade cheia, metade cortada.
    g.forma(menos(disco(20, 20, 13), poligono([20, 0], [40, 0], [40, 40], [20, 40])), "#ff4a5e", { relevo: 4 }).forma(menos(disco(20, 20, 13), poligono([0, 0], [20, 0], [20, 40], [0, 40])), "#3a1828", { relevo: 3 });
    g.forma(traco([[28, 2], [18, 18], [23, 21], [13, 38]], 1.5), "#ffffff", { aceso: true });
  },
  "t-elemento"(g) {
    g.fundo("#6a8ae0", "#120e30", "estrelas");
    chama(g, 11, 15, 15);
    g.forma(cristal(30, 13, 10, 0.72), "#8fdcff", { lustro: true }).forma(raio(11, 31, 0.5), "#ffe45e", { aceso: true }).forma(disco(30, 30, 6), "#fff3a8", { aceso: true, relevo: 4 });
    g.forma(disco(20, 21, 3.4), "#ffffff", { aceso: true });
  },
  "t-cura"(g) {
    g.fundo("#a8f0a0", "#184a38", "ondas");
    for (const s of [-1, 1]) g.forma(poligono([20 + 1 * s, 38], [20 + 4 * s, 27], [20 + 13 * s, 20], [20 + 18 * s, 23], [20 + 14 * s, 33]), "#e0a878", { relevo: 3 });
    g.forma(poligono([16, 3], [24, 3], [24, 9], [30, 9], [30, 17], [24, 17], [24, 23], [16, 23], [16, 17], [10, 17], [10, 9], [16, 9]), "#f2ffe0", { aceso: true, relevo: 3 });
  },
  "t-passo"(g) {
    g.fundo("#8ff0dc", "#123a4a", "riscos");
    for (const [x, y, a] of [[11, 29, -14], [23, 21, 6], [14, 11, -14], [29, 7, 8]] as const) g.forma(posta(juntas(disco(0, -2, 4, 5.6), disco(0, 6, 3)), x, y, a + 30, 0.9), "#1f5a5a", { relevo: 2 });
    g.faisca(33, 32, 4, "#ffffff");
  },
  "t-marcas"(g) {
    g.fundo("#b07ae0", "#180c30", "raios");
    g.forma(menos(disco(20, 20, 16), disco(20, 20, 13)), "#e0c0ff", { aceso: true, relevo: 1.8 });
    for (const a of [0, 72, 144, 216, 288]) g.forma(posta(traco([[0, -14], [8.4, 11.6]], 0.9), 20, 20, a), "#ffb0f0", { aceso: true, contorno: null });
    g.forma(disco(20, 20, 3.6), "#ffffff", { aceso: true });
  },
  pulo(g) {
    g.fundo("#8fe078", "#1c4038", "chao");
    g.forma(disco(20, 34, 10, 3), "#143028", { contorno: null });
    g.forma(poligono([20, 2], [33, 16], [25.5, 16], [25.5, 27], [14.5, 27], [14.5, 16], [7, 16]), "#e8ffd8", { relevo: 3 });
  },
  aparar(g) {
    g.fundo("#ffe08a", "#5a2c18", "raios");
    for (const lado of [-1, 1]) {
      g.forma(posta(poligono([-2.6, 10], [-2.6, -17], [0, -21], [2.6, -17], [2.6, 10]), 20, 21, lado * 45), "#dfe8f8", { relevo: 2.4 });
      g.forma(posta(juntas(poligono([-6.5, 9], [6.5, 9], [6.5, 12], [-6.5, 12]), poligono([-1.8, 12], [1.8, 12], [1.8, 18], [-1.8, 18])), 20, 21, lado * 45), OURO, { relevo: 1.8 });
    }
    g.faisca(20, 18, 10, "#ffffff");
  },
  esquiva(g) {
    g.fundo("#8fb8f0", "#1c2850", "riscos");
    for (const [y, l] of [[10, 9], [18, 7], [26, 8]] as const) g.forma(traco([[1, y], [1 + l, y]], 0.5, 1.4), "#ffffff", { aceso: true, contorno: null });
    g.forma(poligono([14, 6], [25, 6], [25, 21], [36, 26], [36, 32], [13, 32], [14, 20]), "#8a5a38", { relevo: 4 });
    g.forma(poligono([12, 31], [37, 31], [37, 35.4], [12, 35.4]), "#4a2c20", { relevo: 1.6 }).forma(poligono([13, 4], [26, 4], [26, 9.6], [13, 9.6]), "#d8a868", { relevo: 2 });
    g.forma(traco([[15, 14], [24, 14]], 1), OURO);
  },
};

export const NOMES_DE_ICONE = Object.keys(DESENHOS) as NomeDeIcone[];

/** O fundo de cada arma: aço frio para lâminas, cor de magia para cajados, cor de festa para instrumentos. */
const FUNDO_DA_ARMA: Record<Exclude<Aparencia["arma"], "nada">, readonly [string, string]> = {
  espada: ["#7f96c4", "#1c1c3a"], machado: ["#c06a4a", "#32121c"], lanca: ["#6a9a8a", "#14282c"],
  cimitarra: ["#a070d8", "#20123c"], katana: ["#c05a6a", "#2a0e20"], foice: ["#5a8a6a", "#10221c"],
  arco: ["#8ab05a", "#1e2c20"], besta: ["#b0925a", "#2a201c"], estilingue: ["#6aa8c0", "#142a38"],
  cajado: ["#d07a3a", "#30141c"], cristal: ["#4a7ac0", "#0e1a40"], lua: ["#6a5ab8", "#140f34"],
  maca: ["#b8a878", "#2a2430"], martelo: ["#7a90b0", "#1a2034"], baculo: ["#d8b45a", "#3a2030"],
  alaude: ["#d0705a", "#34142c"], harpa: ["#58b0a8", "#122c38"], rapieira: ["#d070b0", "#30103a"],
};

/** O ícone de uma arma: o mesmo desenho que o personagem leva na mão. */
export function gravarArma(nome: Aparencia["arma"]): Gravura {
  const g = new Gravura(LADO_DO_ICONE);
  if (nome === "nada") return g.fundo("#6a6088", "#1a1430");
  const [claro, escuro] = FUNDO_DA_ARMA[nome];
  g.fundo(claro, escuro, "raios");
  const [x, y] = nome === "lanca" || nome === "cristal" || nome === "lua" || nome === "baculo" ? [18, 22] : [20, 20];
  arma(g, nome satisfies NomeDeArma, x, y, nome === "harpa" ? 8 : nome === "foice" ? -20 : 40, 1.04);
  return g.moldura();
}

/** Os reforços do floco: um sinal só, claro, do tamanho de uma moeda. */
const REFORCOS: Readonly<Record<string, (g: Gravura) => void>> = {
  "Fôlego largo": (g) => g.forma(juntas(disco(6.6, 7.6, 4), disco(13.4, 7.6, 4), poligono([3, 9.4], [17, 9.4], [10, 17.4])), "#e8405a", { lustro: true }),
  "Couro curtido": (g) => g.forma(posta(poligono([-11, -12], [0, -14], [11, -12], [11, 0], [7, 9], [0, 15], [-7, 9], [-11, 0]), 10, 10, 0, 0.58), "#a8703e", { relevo: 2 }),
  "Braço firme": (g) => arma(g, "machado", 9, 12, 30, 0.6),
  "Olho treinado": (g) => g.forma(poligono([1, 10], [6, 5], [14, 5], [19, 10], [14, 15], [6, 15]), "#f4ecd8").forma(disco(10, 10, 3.8), "#e8841c").forma(disco(10, 10, 1.6), BREU, { contorno: null }),
  "Corte fundo": (g) => arma(g, "adaga", 10, 10, 35, 0.78),
  "Mão ligeira": (g) => { for (const x of [4, 9, 14]) g.forma(poligono([x - 2, 4], [x + 1, 4], [x + 5, 10], [x + 1, 16], [x - 2, 16], [x + 1.6, 10]), "#ffe07a", { aceso: true, relevo: 1.4 }); },
  "Pé leve": (g) => g.forma(poligono([6, 3], [12, 3], [12, 10], [18, 13], [18, 17], [5, 17]), "#9a6238", { relevo: 2 }).forma(poligono([6, 5], [0, 2], [1, 8], [6, 9]), "#f0fff8"),
  "Mão que cura": (g) => g.forma(poligono([7.6, 3], [12.4, 3], [12.4, 7.6], [17, 7.6], [17, 12.4], [12.4, 12.4], [12.4, 17], [7.6, 17], [7.6, 12.4], [3, 12.4], [3, 7.6], [7.6, 7.6]), "#7fe38a", { aceso: true }),
  "Marca funda": (g) => g.forma(menos(disco(10, 10, 8), disco(10, 10, 5.6)), "#c79aff", { aceso: true, relevo: 1.4 }).forma(disco(10, 10, 2.6), "#f4ecff", { aceso: true }),
  "Dor lenta": (g) => g.forma(posta(juntas(disco(0, 2, 4.4), poligono([0, -7], [4, 0.4], [-4, 0.4])), 10, 10, 0, 1.24), "#7fd03a", { lustro: true }),
  "Cabeça fria": (g) => g.forma(poligono([4, 2], [16, 2], [11, 10], [16, 18], [4, 18], [9, 10]), "#8fdcff", { lustro: true }).forma(poligono([7, 5], [13, 5], [10, 9]), "#ffe07a", { contorno: null, aceso: true }),
  "Gota a gota": (g) => g.forma(posta(juntas(disco(0, 2, 4.4), poligono([0, -7], [4, 0.4], [-4, 0.4])), 8, 8, 0, 0.9), "#d8203c", { lustro: true }).forma(posta(juntas(disco(0, 2, 4.4), poligono([0, -7], [4, 0.4], [-4, 0.4])), 14.4, 14, 0, 0.6), "#ff5a6e", { lustro: true }),
  Farpa: (g) => { for (const [x, y, a] of [[10, 5, 0], [15, 12, 120], [5, 12, 240]] as const) g.forma(posta(poligono([-2.4, 4], [2.4, 4], [0, -5]), x, y, a), "#e8dfc6", { relevo: 2 }); g.forma(disco(10, 10, 3), "#8a3b2a"); },
};
const reforcosProntos = new Map<string, Gravura>();
export function gravarReforco(nome: string): Gravura {
  let pronto = reforcosProntos.get(nome);
  if (!pronto) {
    pronto = new Gravura(LADO_DA_COISA);
    REFORCOS[nome]?.(pronto);
    reforcosProntos.set(nome, pronto);
  }
  return pronto;
}

export type NomeDeCoisa = NomeDeItem | "moeda" | "amolar";

/** Coisas de carregar: pequenas, sem fundo, com volume. */
const COISAS: Readonly<Record<NomeDeCoisa, (g: Gravura) => void>> = {
  moeda(g) {
    g.forma(disco(10, 10, 8), "#e0a83e", { relevo: 3, lustro: true }).forma(menos(disco(10, 10, 5.6), disco(10, 10, 4.4)), "#8a5a20", { contorno: null });
    g.forma(menos(disco(10, 11.4, 3.4), poligono([4, 12], [16, 12], [16, 18], [4, 18])), "#fff0a0", { aceso: true, contorno: null });
  },
  pao(g) {
    g.forma(posta(disco(0, 0, 8.6, 5.6), 10, 11, -14), "#c98544", { relevo: 5 });
    for (const x of [6, 10, 14]) g.forma(traco([[x - 1.4, 7.6], [x + 0.8, 12]], 0.75), "#f4d6a0", { contorno: null });
  },
  maca(g) {
    g.forma(juntas(disco(7, 11.6, 5.4, 6), disco(13, 11.6, 5.4, 6)), "#f0b83a", { relevo: 5, lustro: true });
    g.forma(traco([[10, 7], [11, 2.6]], 0.8), "#6a3e24").forma(posta(disco(0, 0, 3.2, 1.6), 14, 4, -28), "#6ab84a");
    g.faisca(6, 9, 1);
  },
  fio(g) {
    g.forma(disco(9.6, 10.6, 7), "#c2303c", { relevo: 5 });
    for (const [a, b] of [[-3.4, 3], [0, 0.4], [3.4, -2.4]] as const) g.forma(traco([[4 + a * 0.2, 11 + a], [9.6, 9.4 + b * 0.2 + a * 0.8], [15, 8.4 + a]], 0.45), "#ff9a9a", { contorno: null });
    g.forma(traco([[14, 15], [17, 17], [18.4, 14.6]], 0.6), "#ff6a6a", { contorno: null });
  },
  presa(g) {
    g.forma(poligono([3, 15], [5, 10], [10, 5], [18, 2], [14, 9], [9, 15], [5, 18]), "#efe4c8", { relevo: 4, lustro: true }).forma(poligono([2.4, 14.4], [6, 18.4], [4, 19], [1.6, 17]), "#a8743e");
  },
  brasa(g) {
    g.brilho(10, 11, 9, "#7fd4ff", 0.7);
    g.forma(poligono([10, 1.6], [14.6, 8], [15.4, 13], [10, 18], [4.6, 13], [6.4, 8]), "#5ab8e8", { aceso: true, relevo: 4 }).forma(poligono([10, 7.4], [12, 12], [10, 15.4], [8, 12]), "#eafcff", { aceso: true, contorno: null });
  },
  osso(g) {
    g.forma(juntas(traco([[5.4, 14.6], [14.6, 5.4]], 1.9), disco(4, 13, 2.5), disco(7, 16, 2.5), disco(13, 4, 2.5), disco(16, 7, 2.5)), "#ddd6c4", { relevo: 2 });
    g.forma(traco([[9, 9], [11.4, 11]], 0.45), "#6a5e52", { contorno: null });
  },
  amolar(g) {
    g.forma(menos(disco(9, 11, 8), disco(9, 11, 2)), "#8e95aa", { relevo: 3 });
    g.forma(traco([[8, 17], [18, 3]], 1.4, 0.8), "#dfe6f4", { lustro: true });
    g.faisca(15, 9, 2, "#ffe45e").faisca(18, 13, 1, "#ffb545");
  },
};
const coisasProntas = new Map<NomeDeCoisa, Gravura>();
export function gravarCoisa(nome: NomeDeCoisa): Gravura {
  let pronta = coisasProntas.get(nome);
  if (!pronta) {
    pronta = new Gravura(LADO_DA_COISA);
    COISAS[nome](pronta);
    coisasProntas.set(nome, pronta);
  }
  return pronta;
}

const prontos = new Map<NomeDeIcone, Gravura>();
/** Cada ícone é pintado uma vez só; depois é só copiar. */
export function gravarIcone(nome: NomeDeIcone): Gravura {
  let pronto = prontos.get(nome);
  if (!pronto) {
    pronto = new Gravura(LADO_DO_ICONE);
    DESENHOS[nome](pronto);
    pronto.moldura();
    prontos.set(nome, pronto);
  }
  return pronto;
}
