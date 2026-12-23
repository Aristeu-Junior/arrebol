import type { NomeDeHabilidade } from "@arrebol/shared";
import { Pincel, type Ponto } from "./pincel.ts";

export type NomeDeIcone = NomeDeHabilidade | "esquiva";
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
