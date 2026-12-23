import { FOGO } from "./paleta.ts";
import { Pincel, type Ponto, sorteio } from "./pincel.ts";

const PALETA = {
  k: "#1a1026",
  s: "#8f88a8",
  S: "#c9c0d0",
  d: "#4a3f5e",
  r: "#7d2438",
  R: "#b8383f",
  P: "#4c52a8",
  p: "#363a80",
  y: "#ffc861",
  h: "#8a3f3a",
  G: "#4b7a4a",
  g: "#345a42",
  b: "#8a5a3a",
  l: "#4d3a48",
  w: "#d9a86a",
  W: "#a79bb5",
  v: "#776a8a",
} as const;

/** O grupo é visto de costas, olhando o vale. */
const GUARDIAO = [
  ".....kkkk.....",
  "....kSSSsk....",
  "...kSSSSssk...",
  "...kSSSSssk...",
  "...ksssssdk...",
  "....kddddk....",
  "..kkRRRRrrkk..",
  ".kSSRRRRrrssk.",
  ".kSsRRRRrrsdk.",
  ".kskRRRRrrkdk.",
  ".kSkRRRRrrksk.",
  ".kkkRRRRrrkkk.",
  "...kRRRRrrk...",
  "...kRRRRrrk...",
  "...kRRRRrrk...",
  "..kRRRRRrrrk..",
  "..kRRRRrrrrk..",
  "..kkkkkkkkkk..",
  "....ksk.kdk...",
  "....ksk.kdk...",
  "...kssk.kddk..",
  "...kkkk.kkkk..",
];

const MAGA = [
  "........kk......",
  ".......kPpk.....",
  "......kPPpk.....",
  "......kPppk.....",
  ".....kPPPppk....",
  ".....kPPPppk....",
  "....kyyyyyyyk...",
  "..kkPPPPPppppkk.",
  ".kPPPPPPPpppppPk",
  "..kkkhhhhhhkkk..",
  "....khhhhhhk....",
  "...kPPhhhhppk...",
  "..kPPPhhhhpppk..",
  "..kPPPPhhppppk..",
  "..kPkPPPpppkpk..",
  "..kPkPPPpppkpk..",
  "..kkkPPPpppkkk..",
  "....kPPPpppk....",
  "...kPPPPppppk...",
  "...kPPPPppppk...",
  "..kPPPPPpppppk..",
  "..kPPPPPpppppk..",
  "..kyyyyyyyyyyk..",
  "..kkkkkkkkkkkk..",
];

const CACADOR = [
  ".....kkkk.......",
  "....kGGggk......",
  "...kGGGGggk.....",
  "...kGGGGggk..k..",
  "...kGGGGggk.kwk.",
  "....kGGggk..kSwk",
  "...kkGgggkkk.Skw",
  "..kGGGGggbbk.S.k",
  "..kGGGGgbbkk.S.k",
  "..kGkGGbbkgk.S.k",
  "..kGkGbbgkgkkSkw",
  "..kkkGbbgkkwwSwk",
  "....kGGggk..kSk.",
  "....kwwwwk..k...",
  "...kGGGgggk.....",
  "...kGGGgggk.....",
  "...kkkkkkkk.....",
  "....klk.klk.....",
  "....klk.klk.....",
  "....kbk.kbk.....",
  "...kbbk.kbbk....",
  "...kkkk.kkkk....",
];

const LOBO = [
  "..k..k........",
  ".kWkkWk.......",
  ".kWWWWk.......",
  "kWWWWWvk......",
  "kkWWWWvk......",
  "..kWWWWvk.....",
  "..kWWWWWvk....",
  "..kWvWWWWvk...",
  "..kWvWWWWWvk..",
  "..kWkWWvWWvk.k",
  "..kWkWWvWWvkkv",
  ".kkWkkWWWWvvvk",
  ".kWWkWWWWWvkk.",
  ".kkkkkkkkkkk..",
];

function figura(linhas: readonly string[]) {
  const p = new Pincel(Math.max(...linhas.map((l) => l.length)), linhas.length);
  p.mapa(linhas, PALETA);
  return p.canvas;
}

export const guardiao = () => figura(GUARDIAO);
export const maga = () => figura(MAGA);
export const cacador = () => figura(CACADOR);
export const lobo = () => figura(LOBO);

