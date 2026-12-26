import type { NOVAS } from "@arrebol/shared";
import { desenharArma as arma } from "./armas.ts";
import { arco, disco, estrela, type Forma, type Gravura, juntas, menos, poligono, type Ponto, posta, traco } from "./gravura.ts";
import { BREU, caveira, chama, cristal, escudo, flecha, gota, nota, nuvem, OURO, raio, vulto } from "./icones.ts";

/** Os ícones das sessenta habilidades do floco. Cada um é uma cena própria, não uma variação de outro. */
const roda = (cx: number, cy: number, r: number, n: number, giro = 0) => Array.from({ length: n }, (_, i) => {
  const a = giro + (i * 360) / n;
  return [cx + Math.sin((a * Math.PI) / 180) * r, cy - Math.cos((a * Math.PI) / 180) * r, a] as const;
});
const elo = (x: number, y: number, a: number, v = 1): Forma => posta(menos(disco(0, 0, 3.2, 5), disco(0, 0, 1.3, 3)), x, y, a, v);
const onda = (cx: number, cy: number, r: number, grosso: number, achata = 1): Forma => menos(disco(cx, cy, r, r * achata), disco(cx, cy, r - grosso, (r - grosso) * achata));
const olho = (g: Gravura, x: number, y: number, v: number, iris: string, graus = 0) => {
  const p = (f: Forma) => posta(f, x, y, graus, v);
  g.forma(p(poligono([-13, 0], [-6, -7], [0, -8.6], [6, -7], [13, 0], [6, 7], [0, 8.6], [-6, 7])), "#f4e8ff", { relevo: 3 });
  g.forma(p(disco(0, 0, 6.4)), iris, { relevo: 4 }).forma(p(disco(0, 0, 2, 5.4)), BREU, { contorno: null });
  g.forma(p(disco(-2.6, -3, 1.4)), "#ffffff", { aceso: true, contorno: null });
};
const asa = (s: number, x: number, y: number, v: number): Forma =>
  posta(juntas(...[0, 1, 2, 3, 4].map((i) => traco([[0, i * 1.6], [s * (17 - i * 2.4), -12 + i * 6]], 2, 1.1))), x, y, 0, v);
const espadaDeLuz = (g: Gravura, x: number, y: number, v: number, cor = "#ffe88a") => {
  const p = (f: Forma) => posta(f, x, y, 0, v);
  g.forma(p(poligono([0, 16], [3, 10], [2.4, -7], [-2.4, -7], [-3, 10])), cor, { aceso: true, relevo: 2.4 });
  g.forma(p(poligono([-7, -7], [7, -7], [6, -10], [-6, -10])), OURO, { lustro: true }).forma(p(traco([[0, -10], [0, -16]], 1.3)), "#8a5530");
};
const labareda = (g: Gravura, x: number, y: number, v: number) => chama(g, x, y, 14 * v);

