// Peças do cenário desenhadas para o Arrebol, com o mesmo pincel dos ícones e das armas.
import { arco, disco, type Forma, Gravura, juntas, menos, poligono, type Ponto, posta, traco } from "../../apps/client/src/arte/gravura.ts";

const [MADEIRA, ESCURA, FERRO, OURO, PEDRA, PALHA] = ["#9a6238", "#6a3e28", "#5a6078", "#dca640", "#8e8a98", "#d8b458"];
const ret = (x: number, y: number, l: number, a: number): Forma => poligono([x, y], [x + l, y], [x + l, y + a], [x, y + a]);
/** Tábuas lado a lado, com a fresta escura entre elas. */
function tabuas(g: Gravura, x: number, y: number, l: number, a: number, quantas: number, cor: string, emPe = false) {
  g.forma(ret(x, y, l, a), ESCURA, { tom: -1.6 });
  for (let i = 0; i < quantas; i++) {
    const passo = (emPe ? l : a) / quantas;
    const f = emPe ? ret(x + i * passo + 0.4, y, passo - 0.9, a) : ret(x, y + i * passo + 0.4, l, passo - 0.9);
    g.forma(f, cor, { relevo: 1.5, contorno: null, tom: ((i * 7) % 3) * 0.35 - 0.35 });
  }
}
const poste = (g: Gravura, x: number, y1: number, y2: number, r = 1.8, cor = MADEIRA) => g.forma(traco([[x, y1], [x, y2]], r), cor, { relevo: r });

/** Um recorte do acervo colado por cima: arquivo, área em blocos e onde cai. */
export type Colagem = readonly [arquivo: string, area: readonly [number, number, number, number], x: number, y: number];
export interface Propria {
  lado: number;
  desenhar: (g: Gravura) => void;
  /** Mercadoria do acervo, colada entre o balcão e o toldo. */
  colar?: readonly Colagem[];
  porCima?: (g: Gravura) => void;
}

const FRUTAS = "Objects/Small Items/Food/Fruit B.png";
const PAES = "Objects/Small Items/Food/Bread A.png";
const TECIDOS = "Objects/Small Items/Fabric/Fabric Rolls, Groups.png";

/** Barraca de feira: a pessoa fica atrás do balcão, embaixo do toldo. */
function barraca(cor: string, colar: readonly Colagem[]): Propria {
  return {
    lado: 112,
    desenhar(g) {
      for (const x of [14, 98]) poste(g, x, 20, 104, 2);
      g.forma(ret(10, 72, 92, 9), "#b07a48", { relevo: 2 });
      tabuas(g, 12, 81, 88, 23, 9, MADEIRA, true);
      g.forma(ret(12, 81, 88, 3), ESCURA, { contorno: null, tom: -1.4 });
      g.forma(ret(12, 99, 88, 3), ESCURA, { contorno: null });
    },
    colar,
    porCima(g) {
      // O toldo listrado, com a barra em ondas.
      const faixas = 8;
      const topo = (i: number) => 18 + (i * 76) / faixas;
      const pe = (i: number) => 5 + (i * 102) / faixas;
      g.forma(poligono([18, 6], [94, 6], [107, 34], [5, 34]), cor, { relevo: 2 });
      for (let i = 0; i < faixas; i++) {
        const tom = i % 2 ? "#f0e6d0" : cor;
        g.forma(poligono([topo(i), 6.6], [topo(i + 1), 6.6], [pe(i + 1), 34], [pe(i), 34]), tom, { relevo: 0.8, contorno: null });
        g.forma(juntas(ret(pe(i) + 0.4, 33, 102 / faixas - 0.8, 4), disco((pe(i) + pe(i + 1)) / 2, 37, 51 / faixas - 0.4, 4.4)), tom, { relevo: 1.6, tom: -0.7 });
      }
      g.forma(ret(17, 4, 78, 4), MADEIRA, { relevo: 1.6 });
    },
  };
}

