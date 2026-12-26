import type { TipoDeArma } from "@arrebol/shared";
import { arco, disco, estrela, type Forma, type Gravura, juntas, type Material, menos, poligono, type Ponto, posta, traco } from "./gravura.ts";

/**
 * Desenha cada arma do jogo a partir da descrição dela no arsenal (`desenho`), como
 * "reta 27 6 asas branco ouro azul brilho:sol". O mesmo desenho serve para o ícone e para a mão.
 * Todas apontam para cima em volta de (0, 0). `por` diz onde e em que ângulo cada forma cai.
 */
export type Por = (f: Forma) => Forma;

export const CORES: Readonly<Record<string, string>> = {
  aco: "#aeb7cf", ferro: "#7f8699", ferrugem: "#9a5a3c", prata: "#d3dcee", ouro: "#e6ad3c", bronze: "#b8803a", cobre: "#c06a40", pedra: "#8f98a4",
  osso: "#e4dabf", madeira: "#8a5530", couro: "#6e4028", palha: "#d9b45c", areia: "#d9b98a", preto: "#3a3348", branco: "#f1efe6",
  sangue: "#c22a3e", vinho: "#7d2446", rosa: "#ee86b4", brasa: "#ff7a2c", sol: "#ffd45a", raio: "#ffe95e",
  gelo: "#9fe4fa", azul: "#3f6fd0", mar: "#3aa8a0", jade: "#4cc48a", verde: "#4c9a4a", veneno: "#9fdc3c",
  lunar: "#c3b6ff", noite: "#4a3a72", sombra: "#8a5ad0",
};
const cor = (nome: string | undefined): string => CORES[nome ?? ""] ?? "#aeb7cf";
export const NOMES_DE_COR = Object.keys(CORES);

interface Traje {
  g: Gravura;
  p: Por;
}
const pintor = ({ g, p }: Traje) => (f: Forma, c: string, m?: Material) => void g.forma(p(f), c, m);
type Pinta = ReturnType<typeof pintor>;
const LUZIDIO: Material = { relevo: 2.6, lustro: true };
const SEM = { contorno: null } as const;

// ------------------------------------------------------------------ efeitos

/** Enfeita a parte que brilha da arma, de `alto` (y menor) até `baixo`. */
function enfeitar(pinta: Pinta, efeito: string | undefined, alto: number, baixo: number, largo: number) {
  if (!efeito) return;
  const [tipo, qual] = efeito.split(":");
  const c = cor(qual);
  const meio = (alto + baixo) / 2;
  const de = (t: number) => baixo + (alto - baixo) * t;
  switch (tipo) {
    case "chama":
      for (const [t, lado, tam] of [[0.15, 1, 4], [0.35, -1, 5], [0.55, 1, 5.4], [0.75, -1, 4.6], [0.96, 1, 4]] as const) {
        pinta(poligono([lado * largo * 0.5, de(t) + 3], [lado * (largo * 0.5 + tam * 0.9), de(t) - 1], [lado * (largo * 0.5 + 0.8), de(t) - tam]), c, { aceso: true, relevo: 2, contorno: null });
      }
      break;
    case "gelo":
      for (const [t, lado, tam] of [[0.1, -1, 4], [0.4, 1, 5], [0.7, -1, 4.6]] as const) pinta(posta(poligono([-1.5, 1], [0, -tam], [1.5, 1]), lado * largo * 0.55, de(t), lado * 58), "#dff8ff", { lustro: true, relevo: 1.4 });
      break;
    case "raio":
      pinta(traco([[-largo * 0.7, de(0.1)], [largo * 0.5, de(0.35)], [-largo * 0.5, de(0.6)], [largo * 0.6, de(0.92)]], 0.65), c, { aceso: true, contorno: null });
      break;
    case "gotas":
      for (const [t, lado] of [[0.2, 1], [0.55, -1], [0.85, 1]] as const) pinta(posta(juntas(disco(0, 1, 1.6), poligono([0, -2.6], [1.5, 0.4], [-1.5, 0.4])), lado * (largo * 0.5 + 1), de(t)), c, { aceso: true, relevo: 1.4, contorno: null });
      break;
    case "gema":
      pinta(disco(0, baixo + 2.4, 2.2), c, { lustro: true, relevo: 2 });
      break;
    case "runas":
      for (const t of [0.2, 0.45, 0.7]) pinta(juntas(traco([[0, de(t) + 1.6], [0, de(t) - 1.6]], 0.45), traco([[0, de(t) - 0.6], [1.5, de(t) + 0.6]], 0.45)), c, { aceso: true, contorno: null });
      break;
    case "brilho":
      pinta(traco([[0, baixo - 1], [0, alto + 3]], Math.max(0.6, largo * 0.14)), c, { aceso: true, contorno: null });
      for (const [x, y, r] of [[largo * 0.8, meio - 4, 2.6], [-largo * 0.8, alto + 4, 2]] as const) pinta(estrela(x, y, r, r * 0.34, 4), "#fffbe0", { aceso: true, contorno: null });
      break;
    case "estrelas":
      for (const [x, y, r] of [[largo * 0.9, meio, 2.6], [-largo * 0.9, meio - 5, 2], [largo * 0.5, alto - 1, 1.8]] as const) pinta(estrela(x, y, r, r * 0.42, 5), c, { aceso: true, contorno: null });
      break;
    case "folhas":
      for (const [t, lado] of [[0.12, 1], [0.45, -1], [0.8, 1]] as const) pinta(posta(poligono([0, 0], [2.4, -2], [5.4, -0.6], [2.6, 1.4]), lado * largo * 0.3, de(t), lado > 0 ? -20 : 200), c, { relevo: 1.4 });
      break;
    case "vento":
      for (const [t, lado] of [[0.25, 1], [0.6, -1]] as const) pinta(arco(lado * largo * 0.6, de(t), 4, lado > 0 ? -80 : 100, lado > 0 ? 70 : 250, 0.6), c, { aceso: true, contorno: null });
      break;
  }
}

// ------------------------------------------------------------------ espadas

