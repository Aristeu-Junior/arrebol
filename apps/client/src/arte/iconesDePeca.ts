import { type Molde, moldeDe, RARIDADES, type Raridade } from "@arrebol/shared";
import { pintarAdorno } from "./adornos.ts";
import { adornosDoMolde, enfeitesDe } from "./camadas.ts";
import { estamparIcone, lerEstampa } from "./estampas.ts";
import { CORES, forjar } from "./forja.ts";
import { arco, disco, estrela, type Fundo, Gravura, juntas, menos, poligono, posta, traco } from "./gravura.ts";
import paletas from "./gerado/paletas.json" with { type: "json" };
import { LADO_DO_ICONE } from "./icones.ts";

/** Os ícones de armas, roupas, amuletos e anéis: o mesmo pincel dos golpes, com o fundo da cor da raridade. */

const FUNDOS: readonly (readonly [claro: string, escuro: string, Fundo])[] = [
  ["#7d7690", "#241c34", "liso"], ["#4f9a54", "#12281e", "liso"], ["#4a86d8", "#0f1c40", "raios"], ["#9a5ae0", "#220f44", "raios"], ["#f0962e", "#47180e", "raios"], ["#f2486a", "#3d0a2a", "estrelas"],
];
const L = LADO_DO_ICONE;
const M = L / 2;

/** O tom do meio de uma cor das paletas dos personagens, para o ícone combinar com a roupa. */
const daPaleta = (qual: "metal" | "tecido", nome: string): string => {
  const cores = (paletas[qual].cores as Record<string, string[]>)[nome];
  return cores?.[Math.floor(cores.length * 0.68)] ?? "#9a9ab0";
};

type Desenho = (g: Gravura, metal: string, pano: string) => void;
const COURO = "#6e4028";
const casco = (g: Gravura, m: string) => g.forma(poligono([M - 11, M + 3], [M - 10, M - 7], [M - 5, M - 12], [M + 5, M - 12], [M + 10, M - 7], [M + 11, M + 3]), m, { relevo: 5, lustro: true });
const rosto = (g: Gravura) => g.forma(poligono([M - 8, M], [M + 8, M], [M + 7, M + 9], [M + 3, M + 13], [M - 3, M + 13], [M - 7, M + 9]), "#241a36", { relevo: 1 });
const olhos = (g: Gravura, y = M + 3) => { for (const s of [-1, 1]) g.forma(disco(M + 3.6 * s, y, 1.3), "#ffe07a", { aceso: true, contorno: null }); };