export function cajado() {
  const p = new Pincel(7, 30);
  p.ret(3, 5, 1, 25, "#8a5a3a");
  p.disco(3.5, 3.5, 3.5, "#1a1026");
  p.disco(3.5, 3.5, 2.5, "#6ad7ff");
  p.ret(3, 2, 1, 1, "#e6fbff");
  return p.canvas;
}

export const QUADROS_DO_FOGO = 6;

export function fogo(quadro: number) {
  const p = new Pincel(20, 26);
  const acaso = sorteio(100 + quadro * 17);
  const [vermelho, laranja, ouro, branco] = FOGO;
  const balanco = Math.sin((quadro / QUADROS_DO_FOGO) * Math.PI * 2) * 2;
  const chama = (meia: number, altura: number, cor: string) => {
    const ponta = 10 + balanco * (altura / 18);
    p.poligono(
      [[10 - meia, 21], [10 - meia - 1, 17], [10 - meia * 0.5, 21 - altura * 0.6], [ponta, 21 - altura], [10 + meia * 0.6, 21 - altura * 0.5], [10 + meia + 1, 16], [10 + meia, 21]],
      cor,
    );
  };
  chama(6, 15 + acaso() * 4, vermelho);
  chama(4.4, 11 + acaso() * 3, laranja);
  chama(3, 7 + acaso() * 2, ouro);
  chama(1.6, 4, branco);
  p.ponto(6 + acaso() * 9, 1 + acaso() * 5, laranja);
  p.traco([[2, 24], [17, 20]], 1.4, 1.4, "#4a2a2a");
  p.traco([[3, 20], [18, 24]], 1.4, 1.4, "#5e3630");
  p.ret(8, 21, 4, 1, laranja);
  return p.canvas;
}

export const QUADROS_DO_DRAGAO = 8;

/** Dragão distante, em silhueta, voando para a esquerda. */
export function dragao(quadro: number) {
  const p = new Pincel(84, 60);
  const batida = Math.cos((quadro / QUADROS_DO_DRAGAO) * Math.PI * 2);
  const corpo = "#2a1840";
  const luz = "#a73f66";
  const asa = (ombroX: number, ombroY: number, forca: number, cor: string, membrana: string) => {
    const a = batida * forca;
    const punho: Ponto = [ombroX + 7, ombroY - a * 13 - 4];
    const ponta: Ponto = [ombroX + 29, ombroY - a * 21];
    const dedos: Ponto[] = [
      [ombroX + 25, ombroY - a * 11 + 3],
      [ombroX + 20, ombroY - a * 9 + 1],
      [ombroX + 18, ombroY - a * 4 + 6],
      [ombroX + 13, ombroY - a * 3 + 3],
      [ombroX + 11, ombroY + 5],
    ];
    p.poligono([[ombroX, ombroY], punho, ponta, ...dedos], membrana);
    p.traco([[ombroX, ombroY], punho, ponta], 1.4, 0.5, cor);
    for (const i of [0, 2]) p.traco([punho, dedos[i] ?? punho], 0.5, 0.5, cor);
  };
  const y = 31 + Math.round(batida * 2);
  asa(37, y - 3, 0.85, "#3a2150", "#4a2658");
  p.traco([[44, y], [54, y + 3], [64, y + 1], [73, y - 5], [80, y - 4]], 3.2, 0.6, corpo);
  p.poligono([[78, y - 7], [83, y - 4], [78, y - 1]], corpo);
  p.traco([[32, y], [40, y + 1], [46, y]], 4.2, 3.2, corpo);
  p.traco([[33, y - 1], [26, y - 5], [20, y - 6], [15, y - 4]], 3.2, 1.9, corpo);
  p.poligono([[18, y - 8], [12, y - 7], [5, y - 3], [6, y - 1], [13, y - 1], [18, y - 2]], corpo);
  p.traco([[15, y - 7], [20, y - 12]], 1, 0.5, corpo);
  p.traco([[37, y + 3], [42, y + 8], [47, y + 7]], 1.4, 0.6, corpo);
  p.ponto(11, y - 5, "#ffd27d");
  asa(35, y - 2, 1, corpo, "#33204c");
  p.traco([[30, y + 3], [38, y + 5], [47, y + 3]], 0.5, 0.5, luz);
  p.traco([[54, y + 5], [64, y + 3]], 0.5, 0.5, luz);
  return p.canvas;
}

