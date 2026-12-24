import type { NomeDeHabilidade } from "@arrebol/shared";
import { Pincel, type Ponto } from "./pincel.ts";

export type NomeDeIcone = NomeDeHabilidade | "esquiva" | "pulo" | "talento";
export const LADO_DO_ICONE = 20;

const ACO = "#dfe3ee";
const SOMBRA_DO_ACO = "#8d93ab";
const MADEIRA = "#a5743f";
const CONTORNO = "#17112b";

/** Lâmina na diagonal, com guarda e cabo. */
function lamina(p: Pincel, cor = ACO, sombra = SOMBRA_DO_ACO) {
  p.traco([[6, 14], [16, 4]], 1.6, 1, sombra);
  p.traco([[6, 13], [16, 3]], 1, 0.6, cor);
  p.traco([[4, 11], [9, 16]], 0.9, 0.9, "#e6b85c");
  p.traco([[2, 18], [5, 15]], 1.1, 1.1, MADEIRA);
}

function flecha(p: Pincel, de: Ponto, ate: Ponto, haste = MADEIRA, ponta = ACO) {
  p.traco([de, ate], 0.7, 0.7, haste);
  const [dx, dy] = [Math.sign(ate[0] - de[0]), Math.sign(ate[1] - de[1])];
  p.poligono([[ate[0] + dx * 2, ate[1] + dy * 2], [ate[0] - dx * 3 - dy * 2, ate[1] - dy * 3 + dx * 2], [ate[0] - dx * 3 + dy * 2, ate[1] - dy * 3 - dx * 2]], ponta);
}

function chama(p: Pincel, x: number, base: number, alto: number) {
  p.poligono([[x - 4, base - 3], [x - 2, base - alto * 0.6], [x + 1, base - alto], [x + 2, base - alto * 0.6], [x + 5, base - 3], [x + 2, base + 1], [x - 2, base + 1]], "#ff7a2e");
  p.poligono([[x - 2, base - 2], [x + 0.5, base - alto * 0.6], [x + 3, base - 2], [x + 1, base + 1], [x - 1, base + 1]], "#ffe28a");
}

function arco(p: Pincel, cx: number, cy: number, raio: number, de: number, ate: number, cor: string, grosso = 1) {
  const pontos: Ponto[] = [];
  for (let i = 0; i <= 14; i++) {
    const a = ((de + ((ate - de) * i) / 14) * Math.PI) / 180;
    pontos.push([cx + Math.cos(a) * raio, cy + Math.sin(a) * raio]);
  }
  p.traco(pontos, grosso, grosso, cor);
}

