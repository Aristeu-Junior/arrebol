import { type Mapa, sorteio, Terreno, terrenoEm } from "@arrebol/shared";
import folha from "./gerado/blocos.json";

/** Número do bloco na folha, a partir da coluna e da linha. */
const bloco = (coluna: number, linha: number) => linha * folha.colunas + coluna;
const penhasco = (coluna: number, linha: number) => bloco(coluna, folha.linhaInicial.cliff + linha);

/** Quantos blocos há na folha de cada bioma: o primeiro número da folha seguinte. */
export const BLOCOS_POR_BIOMA = folha.colunas * folha.linhas;
/** Onde está, na folha do bioma dele, o bloco de um número qualquer. */
export const naFolha = (numero: number) => ({ x: ((numero % BLOCOS_POR_BIOMA) % folha.colunas) * 32, y: Math.floor((numero % BLOCOS_POR_BIOMA) / folha.colunas) * 32 });

/**
 * Desenho da borda conforme os quatro cantos que são grama:
 * 1 = cima-esquerda, 2 = cima-direita, 4 = baixo-esquerda, 8 = baixo-direita.
 */
type Bordas = Readonly<Record<number, readonly [coluna: number, linha: number]>>;

const GRAMA_SOBRE_TERRA: Bordas = {
  1: [2, 2], 2: [0, 2], 3: [1, 2], 4: [2, 0], 5: [2, 1], 7: [0, 6], 8: [0, 0], 10: [0, 1], 11: [1, 6], 12: [1, 0], 13: [0, 7], 14: [1, 7],
};
const GRAMA_E_AGUA: Bordas = {
  1: [1, 14], 2: [0, 14], 3: [1, 10], 4: [1, 13], 5: [0, 11], 7: [0, 10], 8: [0, 13], 10: [2, 11], 11: [2, 10], 12: [1, 12], 13: [0, 12], 14: [2, 12],
};
/** Os quadros da água se repetem três colunas para a direita. */
const PASSO_DA_AGUA = 3;

export const VAZIO = -1;

export interface Chao {
  base: number[][];
  /** Dois quadros da água, trocados de tempos em tempos. */
  agua: [number[][], number[][]];
  grama: number[][];
  penhasco: number[][];
}

export function montarChao(mapa: Mapa): Chao {
  const grade = () => Array.from({ length: mapa.altura }, () => new Array<number>(mapa.largura).fill(VAZIO));
  const chao: Chao = { base: grade(), agua: [grade(), grade()], grama: grade(), penhasco: grade() };
  const acaso = sorteio(77);
  const por = (camada: number[][], x: number, y: number, valor: number) => {
    const linha = camada[y];
    if (linha) linha[x] = valor + (mapa.bioma[y * mapa.largura + x] ?? 0) * BLOCOS_POR_BIOMA;
  };
  const gramaCheia = () => (acaso() < 0.72 ? bloco(1, 1) : bloco(3 + Math.floor(acaso() * 3), 1 + Math.floor(acaso() * 2)));

  for (let y = 0; y < mapa.altura; y++) {
    for (let x = 0; x < mapa.largura; x++) {
      const cantos = [terrenoEm(mapa, x, y), terrenoEm(mapa, x + 1, y), terrenoEm(mapa, x, y + 1), terrenoEm(mapa, x + 1, y + 1)];
      const mascara = cantos.reduce<number>((soma, t, i) => soma + (t === Terreno.Grama ? 1 << i : 0), 0);
      if (mascara === 15) {
        por(chao.base, x, y, gramaCheia());
      } else if (cantos.includes(Terreno.Agua)) {
        const borda = GRAMA_E_AGUA[mascara];
        if (borda) {
          por(chao.agua[0], x, y, bloco(borda[0], borda[1]));
          por(chao.agua[1], x, y, bloco(borda[0] + PASSO_DA_AGUA, borda[1]));
        } else {
          const onda = acaso() < 0.35 ? 16 + Math.floor(acaso() * 2) : null;
          const coluna = 12 + Math.floor(acaso() * 2);
          por(chao.agua[0], x, y, onda === null ? bloco(1, 11) : bloco(coluna, onda));
          por(chao.agua[1], x, y, onda === null ? bloco(1, 11) : bloco(coluna + 2, onda));
        }
      } else {
        por(chao.base, x, y, bloco(3 + Math.floor(acaso() * 3), 3 + Math.floor(acaso() * 2)));
        const borda = GRAMA_SOBRE_TERRA[mascara];
        if (borda) por(chao.grama, x, y, bloco(borda[0], borda[1]));
      }
    }
  }

  if (mapa.paredao !== null) {
    const topo = mapa.paredao;
    const gruta = { x: 28, largura: 3 };
    /** Colunas em que uma trepadeira de três blocos desce pela pedra. */
    const trepadeiras = [6, 19, 37, 45, 62, 71, ...Array.from({ length: 9 }, (_, i) => 88 + i * 17)];
    for (let x = 0; x < mapa.largura; x++) {
      const liso = 5 + (x % 2);
      por(chao.penhasco, x, topo, penhasco(2, 7));
      const hera = trepadeiras.find((t) => x >= t && x < t + 3);
      if (hera !== undefined) {
        for (const [i, linha] of [11, 10, 10, 12].entries()) por(chao.penhasco, x, topo + i, penhasco(3 + x - hera, linha));
        continue;
      }
      const naGruta = x >= gruta.x && x < gruta.x + gruta.largura;
      for (const [i, linha] of [3, 4, 8].entries()) {
        por(chao.penhasco, x, topo + 1 + i, naGruta ? penhasco(7 + x - gruta.x, 9 + i) : penhasco(liso, linha));
      }
    }
  }
  return chao;
}