/** A lâmina nasce em y = 6 e sobe `c`; `l` é a largura. */
const LAMINAS: Readonly<Record<string, (c: number, l: number) => Forma>> = {
  reta: (c, l) => poligono([-l / 2, 6], [-l / 2, 10 - c], [0, 6 - c], [l / 2, 10 - c], [l / 2, 6]),
  larga: (c, l) => poligono([-l / 2, 6], [-l / 2, 8 - c], [-l * 0.2, 6 - c], [l * 0.2, 6 - c], [l / 2, 8 - c], [l / 2, 6]),
  folha: (c, l) => poligono([-l * 0.34, 6], [-l * 0.28, 6 - c * 0.3], [-l * 0.56, 6 - c * 0.62], [-l * 0.42, 6 - c * 0.8], [0, 6 - c], [l * 0.42, 6 - c * 0.8], [l * 0.56, 6 - c * 0.62], [l * 0.28, 6 - c * 0.3], [l * 0.34, 6]),
  chama: (c, l) => {
    const lado = (s: number): Ponto[] => Array.from({ length: 9 }, (_, i) => [s * (l * 0.42 * (1 - i * 0.04)) + Math.sin(i * 1.57) * 1.5, 6 - (c * 0.88 * i) / 8] as const);
    return poligono(...lado(-1), [0.4, 6 - c], ...lado(1).reverse());
  },
  onda: (c, l) => {
    const lado = (s: number): Ponto[] => Array.from({ length: 7 }, (_, i) => [s * (l * 0.5 * (1 - i * 0.09)) + Math.sin(i * 1.7) * 1.7, 6 - (c * 0.85 * i) / 6] as const);
    return poligono(...lado(-1), [0, 6 - c], ...lado(1).reverse());
  },
  dentada: (c, l) => {
    const dentes: Ponto[] = [];
    for (let i = 0; i < 5; i++) dentes.push([l * 0.62, 5 - (c * 0.82 * i) / 5], [l * 0.3, 5 - (c * 0.82 * (i + 0.75)) / 5]);
    return poligono([-l / 2, 6], [-l / 2, 10 - c], [0, 6 - c], ...dentes.reverse());
  },
  obsidiana: (c, l) => {
    const pedras = Array.from({ length: Math.max(2, Math.round(c / 5)) }, (_, i) => 3 - i * 5);
    return juntas(poligono([-l * 0.3, 6], [-l * 0.3, 8 - c], [0, 6 - c], [l * 0.3, 8 - c], [l * 0.3, 6]), ...pedras.flatMap((y) => [-1, 1].map((s) => poligono([s * l * 0.26, y + 1.8], [s * l * 0.62, y], [s * l * 0.56, y - 2], [s * l * 0.26, y - 2.4]))));
  },
  quebrada: (c, l) => poligono([-l / 2, 6], [-l / 2, 9 - c], [-l * 0.18, 13 - c], [l * 0.05, 7 - c], [l * 0.3, 14 - c], [l / 2, 12 - c], [l / 2, 6]),
  curva: (c, l) => poligono([-l * 0.32, 6], [-l * 0.62, 6 - c * 0.32], [-l * 0.3, 6 - c * 0.62], [l * 0.5, 6 - c * 0.86], [l * 1.5, 5 - c], [l * 1.2, 6 - c * 0.66], [l * 0.66, 6 - c * 0.3], [l * 0.5, 6]),
  cutelo: (c, l) => poligono([-l * 0.3, 6], [-l * 0.3, 7 - c], [l * 0.3, 6 - c], [l * 0.9, 9 - c], [l * 0.72, 6 - c * 0.5], [l * 0.34, 4], [l * 0.3, 6]),
  serpente: (c, l) => {
    const lado = (s: number): Ponto[] => Array.from({ length: 9 }, (_, i) => [s * (l * 0.42 * (1 - i * 0.07)) + Math.sin(i * 0.95) * 3, 6 - (c * 0.92 * i) / 8] as const);
    return poligono(...lado(-1), [2.4, 5 - c], ...lado(1).reverse());
  },
  gancho: (c, l) => juntas(traco([[0, 6], [0, 6 - c * 0.42]], l * 0.3), traco([[0, 6 - c * 0.4], [l * 0.9, 6 - c * 0.55], [l * 1.1, 6 - c * 0.76], [l * 0.3, 6 - c * 0.95], [-l * 0.7, 7 - c]], l * 0.36, 0.6)),
  katana: (c, l) => poligono([-l * 0.5, 5], [-l * 0.42, 6 - c * 0.5], [l * 0.24, 8 - c], [l * 1.1, 5 - c], [l * 0.86, 6 - c * 0.5], [l * 0.55, 5]),
  dente: (c, l) => poligono([-l / 2, 6], [-l * 0.4, 6 - c * 0.5], [0, 6 - c], [l * 0.4, 6 - c * 0.5], [l / 2, 6]),
  fina: (c, l) => poligono([-l * 0.42, 6], [-l * 0.3, 6 - c * 0.66], [0, 6 - c], [l * 0.3, 6 - c * 0.66], [l * 0.42, 6]),
  cristal: (c, l) => poligono([-l * 0.5, 6], [-l * 0.62, 6 - c * 0.24], [-l * 0.2, 6 - c * 0.4], [-l * 0.46, 6 - c * 0.62], [0, 6 - c], [l * 0.34, 6 - c * 0.7], [l * 0.6, 6 - c * 0.44], [l * 0.3, 6 - c * 0.3], [l * 0.5, 6]),
  energia: (c, l) => poligono([-l * 0.4, 6], [-l * 0.5, 9 - c], [0, 5 - c], [l * 0.5, 9 - c], [l * 0.4, 6]),
};

const GUARDAS: Readonly<Record<string, (pinta: Pinta, c: string) => void>> = {
  nada: () => undefined,
  cruz: (f, c) => f(poligono([-7.5, 5.6], [7.5, 5.6], [6.4, 8.6], [-6.4, 8.6]), c, LUZIDIO),
  bloco: (f, c) => f(poligono([-5, 5.2], [5, 5.2], [5, 9], [-5, 9]), c, LUZIDIO),
  disco: (f, c) => f(disco(0, 6.6, 5, 2.1), c, LUZIDIO),
  asas: (f, c) => { for (const s of [-1, 1]) f(poligono([0, 5.4], [5 * s, 3.8], [10 * s, 0.4], [9 * s, 5], [6 * s, 7.6], [0, 9]), c, LUZIDIO); },
  chifres: (f, c) => { for (const s of [-1, 1]) f(traco([[0, 7.4], [5 * s, 7.6], [8.6 * s, 4.6], [8.4 * s, 0.8]], 1.7, 0.7), c, LUZIDIO); },
  lua: (f, c) => f(menos(disco(0, 5.4, 7.4), disco(0, 1.6, 7.4)), c, LUZIDIO),
  espinhos: (f, c) => { for (const x of [-6, -2.6, 2.6, 6]) f(poligono([x - 1.8, 8.6], [x * 1.25, 2.6], [x + 1.8, 8.6]), c, { relevo: 1.6 }); },
  cesto: (f, c) => {
    f(menos(disco(0, 9, 6.6, 5.2), juntas(disco(0, 12, 4.8, 5), poligono([-9, 12.6], [9, 12.6], [9, 18], [-9, 18]))), c, LUZIDIO);
    f(arco(0, 9.6, 5.6, -30, 84, 0.9), c, LUZIDIO);
  },
  serpente: (f, c) => { f(traco([[-8, 5], [-4, 8.4], [0, 6.4], [4, 8.4], [8, 4.4]], 1.5, 1.2), c, LUZIDIO); f(disco(8.4, 4, 1.9), c, LUZIDIO); },
  folhas: (f, c) => { for (const s of [-1, 1]) for (const [a, t] of [[-24, 8], [18, 6]] as const) f(posta(poligono([0, 0], [t * 0.5, -2], [t, 0], [t * 0.5, 2]), 0, 7, s > 0 ? a : 180 - a), c, { relevo: 1.8 }); },
  dragao: (f, c) => { for (const s of [-1, 1]) { f(traco([[0, 7], [5 * s, 6.4], [8 * s, 3]], 2, 1.6), c, LUZIDIO); f(poligono([7 * s, 4.4], [11.4 * s, 1.6], [8 * s, 0]), c, LUZIDIO); } f(disco(0, 7, 2.6), "#ffb52c", { aceso: true }); },
};