function tenda(cor: string, faixa: string): Propria {
  return {
    lado: 112,
    desenhar(g) {
      for (const s of [-1, 1]) g.forma(traco([[56 + s * 44, 84], [56 + s * 53, 95]], 0.6), "#d8c8a0", { contorno: null });
      g.forma(poligono([56, 14], [98, 90], [80, 98], [56, 92], [32, 98], [14, 90]), cor, { relevo: 7 });
      for (const s of [-1, 1]) g.forma(poligono([56 + s * 7, 27], [56 + s * 12, 36], [56 + s * 31, 96], [56 + s * 24, 97]), faixa, { relevo: 1.4, contorno: null });
      g.forma(poligono([56, 42], [70, 95], [42, 95]), "#1c1026", { contorno: "#150d24" });
      for (const s of [-1, 1]) g.forma(poligono([56, 40], [56 + s * 8, 62], [56 + s * 17, 95], [56 + s * 9, 95], [56 + s * 3, 66]), cor, { relevo: 2, tom: s < 0 ? 0.8 : -0.4 });
      for (const s of [-1, 1]) g.forma(traco([[56, 16], [56 + s * 5, 5]], 1.3), MADEIRA);
      g.forma(poligono([56, 4], [68, 7], [56, 11]), faixa);
    },
  };
}

const lapide = (forma: Forma, tom: number): Propria => ({
  lado: 48,
  desenhar(g) {
    g.forma(disco(24, 41, 13, 4), "#6a5230", { relevo: 3 });
    g.forma(forma, PEDRA, { relevo: 3.4, tom });
    g.forma(juntas(traco([[24, 18], [24, 29]], 0.9), traco([[20, 22], [28, 22]], 0.9)), PEDRA, { tom: -2.6, contorno: null });
    g.forma(traco([[17, 31], [20, 35], [18, 39]], 0.6), "#3a3444", { contorno: null });
    for (const [x, y] of [[15, 38], [31, 39], [28, 36]] as const) g.forma(disco(x, y, 2.4, 1.7), "#5f8a3e", { contorno: null });
  },
});

/** Folhas caídas embaixo de uma árvore, mais juntas no meio. */
const folhas = (cores: readonly string[]): Propria => ({
  lado: 96,
  desenhar(g) {
    for (let i = 0; i < 95; i++) {
      const [giro, longe] = [i * 2.4, Math.sqrt(i / 95)];
      const [x, y] = [48 + Math.cos(giro) * longe * 44, 48 + Math.sin(giro) * longe * 19];
      const cor = cores[i % cores.length] ?? "#d2691e";
      g.forma(posta(disco(0, 0, 1.9, 1.1), Math.round(x), Math.round(y), (i * 47) % 180), cor, { contorno: null, relevo: 1, tom: ((i * 5) % 3) - 1 });
    }
  },
});