const ELMOS: Readonly<Record<string, Desenho>> = {
  aberto: (g, m, p) => { rosto(g); olhos(g); casco(g, m); g.forma(poligono([M - 12, M], [M + 12, M], [M + 12, M + 4], [M - 12, M + 4]), m, { relevo: 1.6, lustro: true, tom: -0.6 }); g.forma(poligono([M - 1.6, M + 2], [M + 1.6, M + 2], [M + 1, M + 9], [M - 1, M + 9]), m, { lustro: true }); g.forma(disco(M, M - 12, 2), p, { lustro: true }); },
  fechado: (g, m, p) => { g.forma(poligono([M - 11, M + 12], [M - 11, M - 6], [M - 6, M - 13], [M + 6, M - 13], [M + 11, M - 6], [M + 11, M + 12], [M + 4, M + 15], [M - 4, M + 15]), m, { relevo: 5, lustro: true }); g.forma(poligono([M - 9, M - 1], [M + 9, M - 1], [M + 9, M + 2], [M - 9, M + 2]), "#1a1030", { relevo: 1 }); olhos(g, M + 0.5); for (const x of [-4, 0, 4]) g.forma(traco([[M + x, M + 6], [M + x, M + 11]], 0.7), "#1a1030", { contorno: null }); g.forma(traco([[M, M - 13], [M, M - 2]], 1), p, { lustro: true }); },
  corintio: (g, m, p) => { g.forma(arco(M, M - 2, 13, 190, 350, 3.4), p, { relevo: 2.4 }); g.forma(menos(poligono([M - 11, M + 13], [M - 11, M - 5], [M - 5, M - 11], [M + 5, M - 11], [M + 11, M - 5], [M + 11, M + 13], [M + 3, M + 14], [M + 2, M + 4], [M - 2, M + 4], [M - 3, M + 14]), juntas(disco(M - 5, M + 2, 3.4, 2), disco(M + 5, M + 2, 3.4, 2))), m, { relevo: 3.4, lustro: true }); },
  chifres: (g, m, p) => { rosto(g); olhos(g); for (const s of [-1, 1]) g.forma(traco([[M + 9 * s, M - 3], [M + 15 * s, M - 6], [M + 15 * s, M - 14]], 3, 0.8), "#e8dfc6", { relevo: 2.4 }); casco(g, m); g.forma(poligono([M - 12, M - 1], [M + 12, M - 1], [M + 12, M + 3], [M - 12, M + 3]), p, { relevo: 1.6 }); },
  asas: (g, m, p) => { rosto(g); olhos(g); for (const s of [-1, 1]) for (const [a, t] of [[0, 9], [3, 8], [6, 6]] as const) g.forma(poligono([M + 9 * s, M - 1 + a * 0.5], [M + (13 + t * 0.4) * s, M - 12 + a * 1.6], [M + (10 + t) * s * 0.92, M - 4 + a]), p, { relevo: 1.6 }); casco(g, m); g.forma(poligono([M - 11, M], [M + 11, M], [M, M + 7]), m, { lustro: true }); },
  chapeu: (g, m, p) => { rosto(g); olhos(g); g.forma(poligono([M - 8, M - 1], [M - 4, M - 10], [M + 3, M - 16], [M + 6, M - 14], [M + 8, M - 1]), p, { relevo: 4 }); g.forma(disco(M, M, 16, 4), p, { relevo: 2 }); g.forma(poligono([M - 8, M - 4], [M + 8, M - 4], [M + 8.4, M - 1.4], [M - 8.4, M - 1.4]), m, { lustro: true }); g.forma(estrela(M - 1, M - 9, 2.6, 1.1, 5), m, { aceso: true, contorno: null }); },
  aba: (g, m, p) => { rosto(g); olhos(g); g.forma(poligono([M - 16, M - 2], [M - 9, M - 10], [M, M - 6], [M + 9, M - 10], [M + 16, M - 2], [M + 8, M + 1], [M - 8, M + 1]), p, { relevo: 3 }); g.forma(traco([[M - 15, M - 2], [M - 8, M + 0.6], [M + 8, M + 0.6], [M + 15, M - 2]], 1), m, { lustro: true }); g.forma(traco([[M + 6, M - 7], [M + 11, M - 14], [M + 15, M - 12]], 1.6, 0.6), "#f1efe6", { relevo: 1.4 }); },
  pano: (g, m, p) => { rosto(g); olhos(g); g.forma(juntas(disco(M, M - 5, 11, 8), poligono([M - 11, M - 4], [M + 11, M - 4], [M + 10, M + 2], [M - 10, M + 2])), p, { relevo: 4 }); g.forma(poligono([M + 8, M], [M + 15, M + 4], [M + 12, M + 12], [M + 9, M + 6]), p, { relevo: 2 }); g.forma(disco(M, M - 5, 2.2), m, { lustro: true }); },
  capuz: (g, m, p) => { g.forma(poligono([M - 13, M + 15], [M - 11, M - 6], [M - 4, M - 14], [M + 4, M - 14], [M + 11, M - 6], [M + 13, M + 15]), p, { relevo: 5 }); g.forma(disco(M, M + 2, 7, 8.4), "#160e28", { relevo: 1 }); olhos(g); g.forma(disco(M, M + 13, 2.2), m, { lustro: true }); },
  mascara: (g, m, p) => { g.forma(poligono([M - 13, M - 6], [M - 5, M - 8], [M, M - 5], [M + 5, M - 8], [M + 13, M - 6], [M + 11, M + 4], [M + 5, M + 7], [M, M + 3], [M - 5, M + 7], [M - 11, M + 4]), p, { relevo: 3, lustro: true }); for (const s of [-1, 1]) g.forma(poligono([M + 2.4 * s, M], [M + 6 * s, M - 3], [M + 9.6 * s, M - 1], [M + 6 * s, M + 2.6]), "#1a1030", { relevo: 1 }); g.forma(traco([[M + 12, M - 4], [M + 15, M + 12]], 0.9), m, { lustro: true }); g.forma(estrela(M, M - 7, 3.4, 1.4, 5), m, { lustro: true }); },
  saco: (g, _m, p) => { g.forma(poligono([M - 9, M + 14], [M - 11, M - 4], [M - 5, M - 12], [M + 4, M - 13], [M + 10, M - 5], [M + 10, M + 14]), p, { relevo: 4 }); for (const s of [-1, 1]) g.forma(disco(M + 4 * s, M - 1, 2.3), "#1a1030", { relevo: 1 }); g.forma(traco([[M - 5, M + 7], [M - 2, M + 5], [M + 1, M + 7], [M + 5, M + 5]], 0.8), "#4a2a22", { contorno: null }); g.forma(traco([[M - 10, M + 11], [M + 10, M + 11]], 1), COURO); },
  natal: (g, _m, p) => { rosto(g); olhos(g); g.forma(poligono([M - 10, M - 2], [M - 6, M - 12], [M + 4, M - 15], [M + 13, M - 6], [M + 14, M + 3], [M + 8, M - 5], [M + 10, M - 2]), p, { relevo: 4 }); g.forma(traco([[M - 11, M - 1], [M + 11, M - 1]], 2.8), "#f6f2ea", { relevo: 2 }); g.forma(disco(M + 14, M + 4, 3), "#f6f2ea", { relevo: 2 }); },
};
/** De que família é cada peça do acervo. */
const DO_ELMO: Readonly<Record<string, string>> = {
  barbuta: "corintio", centuriao: "corintio", maximo: "corintio", crista: "corintio", fechado: "fechado", focinho: "fechado", "pao-de-acucar": "fechado", dragao: "chifres", barbaro: "chifres", "elmo-de-chifres": "chifres", chifres: "chifres",
  "elmo-alado": "asas", "chapeu-da-lua": "chapeu", bicorne: "aba", tricornio: "aba", bandana: "pano", turbante: "pano", "turbante-real": "pano", lenco: "pano", faixa: "pano", capuz: "capuz", coifa: "capuz", mascara: "mascara", saco: "saco", natal: "natal",
};