function espada(pinta: Pinta, [formato = "reta", comprido = "22", largo = "5", guarda = "cruz", a, b, c, efeito]: readonly string[]) {
  const [comp, larg] = [Number(comprido), Number(largo)];
  const [lamina, enfeite, punho] = [cor(a), cor(b), cor(c)];
  // Cabo com voltas de couro e um pomo.
  pinta(traco([[0, 7], [0, 15.4]], 1.6), punho, { relevo: 1.5 });
  for (const y of [9.4, 11.8, 14]) pinta(traco([[-1.1, y + 0.5], [1.1, y - 0.5]], 0.4), enfeite, SEM);
  pinta(disco(0, 16.4, 2.2), enfeite, LUZIDIO);
  const forma = (LAMINAS[formato] ?? LAMINAS.reta)?.(comp, larg);
  if (!forma) return;
  if (formato === "energia") {
    pinta(forma, lamina, { aceso: true, relevo: 3 });
    pinta(traco([[0, 5], [0, 10 - comp]], larg * 0.16), "#ffffff", { aceso: true, contorno: null });
  } else {
    pinta(forma, lamina, { relevo: Math.max(1.6, larg * 0.5), lustro: true });
    if (formato === "reta" || formato === "larga" || formato === "folha" || formato === "chama") pinta(traco([[0, 4], [0, 13 - comp]], Math.max(0.6, larg * 0.12)), lamina, { tom: -2.2, contorno: null });
    if (formato === "obsidiana") pinta(poligono([-larg * 0.2, 6], [-larg * 0.2, 10 - comp], [larg * 0.2, 10 - comp], [larg * 0.2, 6]), enfeite === lamina ? "#8a5530" : enfeite, { relevo: 1.4, contorno: null });
    if (formato === "katana") pinta(traco([[-larg * 0.2, 4], [larg * 0.3, 10 - comp * 0.8]], 0.45), "#ffffff", { aceso: true, contorno: null });
  }
  enfeitar(pinta, efeito, 8 - comp, 3, larg);
  (GUARDAS[guarda] ?? GUARDAS.cruz)?.(pinta, enfeite);
}

// ------------------------------------------------------------------ armas de cabo

function machado(pinta: Pinta, [formato, tamanho = "12", a, b, c, efeito]: readonly string[], haste: number) {
  const [t, lamina, enfeite] = [Number(tamanho) / 12, cor(b), cor(a)];
  pinta(traco([[0, haste], [0, -15]], 1.6), cor(c), { relevo: 1.6 });
  const folha = (s: number): Forma => {
    if (formato === "lua") return menos(disco(5 * s * t, -9, 9 * t, 10 * t), disco(-0.5 * s, -9, 7 * t, 7 * t));
    if (formato === "barba") return menos(poligono([0.6 * s, -14], [7 * s * t, -17 * t], [11 * s * t, -11], [10 * s * t, 1 * t], [6 * s * t, -1], [4.6 * s * t, -6], [0.6 * s, -6]), disco(2.6 * s, -1.4, 3));
    return menos(poligono([0.8 * s, -12], [6 * s * t, -15.4 * t], [11 * s * t, -10], [11.4 * s * t, -4], [9 * s * t, 1.4 * t], [5 * s, -2], [0.8 * s, -4]), disco(4 * s, -17, 3));
  };
  pinta(folha(1), lamina, { relevo: 3, lustro: true, tom: -0.4 });
  if (formato === "duplo") pinta(folha(-1), lamina, { relevo: 3, lustro: true, tom: 0.5 });
  else pinta(poligono([-0.6, -12], [-6 * t, -10], [-0.6, -6]), lamina, { relevo: 1.6 });
  pinta(disco(0, -9, 2.4), enfeite, LUZIDIO);
  pinta(poligono([-1.6, -14], [0, -19], [1.6, -14]), enfeite, { relevo: 1.4 });
  for (const y of [2, 5]) pinta(traco([[-1.4, y], [1.4, y - 1]], 0.5), enfeite, SEM);
  enfeitar(pinta, efeito, -17, 0, 13 * t);
}

function foice(pinta: Pinta, [, tamanho = "16", a, b, c, efeito]: readonly string[], haste: number) {
  const t = Number(tamanho) / 16;
  pinta(traco([[0, haste], [0, -14]], 1.4), cor(c), { relevo: 1.4 });
  pinta(poligono([-2, -17], [5 * t, -18.6], [12 * t, -15.6], [17 * t, -8], [18 * t, 1], [14 * t, -6], [8 * t, -10.4], [1, -11], [-2, -11]), cor(a), { relevo: 2.6, lustro: true });
  pinta(poligono([-1, -16], [-6 * t, -15], [-1, -11]), cor(a), { relevo: 1.6 });
  pinta(disco(0, -14, 2.4), cor(b), LUZIDIO);
  pinta(traco([[0, 3], [-5, 5]], 1.2), cor(b));
  enfeitar((f, k, m) => pinta(posta(f, 9 * t, -13, 60), k, m), efeito, -6, 6, 8);
}