export const PROPRIAS: Readonly<Record<string, Propria>> = {
  "barraca-de-frutas": barraca("#b8433a", [
    [FRUTAS, [0, 13.5, 1, 1.5], 14, 40], [FRUTAS, [0, 3.5, 1, 1.5], 34, 40],
    [FRUTAS, [5, 3.5, 1, 1.5], 54, 40], [FRUTAS, [12, 13.5, 1, 1.5], 72, 40],
  ]),
  "barraca-de-paes": barraca("#c98a2c", [[PAES, [1, 0, 1, 1], 14, 58], [PAES, [2, 0, 1, 1], 34, 56], [PAES, [3, 0, 1, 1], 54, 56], [PAES, [0, 1, 1, 1], 72, 60]]),
  "barraca-de-panos": barraca("#4a6ab8", [[TECIDOS, [0, 0, 1, 1], 14, 54], [TECIDOS, [1, 0, 1, 2], 42, 38], [TECIDOS, [2, 0, 1, 2], 68, 38]]),
  poco: {
    lado: 80,
    desenhar(g) {
      g.forma(disco(40, 60, 22, 11), "#1a2440");
      g.forma(disco(40, 59, 17, 7), "#3f7aa8", { relevo: 3, contorno: null });
      g.forma(menos(juntas(disco(40, 58, 24, 12), ret(16, 58, 48, 8), disco(40, 66, 24, 10)), disco(40, 57, 18, 7.4)), PEDRA, { relevo: 3 });
      for (const [x, y] of [[21, 69], [30, 72], [40, 73], [50, 72], [59, 69], [25, 63.4], [35, 66], [45, 66], [55, 63.4]] as const) g.forma(traco([[x, y - 2.4], [x, y + 2.4]], 0.55), "#4a4658", { contorno: null });
      g.forma(arco(40, 57, 21, 20, 160, 0.5), "#4a4658", { contorno: null });
    },
    porCima(g) {
      for (const x of [19, 61]) poste(g, x, 20, 60, 2.2);
      poste(g, 40, 30, 46, 0.6, "#d8c8a0");
      g.forma(traco([[19, 30], [61, 30]], 1.7), ESCURA);
      g.forma(poligono([35, 45], [45, 45], [43.6, 54], [36.4, 54]), MADEIRA, { relevo: 2 }).forma(ret(35, 47, 10, 1.4), FERRO, { contorno: null });
      g.forma(poligono([12, 22], [22, 6], [58, 6], [68, 22]), "#a8483a", { relevo: 3 });
      for (const y of [11, 16]) g.forma(traco([[20 - (y - 6) * 0.4, y], [60 + (y - 6) * 0.4, y]], 0.6), "#5a1f24", { contorno: null });
    },
  },
  "quadro-de-avisos": {
    lado: 72,
    desenhar(g) {
      for (const x of [13, 59]) poste(g, x, 14, 66, 2.4);
      tabuas(g, 13, 20, 46, 31, 5, MADEIRA);
      for (const [x, y, l, a, giro, cor] of [[22, 30, 11, 13, -5, "#f4e8c8"], [36, 28, 10, 11, 4, "#e8d8ac"], [49, 32, 11, 14, 3, "#f4e8c8"], [34, 43, 14, 9, -2, "#f0dcb8"]] as const) {
        const p = (f: Forma) => posta(f, x, y + 2, giro);
        g.forma(p(ret(-l / 2, -a / 2, l, a)), cor, { relevo: 1 });
        for (let d = -a / 2 + 3; d < a / 2 - 1; d += 2.4) g.forma(p(traco([[-l / 2 + 2, d], [l / 2 - 2.4, d]], 0.4)), "#6a5a4a", { contorno: null });
        g.forma(p(disco(0, -a / 2 + 0.6, 1.2)), "#d23a3a", { contorno: null, aceso: true });
      }
      g.forma(poligono([6, 20], [36, 6], [66, 20], [62, 23], [36, 12], [10, 23]), "#a8483a", { relevo: 2.4 });
    },
  },
  banco: {
    lado: 56,
    desenhar(g) {
      for (const x of [9, 47]) g.forma(ret(x - 2, 30, 4, 14), ESCURA);
      for (const y of [17, 23]) g.forma(ret(5, y, 46, 4.6), MADEIRA, { relevo: 1.6 });
      for (const y of [30, 34]) g.forma(ret(4, y, 48, 4), "#b07a48", { relevo: 1.4 });
      for (const x of [9, 47]) poste(g, x, 16, 30, 1.4, ESCURA);
    },
  },
  carroca: {
    lado: 88,
    desenhar(g) {
      g.forma(traco([[60, 56], [86, 62]], 1.8), ESCURA).forma(traco([[60, 48], [84, 56]], 1.6), ESCURA);
      for (const [x, y, r] of [[18, 36, 9], [32, 31, 10], [47, 33, 10], [58, 38, 7]] as const) g.forma(disco(x, y, r, r * 0.8), PALHA, { relevo: 5 });
      for (let i = 0; i < 9; i++) g.forma(traco([[13 + i * 6, 32 + (i % 3) * 3], [16 + i * 6, 28 + (i % 2) * 4]], 0.5), "#f6e29a", { contorno: null });
      tabuas(g, 8, 40, 56, 18, 3, MADEIRA);
      for (const x of [8, 35, 61]) g.forma(ret(x, 37, 3.4, 22), ESCURA);
      for (const x of [20, 52]) {
        g.forma(menos(disco(x, 62, 12), disco(x, 62, 9)), ESCURA, { relevo: 1.6 });
        for (const a of [0, 45, 90, 135]) g.forma(posta(traco([[-9, 0], [9, 0]], 0.9), x, 62, a), MADEIRA, { contorno: null });
        g.forma(disco(x, 62, 2.8), FERRO, { lustro: true });
      }
    },
  },
  espantalho: {
    lado: 72,
    desenhar(g) {
      poste(g, 36, 34, 68, 1.8);
      g.forma(traco([[10, 32], [62, 30]], 1.6), MADEIRA);
      for (const s of [-1, 1]) for (const d of [-2.4, 0, 2.4]) g.forma(traco([[36 + s * 22, 31], [36 + s * 29, 31 + d * 1.6]], 0.7), PALHA, { contorno: null });
      g.forma(poligono([26, 27], [14, 27], [13, 37], [26, 37], [24, 54], [30, 51], [36, 56], [42, 51], [48, 54], [46, 37], [59, 36], [58, 26], [46, 27]), "#5a78a8", { relevo: 4 });
      g.forma(ret(38, 40, 6, 6), "#c8a04a", { relevo: 1 });
      g.forma(disco(36, 19, 8), "#e0c890", { relevo: 4 });
      for (const x of [33, 39]) g.forma(disco(x, 19, 1.2), "#1c1026", { contorno: null });
      g.forma(traco([[32, 23], [36, 24], [40, 23]], 0.6), "#1c1026", { contorno: null });
      g.forma(juntas(disco(36, 13, 14, 3.4), poligono([28, 13], [32, 3], [41, 4], [44, 13])), "#8a5a30", { relevo: 3 });
      g.forma(traco([[29, 11], [43, 11]], 1), "#b8433a", { contorno: null });
    },
  },
  "tenda-roxa": tenda("#6a3f96", "#d8a83e"),
  "tenda-escura": tenda("#4a3a5e", "#a03a4a"),
  "estandarte-dos-pactarios": {
    lado: 80,
    desenhar(g) {
      poste(g, 40, 8, 76, 2);
      g.forma(traco([[24, 14], [56, 14]], 1.5), ESCURA).forma(disco(40, 7, 3), OURO, { lustro: true });
      g.forma(poligono([26, 15], [54, 15], [54, 50], [47, 44], [40, 54], [33, 44], [26, 50]), "#5e2f8a", { relevo: 3 });
      // O olho dentro do sol: marca de quem fez pacto com os dragões.
      g.forma(menos(disco(40, 28, 8.4), disco(40, 28, 6.4)), OURO, { contorno: null });
      g.forma(poligono([34, 28], [40, 24], [46, 28], [40, 32]), OURO, { contorno: null }).forma(disco(40, 28, 1.7, 2.6), "#2a1040", { contorno: null });
    },
  },
  braseiro: {
    lado: 48,
    desenhar(g) {
      for (const s of [-1, 0, 1]) g.forma(traco([[24 + s * 4, 26], [24 + s * 9, 43]], 1.3), FERRO, { relevo: 1.2 });
      g.forma(menos(disco(24, 22, 12, 9), ret(0, 0, 48, 20)), FERRO, { relevo: 3, lustro: true }).forma(disco(24, 20, 12, 3.4), "#3a2030");
      for (const [x, y, r] of [[18, 20, 3], [24, 19, 3.6], [30, 20, 3]] as const) g.forma(disco(x, y, r, r * 0.7), "#ff8a2e", { aceso: true, contorno: null });
    },
  },
  "lapide-redonda": lapide(juntas(disco(24, 20, 9.4, 10), ret(14.6, 20, 18.8, 21)), 0),
  "lapide-quebrada": lapide(poligono([14, 41], [15, 20], [20, 17], [23, 21], [27, 14], [33, 18], [34, 41]), -0.5),
  "placa-de-caminho": {
    lado: 56,
    desenhar(g) {
      poste(g, 28, 8, 52, 2);
      g.forma(poligono([8, 13], [40, 13], [47, 18], [40, 23], [8, 23]), "#b07a48", { relevo: 2 });
      g.forma(poligono([48, 26], [18, 26], [11, 31], [18, 36], [48, 36]), MADEIRA, { relevo: 2 });
      for (const y of [17, 19.4]) g.forma(traco([[13, y], [36, y]], 0.5), ESCURA, { contorno: null });
      for (const y of [30, 32.4]) g.forma(traco([[20, y], [43, y]], 0.5), ESCURA, { contorno: null });
    },
  },
  "arco-da-vila": {
    lado: 144,
    desenhar(g) {
      for (const x of [16, 128]) {
        tabuas(g, x - 7, 30, 14, 100, 3, MADEIRA, true);
        g.forma(ret(x - 10, 116, 20, 16), PEDRA, { relevo: 3 }).forma(ret(x - 9, 26, 18, 6), ESCURA, { relevo: 2 });
        // Lanterna pendurada.
        g.forma(ret(x - 3.6, 52, 7.2, 10), "#ffcf6a", { aceso: true }).forma(poligono([x - 5, 52], [x, 47], [x + 5, 52]), FERRO);
      }
      g.forma(traco([[8, 28], [40, 19], [72, 16], [104, 19], [136, 28]], 4), MADEIRA, { relevo: 3.4 });
      g.forma(traco([[20, 38], [72, 30], [124, 38]], 2), ESCURA);
      // O sol no horizonte, símbolo do vale.
      g.forma(menos(disco(72, 27, 15), ret(40, 28, 64, 30)), "#ffb545", { relevo: 5, aceso: true, contorno: "#150d24" });
      for (const a of [-160, -125, -90, -55, -20]) g.forma(posta(poligono([17, -1.6], [23, 0], [17, 1.6]), 72, 27, a), "#ffb545", { aceso: true });
      g.forma(ret(52, 27, 40, 5), OURO, { relevo: 2, lustro: true });
    },
  },
  bandeirolas: {
    lado: 144,
    desenhar(g) {
      const y = (x: number) => 40 + Math.sin(((x - 6) / 132) * Math.PI) * 15;
      const fio: Ponto[] = Array.from({ length: 23 }, (_, i) => [6 + i * 6, y(6 + i * 6)]);
      g.forma(traco(fio, 0.6), "#3a2430", { contorno: null });
      ["#d8483a", "#f0c040", "#4a8ad0", "#5aa85a", "#e07ab8", "#f08a3a", "#6ac0b8", "#b86ad0", "#d8483a", "#f0c040"].forEach((cor, i) => {
        const x = 13 + i * 13;
        g.forma(poligono([x - 4.6, y(x - 4.6) + 0.6], [x + 4.6, y(x + 4.6) + 0.6], [x, y(x) + 11]), cor, { relevo: 2 });
      });
    },
  },
  // Piso da praça: anéis de pedra em volta da fonte, cada pedra com sua cor e seu desgaste.
  praca: {
    lado: 416,
    desenhar(g) {
      const [cx, cy, achatado] = [208, 208, 0.56];
      const acaso = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
      const cores = ["#b8a58c", "#a8957e", "#c4b299", "#9c8b7c", "#b0a094"];
      const aneis = 15;
      for (let anel = 2; anel < aneis; anel++) {
        const raio = anel * 13.4;
        const pedras = Math.round((raio * Math.PI * 2) / 19);
        const dourado = anel === 5 || anel === 10;
        for (let i = 0; i < pedras; i++) {
          const n = anel * 100 + i;
          // A borda perde pedras aqui e ali, e some na terra.
          if (anel > aneis - 4 && acaso(n) < (anel - aneis + 5) * 0.2) continue;
          const [a, b] = [(i + (anel % 2) / 2) / pedras, (i + 0.86 + (anel % 2) / 2) / pedras].map((t) => t * Math.PI * 2) as [number, number];
          const canto = (giro: number, r: number): Ponto => [cx + Math.cos(giro) * r + (acaso(n + r) - 0.5) * 2, cy + Math.sin(giro) * r * achatado + acaso(n - r) - 0.5];
          const meio = (a + b) / 2;
          const forma = poligono(canto(a, raio + 1), canto(meio, raio + 0.6), canto(b, raio + 1), canto(b, raio + 11.6), canto(meio, raio + 12.4), canto(a, raio + 11.6));
          g.forma(forma, dourado ? "#c98f4e" : (cores[Math.floor(acaso(n + 7) * cores.length)] ?? "#b8a58c"), { relevo: 1.8, contorno: "#5a4034", tom: acaso(n + 3) * 0.9 - 0.7 });
        }
      }
    },
  },
  trapiche: {
    lado: 112,
    desenhar(g) {
      for (const x of [14, 98]) for (const y of [38, 76]) g.forma(ret(x - 3, y, 6, 14), ESCURA, { relevo: 2 });
      for (let i = 0; i < 12; i++) g.forma(ret(10 + i * 7.7, 36, 7, 42), i % 3 ? MADEIRA : "#a86e42", { relevo: 1.4, contorno: "#3a2028" });
      for (const x of [14, 98]) g.forma(ret(x - 3, 28, 6, 12), MADEIRA, { relevo: 2 }).forma(disco(x, 28, 3, 1.6), "#c08a58", { contorno: null });
    },
  },
  "folhas-laranja": folhas(["#d8642c", "#c04a24", "#e88a3c"]),
  "folhas-vermelhas": folhas(["#b02a24", "#d23a1e", "#8a2028"]),
  "folhas-douradas": folhas(["#e0b030", "#f0cc50", "#c08a24"]),
  horta: {
    lado: 72,
    desenhar(g) {
      g.forma(poligono([4, 26], [68, 26], [69, 46], [3, 46]), "#6a4228", { relevo: 4 });
      for (const y of [31, 37, 43]) g.forma(traco([[7, y], [65, y]], 1), "#4a2c20", { contorno: null });
    },
  },
};