const TRONCOS: Readonly<Record<string, Desenho>> = {
  placas: (g, m, p) => { for (const s of [-1, 1]) g.forma(disco(M + 11 * s, M - 8, 5, 5.6), m, { relevo: 3, lustro: true }); g.forma(poligono([M - 9, M - 11], [M - 3, M - 9], [M + 3, M - 9], [M + 9, M - 11], [M + 10, M + 1], [M + 7, M + 9], [M, M + 12], [M - 7, M + 9], [M - 10, M + 1]), m, { relevo: 4.4, lustro: true }); g.forma(traco([[M, M - 9], [M, M + 10]], 0.7), m, { tom: -2, contorno: null }); g.forma(poligono([M - 8, M + 9], [M + 8, M + 9], [M + 10, M + 16], [M - 10, M + 16]), p, { relevo: 2 }); },
  malha: (g, m, p) => { g.forma(poligono([M - 9, M - 12], [M + 9, M - 12], [M + 15, M - 5], [M + 11, M], [M + 9, M - 3], [M + 10, M + 15], [M - 10, M + 15], [M - 9, M - 3], [M - 11, M], [M - 15, M - 5]), m, { relevo: 3 }); for (let y = -8; y < 14; y += 3) for (let x = -7; x < 8; x += 3) g.forma(disco(M + x + (y % 2 ? 1.5 : 0), M + y, 0.9), m, { tom: -2, contorno: null }); g.forma(traco([[M - 10, M + 5], [M + 10, M + 5]], 1.6), p, { relevo: 1.4 }); },
  couro: (g, m, p) => { g.forma(poligono([M - 9, M - 12], [M + 9, M - 12], [M + 14, M - 4], [M + 10, M - 1], [M + 10, M + 15], [M - 10, M + 15], [M - 10, M - 1], [M - 14, M - 4]), p, { relevo: 3 }); g.forma(poligono([M - 7, M - 11], [M, M - 6], [M + 7, M - 11], [M + 7, M + 13], [M - 7, M + 13]), COURO, { relevo: 3 }); for (const y of [-3, 1, 5, 9]) g.forma(traco([[M - 2, M + y], [M + 2, M + y - 1]], 0.6), m, { contorno: null }); },
  camisa: (g, m, p) => { g.forma(poligono([M - 7, M - 13], [M + 7, M - 13], [M + 15, M - 3], [M + 11, M + 2], [M + 8, M - 2], [M + 12, M + 16], [M - 12, M + 16], [M - 8, M - 2], [M - 11, M + 2], [M - 15, M - 3]), p, { relevo: 4 }); g.forma(poligono([M - 4, M - 13], [M + 4, M - 13], [M, M - 5]), "#e8d2b0", { relevo: 1.4 }); g.forma(traco([[M - 9, M + 4], [M + 9, M + 4]], 1.4), m, { lustro: true }); },
  quimono: (g, m, p) => { g.forma(poligono([M - 7, M - 13], [M + 7, M - 13], [M + 17, M - 6], [M + 15, M + 5], [M + 8, M + 1], [M + 10, M + 16], [M - 10, M + 16], [M - 8, M + 1], [M - 15, M + 5], [M - 17, M - 6]), p, { relevo: 4 }); g.forma(traco([[M - 5, M - 13], [M + 5, M + 1]], 1.4), "#f1efe6", { relevo: 1.2 }); g.forma(traco([[M + 5, M - 13], [M, M - 6]], 1.4), "#f1efe6", { relevo: 1.2 }); g.forma(poligono([M - 9, M + 2], [M + 9, M + 2], [M + 9, M + 7], [M - 9, M + 7]), m, { relevo: 1.6 }); },
  legiao: (g, m, p) => { for (const s of [-1, 1]) for (const y of [0, 3, 6]) g.forma(traco([[M + 6 * s, M - 11 + y], [M + 14 * s, M - 7 + y]], 1.9), m, { relevo: 1.6, lustro: true }); for (const y of [-6, -1, 4, 9]) g.forma(poligono([M - 9, M + y - 2], [M + 9, M + y - 2], [M + 9, M + y + 2.4], [M - 9, M + y + 2.4]), m, { relevo: 1.8, lustro: true }); for (const x of [-7, -2.4, 2.4, 7]) g.forma(poligono([M + x - 2, M + 11], [M + x + 2, M + 11], [M + x + 2, M + 17], [M + x - 2, M + 17]), p, { relevo: 1.4 }); },
};
const DO_TRONCO: Readonly<Record<string, string>> = { fraque: "couro", gibao: "couro", colete: "couro", lorigao: "legiao", "meia-placa": "placas" };