const PONTAS: Readonly<Record<string, (pinta: Pinta, t: number, lamina: string, enfeite: string) => void>> = {
  folha: (f, t, l, e) => { f(poligono([0, -13 - t], [4.4, -13], [1.8, -7], [-1.8, -7], [-4.4, -13]), l, LUZIDIO); f(traco([[-3, -6], [3, -6]], 1.2), e, LUZIDIO); },
  agulha: (f, t, l, e) => { f(poligono([0, -13 - t], [2.4, -12], [1.6, -5], [-1.6, -5], [-2.4, -12]), l, LUZIDIO); f(disco(0, -4.4, 2.6, 1.6), e, LUZIDIO); },
  tridente: (f, t, l, e) => {
    f(traco([[-6, -6 - t], [-5.4, -9], [0, -6.6], [5.4, -9], [6, -6 - t]], 1.3, 0.8), l, LUZIDIO);
    f(poligono([-1.6, -6], [-1.2, -10 - t], [0, -14 - t], [1.2, -10 - t], [1.6, -6]), l, LUZIDIO);
    f(disco(0, -5.4, 2.4), e, LUZIDIO);
  },
  naginata: (f, t, l, e) => { f(poligono([-1.6, -6], [-2.2, -12], [0.6, -9 - t], [6, -11 - t], [4, -12], [1.8, -6]), l, LUZIDIO); f(disco(0, -5.4, 3.4, 1.6), e, LUZIDIO); f(poligono([0.6, -4], [5, -1], [3, 4]), "#c2303c", { relevo: 1.4 }); },
  alabarda: (f, t, l, e) => {
    f(poligono([0, -12 - t], [2.2, -14], [1.4, -6], [-1.4, -6], [-2.2, -14]), l, LUZIDIO);
    f(menos(poligono([0.8, -14], [8, -17], [10, -10], [8, -4], [0.8, -7]), disco(3, -18, 3)), l, LUZIDIO);
    f(poligono([-0.8, -12], [-7, -9], [-0.8, -7]), l, { relevo: 1.6 });
    f(disco(0, -5, 2), e, LUZIDIO);
  },
  arpao: (f, t, l, e) => { f(poligono([0, -12 - t], [2, -13], [5.6, -8], [1.6, -10], [1.6, -5], [-1.6, -5], [-1.6, -10], [-5.6, -8], [-2, -13]), l, LUZIDIO); f(traco([[0, -3], [4, 0], [2, 5], [6, 9]], 0.6), e, SEM); },
  raio: (f, t, l, e) => { f(poligono([1, -13 - t], [4.6, -15], [1.8, -14], [4.4, -7], [-1, -12], [1, -12.6], [-4, -18]), l, { aceso: true, relevo: 2.4 }); for (const s of [-1, 1]) f(poligono([0, -6], [6 * s, -10], [3 * s, -4]), e, LUZIDIO); },
  osso: (f, t, l, e) => { f(poligono([0, -14 - t], [2.6, -14], [1.6, -5], [-1.6, -5], [-2.6, -14]), l, LUZIDIO); for (const y of [-8, -13, -18]) for (const s of [-1, 1]) f(poligono([s, y], [6 * s, y - 4], [1.4 * s, y - 3]), e, { relevo: 1.4 }); },
};
function lanca(pinta: Pinta, [formato = "folha", tamanho = "10", a, b, c, efeito]: readonly string[], haste: number) {
  pinta(traco([[0, haste], [0, -7]], 1.3), cor(c), { relevo: 1.3 });
  for (const y of [4, 7]) pinta(traco([[-1.2, y], [1.2, y - 0.8]], 0.5), cor(a), SEM);
  (PONTAS[formato] ?? PONTAS.folha)?.(pinta, Number(tamanho), cor(b), cor(a));
  enfeitar(pinta, efeito, -12 - Number(tamanho), -6, 8);
}

// ------------------------------------------------------------------ arcos: as pontas ficam em (6, ±15) e a barriga em x = -5

const VARAS: Readonly<Record<string, (pinta: Pinta, madeira: string, enfeite: string) => void>> = {
  longo: (f, m) => f(traco([[6, -15], [1, -12], [-4, -6], [-5, 0], [-4, 6], [1, 12], [6, 15]], 1.5), m, { relevo: 1.6 }),
  curto: (f, m, e) => { f(traco([[6, -13], [-1, -9], [-5, -3], [-5, 3], [-1, 9], [6, 13]], 1.9), m, { relevo: 1.8 }); for (const s of [-1, 1]) f(traco([[-3, 6 * s], [-1, 9 * s]], 2.1), e, { relevo: 1.4 }); },
  recurvo: (f, m, e) => { f(traco([[8, -12], [5, -15.4], [1, -12], [-3, -7], [-5, 0], [-3, 7], [1, 12], [5, 15.4], [8, 12]], 1.7, 1.7), m, { relevo: 1.7 }); for (const s of [-1, 1]) f(disco(8, 12 * s, 1.7), e, LUZIDIO); },
  yumi: (f, m, e) => { f(traco([[6, -19], [1, -14], [-4, -6], [-5, 2], [-3, 8], [2, 13], [6, 15]], 1.4), m, { relevo: 1.5 }); for (const y of [-10, -4, 8]) f(traco([[y < 0 ? -2.6 + (y + 10) * -0.3 : -4, y], [y < 0 ? -1.4 + (y + 10) * -0.3 : -2.4, y + 1]], 1.2), e, SEM); },
  chifres: (f, m, e) => { for (const s of [-1, 1]) { f(traco([[-5, 0], [-5, 5 * s], [-1, 11 * s], [6, 13.6 * s], [9, 9.6 * s]], 2.6, 0.8), m, { relevo: 2.2, lustro: true }); f(traco([[-6, 4 * s], [-3, 5.4 * s]], 1.1), e, SEM); } },
  osso: (f, m, e) => { for (const s of [-1, 1]) { f(traco([[-5, 1 * s], [-3, 8 * s], [6, 15 * s]], 1.5), m, { relevo: 1.5 }); f(juntas(disco(-3.6, 7.4 * s, 2.2), disco(-1.4, 8.6 * s, 2)), m, { relevo: 1.8 }); f(disco(6, 15 * s, 2), m, { relevo: 1.6 }); } f(traco([[-5, -2.4], [-5, 2.4]], 2), e, { relevo: 1.6 }); },
  asas: (f, m, e) => { for (const s of [-1, 1]) { f(traco([[-5, 0], [-4, 7 * s], [1, 12 * s], [6, 15 * s]], 1.6), m, { relevo: 1.6 }); for (const [y, t] of [[4, 5], [8, 6], [12, 5]] as const) f(poligono([-4 + (y - 4) * 0.5, y * s], [-9 + (y - 4) * 0.5, (y + t) * s], [-1 + (y - 4) * 0.5, (y + 3) * s]), e, { relevo: 1.8 }); } },
  cipo: (f, m, e) => { f(traco([[6, -15], [0, -13], [-2, -8], [-5, -4], [-4, 1], [-5, 6], [-1, 11], [6, 15]], 1.6), m, { relevo: 1.6 }); for (const [x, y, a] of [[-3, -8, 200], [-6, 2, 170], [-3, 9, 140], [3, -14, 250]] as const) f(posta(poligono([0, 0], [2.6, -2], [5.6, 0], [2.6, 2]), x, y, a), e, { relevo: 1.4 }); },
  coral: (f, m, e) => { f(traco([[6, -15], [0, -11], [-5, -3], [-5, 3], [0, 11], [6, 15]], 1.8), m, { relevo: 1.8 }); for (const [x, y, dx, dy] of [[-2, -8, -5, -4], [-5, -2, -5, -1], [-5, 4, -5, 3], [-1, 10, -5, 3]] as const) { f(traco([[x, y], [x + dx, y + dy]], 1.1, 0.8), m, { relevo: 1 }); f(disco(x + dx, y + dy, 1.3), e, SEM); } },
  composto: (f, m, e) => { f(traco([[6, -15], [0, -13], [-4, -7], [-5, 0], [-4, 7], [0, 13], [6, 15]], 2), m, { relevo: 2, lustro: true }); for (const y of [-11, -7, 7, 11]) f(disco(-3 + Math.abs(y) * 0.24 - 1.4, y, 1.5), e, LUZIDIO); f(poligono([-9, 0], [-5, -3.4], [-3, 0], [-5, 3.4]), e, LUZIDIO); },
  serpente: (f, m, e) => { f(traco([[6, -15], [1, -13], [-3, -9], [-3, -5], [-6, -1], [-4, 4], [-4, 8], [0, 12], [6, 15]], 1.9, 1.2), m, { relevo: 1.9, lustro: true }); f(poligono([3, -18], [9, -17], [8, -13], [3, -13]), m, { relevo: 1.8 }); f(disco(6.4, -15.6, 0.8), "#fff06a", { aceso: true, contorno: null }); for (const y of [-11, -7, -3]) f(poligono([-4, y], [-9, y - 2], [-4, y + 2.6]), e, { relevo: 1.4 }); },
  flor: (f, m, e) => { f(traco([[6, -15], [1, -12], [-4, -6], [-5, 0], [-4, 6], [1, 12], [6, 15]], 1.3), e, { relevo: 1.3 }); for (const [x, y, t] of [[-5, 0, 3], [-2, -9, 2.4], [-2, 9, 2.4], [6, -15, 2], [6, 15, 2]] as const) { for (let i = 0; i < 5; i++) f(disco(x + Math.cos(i * 1.257) * t * 0.7, y + Math.sin(i * 1.257) * t * 0.7, t * 0.62), m, { relevo: 1.2 }); f(disco(x, y, t * 0.4), "#ffe07a", { aceso: true, contorno: null }); } },
  cristal: (f, m, e) => { for (const s of [-1, 1]) { f(poligono([-6.6, 0], [-6, 6 * s], [-1, 12 * s], [7, 16 * s], [0.6, 9 * s], [-3, 3 * s], [-3, 0]), m, { relevo: 2.6, lustro: true }); f(poligono([-6, 5 * s], [-9, 10 * s], [-3, 9 * s]), m, { relevo: 1.6 }); } f(disco(-5, 0, 2.4), e, LUZIDIO); },
  lua: (f, m, e) => { f(menos(disco(4, 0, 15.6), disco(8.6, 0, 14)), m, { relevo: 2.4, lustro: true }); f(estrela(-10, 0, 3.4, 1.4, 5), "#fffbe0", { aceso: true }); for (const s of [-1, 1]) f(disco(6.6, 14.8 * s, 1.6), e, LUZIDIO); },
};
function arcoDeFlecha(pinta: Pinta, [formato = "longo", a, b, c, efeito]: readonly string[], puxada: number) {
  const topo = formato === "yumi" ? -19 : -15;
  pinta(traco([[6, topo], [6 + puxada, 0], [6, 15]], 0.45), cor(c), { contorno: null, aceso: true });
  if (puxada > 1) {
    pinta(traco([[6 + puxada, 0], [-11, 0]], 0.5), "#c9a06a", SEM);
    pinta(poligono([-14, 0], [-10, -1.8], [-10, 1.8]), "#dfe6f4", SEM);
  }
  (VARAS[formato] ?? VARAS.longo)?.(pinta, cor(a), cor(b));
  if (!["osso", "composto", "cristal", "flor", "lua"].includes(formato)) pinta(traco([[-5, -2.8], [-5, 2.8]], 2.1), cor(b), { relevo: 1.8 });
  enfeitar((f, k, m) => pinta(posta(f, -4, 0, 0), k, m), efeito, -11, 9, 7);
}