const DESENHOS: Readonly<Record<NomeDeIcone, (p: Pincel) => void>> = {
  soco(p) {
    p.ret(5, 7, 10, 8, "#e8b088");
    p.ret(5, 13, 10, 2, "#b97a58");
    for (const x of [7, 10, 13]) p.ret(x - 0.4, 6, 1, 5, "#b97a58");
    p.ret(3, 10, 3, 4, "#e8b088");
    p.ret(7, 15, 7, 3, "#8a3b2a");
  },
  "corte-de-espada": (p) => lamina(p),
  "corte-de-cimitarra"(p) {
    arco(p, 6, 3, 11, 0, 75, SOMBRA_DO_ACO, 1.7);
    arco(p, 6, 3, 10.4, 2, 75, ACO, 0.9);
    p.traco([[5, 16], [8, 12]], 1.2, 1.2, "#e6b85c");
    p.traco([[3, 18], [5, 15]], 1.1, 1.1, MADEIRA);
  },
  "golpe-de-maca"(p) {
    p.traco([[3, 17], [11, 9]], 1.2, 1.2, MADEIRA);
    p.disco(13, 7, 4.6, SOMBRA_DO_ACO);
    p.disco(12.4, 6.4, 3, ACO);
    for (const [x, y] of [[13, 1], [18, 7], [17, 3], [17, 11], [9, 3]] as const) p.ret(x, y, 2, 2, ACO);
  },
  investida(p) {
    lamina(p);
    for (const [x, y, l] of [[1, 5, 6], [2, 8, 4], [9, 17, 6]] as const) p.ret(x, y, l, 1, "#ffd08a");
  },
  redemoinho(p) {
    arco(p, 10, 10, 7.5, 200, 340, "#ffeccf", 1.2);
    arco(p, 10, 10, 7.5, 20, 160, "#ffeccf", 1.2);
    p.poligono([[19, 9], [14, 8], [18, 4]], "#ffeccf");
    p.poligono([[1, 11], [6, 12], [2, 16]], "#ffeccf");
    p.traco([[7, 13], [13, 7]], 1.1, 0.7, ACO);
  },
  "golpe-de-brasa"(p) {
    chama(p, 12, 13, 12);
    lamina(p, "#ffe28a", "#ff8a3c");
  },
  flecha: (p) => flecha(p, [4, 16], [15, 5]),
  "flecha-de-gelo"(p) {
    flecha(p, [4, 16], [14, 6], "#7fd4ff", "#e8f8ff");
    for (const [x, y] of [[5, 6], [14, 14]] as const) {
      p.ret(x - 2, y, 5, 1, "#bfeaff");
      p.ret(x, y - 2, 1, 5, "#bfeaff");
    }
  },
  "salto-de-tres-flechas"(p) {
    flecha(p, [10, 17], [10, 5]);
    flecha(p, [8, 17], [4, 8]);
    flecha(p, [12, 17], [16, 8]);
  },
  "chuva-de-espinhos"(p) {
    p.disco(10, 16, 8, "#3f7a35", 2.6);
    p.disco(10, 16, 6, "#9be86a", 1.6);
    for (const x of [4, 10, 16]) p.poligono([[x - 1.5, 2], [x + 1.5, 2], [x, x === 10 ? 14 : 11]], "#9be86a");
  },
  faisca: (p) => p.poligono([[12, 1], [4, 11], [9, 11], [7, 19], [16, 8], [11, 8], [14, 1]], "#ffe45e"),
  "lanca-de-gelo"(p) {
    p.poligono([[18, 2], [13, 11], [3, 17], [9, 7]], "#7fd4ff");
    p.poligono([[17, 3], [11, 9], [4, 16], [9, 8]], "#e8f8ff");
  },
  clarao(p) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      p.traco([[10 + Math.cos(a) * 5, 10 + Math.sin(a) * 5], [10 + Math.cos(a) * 9, 10 + Math.sin(a) * 9]], 0.9, 0.5, "#ffd84a");
    }
    p.disco(10, 10, 4.5, "#fff3a8");
    p.disco(10, 10, 2.4, "#ffffff");
  },
  meteoro(p) {
    p.poligono([[19, 1], [15, 11], [8, 15], [5, 12], [9, 5]], "#ff7a2e");
    p.poligono([[16, 4], [13, 11], [8, 13], [7, 11], [10, 7]], "#ffe28a");
    p.disco(6.5, 13.5, 5, "#6b3a2a");
    p.disco(5.6, 12.6, 2.6, "#a5603c");
  },
  "golpe-de-escudo"(p) {
    p.poligono([[4, 3], [14, 3], [14, 11], [9, 17], [4, 11]], "#8a3b2a");
    p.poligono([[6, 5], [12, 5], [12, 10], [9, 14], [6, 10]], "#e6b85c");
    for (const [x, y] of [[16, 4], [17, 9], [15, 14]] as const) p.ret(x, y, 3, 1, "#ffe45e");
  },
  muralha(p) {
    for (const [y, xs] of [[4, [2, 8, 14]], [9, [0, 5, 11, 16]], [14, [2, 8, 14]]] as const) for (const x of xs) p.ret(x, y, 5, 4, y === 9 ? "#8d93ab" : "#b9c0d8");
  },
  "grito-de-guerra"(p) {
    p.poligono([[2, 8], [9, 4], [9, 15], [2, 12]], "#e6b85c");
    p.ret(9, 3, 2, 13, "#ffeccf");
    arco(p, 10, 10, 5, -50, 50, "#ffb347", 0.9);
    arco(p, 10, 10, 8.5, -50, 50, "#ff8a3c", 0.9);
  },
  "passo-sombrio"(p) {
    for (const [x, cor] of [[4, "#4a3264"], [8, "#7a4fb0"], [13, "#c79aff"]] as const) {
      p.disco(x, 5, 2.6, cor);
      p.poligono([[x - 2, 8], [x + 3, 8], [x + 1, 13], [x + 3, 18], [x, 18], [x - 1, 14], [x - 4, 17], [x - 4, 15]], cor);
    }
  },
  "leque-de-facas"(p) {
    for (const [x, y] of [[4, 4], [10, 2], [16, 4]] as const) {
      p.traco([[10, 15], [x, y]], 1.2, 0.5, ACO);
      p.disco(10, 16, 2, MADEIRA);
    }
  },
  "lamina-envenenada"(p) {
    lamina(p, "#d6ffb8", "#5fa83e");
    for (const [x, y] of [[14, 11], [17, 14], [12, 15]] as const) p.disco(x, y, 1.6, "#9be86a");
  },
  "sede-de-sangue"(p) {
    p.poligono([[10, 1], [15, 9], [16, 13], [10, 18], [4, 13], [5, 9]], "#c2243c");
    p.disco(10, 13, 4.6, "#ff5a6e");
    p.disco(8, 12, 1.4, "#ffd0d6");
  },
  execucao(p) {
    p.traco([[10, 1], [10, 19]], 1.1, 1.1, MADEIRA);
    p.poligono([[11, 2], [18, 4], [18, 11], [11, 10]], ACO);
    p.poligono([[9, 2], [2, 4], [2, 11], [9, 10]], SOMBRA_DO_ACO);
  },
  armadilha(p) {
    arco(p, 10, 12, 7.5, 180, 360, SOMBRA_DO_ACO, 1.1);
    p.ret(2, 13, 16, 3, "#8d93ab");
    for (const x of [3, 7, 11, 15]) p.poligono([[x, 13], [x + 3, 13], [x + 1.5, 7]], ACO);
    p.disco(10, 15, 2, "#e6b85c");
  },
  "olho-de-aguia"(p) {
    p.poligono([[1, 10], [6, 5], [14, 5], [19, 10], [14, 15], [6, 15]], "#ffeccf");
    p.disco(10, 10, 4.4, "#e8a03c");
    p.disco(10, 10, 2, "#17112b");
    p.traco([[3, 3], [16, 3]], 1, 0.6, MADEIRA);
  },
  "corrente-de-raios"(p) {
    p.traco([[2, 3], [7, 8], [5, 10], [11, 12], [9, 14], [17, 17]], 1.3, 1, "#ffe45e");
    for (const [x, y] of [[2, 3], [8, 9], [17, 17]] as const) p.disco(x, y, 2.4, "#fffbe0");
  },
  "passo-do-vento"(p) {
    arco(p, 12, 6, 3.4, 180, 420, "#dff5ff", 1);
    p.traco([[1, 9.5], [13, 9.5]], 1, 1, "#dff5ff");
    p.traco([[3, 13], [16, 13]], 1, 1, "#9fd4ee");
    arco(p, 15, 15.4, 2.4, 270, 480, "#9fd4ee", 0.9);
    p.traco([[1, 16.5], [9, 16.5]], 0.9, 0.9, "#dff5ff");
  },
  "lanca-de-luz"(p) {
    p.poligono([[19, 1], [15, 9], [2, 18], [11, 5]], "#ffd84a");
    p.poligono([[18, 2], [13, 8], [4, 16], [11, 7]], "#fffbe0");
  },
  prece(p) {
    p.disco(10, 10, 8, "#3f7a35");
    p.ret(8, 4, 4, 12, "#c9ffb8");
    p.ret(4, 8, 12, 4, "#c9ffb8");
  },
  "escudo-de-fe"(p) {
    p.poligono([[3, 3], [17, 3], [17, 10], [10, 18], [3, 10]], "#6fb4e8");
    p.poligono([[5, 5], [15, 5], [15, 9], [10, 15], [5, 9]], "#dff5ff");
    p.ret(9, 6, 2, 7, "#e6b85c");
    p.ret(7, 8, 6, 2, "#e6b85c");
  },
  "chao-sagrado"(p) {
    p.disco(10, 13, 9, "#b8862e", 5);
    p.disco(10, 13, 7, "#fff3a8", 3.6);
    p.disco(10, 13, 4, "#e6b85c", 2);
    for (const x of [4, 10, 16]) p.ret(x - 0.5, x === 10 ? 1 : 4, 1, 5, "#ffd84a");
  },
  julgamento(p) {
    p.poligono([[7, 0], [13, 0], [15, 15], [5, 15]], "#ffd84a");
    p.poligono([[9, 0], [11, 0], [12, 15], [8, 15]], "#fffbe0");
    p.disco(10, 16, 7.5, "#ffb347", 2.6);
  },
  nota(p) {
    p.disco(6, 15, 3.4, "#f59ae0", 2.6);
    p.ret(8, 3, 2, 12, "#f59ae0");
    p.poligono([[9, 3], [16, 6], [16, 9], [9, 6]], "#f59ae0");
  },
  "acorde-cortante"(p) {
    for (const [r, cor] of [[5, "#fff0fb"], [9, "#f59ae0"], [13, "#b25aa8"]] as const) arco(p, 3, 10, r, -48, 48, cor, 1.1);
    p.disco(3, 10, 2, "#ffeccf");
  },
  marcha(p) {
    for (const x of [3, 9, 15]) p.poligono([[x - 2, 4], [x + 1, 4], [x + 5, 10], [x + 1, 16], [x - 2, 16], [x + 2, 10]], x === 15 ? "#dffff8" : "#7fe0d0");
  },
  acalanto(p) {
    p.disco(9, 10, 7.5, "#fff3a8");
    p.disco(13, 7.6, 6.4, "#35264f");
    for (const [x, y, l] of [[13, 3, 5], [15, 9, 3]] as const) {
      p.ret(x, y, l, 1, "#ffeccf");
      p.ret(x, y + 3, l, 1, "#ffeccf");
      p.traco([[x + l - 1, y + 0.5], [x, y + 3]], 0.6, 0.6, "#ffeccf");
    }
  },
  balada(p) {
    p.disco(7, 13, 5.5, "#a5743f");
    p.disco(7, 13, 2, "#3a2413");
    p.traco([[10, 10], [17, 2]], 1.2, 1, "#e0b878");
    p.ret(15, 1, 4, 3, "#8a5a2e");
    p.traco([[5, 15], [16, 3]], 0.4, 0.4, "#ffeccf");
  },
  "grande-final"(p) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      p.traco([[10 + Math.cos(a) * 4, 10 + Math.sin(a) * 4], [10 + Math.cos(a) * 9, 10 + Math.sin(a) * 9]], 1.2, 0.5, i % 2 ? "#f59ae0" : "#ffe45e");
    }
    p.disco(10, 10, 4, "#fffbe0");
  },
  // ---- Abertas pela árvore
  estandarte(p) {
    p.traco([[5, 1], [5, 19]], 1.1, 1.1, MADEIRA);
    p.poligono([[6, 2], [18, 4], [15, 8], [18, 12], [6, 11]], "#4f6fd0");
    p.ret(9, 5, 2, 5, "#ffd84a");
    p.ret(8, 6, 4, 2, "#ffd84a");
  },
  terremoto(p) {
    p.poligono([[1, 13], [6, 11], [10, 14], [14, 11], [19, 13], [19, 19], [1, 19]], "#8a5a34");
    p.traco([[10, 12], [8, 15], [12, 16], [10, 19]], 1, 1, CONTORNO);
    for (const [x, y, l] of [[3, 5, 4], [9, 2, 5], [15, 6, 3]] as const) p.ret(x, y, l, l, "#c79a68");
  },
  vinganca(p) {
    p.poligono([[10, 18], [2, 9], [2, 5], [6, 2], [10, 5], [14, 2], [18, 5], [18, 9]], "#c2243c");
    p.traco([[14, 1], [8, 8], [12, 11], [7, 19]], 1.4, 1, "#ffd84a");
  },
  "nuvem-toxica"(p) {
    for (const [x, y, r] of [[6, 13, 4.5], [13, 12, 5.5], [10, 7, 4.5]] as const) p.disco(x, y, r, "#5fa83e");
    for (const [x, y, r] of [[6, 12, 2.4], [12, 10, 3]] as const) p.disco(x, y, r, "#9be86a");
    for (const [x, y] of [[4, 3], [16, 4]] as const) p.disco(x, y, 1.2, "#d6ffb8");
  },
  "corte-rubro"(p) {
    arco(p, 10, 10, 7.5, 20, 320, "#c2243c", 1.8);
    arco(p, 10, 10, 6.6, 120, 320, "#ffb0ba", 0.8);
    p.disco(10, 11, 2.2, "#ff5a6e");
  },
  fumaca(p) {
    for (const [x, y, r, cor] of [[5, 13, 4.4, "#4a3a6a"], [14, 13, 5, "#5a4a80"], [10, 7, 5, "#6a5a98"]] as const) p.disco(x, y, r, cor);
    p.ret(6, 9, 3, 2, "#ffe45e");
    p.ret(12, 9, 3, 2, "#ffe45e");
  },
  "flecha-serpente"(p) {
    p.traco([[2, 17], [6, 12], [4, 9], [10, 11], [11, 6], [15, 6]], 1.4, 1.2, "#5fa83e");
    p.poligono([[13, 3], [19, 4], [17, 9], [12, 8]], "#9be86a");
    p.ret(16, 5, 1, 1, CONTORNO);
  },
  "flecha-rubra"(p) {
    flecha(p, [3, 17], [15, 5], "#c2243c", "#ff8a98");
    p.disco(5, 6, 2.6, "#ff5a6e");
    p.poligono([[5, 1], [7, 5], [3, 5]], "#ff5a6e");
  },
  rede(p) {
    arco(p, 10, 10, 8, 0, 360, "#e0b878", 1);
    for (const d of [6, 10, 14]) {
      p.traco([[d, 3], [d, 17]], 0.5, 0.5, "#e0b878");
      p.traco([[3, d], [17, d]], 0.5, 0.5, "#e0b878");
    }
    for (const [x, y] of [[2, 10], [18, 10], [10, 2], [10, 18]] as const) p.disco(x, y, 1.5, SOMBRA_DO_ACO);
  },
  "bola-de-fogo"(p) {
    p.poligono([[19, 1], [16, 12], [9, 17], [3, 12], [8, 4]], "#d23a1e");
    p.disco(8, 12, 6, "#ff7a2e");
    p.disco(7, 13, 3.4, "#ffe28a");
  },
  "nova-de-gelo"(p) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      p.poligono([[10 + c * 9, 10 + s * 9], [10 + c * 3 - s * 2, 10 + s * 3 + c * 2], [10 + c * 3 + s * 2, 10 + s * 3 - c * 2]], i % 2 ? "#7fd4ff" : "#e8f8ff");
    }
  },
  "nuvem-de-trovao"(p) {
    for (const [x, y, r] of [[5, 7, 4], [10, 5, 4.6], [15, 7, 4]] as const) p.disco(x, y, r, "#6a6f9a");
    p.ret(4, 7, 12, 3, "#8d93c0");
    p.poligono([[11, 10], [6, 15], [9, 15], [8, 19], [14, 13], [11, 13]], "#ffe45e");
  },
  aurora(p) {
    for (const [x, cor] of [[2, "#8ff0c8"], [7, "#7fc4ff"], [12, "#f59ae0"]] as const) p.poligono([[x, 5], [x + 4, 2], [x + 5, 15], [x + 1, 18]], cor);
    p.disco(17, 4, 1.4, "#fffbe0");
  },
  "martelo-celeste"(p) {
    p.traco([[10, 10], [10, 19]], 1.2, 1.2, MADEIRA);
    p.ret(3, 2, 14, 8, "#ffd84a");
    p.ret(5, 4, 10, 3, "#fffbe0");
    p.ret(3, 9, 14, 1, "#b8862e");
  },
  praga(p) {
    p.disco(10, 8, 6.6, "#b98aff");
    p.ret(7, 13, 6, 4, "#b98aff");
    for (const x of [7.4, 12.6]) p.disco(x, 8, 1.8, CONTORNO);
    p.ret(9, 14, 1, 3, CONTORNO);
    for (const [x, y] of [[2, 16], [17, 17], [17, 3]] as const) p.disco(x, y, 1.5, "#9be86a");
  },
  "passo-de-danca"(p) {
    p.traco([[1, 15], [5, 9], [9, 14], [13, 7], [18, 9]], 1.3, 1, "#7fe0d0");
    p.poligono([[19, 9], [14, 11], [15, 5]], "#dffff8");
    p.disco(5, 4, 1.8, "#f59ae0");
    p.ret(6, 0, 1, 4, "#f59ae0");
  },
  hino(p) {
    p.poligono([[2, 7], [10, 3], [18, 7], [18, 10], [10, 18], [2, 10]], "#e6b85c");
    p.poligono([[4, 8], [10, 5], [16, 8], [16, 9], [10, 15], [4, 9]], "#fff3a8");
    p.disco(8, 11, 1.7, "#a03a80");
    p.ret(9, 6, 1, 5, "#a03a80");
    p.ret(9, 6, 4, 1, "#a03a80");
  },
  lamento(p) {
    p.poligono([[4, 8], [7, 2], [13, 2], [16, 8], [17, 18], [13, 15], [10, 18], [7, 15], [3, 18]], "#b98aff");
    p.disco(7.6, 7, 1.5, CONTORNO);
    p.disco(12.4, 7, 1.5, CONTORNO);
    p.disco(10, 11.6, 2, CONTORNO);
  },
  // ---- Das raças
  "segundo-folego"(p) {
    for (const [y, w] of [[5, 12], [10, 15], [15, 9]] as const) {
      p.traco([[2, y], [w, y]], 1.1, 1.1, "#7fe0d0");
      arco(p, w, y - 2, 2.2, -90, 90, "#dffff8", 1);
    }
  },
  "passo-leve"(p) {
    for (const [x, cor] of [[4, "#4a5a8a"], [8, "#7f98d0"], [13, "#dfeaff"]] as const) {
      p.disco(x, 5, 2.4, cor);
      p.poligono([[x - 2, 8], [x + 2, 8], [x + 4, 18], [x - 4, 18]], cor);
    }
  },
  "pele-de-pedra"(p) {
    p.poligono([[4, 4], [12, 1], [18, 6], [17, 15], [9, 19], [2, 13]], "#8f8a7e");
    p.poligono([[5, 5], [12, 2], [13, 8], [6, 10]], "#c9c4b6");
    p.traco([[13, 8], [10, 13], [12, 18]], 0.8, 0.8, "#4a463e");
    p.traco([[6, 10], [10, 13]], 0.8, 0.8, "#4a463e");
  },
  urro(p) {
    p.poligono([[1, 6], [8, 3], [10, 9], [8, 16], [1, 13]], "#4f9a4a");
    p.poligono([[5, 7], [10, 6], [9, 13], [5, 12]], CONTORNO);
    p.ret(7, 6, 1, 3, "#fffbe0");
    p.ret(7, 11, 1, 2, "#fffbe0");
    for (const [r, cor] of [[6, "#ffb347"], [10, "#ff7a4a"]] as const) arco(p, 9, 10, r, -45, 45, cor, 1.2);
  },
  "sopro-de-fogo"(p) {
    p.poligono([[1, 10], [18, 1], [19, 10], [18, 19]], "#d23a1e");
    p.poligono([[2, 10], [15, 4], [16, 10], [15, 16]], "#ff8a3c");
    p.poligono([[3, 10], [11, 7], [12, 10], [11, 13]], "#fff3a8");
  },
  bomba(p) {
    p.disco(9, 12, 6.6, "#2e2a40");
    p.disco(7, 10, 1.8, "#8d93ab");
    p.ret(11, 4, 4, 3, "#5a5470");
    p.traco([[13, 4], [15, 2], [17, 3]], 0.7, 0.7, MADEIRA);
    p.disco(18, 3, 1.7, "#ffe45e");
  },
  // Talento que não mexe em habilidade nenhuma: só deixa a pessoa mais forte.
  talento(p) {
    p.poligono([[10, 1], [12.5, 7.5], [19, 10], [12.5, 12.5], [10, 19], [7.5, 12.5], [1, 10], [7.5, 7.5]], "#ffd84a");
    p.disco(10, 10, 2.6, "#fffbe0");
  },
  pulo(p) {
    p.poligono([[10, 1], [16, 8], [12, 8], [12, 13], [8, 13], [8, 8], [4, 8]], "#8fe388");
    p.disco(10, 17, 6, "#17112b", 1.6);
  },
  esquiva(p) {
    // Uma bota com riscos de vento.
    p.poligono([[8, 3], [13, 3], [13, 11], [18, 13], [18, 16], [7, 16]], "#a5743f");
    p.ret(7, 16, 12, 2, "#5a3a22");
    p.ret(8, 3, 5, 2, "#e0b878");
    for (const [y, l] of [[6, 4], [10, 5], [14, 4]] as const) p.ret(1, y, l, 1, "#a9c8ff");
  },
};

export function desenharIcone(nome: NomeDeIcone): HTMLCanvasElement {
  const p = new Pincel(LADO_DO_ICONE, LADO_DO_ICONE);
  DESENHOS[nome](p);
  p.contorno(CONTORNO);
  return p.canvas;
}