const BOTAS: Readonly<Record<string, Desenho>> = {
  bota: (g, m, p) => { for (const [x, y] of [[-5, -2], [5, 2]] as const) { g.forma(poligono([M + x - 4, M + y - 11], [M + x + 4, M + y - 11], [M + x + 4, M + y + 4], [M + x + 10, M + y + 8], [M + x + 10, M + y + 12], [M + x - 4, M + y + 12]), p, { relevo: 3 }); g.forma(traco([[M + x - 4, M + y - 10], [M + x + 4, M + y - 10]], 1.7), m, { relevo: 1.4 }); } },
  metal: (g, m) => { for (const [x, y] of [[-5, -2], [5, 2]] as const) { g.forma(poligono([M + x - 4, M + y - 12], [M + x + 4, M + y - 12], [M + x + 4, M + y + 4], [M + x + 11, M + y + 9], [M + x + 10, M + y + 12], [M + x - 4, M + y + 12]), m, { relevo: 3, lustro: true }); for (const d of [-4, 1, 6]) g.forma(traco([[M + x - 4, M + y + d], [M + x + 4, M + y + d]], 0.5), m, { tom: -2, contorno: null }); g.forma(disco(M + x, M + y - 8, 3), m, { lustro: true }); } },
  sandalia: (g, m, p) => { for (const [x, y] of [[-6, -3], [5, 3]] as const) { g.forma(poligono([M + x - 5, M + y + 8], [M + x + 10, M + y + 8], [M + x + 9, M + y + 11], [M + x - 5, M + y + 11]), p, { relevo: 1.6 }); for (const [a, b] of [[-4, 4], [0, 0], [4, -4]] as const) g.forma(traco([[M + x + a, M + y + 8], [M + x - 1 + b * 0.4, M + y - 6 + a]], 0.9), p, { relevo: 1 }); g.forma(poligono([M + x - 3, M + y - 1], [M + x - 10, M + y - 8], [M + x - 9, M + y + 1]), m, { relevo: 1.4 }); } },
};
const DAS_BOTAS: Readonly<Record<string, string>> = { placas: "metal", bico: "metal", sandalias: "sandalia" };