function besta(pinta: Pinta, [formato, a, b, c]: readonly string[]) {
  const [corpo, metal, corda] = [cor(a), cor(b), cor(c)];
  if (formato === "estilingue") {
    pinta(traco([[0, 15], [0, 2]], 2.1, 1.8), corpo, { relevo: 2 });
    for (const s of [-1, 1]) {
      pinta(traco([[0, 3], [5 * s, -3], [7 * s, -11]], 1.8, 1.5), corpo, { relevo: 1.8 });
      pinta(traco([[7 * s, -10], [2 * s, -1]], 0.6), metal, { contorno: null, aceso: true });
    }
    pinta(disco(0, 0, 3.2), cor("pedra"), LUZIDIO);
    pinta(traco([[-1.6, 8], [1.6, 8]], 1.2), corda);
    return;
  }
  pinta(traco([[-13, -4], [0, 3], [13, -4]], 0.45), corda, { contorno: null, aceso: true });
  pinta(poligono([-2.4, -11], [2.4, -11], [2.6, 9], [4.4, 16], [-1, 16], [-2.6, 9]), corpo, { relevo: 2.4 });
  pinta(traco([[-13, -4], [-8, -9], [0, -11], [8, -9], [13, -4]], 1.7), metal, { relevo: 1.7, lustro: true });
  if (formato === "dupla") {
    pinta(traco([[-10, 0], [-6, -4], [0, -5.4], [6, -4], [10, 0]], 1.4), metal, { relevo: 1.4, lustro: true });
    pinta(poligono([-3.6, -9], [3.6, -9], [3.6, 0], [-3.6, 0]), corpo, { relevo: 1.8, tom: 0.8 });
  }
  pinta(traco([[0, 6], [0, -14]], 0.6), "#e8dfc6", SEM);
  pinta(poligono([0, -18], [2.4, -12], [-2.4, -12]), cor("prata"), LUZIDIO);
  pinta(disco(0, 6, 1.7), corda, LUZIDIO);
}

// ------------------------------------------------------------------ cajados e báculos: a cabeça fica em volta de (0, -13)