/** Letreiro. Cada letra é desenhada com hastes, serifas e barrigas, sem fonte pronta. */
export function letreiro() {
  const alt = 34;
  const p = new Pincel(214, alt + 10);
  const cor = "#ffffff";
  const y0 = 4;
  const pe = y0 + alt;
  const haste = (x: number, largura = 6) => {
    p.ret(x, y0, largura, alt, cor);
    p.ret(x - 2, y0, largura + 4, 2, cor);
    p.ret(x - 1, y0 + 2, largura + 2, 1, cor);
    p.ret(x - 2, pe - 2, largura + 4, 2, cor);
    p.ret(x - 1, pe - 3, largura + 2, 1, cor);
  };
  const barriga = (x: number, y: number, largura: number, altura: number) => {
    const meio = altura / 2;
    for (let i = 0; i < altura; i++) {
      const t = (i + 0.5 - meio) / meio;
      const fora = Math.sqrt(1 - t * t) * largura;
      const dentro = Math.abs(i + 0.5 - meio) < meio - 3 ? Math.sqrt(Math.max(0, 1 - ((i + 0.5 - meio) / (meio - 3)) ** 2)) * (largura - 6) : -1;
      if (dentro < 0) p.ret(x, y + i, fora, 1, cor);
      else p.ret(x + Math.round(dentro), y + i, Math.round(fora) - Math.round(dentro), 1, cor);
    }
  };
  const R = (x: number) => {
    haste(x);
    barriga(x + 6, y0, 15, 19);
    p.poligono([[x + 8, y0 + 17], [x + 14, y0 + 17], [x + 24, pe], [x + 17, pe]], cor);
    p.ret(x + 16, pe - 2, 10, 2, cor);
  };
  const E = (x: number) => {
    haste(x);
    p.ret(x, y0, 20, 3, cor);
    p.ret(x + 18, y0, 2, 8, cor);
    p.ret(x + 6, y0 + 15, 10, 3, cor);
    p.ret(x + 14, y0 + 12, 2, 9, cor);
    p.ret(x, pe - 3, 21, 3, cor);
    p.ret(x + 19, pe - 9, 2, 9, cor);
  };
  // A
  p.poligono([[13, y0], [19, y0], [30, pe], [23, pe]], cor);
  p.traco([[14, y0 + 2], [5, pe - 1]], 1.3, 1.3, cor);
  p.ret(9, y0 + 21, 14, 2, cor);
  p.ret(1, pe - 2, 9, 2, cor);
  p.ret(20, pe - 2, 13, 2, cor);
  R(38);
  R(69);
  E(100);
  // B
  haste(128);
  barriga(134, y0, 13, 18);
  barriga(134, y0 + 15, 16, 19);
  // O, com o sol dentro
  p.disco(173, y0 + alt / 2, 17, cor);
  const furo = new Pincel(p.largura, p.altura);
  furo.disco(173, y0 + alt / 2, 11, "#000", 13);
  const ctx = p.canvas.getContext("2d");
  if (ctx) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.drawImage(furo.canvas, 0, 0);
    ctx.globalCompositeOperation = "source-over";
  }
  // L
  haste(195);
  p.ret(195, pe - 3, 17, 3, cor);
  p.ret(210, pe - 10, 2, 10, cor);

  const faixas = ["#fff3c4", "#ffe39a", "#ffcf72", "#ffb454", "#ff9148", "#ee6b4b", "#cf4a57"];
  p.pintarSobre((x, y) => {
    const nivel = Math.min(faixas.length - 1.001, Math.max(0, ((y - y0) / alt) * (faixas.length - 1)));
    const faixa = Math.floor(nivel);
    return faixas[nivel - faixa > (limiarSuave(x, y)) ? faixa + 1 : faixa] ?? null;
  });
  p.contorno("#3a1637");
  p.contorno("#17112b");
  return p.canvas;
}

/** Pontilhado em listras, mais limpo que o de 16 níveis em áreas pequenas. */
function limiarSuave(x: number, y: number) {
  return (x + y) % 2 === 0 ? 0.35 : 0.65;
}