const CAPAS: Readonly<Record<string, Desenho>> = {
  lisa: (g, m, p) => { g.forma(poligono([M - 6, M - 14], [M + 6, M - 14], [M + 12, M + 13], [M + 6, M + 15], [M, M + 13], [M - 6, M + 15], [M - 12, M + 13]), p, { relevo: 5 }); for (const x of [-4, 3]) g.forma(traco([[M + x * 0.6, M - 9], [M + x * 1.4, M + 12]], 0.7), p, { tom: -2.2, contorno: null }); g.forma(traco([[M - 6, M - 13], [M + 6, M - 13]], 1.8), m, { lustro: true }); g.forma(disco(M, M - 12, 2.4), m, { lustro: true }); },
  debruada: (g, m, p) => { g.forma(poligono([M - 6, M - 14], [M + 6, M - 14], [M + 14, M + 14], [M - 14, M + 14]), m, { relevo: 3, lustro: true }); g.forma(poligono([M - 4.4, M - 13], [M + 4.4, M - 13], [M + 11, M + 11.4], [M - 11, M + 11.4]), p, { relevo: 4 }); g.forma(traco([[M - 7, M - 14], [M - 4, M - 17]], 1.6), p); g.forma(traco([[M + 7, M - 14], [M + 4, M - 17]], 1.6), p); g.forma(disco(M, M - 13, 2.6), m, { lustro: true }); },
  rasgada: (g, m, p) => { g.forma(poligono([M - 6, M - 14], [M + 6, M - 14], [M + 12, M + 8], [M + 9, M + 6], [M + 8, M + 15], [M + 4, M + 9], [M + 1, M + 14], [M - 2, M + 8], [M - 6, M + 15], [M - 8, M + 7], [M - 12, M + 10]), p, { relevo: 4 }); for (const [x, y] of [[-3, 0], [4, 3]] as const) g.forma(disco(M + x, M + y, 1.6, 2.4), "#1a1030", { contorno: null }); g.forma(disco(M, M - 12, 2.2), m, { lustro: true }); },
  asas: (g, m, p) => { for (const s of [-1, 1]) { g.forma(poligono([M + 1 * s, M - 2], [M + 5 * s, M - 13], [M + 16 * s, M - 10], [M + 15 * s, M + 2], [M + 11 * s, M - 1], [M + 9 * s, M + 8], [M + 6 * s, M + 3], [M + 3 * s, M + 12]), p, { relevo: 3 }); for (const [x, y] of [[15, 1], [9, 7], [3, 11]] as const) g.forma(traco([[M + 5 * s, M - 12], [M + x * s, M + y]], 0.8), p, { tom: -1.6, contorno: null }); g.forma(disco(M + 5 * s, M - 13, 1.6), m, { lustro: true }); } },
};
const DA_CAPA: Readonly<Record<string, string>> = { "asas-de-morcego": "asas", "asas-de-dragao": "asas" };

const OMBROS: Readonly<Record<string, Desenho>> = {
  metal: (g, m, p) => { for (const [s, x, y] of [[-1, -6, -2], [1, 7, 4]] as const) { for (const d of [8, 4, 0]) g.forma(disco(M + x + d * 0.3 * s, M + y + d, 9 - d * 0.35, 6), m, { relevo: 3, lustro: true }); g.forma(disco(M + x, M + y - 1, 2), p, { lustro: true }); } },
  pano: (g, m, p) => { g.forma(poligono([M - 5, M - 10], [M + 5, M - 10], [M + 15, M + 2], [M + 12, M + 9], [M, M + 5], [M - 12, M + 9], [M - 15, M + 2]), p, { relevo: 4 }); for (let i = -10; i <= 10; i += 4) g.forma(poligono([M + i - 2, M + 6 + Math.abs(i) * 0.24], [M + i + 2, M + 6 + Math.abs(i) * 0.24], [M + i, M + 12 + Math.abs(i) * 0.2]), p, { relevo: 1.4 }); g.forma(disco(M, M - 7, 3), m, { lustro: true }); },
};
const DOS_OMBROS: Readonly<Record<string, string>> = { manto: "pano" };