type Cabeca = (pinta: Pinta, a: string, b: string) => void;
const CABECAS: Readonly<Record<string, Cabeca>> = {
  raiz: (f, a, b) => { f(arco(0, -12, 6, 100, 330, 1.7, 1), a, { relevo: 1.6 }); f(arco(1, -12, 3.4, -80, 100, 1.3, 0.8), a, { relevo: 1.3 }); f(disco(0.4, -12, 3), b, { aceso: true, relevo: 3 }); },
  orbe: (f, a, b) => { for (const s of [-1, 1]) f(traco([[0, -5], [5 * s, -8], [5.4 * s, -13], [3 * s, -17]], 1.2, 0.7), a, LUZIDIO); f(disco(0, -13, 4.6), b, { lustro: true, relevo: 4 }); f(disco(-1.4, -14.6, 1.1), "#ffffff", { contorno: null, aceso: true }); },
  chama: (f, a, b) => { f(poligono([-5, -8], [5, -8], [3, -4], [-3, -4]), a, LUZIDIO); f(poligono([-4.6, -8], [-5, -13], [-1.6, -16], [0, -23], [3, -17], [5.4, -13], [4.6, -8]), b, { aceso: true, relevo: 4 }); f(poligono([-2, -8], [-1, -13], [1, -16], [2.4, -11], [2, -8]), "#fff0a8", { aceso: true, contorno: null }); },
  abobora: (f, a, b) => { f(juntas(disco(-3, -12, 4.4, 5.6), disco(3, -12, 4.4, 5.6), disco(0, -12, 4.4, 6)), "#e8842c", { relevo: 3 }); f(traco([[0, -18], [1.6, -21]], 1.2), "#4c7a3a"); for (const s of [-1, 1]) f(poligono([3.4 * s, -14.6], [1.2 * s, -12.4], [4.6 * s, -12.4]), b, { aceso: true, contorno: null }); f(poligono([-4, -10], [-2, -9], [0, -10], [2, -9], [4, -10], [2, -7.4], [-2, -7.4]), b, { aceso: true, contorno: null }); f(traco([[-3, -5.4], [3, -5.4]], 1.2), a); },
  cranio: (f, a, b) => { f(juntas(disco(0, -14.6, 5.6, 5.2), poligono([-3.4, -11], [3.4, -11], [2.8, -6.6], [-2.8, -6.6])), a, { relevo: 3 }); for (const s of [-1, 1]) { f(disco(2.3 * s, -14, 1.5), b, { aceso: true, contorno: null }); f(traco([[4 * s, -18], [8 * s, -21], [8 * s, -25]], 1.4, 0.6), a, { relevo: 1.2 }); } for (const x of [-1.6, 0, 1.6]) f(traco([[x, -9], [x, -7]], 0.4), "#2a1f3a", SEM); },
  olho: (f, a, b) => { f(arco(0, -13, 7, 20, 340, 1.4), a, LUZIDIO); f(poligono([-6, -13], [-2, -17], [2, -17], [6, -13], [2, -9], [-2, -9]), "#f2ecd8", { relevo: 2 }); f(disco(0, -13, 2.8), b, { aceso: true, relevo: 2 }); f(poligono([-0.6, -15.6], [0.6, -15.6], [0.6, -10.4], [-0.6, -10.4]), "#1a1030", SEM); },
  lua: (f, a, b) => { f(menos(disco(0, -13, 8.6), disco(3.4, -15.2, 6.8)), a, { relevo: 3, lustro: true }); f(estrela(3.6, -15.4, 3.8, 1.6, 5), b, { aceso: true, relevo: 2 }); },
  candelabro: (f, a, b) => { f(traco([[-7, -12], [-7, -8], [0, -6], [7, -8], [7, -12]], 1.2), a, LUZIDIO); f(traco([[0, -6], [0, -14]], 1.2), a, LUZIDIO); for (const [x, y] of [[-7, -13], [0, -15], [7, -13]] as const) { f(traco([[x, y], [x, y - 3]], 1.2), "#f1efe6", { relevo: 1 }); f(poligono([x - 1.6, y - 4], [x, y - 8.4], [x + 1.6, y - 4]), b, { aceso: true, relevo: 1.6 }); } },
  aneis: (f, a, b) => { f(menos(disco(0, -13, 7.4, 8), disco(0, -13, 5, 5.6)), a, LUZIDIO); for (const [x, y] of [[-6, -8], [6, -8], [-7, -13], [7, -13]] as const) f(menos(disco(x, y, 2.6), disco(x, y, 1.4)), b, { lustro: true, relevo: 1 }); f(poligono([0, -25], [1.8, -20], [-1.8, -20]), a, LUZIDIO); },
  coral: (f, a, b) => { for (const p of [[[0, -5], [-1, -12], [-5, -17], [-4, -22]], [[-1, -11], [3, -15], [2, -21]], [[2, -14], [7, -16], [8, -20]], [[-3, -14], [-8, -14], [-9, -18]]] as Ponto[][]) f(traco(p, 1.6, 0.9), b, { relevo: 1.4 }); f(disco(0.4, -10, 2.4), a, LUZIDIO); },
  uas: (f, a, b) => { f(poligono([-2, -5], [-2, -14], [-7, -17], [-3, -20], [4, -20], [7, -16], [2, -14], [2, -5]), a, LUZIDIO); f(poligono([3, -20], [6, -25], [6, -18]), a, { relevo: 1.4 }); f(disco(1, -17, 1.3), b, { aceso: true, contorno: null }); f(traco([[-2.4, -7], [2.4, -7]], 1), b); },
  caduceu: (f, a, b) => { f(traco([[0, -4], [0, -18]], 1.1), a, LUZIDIO); for (const s of [-1, 1]) { f(traco([[0, 2], [4 * s, -1], [0, -5], [-4 * s, -9], [0, -13], [3.4 * s, -16]], 1.1, 0.8), b, { relevo: 1 }); f(poligono([0, -17], [6 * s, -22], [11 * s, -21], [8 * s, -17], [3 * s, -15]), "#f1efe6", { relevo: 1.8 }); } f(disco(0, -20, 2.4), a, LUZIDIO); },
  cristal: (f, a, b) => { for (const s of [-1, 1]) { f(traco([[0, -3], [5 * s, -6], [5 * s, -11]], 1.2, 0.7), a, LUZIDIO); f(poligono([3 * s, -8], [6.4 * s, -17], [1.4 * s, -11]), b, { relevo: 1.8, lustro: true }); } f(poligono([0, -25], [4, -17], [3, -9], [0, -6], [-3, -9], [-4, -17]), b, { relevo: 3, lustro: true }); f(poligono([-1, -21], [0.8, -17], [-0.6, -10]), "#f4feff", { contorno: null, aceso: true }); },
  tempestade: (f, a, b) => { f(juntas(disco(-4, -13, 4.4), disco(3.4, -12.4, 4), disco(0, -16.6, 5)), "#6a74a8", { relevo: 3 }); f(poligono([1, -12], [-3, -5], [0, -5.4], [-1.6, 1], [4, -7], [1, -7]), b, { aceso: true, relevo: 1.6 }); f(traco([[-3, -5], [3, -5]], 1), a); },
  bastao: (f, a, b) => { f(traco([[0, 14], [0, -16]], 2.3), a, { relevo: 2.2, lustro: true }); for (const y of [-14, -18, 11]) f(poligono([-3.2, y + 2], [3.2, y + 2], [3.2, y - 2], [-3.2, y - 2]), b, LUZIDIO); },
  sol: (f, a, b) => { for (let i = 0; i < 8; i++) f(posta(poligono([-1.6, -5.4], [1.6, -5.4], [0, i % 2 ? -9 : -11.4]), 0, -13, i * 45), a, { relevo: 1.4, lustro: true }); f(menos(disco(0, -13, 6.6), disco(0, -13, 4.2)), a, { relevo: 1.6, lustro: true }); f(disco(0, -13, 3.6), b, { aceso: true, relevo: 3 }); },
  cruz: (f, a, b) => { f(poligono([-1.8, -4], [-1.8, -11], [-6.6, -11], [-6.6, -14.8], [-1.8, -14.8], [-1.8, -22], [1.8, -22], [1.8, -14.8], [6.6, -14.8], [6.6, -11], [1.8, -11], [1.8, -4]), a, LUZIDIO); f(disco(0, -13, 2.2), b, LUZIDIO); },
  ankh: (f, a, b) => { f(menos(disco(0, -17, 5, 6), disco(0, -17, 2.4, 3.4)), a, LUZIDIO); f(poligono([-7, -11.6], [7, -11.6], [7, -8.4], [1.8, -8.4], [1.8, -3], [-1.8, -3], [-1.8, -8.4], [-7, -8.4]), a, LUZIDIO); f(disco(0, -10, 1.5), b, LUZIDIO); },
  lotus: (f, a, b) => { for (const [g, t] of [[-70, 8], [70, 8], [-38, 10], [38, 10], [0, 11]] as const) f(posta(poligono([0, 0], [-3, -t * 0.5], [0, -t], [3, -t * 0.5]), 0, -9, g), a, { relevo: 2 }); f(disco(0, -10, 2.4), "#ffe07a", { aceso: true }); for (const s of [-1, 1]) f(posta(poligono([0, 0], [4, -2], [8, 0], [4, 2]), 0, -5, s > 0 ? 10 : 170), b, { relevo: 1.4 }); },
  gancho: (f, a, b) => { f(traco([[0, -5], [0, -15], [3, -20], [8, -19], [9, -14], [6, -11.6]], 1.7, 1.2), a, { relevo: 1.7 }); f(traco([[-2, -6], [2, -6]], 1.1), b); },
  serpente: (f, a, b) => { f(traco([[0, 6], [0, -18]], 1.5), a, { relevo: 1.5 }); f(traco([[2, 6], [-4, 2], [3.4, -3], [-4, -8], [3, -13], [1, -18], [5, -20]], 1.5, 1.2), b, { relevo: 1.4, lustro: true }); f(disco(5.6, -20.4, 2.3, 1.8), b, LUZIDIO); f(disco(6.2, -20.8, 0.6), "#fff06a", { aceso: true, contorno: null }); },
};
function deCabeca(pinta: Pinta, [formato = "orbe", a, b, c, efeito]: readonly string[], haste: number) {
  pinta(traco([[0, haste], [formato === "raiz" ? -1 : 0, haste * 0.4], [formato === "raiz" ? 1 : 0, 0], [0, -6]], 1.6, 1.4), cor(c), { relevo: 1.6 });
  for (const y of [5, 8]) pinta(traco([[-1.6, y], [1.6, y - 0.9]], 0.5), cor(a), SEM);
  (CABECAS[formato] ?? CABECAS.orbe)?.(pinta, cor(a), cor(b));
  enfeitar(pinta, efeito, -20, -8, 13);
}