export const ICONES_NOVOS: Readonly<Record<keyof typeof NOVAS, (g: Gravura) => void>> = {
  // ---- Guardião
  bastiao(g) {
    g.fundo("#9cc4ff", "#1a2458", "raios");
    for (const [x, y] of roda(20, 20, 12.5, 6)) g.forma(escudo(x, y, 0.5), "#3f6ad0", { relevo: 2, lustro: true }).forma(escudo(x, y, 0.24), OURO, { contorno: null });
    g.forma(disco(20, 20, 5.4), "#fff6c8", { aceso: true, relevo: 4 });
  },
  "corrente-de-ferro"(g) {
    g.fundo("#8a7a90", "#1a1424", "riscos");
    for (const [x, y, a] of [[5, 35, 45], [10, 30, -45], [15, 25, 45], [20, 20, -45], [25, 15, 45]] as const) g.forma(elo(x, y, a, 0.95), "#9aa3bc", { relevo: 1.4, lustro: true });
    g.forma(juntas(traco([[27, 13], [31, 9]], 1.8), arco(31, 13, 6.4, -90, 120, 2.2, 0.8)), "#c8d0e4", { relevo: 2, lustro: true });
  },
  cidadela(g) {
    g.fundo("#7fa8f0", "#141c48", "chao");
    for (const [x, l, topo] of [[4, 9, 13], [27, 9, 13], [14, 12, 5]] as const) {
      g.forma(poligono([x, topo], [x + l, topo], [x + l, 35], [x, 35]), "#8f9cc4", { relevo: 3 });
      for (const k of [0, 0.4, 0.8]) g.forma(poligono([x + l * k, topo - 4], [x + l * (k + 0.22), topo - 4], [x + l * (k + 0.22), topo], [x + l * k, topo]), "#a8b4dc", { relevo: 1 });
      g.forma(poligono([x + l / 2 - 1.4, topo + 8], [x + l / 2 + 1.4, topo + 8], [x + l / 2 + 1.4, topo + 13], [x + l / 2 - 1.4, topo + 13]), "#ffd84a", { aceso: true });
    }
    g.forma(poligono([17, 35], [17, 28], [20, 25], [23, 28], [23, 35]), "#3a2418");
  },
  bigorna(g) {
    g.fundo("#ff8a3a", "#2a0e18", "brasas");
    g.forma(poligono([3, 13], [30, 11], [37, 15], [31, 20], [25, 20], [25, 27], [31, 32], [31, 36], [9, 36], [9, 32], [15, 27], [15, 20], [8, 19]), "#5a5470", { relevo: 4, lustro: true });
    g.forma(poligono([4, 12.4], [30, 10.4], [36, 14], [30, 15], [6, 16]), "#ff9a3c", { aceso: true, contorno: null });
    for (const [x, y] of [[10, 5], [20, 3], [30, 5], [36, 24]] as const) g.faisca(x, y, 2, "#ffe45e");
  },
  fenda(g) {
    g.fundo("#c8784a", "#24101a", "liso");
    g.forma(poligono([40, 0], [31, 8], [33, 13], [22, 18], [25, 23], [13, 28], [15, 33], [0, 40], [7, 29], [5, 25], [15, 20], [13, 15], [24, 11], [23, 5], [33, 0]), "#1a0c14", { relevo: 2 });
    g.forma(traco([[37, 1], [28, 9], [29, 13], [19, 18], [20, 23], [9, 29], [4, 37]], 1.2, 1.8), "#ffb03a", { aceso: true, contorno: null });
    for (const [x, y, a] of [[10, 10, -20], [32, 28, 30], [20, 34, 0]] as const) g.forma(posta(poligono([-5, 4], [-2, -6], [3, -5], [5, 4]), x, y, a), "#a06a48", { relevo: 3 });
  },
  cataclismo(g) {
    g.fundo("#ff6a3a", "#1c0a18", "raios", [20, 24]);
    g.forma(onda(20, 24, 18, 3, 0.62), "#ffd08a", { aceso: true });
    for (const [x, y, a] of roda(20, 24, 13, 8)) g.forma(posta(poligono([-3.4, 3], [0, -9], [3.4, 3]), x, y * 0.8 + 4, a, 0.95), "#8a5a44", { relevo: 3 });
    g.forma(estrela(20, 23, 7, 3, 7), "#fff3a8", { aceso: true });
  },
  "lanca-do-juramento"(g) {
    g.fundo("#ffc84a", "#4a1c24", "riscos");
    g.brilho(28, 12, 17, "#fffbe0", 0.8);
    for (const d of [-7, 7]) g.forma(traco([[3 + d * 0.7, 37 + d * 0.7], [21 + d * 0.7, 19 + d * 0.7]], 0.3, 1.3), "#fff3a8", { aceso: true, contorno: null });
    arma(g, "lanca", 19, 21, 45, 1.15, { lamina: "#ffe07a" });
  },
  "sangue-de-ferro"(g) {
    g.fundo("#8a2434", "#120a18", "ondas");
    g.forma(gota(20, 21, 2.2), "#9aa0b8", { relevo: 6, lustro: true });
    for (const [x, y] of [[14, 22], [26, 22], [20, 14], [20, 31]] as const) g.forma(disco(x, y, 1.6), "#4a4e68", { relevo: 1 });
    g.forma(gota(20, 23, 1.05), "#d01c3c", { relevo: 5, lustro: true });
  },
  "ira-dos-caidos"(g) {
    g.fundo("#d8344a", "#180818", "espiral");
    for (const [x, y, a] of roda(20, 20, 11, 6, 15)) arma(g, "espada", x, y, a + 62, 0.62, { lamina: a % 120 < 60 ? "#ffb0b8" : "#ffe08a" });
    caveira(g, 20, 20, 0.62, "#f4e4c8", "#ff3a3a");
  },
  colosso(g) {
    g.fundo("#ffb04a", "#2a0e14", "raios", [20, 34]);
    // O punho de Talos visto de baixo.
    g.forma(poligono([11, -2], [29, -2], [28, 14], [12, 14]), "#a8642c", { relevo: 4 }).forma(poligono([10, 9], [30, 9], [30, 14], [10, 14]), "#5a2c18");
    g.forma(poligono([6, 14], [34, 14], [36, 26], [31, 33], [9, 33], [4, 26]), "#d89038", { relevo: 5, lustro: true });
    for (const x of [13, 20, 27]) g.forma(traco([[x, 23], [x, 32]], 0.7), "#5a2c18", { contorno: null });
    g.forma(estrela(20, 37, 15, 4, 11), "#fff3a8", { aceso: true });
  },
  // ---- Lâmina
  "beijo-da-vibora"(g) {
    g.fundo("#7fc84a", "#141a2a", "riscos");
    g.forma(traco([[1, 33], [9, 35], [16, 30], [15, 22], [22, 17], [30, 19]], 1.6, 4), "#3f9a3a", { relevo: 3 });
    g.forma(posta(poligono([-8, 5], [-9, -3], [0, -9], [11, -5], [13, 0], [4, 1], [13, 4], [8, 9], [-2, 9]), 26, 16, -10), "#7fdc4a", { relevo: 4 });
    for (const [x, y] of [[33, 15], [34.6, 21]] as const) g.forma(poligono([x - 1.4, y - 1], [x + 1.4, y - 1], [x + 1, y + 4]), "#ffffff", { contorno: null });
    g.forma(disco(25, 11.4, 1.9), "#ff3a4a", { aceso: true }).forma(gota(35, 30, 0.6), "#b8ff6a", { lustro: true });
  },
  "chuva-de-agulhas"(g) {
    g.fundo("#5a9a6a", "#0e1c24", "liso");
    for (const [x, y, v] of [[7, 14, 1], [15, 25, 0.85], [22, 10, 1.1], [30, 23, 1], [35, 7, 0.7], [11, 34, 0.7], [25, 35, 0.75]] as const) {
      g.forma(posta(traco([[0, -10], [0, 9]], 1.1, 0.25), x, y, 18, v), "#d8e4f0", { relevo: 1, lustro: true });
      g.forma(posta(disco(0, -11, 1.8), x, y, 18, v), "#9be86a", { aceso: true });
    }
  },
  hidra(g) {
    g.fundo("#3f8a5a", "#0a141c", "ondas", [20, 38]);
    const cabeca = (x: number, y: number, a: number, v: number, cor: string) => {
      g.forma(posta(poligono([-5, 6], [-6, -1], [-2, -8], [2, -8], [6, -1], [5, 6]), x, y, a, v), cor, { relevo: 3 });
      for (const s of [-1, 1]) g.forma(posta(disco(2.8 * s, -1, 1.1), x, y, a, v), "#ffe03a", { aceso: true, contorno: null });
    };
    for (const [ate, a, cor] of [[[5, 13], -40, "#3a8a4a"], [[35, 13], 40, "#3a8a4a"], [[13, 6], -14, "#54b050"], [[28, 6], 14, "#54b050"]] as const) {
      g.forma(traco([[20, 40], [20 + (ate[0] - 20) * 0.8, 28], ate], 4.4, 2.6), cor, { relevo: 3 });
      cabeca(ate[0], ate[1], a, 0.8, cor);
    }
    g.forma(traco([[20, 40], [20, 18]], 5, 3.4), "#84dc4a", { relevo: 4 });
    cabeca(20, 15, 0, 1.25, "#84dc4a");
  },
  "roda-rubra"(g) {
    g.fundo("#a02040", "#12060f", "raios");
    for (const [x, y, a] of roda(20, 20, 9, 5)) g.forma(posta(poligono([-3, 6], [-5, -3], [2, -10], [8, -8], [3, -2], [4, 6]), x, y, a), a % 144 ? "#dfe6f4" : "#ff5a6e", { relevo: 2.6, lustro: true });
    g.forma(onda(20, 20, 7.4, 3), "#5a1020", { relevo: 1.6 }).forma(disco(20, 20, 3), "#ff3a54", { aceso: true });
  },
  "mil-cortes"(g) {
    g.fundo("#6a1c38", "#0e0614", "liso");
    for (const [ax, ay, bx, by, l] of [[2, 9, 37, 18, 1.5], [4, 34, 36, 4, 1.9], [8, 2, 25, 38, 1.4], [1, 23, 39, 29, 1.2], [15, 38, 38, 12, 1.1], [20, 1, 3, 30, 1]] as const) {
      g.forma(juntas(traco([[(ax + bx) / 2, (ay + by) / 2], [ax, ay]], l, 0.2), traco([[(ax + bx) / 2, (ay + by) / 2], [bx, by]], l, 0.2)), "#ffdfe6", { aceso: true, contorno: "#ff3a5a" });
    }
    g.brilho(20, 19, 9, "#ffffff", 0.8);
  },
  "eclipse-de-sangue"(g) {
    g.fundo("#8a1030", "#0c0410", "ondas");
    g.brilho(20, 19, 20, "#ff3a54", 0.9);
    g.forma(disco(20, 19, 14), "#ff4a5e", { aceso: true, relevo: 4 }).forma(disco(21.6, 18, 11.6), "#12040c", { contorno: null, relevo: 5 });
    for (const [x, y, v] of [[10, 34, 0.7], [20, 36, 0.9], [30, 34, 0.7]] as const) g.forma(gota(x, y, v), "#d01838", { lustro: true });
  },
  "danca-das-sombras"(g) {
    g.fundo("#8a6ae0", "#0c0820", "raios");
    for (const [x, y] of roda(20, 21, 13, 5)) vulto(g, x, y, 0.6, "#2a1c50", "#c79aff");
    vulto(g, 20, 21, 0.86, "#6a48b0", "#ffffff");
  },
  guilhotina(g) {
    g.fundo("#7a5aa0", "#120a20", "chao");
    for (const x of [6, 34]) g.forma(traco([[x, 2], [x, 37]], 2.1), "#6a4430", { relevo: 1.8 });
    g.forma(traco([[4, 4], [36, 4]], 2.2), "#8a5a3c", { relevo: 1.8 });
    g.forma(poligono([8, 10], [32, 10], [32, 18], [8, 29]), "#c8d0e8", { relevo: 3, lustro: true }).forma(traco([[20, 5], [20, 10]], 0.8), "#e8dfc6", { contorno: null });
    g.forma(poligono([8, 25.4], [32, 14.6], [32, 18], [8, 29]), "#ff5a6e", { contorno: null, relevo: 1.4 });
  },
  "meia-noite"(g) {
    g.fundo("#3a2a7a", "#06041a", "estrelas");
    g.forma(menos(disco(20, 20, 17), disco(20, 20, 14.6)), "#e0c47a", { relevo: 1.6, lustro: true });
    for (const [x, y, a] of roda(20, 20, 12, 12)) g.forma(posta(traco([[0, -1.2], [0, 1.2]], a % 90 ? 0.5 : 0.9), x, y, a), "#f4e8c0", { contorno: null });
    // Os dois ponteiros juntos, no alto.
    g.forma(poligono([18.4, 21], [20, 6], [21.6, 21]), "#fff6d8", { relevo: 1.4 }).forma(poligono([18, 21], [20, 11], [22, 21]), "#b98aff", { relevo: 1.4 });
    g.forma(disco(20, 21, 2.2), OURO, { lustro: true }).forma(menos(disco(20, 29, 4), disco(21.8, 28, 3.4)), "#ffffff", { aceso: true, contorno: null });
  },
  "noite-sem-lua"(g) {
    g.fundo("#1a1040", "#02010c", "estrelas");
    g.forma(onda(20, 20, 16, 1.4), "#8a5ae0", { aceso: true });
    arma(g, "katana", 20, 20, 45, 1.2, { lamina: "#f0e8ff", enfeite: "#8a5ae0" });
    arma(g, "katana", 20, 20, -45, 1.2, { lamina: "#b98aff", enfeite: "#8a5ae0" });
    g.faisca(20, 18, 7, "#ffffff");
  },
  // ---- Caçador
  enxame(g) {
    g.fundo("#d8b03a", "#2a1c18", "espiral");
    const vespa = (x: number, y: number, v: number, a: number) => {
      const p = (f: Forma) => posta(f, x, y, a, v);
      for (const s of [-1, 1]) g.forma(p(posta(disco(0, 0, 2.6, 6), 5 * s, -4, 40 * s)), "#e8f4ff", { relevo: 2 });
      g.forma(p(poligono([-3.6, 0], [0, 12], [3.6, 0], [2, -3], [-2, -3])), "#ffc83a", { relevo: 2.4 });
      for (const y0 of [1, 4.6]) g.forma(p(traco([[-3, y0], [3, y0]], 1)), "#2a1814", { contorno: null });
      g.forma(p(disco(0, -5, 3)), "#3a2418");
    };
    vespa(20, 19, 1.3, 20);
    vespa(8, 9, 0.66, -30);
    vespa(33, 30, 0.7, 50);
    vespa(8, 32, 0.56, 10);
  },
  "jardim-de-espinhos"(g) {
    g.fundo("#7ac05a", "#10241c", "chao");
    for (const pts of [[[2, 38], [8, 24], [4, 12], [12, 4]], [[38, 38], [30, 26], [36, 14], [27, 6]], [[20, 40], [16, 28], [22, 18]]] as readonly (readonly Ponto[])[]) g.forma(traco(pts, 2.2, 1.2), "#2f7a34", { relevo: 1.8 });
    for (const [x, y, a] of [[7, 28, -60], [5, 16, 70], [32, 30, 60], [35, 19, -70], [17, 32, 70]] as const) g.forma(posta(poligono([-1.4, 0], [1.4, 0], [0, -5]), x, y, a), "#d6ff9a", { contorno: null });
    for (const [x, y, v] of [[20, 15, 1.2], [12, 5, 0.7], [28, 7, 0.74]] as const) g.forma(posta(estrela(0, 0, 7, 4.4, 5), x, y, 0, v), "#e83a6a", { relevo: 3 }).forma(disco(x, y, 2 * v), "#ffd04a", { contorno: null });
  },
  "mae-serpente"(g) {
    g.fundo("#4a8a4a", "#0a1a1c", "raios", [20, 14]);
    g.forma(poligono([4, 30], [6, 14], [13, 5], [20, 3], [27, 5], [34, 14], [36, 30], [28, 36], [12, 36]), "#2f8a44", { relevo: 6 });
    g.forma(poligono([11, 14], [15, 6], [25, 6], [29, 14], [26, 25], [20, 30], [14, 25]), "#8fe05a", { relevo: 5 });
    for (const s of [-1, 1]) g.forma(posta(disco(0, 0, 3, 1.9), 20 + 5 * s, 14, 30 * s), "#ff3a3a", { aceso: true }).forma(poligono([20 + 3 * s - 1.2, 25], [20 + 3 * s + 1.2, 25], [20 + 3 * s, 32]), "#ffffff");
    g.forma(traco([[20, 28], [20, 36], [17, 39]], 0.7), "#ff4a6a", { contorno: null, aceso: true }).forma(traco([[20, 36], [23, 39]], 0.7), "#ff4a6a", { contorno: null, aceso: true });
  },
  saraivada(g) {
    g.fundo("#d0405a", "#1c0a1a", "riscos");
    for (const [x, y, v] of [[10, 13, 0.8], [27, 30, 0.8], [15, 25, 0.95], [23, 17, 0.95], [31, 9, 0.8]] as const) flecha(g, x, y, 45, { haste: "#7a3a2a", ponta: "#ffd0d6", pena: "#ff5a6e", vezes: v });
  },
  "estaca-de-prata"(g) {
    g.fundo("#c8d4f0", "#1c2244", "raios", [28, 12]);
    g.forma(estrela(28, 12, 12, 3.4, 8), "#ffffff", { aceso: true });
    g.forma(posta(poligono([0, -22], [4.6, -8], [4, 14], [5.4, 18], [-5.4, 18], [-4, 14], [-4.6, -8]), 19, 21, 45), "#e4ebfa", { relevo: 4, lustro: true });
    for (const y of [2, 7]) g.forma(posta(traco([[-4, y], [4, y]], 0.8), 19, 21, 45), "#8a94b8", { contorno: null });
  },
  "cacada-selvagem"(g) {
    g.fundo("#4aa0c0", "#081428", "riscos");
    const lobo = (x: number, y: number, v: number, cor: string) => {
      const p = (f: Forma) => posta(f, x, y, 0, v);
      g.forma(p(poligono([-13, 6], [-9, -3], [-10, -13], [-4, -7], [1, -14], [4, -6], [13, -1], [16, 4], [10, 7], [4, 6], [7, 11], [0, 14], [-6, 12])), cor, { relevo: 4 });
      g.forma(p(disco(3.4, -1.6, 1.7)), "#ffffff", { aceso: true, contorno: null }).forma(p(disco(15, 3, 1.5)), BREU, { contorno: null });
      for (const d of [6, 9.6]) g.forma(p(poligono([d - 1, 6.6], [d + 1, 6.4], [d, 9.6])), "#ffffff", { contorno: null });
    };
    lobo(12, 13, 0.62, "#2f6a90");
    lobo(20, 24, 1.05, "#8fd8f0");
  },
  arpao(g) {
    g.fundo("#5ab0d8", "#0c2040", "ondas", [6, 34]);
    for (const [x, y, a] of [[4, 36, 45], [8, 32, -45], [12, 28, 45]] as const) g.forma(elo(x, y, a, 0.7), "#7f9ac0", { relevo: 1 });
    const p = (f: Forma) => posta(f, 22, 18, 45);
    g.forma(p(traco([[0, 12], [0, -8]], 1.5)), "#8a5530").forma(p(poligono([0, -20], [4, -10], [8, -4], [2, -6], [-2, -6], [-8, -4], [-4, -10])), "#dff4ff", { relevo: 3, lustro: true });
    g.forma(p(traco([[-3, -3], [3, -3]], 1.2)), OURO);
  },
  "campo-minado"(g) {
    g.fundo("#7fd0ff", "#12244c", "chao");
    const mina = (x: number, y: number, v: number) => {
      for (const [px, py, a] of roda(0, 0, 7.4, 8)) g.forma(posta(posta(poligono([-1.6, 2], [0, -4], [1.6, 2]), px, py, a), x, y, 0, v), "#e8f8ff", { relevo: 1 });
      g.forma(disco(x, y, 7 * v), "#2f68b8", { relevo: 5, lustro: true }).forma(disco(x, y, 2.6 * v), "#ff5a4a", { aceso: true });
    };
    mina(11, 14, 0.8);
    mina(30, 12, 0.68);
    mina(21, 27, 1.15);
  },
  "inverno-subito"(g) {
    g.fundo("#d8f4ff", "#2a5a98", "espiral");
    for (let i = 0; i < 6; i++) {
      const p = (f: Forma) => posta(f, 20, 20, i * 60);
      g.forma(p(traco([[0, 0], [0, -17]], 1.5)), "#ffffff", { aceso: true, relevo: 1.4 });
      for (const s of [-1, 1]) g.forma(p(traco([[0, -8], [4.6 * s, -13]], 1.1)), "#ffffff", { aceso: true, relevo: 1 });
    }
    g.forma(estrela(20, 20, 5.4, 3, 6), "#5ab4f0", { lustro: true });
  },
  "flechas-de-artemis"(g) {
    g.fundo("#6a78d8", "#0a0c30", "estrelas");
    g.brilho(20, 15, 18, "#e8ecff", 0.7).forma(disco(20, 14, 11.6), "#f4f0ff", { relevo: 5 });
    for (const [x, y, r] of [[16, 11, 2.4], [24, 17, 1.9], [22, 9, 1.2]] as const) g.forma(disco(x, y, r), "#c4c8ec", { contorno: null, relevo: 1 });
    for (const [x, y, v] of [[8, 26, 0.72], [32, 26, 0.72], [20, 27, 1]] as const) flecha(g, x, y, 180, { haste: "#c8a04a", ponta: "#ffffff", pena: "#a8b4ff", vezes: v });
  },
  // ---- Mago
  "serpente-de-fogo"(g) {
    g.fundo("#c8381c", "#1c0814", "brasas");
    g.forma(traco([[2, 34], [10, 37], [18, 33], [16, 25], [8, 22], [8, 14], [17, 11], [25, 14]], 2, 4.4), "#ff7a24", { aceso: true, relevo: 4 });
    g.forma(traco([[5, 35], [11, 36], [17, 32], [15, 26], [9, 22], [9, 15], [17, 12], [25, 14]], 0.7, 2), "#fff0a0", { aceso: true, contorno: null });
    g.forma(posta(poligono([-8, 6], [-9, -4], [-2, -9], [9, -5], [14, 1], [5, 2], [12, 6], [4, 10]), 29, 14, -8), "#ffa03a", { aceso: true, relevo: 4 });
    g.forma(disco(30, 10.6, 1.8), "#2a0a10", { contorno: null });
    labareda(g, 23, 5, 0.6);
  },
  "anel-de-brasas"(g) {
    g.fundo("#7a2a1c", "#140812", "ondas");
    for (const [x, y] of roda(20, 21, 12.6, 9)) labareda(g, x, y, 0.72);
    g.forma(onda(20, 21, 9.6, 1.8), "#ffe07a", { aceso: true, contorno: null });
  },
  "sol-caido"(g) {
    g.fundo("#ff9a3a", "#4a1420", "raios", [20, 16]);
    for (const [x, y, a] of roda(20, 17, 15, 12)) g.forma(posta(poligono([-2.4, 4], [0, a % 60 ? -4 : -7], [2.4, 4]), x, y, a), "#ffd84a", { aceso: true });
    g.forma(disco(20, 17, 12), "#ff7a24", { aceso: true, relevo: 8 }).forma(disco(18.6, 15.4, 8), "#ffe07a", { aceso: true, contorno: null, relevo: 6 }).forma(disco(17, 13.6, 3.6), "#fffbe8", { aceso: true, contorno: null });
    g.forma(poligono([0, 34], [8, 30], [16, 35], [24, 31], [33, 35], [40, 31], [40, 40], [0, 40]), "#5a2018", { relevo: 3 });
  },
  "espinhos-de-gelo"(g) {
    g.fundo("#58a8e8", "#0c1c48", "chao");
    for (const [x, y, a, v] of [[6, 31, -26, 0.7], [34, 31, 26, 0.72], [13, 27, -14, 1], [28, 26, 15, 1.05], [20, 21, 0, 1.45]] as const) {
      g.forma(cristal(x, y, a, v), "#6fc4f4", { relevo: 4, lustro: true });
      g.forma(posta(poligono([-1.4, -9], [0.4, -4], [-0.8, 7]), x, y, a, v), "#f0fcff", { contorno: null });
    }
  },
  "prisao-de-cristal"(g) {
    g.fundo("#3a7ac8", "#0a1438", "raios");
    vulto(g, 20, 22, 0.95, "#33507c", "#ff8a5a");
    const pedra: Forma = poligono([20, 1], [32, 11], [34, 27], [27, 38], [13, 38], [6, 27], [8, 11]);
    g.forma(menos(pedra, poligono([20, 5], [29, 13], [30.6, 26], [25, 34], [15, 34], [9.4, 26], [11, 13])), "#a8e4ff", { relevo: 2.4, lustro: true });
    for (const [a, b] of [[[20, 5], [15, 20]], [[15, 20], [25, 34]], [[29, 13], [15, 20]]] as const) g.forma(traco([a, b], 0.6), "#e8faff", { aceso: true, contorno: null });
    g.faisca(13, 10, 3, "#ffffff");
  },
  "zero-absoluto"(g) {
    g.fundo("#eafcff", "#3a7ac0", "ondas");
    for (const [r, cor] of [[17, "#2f68b8"], [11.6, "#5fb8f0"]] as const) g.forma(onda(20, 20, r, 2.6), cor, { relevo: 1.8, lustro: true });
    for (const [x, y, a] of roda(20, 20, 14, 4, 45)) g.forma(cristal(x, y, a, 0.5), "#bfeeff", { lustro: true });
    g.forma(disco(20, 20, 6), "#0c1c48", { relevo: 3 }).forma(estrela(20, 20, 4.4, 1.6, 4), "#ffffff", { aceso: true, contorno: null });
  },
  "orbe-de-raios"(g) {
    g.fundo("#4a3ab0", "#0a0828", "liso");
    for (const [x, y, a] of roda(20, 20, 13.6, 6, 20)) g.forma(posta(raio(0, 0, 0.42), x, y, a), "#ffe45e", { aceso: true });
    g.forma(disco(20, 20, 10), "#8a5ae8", { aceso: true, relevo: 8 }).forma(disco(17.6, 17.4, 4.6), "#f4ecff", { aceso: true, contorno: null, relevo: 4 });
    g.forma(traco([[13, 22], [18, 20], [21, 25], [27, 21]], 0.8), "#fff8c0", { aceso: true, contorno: null });
  },
  "teia-eletrica"(g) {
    g.fundo("#2a2a80", "#08081c", "estrelas");
    const fora = roda(20, 20, 18, 8);
    for (const [x, y] of fora) g.forma(traco([[20, 20], [x, y]], 0.8, 0.4), "#c8b0ff", { aceso: true, contorno: null });
    for (const r of [7, 12.4, 17]) {
      const p = roda(20, 20, r, 8);
      p.forEach(([x, y], i) => { const [bx, by] = p[(i + 1) % 8] ?? [x, y]; g.forma(traco([[x, y], [(x + bx) / 2 * 0.94 + 1.2, (y + by) / 2 * 0.94 + 1.2], [bx, by]], 0.6), "#ffe45e", { aceso: true, contorno: null }); });
    }
    g.forma(disco(20, 20, 3.4), "#fff8c0", { aceso: true });
  },
  "furia-de-indra"(g) {
    g.fundo("#6a70b8", "#0c0c26", "chao");
    // O vajra, com relâmpagos dos dois lados.
    for (const [x, a] of [[7, 8], [33, -8]] as const) g.forma(raio(x, 24, 0.86, a), "#ffe45e", { aceso: true });
    for (const s of [-1, 1]) for (const d of [-1, 0, 1]) g.forma(traco([[20, 20 + 5 * s], [20 + 6 * d, 20 + 9 * s], [20 + 3.6 * d, 20 + 16 * s]], 1.6, 0.8), OURO, { relevo: 1.6, lustro: true });
    g.forma(disco(20, 20, 4.6), "#7fd4ff", { aceso: true, relevo: 4 });
  },
  "buraco-negro"(g) {
    g.fundo("#3a1a70", "#04020e", "estrelas");
    for (const [r, cor, l] of [[17, "#4a2ab0", 3], [13.6, "#d048c8", 3], [10.4, "#ffb04a", 2.6]] as const) g.forma(posta(menos(disco(0, 0, r * 1.12, r * 0.62), disco(0, 0, (r - l) * 1.12, (r - l) * 0.62)), 20, 20, -24), cor, { aceso: true, contorno: null, relevo: 2 });
    g.forma(disco(20, 20, 8.4), "#030108", { contorno: null, relevo: 3 }).forma(onda(20, 20, 9.4, 1.3), "#fff0d0", { aceso: true, contorno: null });
  },
  // ---- Sacerdote
  "chuva-de-luz"(g) {
    g.fundo("#a8e8a0", "#1c4a48", "riscos");
    g.forma(nuvem(20, 10, 1.1), "#fff6d0", { relevo: 7 });
    for (const [x, y, v] of [[8, 25, 0.8], [16, 31, 1], [24, 24, 0.9], [32, 31, 0.9]] as const) g.forma(gota(x, y, v), x % 16 ? "#ffe07a" : "#a0ffb8", { aceso: true, relevo: 3 });
  },
  "asas-de-serafim"(g) {
    g.fundo("#ffd878", "#5a2c3c", "raios", [20, 14]);
    for (const s of [-1, 1]) g.forma(asa(s, 20 + 2 * s, 18, 1.05), "#ffffff", { relevo: 2 }).forma(asa(s, 20 + 2 * s, 26, 0.7), "#ffe8b0", { relevo: 1.6 });
    g.forma(poligono([17, 14], [23, 14], [25, 34], [20, 38], [15, 34]), "#f0b84a", { relevo: 3 }).forma(disco(20, 11, 3.6), "#ffe0c0");
    g.forma(menos(disco(20, 4.6, 6, 2), disco(20, 4.6, 4.2, 0.9)), "#fff3a8", { aceso: true });
  },
  "arvore-da-vida"(g) {
    g.fundo("#7fdc8a", "#123a34", "raios", [20, 14]);
    for (const pts of [[[20, 26], [12, 36], [3, 38]], [[20, 26], [20, 39]], [[20, 26], [28, 36], [37, 38]]] as readonly (readonly Ponto[])[]) g.forma(traco(pts, 2.2, 0.9), "#8a5a34", { relevo: 1.8 });
    g.forma(traco([[20, 32], [20, 16]], 3, 2.2), "#a8703e", { relevo: 2.4 });
    for (const [x, y, r, cor] of [[10, 16, 7.4, "#2f8a4a"], [30, 16, 7.4, "#2f8a4a"], [20, 10, 9.4, "#4fb858"], [14, 9, 4.6, "#9be86a"]] as const) g.forma(disco(x, y, r), cor, { relevo: 4 });
    for (const [x, y] of [[9, 17], [18, 14], [28, 10], [32, 18]] as const) g.forma(disco(x, y, 1.7), "#ffd84a", { aceso: true });
  },
  "cruz-sagrada"(g) {
    g.fundo("#ffc84a", "#4a1c1c", "liso");
    g.brilho(20, 20, 19, "#fffbe0", 0.7);
    for (let i = 0; i < 4; i++) g.forma(posta(poligono([-2.4, -3], [-6, -15], [0, -20], [6, -15], [2.4, -3]), 20, 20, i * 90), "#fff3c0", { aceso: true, relevo: 3 });
    g.forma(posta(poligono([-4.4, -4.4], [4.4, -4.4], [4.4, 4.4], [-4.4, 4.4]), 20, 20, 45), "#e84a3a", { relevo: 3, lustro: true });
  },
  "espadas-do-ceu"(g) {
    g.fundo("#8ac8ff", "#2a3a80", "chao");
    espadaDeLuz(g, 8, 17, 0.8);
    espadaDeLuz(g, 32, 17, 0.8);
    espadaDeLuz(g, 20, 21, 1.15, "#fff6d0");
    g.forma(onda(20, 36, 12, 2, 0.36), "#fff3a8", { aceso: true, contorno: null });
  },
  "trombeta-final"(g) {
    g.fundo("#ffe07a", "#7a3420", "ondas", [34, 10]);
    g.forma(traco([[3, 36], [20, 21]], 1.8), OURO, { relevo: 1.8, lustro: true });
    g.forma(poligono([18, 20], [22, 24], [35, 20], [39, 9], [30, 3], [20, 8]), "#f0bc4a", { relevo: 5, lustro: true });
    g.forma(posta(disco(0, 0, 9, 3.4), 32, 11, -48), "#5a2c18");
    g.forma(poligono([10, 28], [16, 23], [23, 35], [15, 38]), "#d8344a", { relevo: 2.4 });
  },
  "correntes-do-abismo"(g) {
    g.fundo("#5a3a90", "#08041a", "espiral", [20, 26]);
    g.forma(disco(20, 27, 15, 9), "#04020c", { relevo: 3, contorno: "#b98aff" });
    for (const [x0, y0, x1, y1] of [[4, 2, 14, 24], [36, 2, 26, 24], [20, 0, 20, 22]] as const) for (const t of [0, 0.25, 0.5, 0.75, 1]) g.forma(elo(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, (Math.atan2(x0 - x1, y1 - y0) * 180) / Math.PI + (t * 4) % 2 * 60, 0.6), "#a894d8", { relevo: 1.2, lustro: true });
    for (const s of [-1, 1]) g.forma(posta(disco(0, 0, 2.6, 1.5), 20 + 5 * s, 29, 24 * s), "#ff3a6a", { aceso: true, contorno: null });
  },
  "olho-maldito"(g) {
    g.fundo("#8a3a9a", "#10061c", "raios");
    for (const [x, y, a] of roda(20, 20, 13, 9)) g.forma(posta(traco([[0, 3], [1.4, -2], [-1, -6]], 2, 0.6), x, y, a), "#5a2a80", { relevo: 1.6 });
    olho(g, 20, 20, 1.08, "#e8305a");
  },
  "sete-pragas"(g) {
    g.fundo("#a8b84a", "#1c2014", "ondas");
    // Um gafanhoto de perfil.
    g.forma(poligono([4, 22], [12, 15], [27, 15], [35, 11], [38, 16], [35, 22], [24, 25], [8, 26]), "#7a9a34", { relevo: 4 });
    g.forma(poligono([8, 14], [26, 13], [22, 20], [6, 21]), "#c8dc7a", { relevo: 2 });
    g.forma(traco([[18, 24], [8, 9], [3, 32]], 1.9, 0.9), "#5a7a28", { relevo: 1.4 }).forma(traco([[26, 24], [29, 32]], 1), "#5a7a28").forma(traco([[31, 22], [35, 31]], 1), "#5a7a28");
    g.forma(disco(35, 14.4, 2), "#ff4a3a", { aceso: true }).forma(traco([[36, 11], [32, 3]], 0.6), "#3a4a18", { contorno: null });
    caveira(g, 13, 35, 0.36, "#e8f0c0");
  },
  "juizo-final"(g) {
    g.fundo("#fff0b0", "#8a4a28", "raios");
    for (const s of [-1, 1]) g.forma(asa(s, 20, 17, 1.12), "#fffaf0", { relevo: 2 });
    espadaDeLuz(g, 20, 21, 1.35, "#ffffff");
    // A balança pendurada na guarda.
    for (const s of [-1, 1]) g.forma(traco([[20 + 9 * s, 12], [20 + 9 * s, 25]], 0.5), "#8a5a20", { contorno: null }).forma(menos(disco(20 + 9 * s, 25, 4.6, 4), poligono([0, 16], [40, 16], [40, 25], [0, 25])), OURO, { lustro: true });
  },
  // ---- Bardo
  "passo-de-cometa"(g) {
    g.fundo("#5a3ab0", "#0e0826", "estrelas");
    for (const [d, cor, l] of [[5, "#b45ad0", 3], [0, "#ffe07a", 4.4], [-5, "#ff8ad0", 3]] as const) g.forma(traco([[1 + d, 37 + d], [15 + d * 0.8, 25 + d * 0.8], [28, 12]], 0.3, l), cor, { aceso: true, contorno: null, relevo: 3 });
    g.forma(estrela(28, 12, 11, 4.8, 5, -70), "#fff3a8", { aceso: true, relevo: 4, contorno: "#7a2a8a" });
  },
  "ritmo-frenetico"(g) {
    g.fundo("#ff8a5a", "#4a1448", "ondas", [20, 24]);
    g.forma(poligono([6, 18], [34, 18], [31, 35], [9, 35]), "#c83a4a", { relevo: 5 }).forma(disco(20, 18, 14, 5), "#fff0d8", { relevo: 3 });
    for (const x of [10, 17, 24, 31]) g.forma(traco([[x, 22], [x + (20 - x) * 0.14 - 2, 34]], 0.6), OURO, { contorno: null });
    for (const [ax, bx] of [[3, 17], [37, 23]] as const) g.forma(traco([[ax, 3], [bx, 16]], 1.1), "#a8703e").forma(disco(bx, 16, 2.6), "#ffe0a0");
  },
  "estrela-cadente"(g) {
    g.fundo("#3a4aa0", "#0a0a28", "chao");
    for (const [x, y, v] of [[30, 8, 0.55], [9, 11, 0.5], [18, 25, 1.1]] as const) {
      g.forma(traco([[x + 14 * v, y - 17 * v], [x, y]], 0.4, 4 * v), "#f59ae0", { aceso: true, contorno: null });
      g.forma(posta(estrela(0, 0, 10, 4.4, 5, -80), x, y, 0, v), "#ffd84a", { aceso: true, relevo: 4 });
    }
  },
  "canhao-de-som"(g) {
    g.fundo("#a85ad0", "#1a0a30", "riscos");
    g.forma(poligono([0, 14], [11, 14], [22, 5], [22, 35], [11, 26], [0, 26]), "#8a94b8", { relevo: 5, lustro: true }).forma(posta(disco(0, 0, 4, 15), 22, 20), "#3a2a5a", { relevo: 3 });
    for (const [r, l] of [[8, 1.4], [13, 1.9], [18, 2.4]] as const) g.forma(arco(20, 20, r, -48, 48, l), "#ffd8f6", { aceso: true });
  },
  "chuva-de-notas"(g) {
    g.fundo("#4ab0b8", "#141a48", "riscos");
    nota(g, 9, 13, 0.72, "#ffe45e");
    nota(g, 31, 11, 0.7, "#ff9a8a", true);
    nota(g, 20, 25, 1.05, "#ffb8ec", true);
    nota(g, 34, 32, 0.55, "#c8fff4");
    nota(g, 6, 33, 0.52, "#ffffff", true);
  },
  orquestra(g) {
    g.fundo("#7a3a80", "#1c0c2c", "chao");
    for (const y of [27, 30, 33, 36]) g.forma(traco([[0, y], [40, y - 2]], 0.4), "#ffd8f6", { contorno: null, aceso: true });
    arma(g, "harpa", 11, 15, 0, 0.72);
    arma(g, "alaude", 30, 15, 24, 0.74);
    g.forma(poligono([14, 27], [26, 27], [25, 37], [15, 37]), "#d8503a", { relevo: 3 }).forma(disco(20, 27, 6, 2.4), "#fff0d8");
  },
  "canto-de-sereia"(g) {
    g.fundo("#58c8d0", "#0c2a50", "ondas", [20, 6]);
    g.forma(traco([[8, 38], [20, 33], [25, 24], [20, 15]], 6, 3), "#2fa098", { relevo: 4 });
    for (const [x, y] of [[12, 36], [18, 33], [23, 28], [23.6, 22]] as const) g.forma(arco(x, y, 3, 200, 340, 0.6), "#a8fff0", { contorno: null, aceso: true });
    for (const s of [-1, 1]) g.forma(poligono([20, 17], [20 + 5 * s, 12], [20 + 15 * s, 4], [20 + 14 * s, 13], [20 + 5 * s, 18]), "#7ff0dc", { relevo: 3 });
    g.forma(poligono([0, 34], [7, 31], [14, 35], [22, 32], [31, 36], [40, 33], [40, 40], [0, 40]), "#3a80d0", { relevo: 3 });
  },
  "eco-partido"(g) {
    g.fundo("#6a5ad0", "#0e0a28", "raios");
    for (const [x, y, a, i] of roda(20, 20, 12, 8).map(([x, y, a], i) => [x, y, a, i] as const)) g.forma(posta(poligono([-3.4, 4], [-1, -7], [4, -2], [2, 5]), x, y, a + (i % 2 ? 14 : -10)), i % 2 ? "#c8b8ff" : "#8a6ae8", { relevo: 2, lustro: true });
    nota(g, 20, 20, 0.62, "#ffffff");
  },
  requiem(g) {
    g.fundo("#4a3a70", "#0a0618", "raios", [20, 10]);
    g.forma(traco([[20, 1], [20, 7]], 1.4), "#6a5a8a").forma(poligono([14, 7], [26, 7], [30, 26], [35, 32], [5, 32], [10, 26]), "#8a78b8", { relevo: 6, lustro: true });
    g.forma(traco([[7, 29], [33, 29]], 1), "#d8c8ff", { contorno: null }).forma(disco(20, 35, 3.6), "#c8b0f0", { lustro: true });
    caveira(g, 20, 18, 0.56, "#e8dcff");
  },
  "sinfonia-do-fim"(g) {
    g.fundo("#ff7ab8", "#2a0a4a", "espiral");
    [["#7fe0d0", 18.6], ["#f59ae0", 15], ["#ffe45e", 11.4], ["#ff6a5a", 7.8]].forEach(([cor, r]) => g.forma(onda(20, 20, Number(r), 2.6), String(cor), { aceso: true, relevo: 1.8 }));
    nota(g, 20.6, 19.6, 0.66, "#ffffff", true);
    for (const [x, y] of [[4, 5], [36, 6], [5, 35], [35, 35]] as const) g.faisca(x, y, 3, "#ffffff");
  },
};