type Joia = (g: Gravura, a: string, b: string) => void;
const cordao = (g: Gravura) => g.forma(arco(M, M - 8, 9, 170, 370, 0.8), "#d8c48a", { relevo: 1 });
const AMULETOS: Readonly<Record<string, Joia>> = {
  pata: (g, a, b) => { cordao(g); g.forma(traco([[M, M - 4], [M, M + 8]], 4, 5), a, { relevo: 3 }); g.forma(traco([[M - 4, M - 5], [M + 4, M - 5]], 2), b); for (const x of [-3, 0, 3]) g.forma(traco([[M + x, M + 10], [M + x, M + 13]], 0.7), "#4a3a3a", { contorno: null }); },
  dente: (g, a, b) => { cordao(g); g.forma(poligono([M - 4, M - 5], [M + 4, M - 5], [M + 5, M + 3], [M - 1, M + 15], [M - 4, M + 5]), a, { relevo: 3, lustro: true }); g.forma(traco([[M - 5, M - 5], [M + 5, M - 5]], 2.2), b); },
  trevo: (g, a, b) => { cordao(g); for (let i = 0; i < 4; i++) g.forma(disco(M + Math.cos(i * 1.571 + 0.785) * 5, M + 4 + Math.sin(i * 1.571 + 0.785) * 5, 4.6), a, { relevo: 3 }); g.forma(traco([[M, M + 5], [M + 4, M + 15]], 1), a); g.forma(disco(M, M + 4, 1.6), b, { lustro: true }); },
  vela: (g, a, b) => { g.forma(poligono([M - 4, M], [M + 4, M], [M + 5, M + 14], [M - 5, M + 14]), a, { relevo: 3 }); g.forma(traco([[M - 3, M + 1], [M - 3, M + 6]], 1.4), "#ffffff", { contorno: null }); g.forma(poligono([M - 4, M - 2], [M - 1, M - 9], [M + 1, M - 14], [M + 4, M - 6], [M + 3, M - 1]), b, { aceso: true, relevo: 3 }); g.brilho(M, M - 6, 12, "#ffd890", 0.5); },
  olho: (g, a, b) => { cordao(g); g.forma(disco(M, M + 4, 9.6), a, { relevo: 4, lustro: true }); g.forma(disco(M, M + 4, 6), b, { relevo: 2 }); g.forma(disco(M, M + 4, 3.6), "#6ac0f0", { contorno: null }); g.forma(disco(M, M + 4, 1.8), "#160e28", { contorno: null }); },
  gota: (g, a, b) => { cordao(g); g.forma(juntas(disco(M, M + 6, 8), poligono([M - 7, M + 3], [M + 7, M + 3], [M, M - 8])), b, { relevo: 2, lustro: true }); g.forma(juntas(disco(M, M + 6.4, 5.4), poligono([M - 4.6, M + 4], [M + 4.6, M + 4], [M, M - 3])), a, { relevo: 4, lustro: true }); g.faisca(M - 2, M + 3, 2); },
  runa: (g, a, b) => { cordao(g); g.forma(poligono([M - 7, M - 4], [M + 6, M - 5], [M + 8, M + 10], [M, M + 15], [M - 8, M + 10]), b, { relevo: 3 }); g.forma(juntas(traco([[M, M - 2], [M, M + 11]], 1), traco([[M - 4.4, M - 1], [M, M + 4], [M + 4.4, M - 1]], 1)), a, { aceso: true, contorno: null }); },
  frasco: (g, a, b) => { g.forma(juntas(disco(M, M + 5, 9), poligono([M - 3, M - 9], [M + 3, M - 9], [M + 3, M], [M - 3, M])), "#cfe0f0", { relevo: 2, lustro: true }); g.forma(menos(disco(M, M + 5, 7), poligono([M - 9, M - 5], [M + 9, M - 5], [M + 9, M + 1], [M - 9, M + 1])), a, { aceso: true, relevo: 4, contorno: null }); g.forma(poligono([M - 4, M - 13], [M + 4, M - 13], [M + 3.4, M - 8], [M - 3.4, M - 8]), b, { relevo: 2 }); g.faisca(M - 3, M + 4, 2); },
  raposa: (g, a, b) => { cordao(g); g.forma(poligono([M - 9, M - 6], [M - 4, M - 1], [M + 4, M - 1], [M + 9, M - 6], [M + 8, M + 6], [M, M + 14], [M - 8, M + 6]), a, { relevo: 4 }); g.forma(poligono([M - 5, M + 5], [M, M + 7], [M + 5, M + 5], [M, M + 13]), "#fff3ea", { contorno: null }); for (const s of [-1, 1]) g.forma(traco([[M + 2.6 * s, M + 4], [M + 5.6 * s, M + 2]], 0.8), b, { contorno: null }); g.forma(disco(M, M + 12, 1.3), b, { contorno: null }); },
  bussola: (g, a, b) => { g.forma(disco(M, M + 1, 13), b, { relevo: 3, lustro: true }); g.forma(disco(M, M + 1, 9.6), "#f1e8d0", { relevo: 1.4 }); g.forma(poligono([M - 2, M + 2], [M + 6, M - 7], [M + 2, M + 3]), "#c2303c", { relevo: 1.2 }); g.forma(poligono([M + 2, M], [M - 6, M + 9], [M - 2, M - 1]), a, { relevo: 1.2 }); g.forma(disco(M, M - 14, 2.4), b, { lustro: true }); },
  escaravelho: (g, a, b) => { for (const s of [-1, 1]) for (const y of [-4, 2, 8]) g.forma(traco([[M + 6 * s, M + y], [M + 12 * s, M + y - 3], [M + 13 * s, M + y + 2]], 0.9), b); g.forma(disco(M, M + 3, 8, 10), a, { relevo: 4, lustro: true }); g.forma(traco([[M, M - 4], [M, M + 12]], 0.6), a, { tom: -2.4, contorno: null }); g.forma(disco(M, M - 8, 5, 4), a, { relevo: 2, lustro: true }); g.forma(disco(M, M - 14, 3.4), "#ffd45a", { aceso: true }); },
  coracao: (g, a, b) => { g.forma(juntas(disco(M - 5, M - 3, 6.6), disco(M + 5, M - 3, 6.6), poligono([M - 11, M - 1], [M + 11, M - 1], [M, M + 14])), a, { relevo: 5, lustro: true }); g.forma(traco([[M - 5, M - 5], [M, M + 1], [M - 3, M + 5], [M + 1, M + 11]], 0.9), b, { aceso: true, contorno: null }); g.forma(traco([[M, M + 1], [M + 6, M]], 0.8), b, { aceso: true, contorno: null }); },
  semente: (g, a, b) => { g.forma(disco(M, M + 6, 8, 8.6), b, { relevo: 4 }); g.forma(traco([[M, M], [M, M - 8]], 1.2), a); g.forma(posta(poligono([0, 0], [5, -5], [12, -4], [6, 2]), M, M - 6), a, { relevo: 2.4 }); g.forma(posta(poligono([0, 0], [-5, -5], [-11, -3], [-6, 2]), M, M - 5), a, { relevo: 2.4 }); g.faisca(M, M + 5, 3); },
  colar: (g, a, b) => { g.forma(arco(M, M - 6, 12, 10, 170, 2), a, { relevo: 1.8, lustro: true }); for (const [x, y, r] of [[-10, 0, 3], [-5.6, 5, 3.6], [0, 7.4, 5], [5.6, 5, 3.6], [10, 0, 3]] as const) { g.forma(disco(M + x, M + y, r), a, { lustro: true }); g.forma(disco(M + x, M + y, r * 0.6), b, { aceso: true, contorno: null }); } },
  magatama: (g, a, b) => { cordao(g); g.forma(menos(juntas(disco(M, M, 7.4), traco([[M + 4, M], [M + 5, M + 7], [M - 3, M + 14]], 5, 1)), disco(M - 6, M + 7, 5)), a, { relevo: 4, lustro: true }); g.forma(disco(M, M - 1, 2.2), b, { contorno: null }); },
};
const aro = (g: Gravura, a: string, y = 5) => g.forma(menos(disco(M, M + y, 11, 10), disco(M, M + y, 7, 6.4)), a, { relevo: 2.4, lustro: true });
const ANEIS: Readonly<Record<string, Joia>> = {
  liso: (g, a, b) => { aro(g, a, 1); g.forma(traco([[M - 5, M - 7.4], [M + 5, M - 7.4]], 0.7), b, { contorno: null }); },
  pedra: (g, a, b) => { aro(g, a); g.forma(poligono([M - 7, M - 6], [M - 4, M - 13], [M + 4, M - 13], [M + 7, M - 6], [M, M - 1]), b, { relevo: 3.4, lustro: true }); g.forma(poligono([M - 3, M - 11], [M + 1, M - 11], [M - 1, M - 7]), "#ffffff", { contorno: null, aceso: true }); },
  sinete: (g, a, b) => { aro(g, a); g.forma(poligono([M - 8, M - 12], [M + 8, M - 12], [M + 9, M - 3], [M - 9, M - 3]), a, { relevo: 2.6, lustro: true }); g.forma(posta(estrela(0, 0, 4, 1.8, 4), M, M - 7.6), b, { aceso: true, contorno: null }); },
  trancado: (g, a, b) => { aro(g, a, 1); for (let i = 0; i < 12; i++) g.forma(disco(M + Math.cos(i * 0.5236) * 9, M + 1 + Math.sin(i * 0.5236) * 8.2, 1.8), i % 2 ? b : a, { relevo: 1.4, lustro: true }); },
  espinho: (g, a, b) => { aro(g, a); for (const x of [-5, 0, 5]) g.forma(poligono([M + x - 2, M - 3], [M + x, M - 14 + Math.abs(x) * 0.6], [M + x + 2, M - 3]), a, { relevo: 1.8 }); g.forma(disco(M, M - 3, 2.4), b, { lustro: true }); },
  flor: (g, a, b) => { aro(g, a); for (let i = 0; i < 6; i++) g.forma(disco(M + Math.cos(i * 1.047) * 4.6, M - 7 + Math.sin(i * 1.047) * 4.6, 3), b, { relevo: 2 }); g.forma(disco(M, M - 7, 2.6), "#ffe07a", { aceso: true }); },
  serpente: (g, a, b) => { g.forma(arco(M, M + 2, 9.6, -60, 280, 2.4, 1.4), a, { relevo: 2, lustro: true }); g.forma(disco(M + 5, M - 7, 3.4, 2.6), a, { lustro: true }); g.forma(disco(M + 5.6, M - 7.6, 1), b, { aceso: true, contorno: null }); g.forma(traco([[M + 8, M - 6], [M + 12, M - 5]], 0.6), b, { contorno: null }); },
};