// ------------------------------------------------------------------ maças e martelos

const PESOS: Readonly<Record<string, Cabeca>> = {
  porrete: (f, a, b) => { f(poligono([-1.8, 4], [-4, -6], [-4.6, -14], [-2, -18], [2, -18], [4.6, -14], [4, -6], [1.8, 4]), b, { relevo: 3 }); for (const [x, y] of [[-2, -13], [2, -9], [0, -4]] as const) f(disco(x, y, 1.4), a, { relevo: 1.2 }); },
  espinhos: (f, a, b) => { for (let i = 0; i < 8; i++) f(posta(poligono([-1.8, -5], [1.8, -5], [0, -9.4]), 0, -9, i * 45), b, { relevo: 1.4 }); f(disco(0, -9, 5.8), b, { relevo: 5, lustro: true }); f(traco([[-3, -2], [3, -2]], 1.4), a); },
  estrela: (f, a, b) => { f(estrela(0, -10, 11, 5.4, 8), b, { relevo: 3, lustro: true }); f(disco(0, -10, 4), a, LUZIDIO); },
  sol: (f, a, b) => { for (let i = 0; i < 10; i++) f(posta(poligono([-1.6, -5], [1.6, -5], [0, -10]), 0, -10, i * 36), a, { relevo: 1.4 }); f(disco(0, -10, 6), b, { relevo: 4, lustro: true }); f(disco(0, -10, 2.6), "#fff6c0", { aceso: true, contorno: null }); },
  kanabo: (f, a, b) => { f(poligono([-2, 4], [-3.6, -18], [0, -20], [3.6, -18], [2, 4]), b, { relevo: 2.6, lustro: true }); for (const y of [-15, -10, -5]) for (const s of [-1, 1]) f(poligono([2.4 * s, y + 1.6], [6 * s, y], [2.8 * s, y - 1.6]), a, { relevo: 1.2 }); },
  dragao: (f, a, b) => { f(poligono([-2, -3], [-6, -9], [-5, -16], [0, -19], [7, -16], [9, -11], [3, -10], [6, -7], [2, -3]), a, LUZIDIO); for (const s of [-3, 1]) f(traco([[s, -17], [s - 4, -23]], 1.2, 0.6), a); f(disco(1.6, -14, 1.4), b, { aceso: true, contorno: null }); f(poligono([4, -10], [8, -9], [5, -7]), "#ffb52c", { aceso: true, contorno: null }); },
  bloco: (f, a, b) => { f(poligono([-10, -14], [10, -14], [11, -10], [10, -4], [-10, -4], [-11, -10]), b, { relevo: 3, lustro: true }); f(poligono([-4, -14.6], [4, -14.6], [4, -3.4], [-4, -3.4]), a, { relevo: 2 }); },
  runico: (f, a, b) => { f(poligono([-9, -15], [9, -15], [11.4, -12], [11.4, -5], [9, -2.6], [-9, -2.6], [-11.4, -5], [-11.4, -12]), b, { relevo: 2.6, lustro: true }); f(menos(poligono([-8, -13], [8, -13], [8, -4.6], [-8, -4.6]), poligono([-6.8, -11.8], [6.8, -11.8], [6.8, -5.8], [-6.8, -5.8])), a, { relevo: 1, lustro: true }); f(juntas(traco([[0, -6.4], [0, -11.4]], 0.7), traco([[-2, -9.6], [0, -11.4], [2, -9.6]], 0.7)), "#9fe4fa", { aceso: true, contorno: null }); },
  punho: (f, a, b) => { f(poligono([-6, -3], [-7, -12], [-5, -16], [6, -16], [8, -12], [6, -3]), b, { relevo: 3 }); for (const x of [-4.4, -1.2, 2, 5.2]) f(poligono([x - 1.5, -11], [x - 1.5, -17], [x + 1.5, -17], [x + 1.5, -11]), b, { relevo: 1.4, tom: 0.5 }); f(poligono([-8, -11], [-3, -9.6], [-3, -6.4], [-8, -7]), b, { relevo: 1.6 }); f(traco([[-5, -2], [5, -2]], 1.4), a, LUZIDIO); },
};
function pesada(pinta: Pinta, [formato = "bloco", a, b, c, efeito]: readonly string[], haste: number) {
  pinta(traco([[0, haste], [0, -4]], 1.7), cor(c), { relevo: 1.7 });
  pinta(disco(0, haste + 0.6, 2), cor(a), LUZIDIO);
  (PESOS[formato] ?? PESOS.bloco)?.(pinta, cor(a), cor(b));
  enfeitar(pinta, efeito, -18, -2, 17);
}

