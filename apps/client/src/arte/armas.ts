import { arco, disco, estrela, type Forma, type Gravura, juntas, menos, poligono, type Ponto, posta, traco } from "./gravura.ts";

/**
 * As armas do jogo, uma vez só: o mesmo desenho serve para o ícone e para a mão do personagem.
 * Todas apontam para cima em volta de (0, 0); o cabo termina embaixo.
 */
export type NomeDeArma =
  | "espada" | "machado" | "lanca"
  | "cimitarra" | "katana" | "foice" | "adaga"
  | "arco" | "besta" | "estilingue"
  | "cajado" | "cristal" | "lua"
  | "maca" | "martelo" | "baculo"
  | "alaude" | "harpa" | "rapieira";

const [ACO, OURO, MADEIRA, COURO] = ["#aeb7cf", "#e0a83e", "#8a5530", "#5e3524"];

export interface JeitoDaArma {
  lamina?: string;
  enfeite?: string;
  /** Até onde o cabo das armas compridas desce. No ícone é curto; na mão, inteiro. */
  haste?: number;
}

export function desenharArma(g: Gravura, qual: NomeDeArma, x: number, y: number, graus = 45, vezes = 1, { lamina, enfeite = OURO, haste = 17 }: JeitoDaArma = {}): void {
  const p = (f: Forma) => posta(f, x, y, graus, vezes);
  const aco = lamina ?? ACO;
  const punho = (alto: number, cor = COURO) => {
    g.forma(p(traco([[0, alto], [0, alto + 7]], 1.5)), cor, { relevo: 1.4 });
    g.forma(p(disco(0, alto + 8.5, 2.2)), enfeite, { lustro: true });
  };
  const cabo = (ate: number, raio = 1.5, cor = MADEIRA) => g.forma(p(traco([[0, haste], [0, ate]], raio)), cor, { relevo: raio });

  switch (qual) {
    // ---- Guardião
    case "espada":
      punho(7.5);
      g.forma(p(poligono([-3, 7], [-3, -12], [0, -17], [3, -12], [3, 7])), aco, { relevo: 3, lustro: true });
      g.forma(p(traco([[0, -10], [0, 5]], 0.7)), aco, { tom: -2.4, contorno: null });
      g.forma(p(poligono([-8, 6], [8, 6], [6.5, 9], [-6.5, 9])), enfeite, { lustro: true });
      break;
    case "machado":
      cabo(-14);
      for (const s of [-1, 1]) {
        g.forma(p(menos(poligono([0.8 * s, -12], [6 * s, -15], [11 * s, -10], [11.5 * s, -4], [9 * s, 1], [5 * s, -2], [0.8 * s, -4]), disco(4 * s, -17, 3.4))), aco, { relevo: 3, lustro: true, tom: s < 0 ? 0.6 : -0.6 });
      }
      g.forma(p(disco(0, -8, 2.4)), enfeite, { lustro: true });
      break;
    case "lanca":
      cabo(-8, 1.3);
      // Fita vermelha amarrada logo abaixo da ponta.
      g.forma(p(poligono([0.5, -6], [7, -2], [5, 2], [8, 7], [2, 3])), "#c2303c", { relevo: 1.6 });
      g.forma(p(poligono([0, -23], [4.6, -13], [1.8, -7], [-1.8, -7], [-4.6, -13])), aco, { relevo: 3, lustro: true });
      g.forma(p(traco([[-3, -6.4], [3, -6.4]], 1.3)), enfeite, { lustro: true });
      break;
    // ---- Lâmina
    case "cimitarra": {
      punho(8);
      const curva: Ponto[] = [[-1.5, 7], [-3, 0], [-1, -7], [4, -13], [10, -17], [8, -9], [5, -2], [3, 7]];
      g.forma(p(poligono(...curva)), aco, { relevo: 2.8, lustro: true });
      g.forma(p(traco([[0, 5], [0, 0], [2, -6], [6, -11]], 0.7, 0.4)), aco, { tom: -2, contorno: null });
      g.forma(p(traco([[-5, 9], [0, 7], [6, 5]], 1.5)), enfeite, { lustro: true });
      break;
    }
    case "katana":
      g.forma(p(traco([[0, 6], [0, 16]], 1.6)), "#3a2a4a", { relevo: 1.4 });
      for (const d of [8, 11, 14]) g.forma(p(traco([[-0.8, d], [0.8, d]], 0.45)), "#e8dfc6", { contorno: null });
      g.forma(p(traco([[0, 16], [3, 19], [1, 22]], 0.8, 0.5)), "#c2303c", { contorno: null });
      g.forma(p(poligono([-1.8, 5], [-1.4, -8], [1, -19], [3.4, -22], [2.6, -8], [1.8, 5])), lamina ?? "#c9d3e6", { relevo: 1.6, lustro: true });
      g.forma(p(disco(0, 5.4, 4, 1.7)), enfeite, { lustro: true });
      break;
    case "foice":
      cabo(-14, 1.4, "#4a3a5a");
      g.forma(p(poligono([-2, -17], [5, -18], [12, -15], [17, -8], [18, 0], [14, -6], [8, -10], [1, -11], [-2, -11])), lamina ?? "#b9a8dc", { relevo: 2.6, lustro: true });
      g.forma(p(poligono([-1, -16], [-6, -15], [-1, -11])), lamina ?? "#b9a8dc", { relevo: 1.6 });
      g.forma(p(disco(0, -14, 2.4)), enfeite, { lustro: true });
      g.forma(p(traco([[0, 3], [-5, 5]], 1.2)), COURO);
      break;
    case "adaga":
      punho(4);
      g.forma(p(poligono([-2.6, 3], [-2.2, -6], [0, -12], [2.2, -6], [2.6, 3])), aco, { relevo: 2.4, lustro: true });
      g.forma(p(traco([[-5, 3.4], [5, 3.4]], 1.4)), enfeite, { lustro: true });
      break;
    // ---- Caçador
    case "arco":
      g.forma(p(traco([[6, -15], [6, 15]], 0.5)), "#efe6cf", { contorno: null, aceso: true });
      g.forma(p(traco([[6, -15], [1, -12], [-4, -6], [-5, 0], [-4, 6], [1, 12], [6, 15]], 1.7)), MADEIRA, { relevo: 1.7 });
      g.forma(p(traco([[-5, -3], [-5, 3]], 2.3)), COURO, { relevo: 2 });
      for (const s of [-1, 1]) g.forma(p(disco(6, 15 * s, 1.7)), enfeite);
      break;
    case "besta":
      g.forma(p(traco([[-13, -4], [0, 3], [13, -4]], 0.45)), "#efe6cf", { contorno: null, aceso: true });
      g.forma(p(poligono([-2.4, -11], [2.4, -11], [2.6, 9], [4.4, 16], [-1, 16], [-2.6, 9])), MADEIRA, { relevo: 2.4 });
      g.forma(p(traco([[-13, -4], [-8, -9], [0, -11], [8, -9], [13, -4]], 1.7)), aco, { relevo: 1.7, lustro: true });
      g.forma(p(traco([[0, 6], [0, -14]], 0.6)), "#e8dfc6", { contorno: null });
      g.forma(p(poligono([0, -18], [2.4, -12], [-2.4, -12])), aco, { lustro: true });
      g.forma(p(disco(0, 6, 1.7)), enfeite, { lustro: true });
      break;
    case "estilingue":
      g.forma(p(traco([[0, 15], [0, 2]], 2.1, 1.8)), MADEIRA, { relevo: 2 });
      for (const s of [-1, 1]) {
        g.forma(p(traco([[0, 3], [5 * s, -3], [7 * s, -11]], 1.8, 1.5)), MADEIRA, { relevo: 1.8 });
        g.forma(p(traco([[7 * s, -10], [2 * s, -1]], 0.6)), "#c2303c", { contorno: null, aceso: true });
      }
      g.forma(p(disco(0, 0, 3.2)), "#8f98ae", { lustro: true });
      g.forma(p(traco([[-1.6, 8], [1.6, 8]], 1.2)), COURO);
      break;
    // ---- Mago
    case "cajado":
      g.forma(p(traco([[0, haste], [-1, haste * 0.5], [1, 0], [0, -7]], 1.8, 1.6)), MADEIRA, { relevo: 1.8 });
      g.forma(p(arco(0, -11, 5.4, 60, 330, 1.7, 1)), MADEIRA, { relevo: 1.6, tom: 0.6 });
      g.forma(p(disco(0.4, -11, 3.1)), enfeite === OURO ? "#ff9a3c" : enfeite, { aceso: true, relevo: 3 });
      break;
    case "cristal":
      cabo(-6, 1.3, "#5a6a92");
      for (const s of [-1, 1]) g.forma(p(traco([[0, -3], [5 * s, -6], [5 * s, -11]], 1.2, 0.7)), enfeite, { lustro: true });
      g.forma(p(poligono([0, -23], [4, -16], [3, -9], [0, -6], [-3, -9], [-4, -16])), lamina ?? "#5fd0f4", { relevo: 3, lustro: true });
      g.forma(p(poligono([-1, -20], [0.8, -16], [-0.6, -10])), "#eafcff", { contorno: null, aceso: true });
      break;
    case "lua":
      cabo(-6, 1.3, "#6a5a9a");
      g.forma(p(menos(disco(0, -13, 9), disco(3.4, -15.4, 7))), "#ffe39a", { relevo: 3, lustro: true });
      g.forma(p(estrela(3.6, -15.6, 4, 1.7, 5)), "#fffbe0", { aceso: true, relevo: 2 });
      g.forma(p(disco(0, -4, 1.9)), enfeite, { lustro: true });
      break;
    // ---- Sacerdote
    case "maca": {
      g.forma(p(traco([[0, 16], [0, -5]], 1.7)), MADEIRA, { relevo: 1.7 });
      for (const a of [0, 45, 90, 135, 180, 225, 270, 315]) g.forma(p(posta(poligono([-1.8, -5], [1.8, -5], [0, -9.4]), 0, -9, a)), aco, { relevo: 1.4 });
      g.forma(p(disco(0, -9, 5.8)), aco, { relevo: 5, lustro: true });
      g.forma(p(traco([[-3, -2], [3, -2]], 1.4)), enfeite);
      break;
    }
    case "martelo":
      cabo(-5, 1.8);
      g.forma(p(poligono([-10, -14], [10, -14], [11, -10], [10, -4], [-10, -4], [-11, -10])), aco, { relevo: 3, lustro: true });
      g.forma(p(poligono([-4, -14.6], [4, -14.6], [4, -3.4], [-4, -3.4])), enfeite, { relevo: 2 });
      break;
    case "baculo":
      cabo(-5, 1.4, "#e8dfc6");
      for (const a of [0, 60, 120, 180, 240, 300]) g.forma(p(posta(poligono([-1.6, -6], [1.6, -6], [0, -11]), 0, -14, a)), enfeite, { relevo: 1.4 });
      g.forma(p(menos(disco(0, -14, 7), disco(0, -14, 4.4))), enfeite, { relevo: 1.6, lustro: true });
      g.forma(p(disco(0, -14, 3.4)), "#fff3b0", { aceso: true, relevo: 3 });
      g.forma(p(traco([[-3.4, -4], [3.4, -4]], 1.3)), enfeite, { lustro: true });
      break;
    // ---- Bardo
    case "alaude":
      g.forma(p(traco([[0, 2], [0, -13]], 1.7)), COURO, { relevo: 1.5 });
      g.forma(p(poligono([-3, -12], [3, -12], [4, -18], [-2, -17])), MADEIRA);
      g.forma(p(juntas(disco(0, 8, 8.4, 8), disco(0, 1.5, 5))), "#c07a3c", { relevo: 4 });
      g.forma(p(disco(0, 6, 2.7)), "#2a1418", { contorno: null });
      for (const d of [-1.1, 1.1]) g.forma(p(traco([[d, 13], [d * 0.6, -13]], 0.35)), "#fff3cf", { contorno: null, aceso: true });
      g.forma(p(traco([[-3, 13], [3, 13]], 1)), enfeite);
      break;
    case "harpa":
      for (const [d, a, b] of [[-3.4, -9, 9], [0, -10, 6], [3.4, -9, 2]] as const) g.forma(p(traco([[d, a], [d, b]], 0.4)), "#fff3cf", { contorno: null, aceso: true });
      g.forma(p(traco([[-7, -11], [-7, 14]], 1.9, 1.7)), enfeite, { relevo: 1.8, lustro: true });
      g.forma(p(traco([[-7, 14], [0, 10], [8, -5]], 2.7, 1.9)), "#b5542e", { relevo: 2.4 });
      g.forma(p(traco([[-7, -11], [-3, -14], [2, -10], [8, -6]], 1.8, 1.6)), enfeite, { relevo: 1.7, lustro: true });
      g.forma(p(disco(-7, -12.6, 2.6)), "#5fd0c4", { lustro: true });
      break;
    case "rapieira":
      g.forma(p(traco([[0, 8], [0, 15]], 1.3)), COURO, { relevo: 1.3 });
      g.forma(p(poligono([-1.4, 6], [-1, -12], [0, -21], [1, -12], [1.4, 6])), lamina ?? "#d6deee", { relevo: 1.4, lustro: true });
      g.forma(p(menos(disco(0, 8, 6.4, 5.4), juntas(disco(0, 11, 5, 5), poligono([-9, 12], [9, 12], [9, 18], [-9, 18])))), enfeite, { relevo: 2, lustro: true });
      g.forma(p(arco(0, 9, 5.4, -20, 80, 0.9)), enfeite, { lustro: true });
      g.forma(p(disco(0, 16, 1.9)), "#e070d0", { lustro: true });
      break;
  }
}