function pintarBase(g: Gravura, { lugar, tipo, desenho }: Molde) {
  if (tipo) {
    const comprida = tipo === "lanca" || tipo === "cajado" || tipo === "baculo";
    const giro = tipo === "arco" ? 42 : tipo === "instrumento" ? 24 : tipo === "foice" ? -20 : 40;
    const tamanho = Number(desenho.split(" ")[1]);
    // O que for muito comprido encolhe até caber no quadro.
    const vezes = tipo === "arco" ? 1.02 : comprida ? 0.98 : Number.isFinite(tamanho) && tamanho > 24 ? 24 / tamanho : tamanho < 16 && tipo === "adaga" ? 1.25 : 1.02;
    const [x, y] = comprida ? [M - 1, M + 3] : tipo === "maca" || tipo === "martelo" || tipo === "machado" ? [M, M + 1.4] : [M - 0.5, M + 1];
    return forjar(g, tipo, desenho, (f) => posta(f, x, y, giro, vezes), { haste: comprida ? 15 : 16 });
  }
  const [peca = "", a = "", b = ""] = desenho.split(" ");
  const cor = (n: string) => CORES[n] ?? "#aeb7cf";
  if (lugar === "amuleto") return AMULETOS[peca]?.(g, cor(a), cor(b));
  if (lugar === "anel") return ANEIS[peca]?.(g, cor(a), cor(b));
  const [metal, pano] = [daPaleta("metal", a), daPaleta("tecido", b)];
  const [base = ""] = peca.split("+");
  if (lugar === "elmo") return (ELMOS[DO_ELMO[base] ?? "aberto"] ?? ELMOS.aberto)?.(g, metal, pano);
  if (lugar === "armadura") return (TRONCOS[DO_TRONCO[base] ?? base] ?? TRONCOS.camisa)?.(g, metal, pano);
  if (lugar === "botas") return (BOTAS[DAS_BOTAS[base] ?? "bota"] ?? BOTAS.bota)?.(g, metal, pano);
  if (lugar === "capa") return (CAPAS[DA_CAPA[base] ?? base] ?? CAPAS.lisa)?.(g, metal, pano);
  return (OMBROS[DOS_OMBROS[base] ?? "metal"] ?? OMBROS.metal)?.(g, metal, pano);
}