// ------------------------------------------------------------------ instrumentos

const INSTRUMENTOS: Readonly<Record<string, (pinta: Pinta, a: string, b: string, c: string) => void>> = {
  alaude: (f, a, b, c) => { f(traco([[0, 2], [0, -13]], 1.7), c, { relevo: 1.5 }); f(poligono([-3, -12], [3, -12], [4, -18], [-2, -17]), c); f(juntas(disco(0, 8, 8.4, 8), disco(0, 1.5, 5)), a, { relevo: 4 }); f(disco(0, 6, 2.7), "#2a1418", SEM); for (const d of [-1.1, 1.1]) f(traco([[d, 13], [d * 0.6, -13]], 0.35), "#fff3cf", { contorno: null, aceso: true }); f(traco([[-3, 13], [3, 13]], 1), b); },
  harpa: (f, a, b, c) => { for (const [d, i, j] of [[-3.4, -9, 9], [0, -10, 6], [3.4, -9, 2]] as const) f(traco([[d, i], [d, j]], 0.4), "#fff3cf", { contorno: null, aceso: true }); f(traco([[-7, -11], [-7, 14]], 1.9, 1.7), a, { relevo: 1.8, lustro: true }); f(traco([[-7, 14], [0, 10], [8, -5]], 2.7, 1.9), c, { relevo: 2.4 }); f(traco([[-7, -11], [-3, -14], [2, -10], [8, -6]], 1.8, 1.6), a, { relevo: 1.7, lustro: true }); f(disco(-7, -12.6, 2.6), b, LUZIDIO); },
  lira: (f, a, b, c) => { for (const x of [-3, 0, 3]) f(traco([[x, -9], [x, 7]], 0.4), "#fff3cf", { contorno: null, aceso: true }); for (const s of [-1, 1]) f(traco([[2 * s, 10], [8 * s, 4], [7 * s, -5], [9 * s, -12]], 2, 1.2), a, { relevo: 1.8, lustro: true }); f(traco([[-8, -9], [8, -9]], 1.3), b, LUZIDIO); f(disco(0, 10, 5.4, 4), c, { relevo: 2.6 }); },
  tambor: (f, a, b, c) => { f(poligono([-9, -4], [9, -4], [8, 10], [-8, 10]), a, { relevo: 3 }); for (let i = 0; i < 4; i++) f(traco([[-8 + i * 4, -3], [-6 + i * 4, 9]], 0.5), "#fff3cf", SEM); f(disco(0, -5, 9.4, 3.6), "#f0e4c8", { relevo: 1.4 }); for (const y of [-3.6, 10]) f(traco([[-8.6, y], [8.6, y]], 1.1), b, LUZIDIO); for (const s of [-1, 1]) { f(traco([[3 * s, -8], [9 * s, -16]], 0.9), c); f(disco(9 * s, -16, 1.9), c, { relevo: 1.4 }); } },
  violino: (f, a, b, c) => { f(traco([[0, 0], [0, -14]], 1.3), b, { relevo: 1.2 }); f(disco(0, -15.4, 2), b); f(menos(juntas(disco(0, 9, 6.6, 6), disco(0, 0.6, 5, 4.6)), juntas(disco(7, 4.6, 2.6), disco(-7, 4.6, 2.6))), a, { relevo: 3, lustro: true }); for (const d of [-0.8, 0.8]) f(traco([[d, 11], [d, -14]], 0.3), "#fff3cf", { contorno: null, aceso: true }); f(traco([[-2, 5], [2, 5]], 0.8), b); f(traco([[8, 13], [12, -13]], 0.8), c); },
  concha: (f, a, b, c) => { f(poligono([-9, 6], [-7, -5], [0, -12], [7, -10], [10, -2], [7, 8], [0, 12]), a, { relevo: 4, lustro: true }); for (const [i, x] of [-5, -1, 3].entries()) f(arco(x + 1, 1 + i, 6 - i, 200, 330, 0.7), b, SEM); f(disco(3.6, 3, 4, 5), "#5a2438", SEM); f(traco([[-8, 7], [-11, 11]], 1.4), c); },
  sistro: (f, a, b, c) => { f(traco([[0, 16], [0, 3]], 1.6), c, { relevo: 1.6 }); f(menos(disco(0, -6, 8, 11), disco(0, -6, 5.4, 8.4)), a, LUZIDIO); for (const y of [-11, -6, -1]) { f(traco([[-9, y], [9, y]], 0.7), b); for (const x of [-3, 2]) f(menos(disco(x, y + 1.4, 2), disco(x, y + 1.4, 1)), "#f1efe6", { relevo: 0.8 }); } },
  ocarina: (f, a, b, c) => { f(juntas(disco(0, 2, 9.4, 6.6), poligono([-9, 2], [-14, -4], [-10, -6], [-4, -3])), a, { relevo: 4, lustro: true }); for (const [x, y] of [[-3, 1], [1, -1], [5, 1], [1, 4]] as const) f(disco(x, y, 1.3), "#17251e", SEM); f(poligono([6, -3], [12, -8], [10, -1]), b, { relevo: 1.4 }); f(traco([[8, 6], [12, 11]], 1), c); },
};

/** `haste`: até onde o cabo das armas compridas desce; no ícone é curto, na mão é inteiro. `puxada`: quanto a corda do arco recuou. */
export function forjar(g: Gravura, tipo: TipoDeArma, desenho: string, p: Por, { haste = 17, puxada = 0 }: { haste?: number; puxada?: number } = {}): void {
  const d = desenho.split(" ");
  const pinta = pintor({ g, p });
  switch (tipo) {
    case "machado": return machado(pinta, d, haste);
    case "foice": return foice(pinta, d, haste);
    case "lanca": return lanca(pinta, d, haste);
    case "arco": return arcoDeFlecha(pinta, d, puxada);
    case "besta": return besta(pinta, d);
    case "cajado": case "baculo": return deCabeca(pinta, d, haste);
    case "maca": case "martelo": return pesada(pinta, d, haste);
    case "instrumento": return (INSTRUMENTOS[d[0] ?? ""] ?? INSTRUMENTOS.alaude)?.(pinta, cor(d[1]), cor(d[2]), cor(d[3]));
    default: return espada(pinta, d);
  }
}

/** Todo nome que as descrições podem usar, para o teste não deixar passar erro de digitação. */
export const PALAVRAS: ReadonlySet<string> = new Set([
  ...NOMES_DE_COR, ...[LAMINAS, GUARDAS, PONTAS, VARAS, CABECAS, PESOS, INSTRUMENTOS].flatMap(Object.keys),
  "simples", "duplo", "barba", "lua", "foice", "besta", "dupla", "estilingue",
  ...["chama", "gelo", "raio", "gotas", "gema", "runas", "brilho", "estrelas", "folhas", "vento"].flatMap((e) => NOMES_DE_COR.map((c) => `${e}:${c}`)),
]);