/** Onde fica a base do pescoço em cada ícone, e quanto ele é maior que o boneco. */
const NO_ICONE: Partial<Record<Molde["lugar"], readonly [y: number, vezes: number]>> = { elmo: [M + 13, 1.35], armadura: [M - 12, 1.5], ombros: [M - 9, 1.4], capa: [M - 13, 1.35], botas: [M - 24, 1.25] };

/** Põe um desenho por cima do outro. */
function sobrepor(baixo: Uint8ClampedArray, cima: Uint8ClampedArray) {
  for (let i = 0; i < cima.length; i += 4) {
    const a = (cima[i + 3] ?? 0) / 255;
    if (a > 0) for (let k = 0; k < 3; k++) baixo[i + k] = (cima[i + k] ?? 0) * a + (baixo[i + k] ?? 0) * (1 - a);
  }
}

/** A peça com as mesmas estampas e os mesmos adornos que ela mostra no corpo. */
function pintarPeca(g: Gravura, molde: Molde) {
  const lugar = NO_ICONE[molde.lugar];
  if (molde.tipo || !lugar) return pintarBase(g, molde);
  const [y, vezes] = lugar;
  const [tras, base, frente] = [new Gravura(L), new Gravura(L), new Gravura(L)];
  pintarBase(base, molde);
  for (const pedido of enfeitesDe(molde.desenho)) {
    const estampa = lerEstampa(pedido);
    if (estampa) estamparIcone(base.pixels, L, estampa, [M, y], vezes);
  }
  // A capa se vê por trás; o resto, de frente.
  for (const adorno of adornosDoMolde(molde, daPaleta)) pintarAdorno(adorno, molde.lugar === "capa" ? 0 : 2, 0, [M, y], vezes, frente, tras);
  for (const camada of [tras, base, frente]) sobrepor(g.pixels, camada.pixels);
}

const prontos = new Map<string, Gravura>();
export function gravarPeca(id: string, raridade: Raridade): Gravura {
  const chave = `${id}:${raridade}`;
  let g = prontos.get(chave);
  if (!g) {
    g = new Gravura(LADO_DO_ICONE);
    const [claro, escuro, tipo] = FUNDOS[raridade] ?? FUNDOS[0] ?? ["#7d7690", "#241c34", "liso"];
    g.fundo(claro, escuro, tipo);
    const molde = moldeDe(id);
    if (molde) pintarPeca(g, molde);
    if (raridade >= 4) g.faisca(5, 6, 2).faisca(L - 6, L - 8, 2);
    g.moldura();
    prontos.set(chave, g);
  }
  return g;
}
export const corDaRaridade = (r: Raridade): string => `#${RARIDADES[r].cor.toString(16).padStart(6, "0")}`;
