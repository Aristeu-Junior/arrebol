import type { TipoDeBicho } from "../combate/bichos.ts";
import { sorteio } from "../sorteio.ts";
import type { Bioma } from "./biomas.ts";
import type { NomeDeObjeto } from "./objetos.ts";

/** Uma vaga de inimigo dentro da região: tipo, bloco (contado do canto dela) e nível. */
export type Vaga = readonly [tipo: TipoDeBicho, x: number, y: number, nivel: number];
/** Uma coisa posta no lugar, em blocos contados do canto da região. */
export type Posto = readonly [tipo: NomeDeObjeto, x: number, y: number];

export interface Regiao {
  id: string;
  nome: string;
  bioma: Bioma;
  /** Canto e tamanho, em blocos. */
  x: number;
  y: number;
  largura: number;
  altura: number;
  niveis: readonly [de: number, ate: number];
  /** O que se diz de quem chega. */
  chegada: string;
  arvores: readonly NomeDeObjeto[];
  /** Coisas miúdas espalhadas pelo chão. */
  miudezas: readonly NomeDeObjeto[];
  /** De 0 a 1: quanto a mata toma o que sobra. */
  mata: number;
  terra: readonly (readonly [cx: number, cy: number, rx: number, ry: number])[];
  agua: readonly (readonly [cx: number, cy: number, rx: number, ry: number])[];
  /** Caminhos de terra, em trechos retos. */
  trilhas: readonly (readonly (readonly [number, number])[])[];
  coisas: readonly Posto[];
  bichos: readonly Vaga[];
  /** Onde a mata e as pedras não entram: corredores estreitos. */
  limpo?: readonly [x: number, y: number, largura: number, altura: number];
  /** Pedaços com nome próprio dentro da região. */
  recantos?: readonly (readonly [nome: string, x: number, y: number, largura: number, altura: number])[];
}

/** A mesma coisa em vários lugares. */
const em = (tipo: NomeDeObjeto, ...onde: readonly (readonly [number, number])[]): Posto[] => onde.map(([x, y]) => [tipo, x, y] as const);
/** Fileira de `quantos`, a cada (dx, dy). */
const fila = (tipo: NomeDeObjeto, x: number, y: number, quantos: number, dx: number, dy = 0): Posto[] => Array.from({ length: quantos }, (_, i) => [tipo, x + i * dx, y + i * dy] as const);
const roda = (tipo: NomeDeObjeto, cx: number, cy: number, rx: number, ry: number, quantos: number, desde = 0): Posto[] =>
  Array.from({ length: quantos }, (_, i) => { const a = desde + (i / quantos) * Math.PI * 2; return [tipo, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as const; });

/**
 * O labirinto: corredores de dois blocos entre muros de um. É sorteado sempre do mesmo jeito, todo canto tem
 * caminho, e o salão do meio fica com uma porta só.
 */
const SALAS = { colunas: 10, linhas: 8, passo: 3 } as const;
const SALAO = { de: [3, 3], ate: [6, 4] } as const;
const ENTRADA = 5;
const noSalao = (c: number, l: number) => c >= SALAO.de[0] && c <= SALAO.ate[0] && l >= SALAO.de[1] && l <= SALAO.ate[1];
function erguerLabirinto(): string[] {
  const { colunas, linhas, passo } = SALAS;
  const acaso = sorteio(1300);
  const muro = Array.from({ length: linhas * passo + 1 }, () => Array.from({ length: colunas * passo + 1 }, () => "#"));
  const abrir = (x: number, y: number, l: number, a: number) => { for (let j = y; j < y + a; j++) for (let i = x; i < x + l; i++) { const linha = muro[j]; if (linha) linha[i] = "."; } };
  const passar = (c: number, l: number, dc: number, dl: number) => abrir(c * passo + 1 + (dc > 0 ? 2 : dc < 0 ? -1 : 0), l * passo + 1 + (dl > 0 ? 2 : dl < 0 ? -1 : 0), dc ? 1 : 2, dl ? 1 : 2);
  for (let l = 0; l < linhas; l++) for (let c = 0; c < colunas; c++) abrir(c * passo + 1, l * passo + 1, 2, 2);
  abrir(SALAO.de[0] * passo + 1, SALAO.de[1] * passo + 1, (SALAO.ate[0] - SALAO.de[0] + 1) * passo - 1, (SALAO.ate[1] - SALAO.de[1] + 1) * passo - 1);
  // Anda ao acaso, sempre para uma sala nova, e volta quando não há mais nenhuma.
  const vistas = new Set([`${ENTRADA},0`]);
  const pilha: [number, number][] = [[ENTRADA, 0]];
  while (pilha.length > 0) {
    const [c, l] = pilha.at(-1) ?? [0, 0];
    const vizinhas = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).filter(([dc, dl]) => c + dc >= 0 && c + dc < colunas && l + dl >= 0 && l + dl < linhas && !vistas.has(`${c + dc},${l + dl}`) && !noSalao(c + dc, l + dl));
    const qual = vizinhas[Math.floor(acaso() * vizinhas.length)];
    if (!qual) { pilha.pop(); continue; }
    passar(c, l, qual[0], qual[1]);
    vistas.add(`${c + qual[0]},${l + qual[1]}`);
    pilha.push([c + qual[0], l + qual[1]]);
  }
  // Uns atalhos, para quem foge ter por onde.
  for (const [c, l, dc, dl] of [[1, 2, 1, 0], [8, 5, 0, 1], [4, 6, 1, 0], [2, 5, 0, 1], [7, 1, 1, 0]] as const) passar(c, l, dc, dl);
  // A porta do salão fica embaixo, do lado contrário ao da entrada.
  passar(4, 5, 0, -1);
  passar(ENTRADA, 0, 0, -1);
  return muro.map((linha) => linha.join(""));
}
const LABIRINTO = erguerLabirinto();
const muros = (x: number, y: number): Posto[] => LABIRINTO.flatMap((linha, l) => [...linha].flatMap((c, i) => (c === "#" ? [["muro", x + i + 0.5, y + l + 1] as const] : [])));
/** O meio de uma sala do labirinto, em blocos da região. */
const sala = (c: number, l: number, dx = 0): readonly [number, number] => [5 + c * 3 + 2 + dx, 10 + l * 3 + 2.4];

/**
 * O mundo além do vale, do mais perto ao mais longe. Cada região tem chão, mata, construções, inimigos e
 * chefe próprios. Os caminhos de fora ligam todas; ver `pousoAlto.ts`.
 */
export const REGIOES: readonly Regiao[] = [
  {
    id: "moinho", nome: "Fazenda do Moinho", bioma: "outono", x: 0, y: 60, largura: 44, altura: 46, niveis: [3, 6],
    chegada: "O trigo ficou sem quem o colha. Os ratos cuidam dele.",
    arvores: ["arvore-dourada", "arvore-dourada-grossa", "arvore-laranja", "pinheiro"], miudezas: ["capim-alto", "capim", "trigo", "trigo", "moita-dourada", "pedrinha", "abobora"], mata: 0.3,
    terra: [[14, 20, 8, 5], [24, 34, 6, 4]], agua: [[37, 38, 4, 3]],
    trilhas: [[[31, 20], [14, 20]], [[14, 20], [14, 34]], [[14, 34], [31, 34]]],
    coisas: [
      ["moinho", 14, 17.4], ["celeiro", 24, 31.2], ["espantalho", 8, 12], ["espantalho", 24, 13], ["espantalho", 6, 30], ["carroca", 18.6, 21.4], ["poco", 9, 21], ["bebedouro", 20, 35.6], ["abobora-acesa", 11.2, 18.6], ["abobora-acesa", 17, 18.4],
      ...em("feno", [28.4, 31.6], [19.6, 31], [30, 36], [7, 17]), ...em("barris", [28, 29], [18, 17.6]), ["barril", 21.4, 33.6], ["caixote", 27.2, 33.4], ["lenha", 19, 33.4],
      ...[8, 9.4, 10.8].flatMap((y) => fila("trigo", 4, y, 14, 0.8)), ...[10, 11.4, 12.8].flatMap((y) => fila("trigo", 20, y, 12, 0.8)), ...[27, 28.4, 29.8, 31.2].flatMap((y) => fila("trigo", 3.4, y, 10, 0.8)),
      ...em("abobora", [6, 38], [7.4, 38.6], [8.8, 37.8], [6.6, 40], [10, 39.6], [11.6, 38.4], [20, 40.4], [21.6, 41], [23, 40.2]), ...fila("cerca-meio", 4.5, 36.4, 9, 1), ...fila("cerca-meio", 4.5, 42, 9, 1), ["placa-de-caminho", 28.6, 18.8],
    ],
    bichos: [["rato", 10, 12, 3], ["rato", 7, 10, 3], ["rato", 24, 11, 4], ["rato", 28, 12, 4], ["rato", 21, 29, 4], ["rato", 9, 40, 4], ["rato", 22, 42, 5], ["espantalho", 26, 15, 4], ["espantalho", 8, 33, 5], ["espantalho", 5, 25, 5], ["espantalho", 34, 28, 5], ["espantalho", 16, 38, 5], ["rei-rato", 24, 35.4, 7]],
  },
  {
    id: "salteadores", nome: "Acampamento dos Salteadores", bioma: "verao", x: 48, y: 60, largura: 32, altura: 46, niveis: [4, 8],
    chegada: "Quem passa paga. Quem não paga, também.",
    arvores: ["arvore-verde", "arvore-verde-grossa", "arvore-escura", "pinheiro"], miudezas: ["capim-verde", "capim-verde-alto", "samambaia-verde", "moita-viva", "pedrinha", "cogumelo-vermelho"], mata: 0.5,
    terra: [[16, 24, 9, 7]], agua: [], trilhas: [[[16, 0], [16, 24]], [[16, 24], [16, 45]]],
    coisas: [
      ["fogueira", 16, 24], ["caldeirao", 13.4, 25.6], ["tenda-escura", 9.6, 20], ["tenda-escura", 22.6, 20], ["tenda-roxa", 8.6, 27.4], ["tenda-roxa", 23.8, 28], ["torre-de-vigia", 7, 14.4], ["torre-de-vigia", 25.4, 14.4], ["jaula", 12, 18.6], ["jaula", 20.6, 31.4], ["bau", 11, 28.6], ["bau", 21.6, 21.6],
      ...em("totem-de-ossos", [13.6, 12], [19.4, 12], [13.4, 36], [19.6, 36]), ...fila("palicada", 1.6, 13, 8, 1.45), ...fila("palicada", 20.4, 13, 8, 1.45), ...fila("palicada", 2, 36.4, 8, 1.4), ...fila("palicada", 20.8, 36.4, 7, 1.45), ...em("barris", [25.6, 23], [6.6, 23.4]), ...em("caixote", [24.4, 24.4], [12.6, 21]), ...em("lenha", [18.6, 26.6]), ...em("toco", [14.2, 22.6], [18.4, 22.8]), ["estandarte-rubro", 16, 18], ["ossada", 26, 40], ["cranio-na-estaca", 11.6, 9], ["cranio-na-estaca", 21, 9],
    ],
    bichos: [["goblin", 14, 8, 4], ["goblin", 19, 7, 4], ["goblin", 12, 23, 5], ["goblin", 20, 25, 5], ["goblin", 10, 30, 6], ["goblin", 24, 32, 6], ["goblin", 6, 41, 6], ["orc", 16, 28, 7], ["orc", 21, 23, 7], ["orc", 10, 17, 6], ["orc", 24, 42, 8], ["orc", 12, 41, 7]],
  },
  {
    id: "cemiterio", nome: "Cemitério das Velas", bioma: "bruma", x: 80, y: 6, largura: 50, altura: 50, niveis: [7, 10],
    chegada: "Alguém acende as velas toda noite. Ninguém sabe quem.",
    arvores: ["arvore-retorcida", "arvore-retorcida", "arvore-pelada", "pinheiro"], miudezas: ["capim-baixo", "pedrinha", "pedra-pequena", "samambaia", "flores-brancas", "arbusto-pardo"], mata: 0.26,
    terra: [[25, 14, 7, 3.4], [25, 30, 5, 3]], agua: [[42, 38, 4, 3]], trilhas: [[[25, 14], [25, 51]], [[10, 30], [40, 30]], [[0, 25], [10, 25]], [[10, 25], [10, 30]]],
    coisas: [
      ["mausoleu", 25.5, 12.6], ["mausoleu", 9, 13.4], ["mausoleu", 42, 13.4], ["portao-de-ferro", 26, 45], ["anjo", 20.4, 28.6], ["anjo", 31.6, 28.6], ["anjo", 21, 17.6], ["anjo", 30.6, 17.6], ["caixao", 13.6, 20], ["caixao", 38, 24.4], ["carruagem", 34, 41.4], ["fonte", 25.6, 32.6],
      ...em("cova-aberta", [17, 20], [36, 20.6], [15, 36], [38, 35], [8, 38]), ...em("candelabro", [22, 15], [29.4, 15], [23, 44], [29, 44]),
      ...[18.6, 21.4, 24.2].flatMap((y, l) => [...fila(l % 2 ? "lapide-alta" : "cruz-de-pedra", 5, y, 4, 2.2), ...fila(l % 2 ? "cruz-de-pedra" : "lapide-redonda", 40, y, 4, 2.2)]),
      ...[34.4, 37.2, 40].flatMap((y, l) => [...fila(l % 2 ? "lapide-quebrada" : "lapide-alta", 11, y, 5, 2.2), ...fila(l % 2 ? "lapide-redonda" : "cruz-de-pedra", 31, y, 3, 2.2)]),
      ...em("velas", [6.2, 19.6], [10.6, 22.4], [41.2, 19.6], [45.6, 25.2], [12.2, 35.4], [18.8, 38.2], [32.2, 35.4], [24.4, 13.6], [26.8, 13.8], [21.6, 29.8], [30.4, 29.8], [9.2, 14.8], [42.2, 14.8]), ["poste", 23.4, 38], ["poste", 28.6, 38], ["poste", 23.4, 22], ["poste", 28.6, 22],
    ],
    bichos: [["esqueleto", 8, 22, 7], ["esqueleto", 14, 23, 7], ["esqueleto", 42, 22, 8], ["esqueleto", 37, 27, 8], ["esqueleto", 13, 38, 8], ["esqueleto", 34, 37, 8], ["zumbi", 17, 22, 8], ["zumbi", 36, 22, 9], ["zumbi", 15, 41, 8], ["zumbi", 44, 31, 9], ["alma", 25, 20, 9], ["alma", 7, 32, 8], ["alma", 40, 40, 9], ["alma", 20, 9, 10], ["coveiro", 25.4, 16, 11]],
    recantos: [["Mausoléu dos Sem Nome", 18, 6, 15, 12]],
  },
  {
    id: "micenas", nome: "Ruínas de Micenas", bioma: "primavera", x: 80, y: 60, largura: 50, altura: 46, niveis: [8, 13],
    chegada: "As estátuas têm cara de susto. Repare.",
    arvores: ["arvore-clara", "arvore-verde", "cipreste", "arvore-verde-grossa"], miudezas: ["capim-verde", "capim-verde-baixo", "florzinha-brancas", "florzinha-azuis", "flores-amarelas", "pedra-pequena", "pedrinha", "coluna-quebrada"], mata: 0.2,
    terra: [[25, 14, 9, 5], [12, 32, 5, 3]], agua: [[41, 34, 4.4, 3]], trilhas: [[[25, 0], [25, 45]], [[12, 32], [25, 32]], [[25, 20], [40, 20]]],
    coisas: [
      ["mosaico", 25.5, 19.6], ["templo-grego", 25.5, 12.4], ["arco-grego", 26, 27], ["arco-grego", 26, 4], ["templo-grego", 10, 28.4], ["templo-grego", 41, 17.4],
      ...fila("coluna", 18.4, 17, 4, 0, 3), ...fila("coluna", 32.8, 17, 4, 0, 3), ...em("coluna-quebrada", [15, 35], [18, 36.4], [35, 27], [38, 28.6], [44, 25], [6, 34]), ...em("coluna-caida", [15.6, 38.6], [36.4, 24.4], [6.4, 38], [44, 29]),
      ...em("petrificado", [21.4, 23.4], [30, 22.6], [19, 29], [33, 31], [13.6, 34.4], [39, 21.6], [23, 36], [29.4, 39]), ...em("anfora", [20, 13.2], [31, 13.2], [15.6, 29], [4.6, 29.2], [35.6, 18.4], [46.4, 18.2]), ["fonte", 25.5, 33], ["braseiro", 21.4, 14.4], ["braseiro", 29.8, 14.4],
    ],
    bichos: [["hoplita", 25, 6, 8], ["hoplita", 21, 26, 9], ["hoplita", 30, 27, 9], ["hoplita", 14, 32, 10], ["hoplita", 8, 32, 10], ["hoplita", 38, 22, 10], ["hoplita", 44, 21, 11], ["hoplita", 26, 40, 9], ["hoplita", 18, 41, 9], ["hoplita", 36, 40, 10], ["hoplita", 10, 20, 11], ["medusa", 25.5, 17, 13]],
    recantos: [["Templo da Górgona", 17, 8, 18, 15]],
  },
  {
    id: "vesper", nome: "Mansão Vesper", bioma: "crepusculo", x: 130, y: 6, largura: 54, altura: 50, niveis: [11, 14],
    chegada: "Todas as janelas acesas. Nenhum convidado.",
    arvores: ["arvore-retorcida", "arvore-roxa", "arvore-escura", "pinheiro"], miudezas: ["capim-verde-baixo", "roseira", "roseira", "pedrinha", "florzinha-vermelhas", "flores-roxas"], mata: 0.3,
    terra: [[27, 20, 10, 4], [27, 33, 6, 3.4]], agua: [[10, 38, 4, 3], [44, 38, 4, 3]], trilhas: [[[27, 20], [27, 51]], [[13, 33], [41, 33]]],
    coisas: [
      ["mansao", 27.5, 17.4], ["portao-de-ferro", 28, 45], ["fonte", 27.6, 33.6], ["carruagem", 34.4, 23], ["jardim-zen", 13, 35],
      ...em("gargula-de-pedra", [21, 20.6], [34, 19.8], [23.4, 29], [31.6, 29], [23.4, 44], [32.4, 44]), ...em("candelabro", [24.4, 19.4], [30.6, 19.4], [24.6, 37.4], [30.4, 37.4]),
      ...fila("sebe", 17, 26, 6, 1), ...fila("sebe", 33, 26, 6, 1), ...fila("sebe", 17, 40, 6, 1), ...fila("sebe", 33, 40, 6, 1), ...fila("sebe", 16.6, 27, 6, 0, 1), ...fila("sebe", 38.6, 27, 6, 0, 1), ...em("roseira", [19, 28.4], [21, 28.6], [35, 28.4], [37, 28.8], [19, 38.6], [21.4, 38.4], [34.6, 38.6], [36.8, 38.4]),
      ...em("anjo", [12, 30], [42.4, 30]), ...em("poste", [25.2, 41], [30, 41], [25.2, 24.6], [30, 24.6]), ["mausoleu", 44, 14], ["caixao", 41, 15.4], ["caixao", 47.2, 15.6], ...em("lapide-alta", [39.6, 18], [42, 18.4], [46, 18.2]), ["velas", 44, 15.4],
    ],
    bichos: [["criado", 24, 23, 11], ["criado", 31, 23, 11], ["criado", 27, 28, 12], ["criado", 20, 33, 12], ["criado", 36, 34, 12], ["morcego", 14, 26, 11], ["morcego", 40, 26, 12], ["morcego", 22, 42, 11], ["morcego", 34, 42, 11], ["morcego", 46, 30, 13], ["gargula", 21, 23, 13], ["gargula", 34, 26, 13], ["gargula", 12, 18, 13], ["gargula", 46, 21, 14], ["vampiro", 44, 17, 17]],
    recantos: [["Cripta do Conde", 38, 8, 14, 13]],
  },
  {
    id: "jarl", nome: "Passo do Jarl", bioma: "neve", x: 184, y: 6, largura: 56, altura: 50, niveis: [13, 16],
    chegada: "O barco está na terra e o remador, sentado.",
    arvores: ["pinheiro-nevado", "pinheiro-nevado", "arvore-nevada", "arvore-retorcida"], miudezas: ["capim-nevado", "moita-nevada", "pedrinha", "pedra-pequena", "rocha-baixa"], mata: 0.42,
    terra: [[28, 20, 9, 5], [14, 36, 5, 3]], agua: [[44, 22, 5, 3.6]], trilhas: [[[28, 20], [28, 51]], [[14, 36], [28, 36]], [[28, 30], [44, 30]]],
    coisas: [
      ["salao-nordico", 28.5, 17.2], ["drakkar", 13, 33.4], ["drakkar", 44.4, 34.6], ...roda("menir", 41, 43, 5, 3, 9), ...roda("pedra-runica", 28.5, 23.6, 6.4, 3.4, 8, 0.4), ["cranio-gigante", 9, 18], ["cranio-gigante", 47, 13],
      ...em("estandarte-rubro", [24, 18.4], [33, 18.4], [25.6, 38], [31.4, 38], [10.4, 36.8], [17.6, 36.8]), ...em("braseiro", [25.4, 19], [31.6, 19], [39.4, 42.6], [42.6, 42.6]), ["fogueira", 28.5, 23.4], ...em("lenha", [21, 20], [35.4, 20.2]), ...em("barris", [20.6, 17], [36.4, 17.2]), ...em("ossada", [18, 42], [37, 26]), ["lanca-cravada", 22, 41], ["lanca-cravada", 48, 27],
    ],
    bichos: [["draugr", 25, 26, 13], ["draugr", 32, 26, 13], ["draugr", 12, 37, 13], ["draugr", 17, 37, 14], ["draugr", 40, 36, 14], ["lobo", 20, 28, 13], ["lobo", 9, 24, 13], ["lobo", 36, 30, 14], ["lobo", 22, 45, 13], ["lobo", 50, 30, 14], ["lobo", 48, 40, 15], ["troll", 9, 44, 15], ["troll", 50, 18, 16], ["troll", 40, 14, 15], ["jarl", 28.5, 20.6, 17]],
    recantos: [["Salão do Jarl", 19, 8, 19, 17], ["Círculo dos Antigos", 34, 38, 14, 10]],
  },
  {
    id: "pantano", nome: "Pântano da Bruxa", bioma: "brejo", x: 0, y: 106, largura: 60, altura: 46, niveis: [10, 14],
    chegada: "A casa se levanta quando ninguém olha.",
    arvores: ["arvore-retorcida", "arvore-escura", "arvore-escura-grossa", "arvore-pelada", "cogumelo-gigante"], miudezas: ["capim-verde-alto", "junco", "cogumelo-vermelho", "cogumelos-dourados", "samambaia-verde", "samambaia-verde-grande", "cogumelo-azul"], mata: 0.46,
    terra: [[18, 20, 7, 4]], agua: [[45, 16, 5, 6], [10, 34, 6, 4], [42, 34, 7, 4], [28, 8, 4, 2.4]], trilhas: [[[31, 0], [31, 45]], [[18, 20], [31, 20]]],
    coisas: [
      ["cabana-da-bruxa", 18, 18.4], ["caldeirao", 14.4, 20.6], ["caldeirao", 22, 21.8], ...roda("cranio-na-estaca", 18.4, 20.6, 7, 4, 9, 0.35), ...em("lampiao", [28.8, 12], [33.4, 19], [28.8, 27], [33.4, 35], [24, 18.8], [28.6, 42]), ...em("cogumelo-gigante", [9, 16], [26, 27], [37, 12], [50, 27], [6, 25]), ...em("cogumelo-azul", [12, 26], [24, 12], [36, 24], [52, 20], [20, 38], [48, 41]), ...em("tronco-oco", [24, 31], [38, 40], [8, 10], [53, 32]), ...em("vitoria-regia", [44, 14], [46, 18], [9, 33], [12, 35], [41, 33], [44, 35], [28, 8]), ...em("junco", [40.6, 12], [49.6, 20], [4.6, 33], [16, 36], [35.4, 33], [48.6, 36]), ["ossada", 16, 41], ["jaula", 12.6, 17.8],
    ],
    bichos: [["limo", 35, 8, 10], ["limo", 38, 22, 10], ["limo", 26, 24, 11], ["limo", 20, 32, 11], ["limo", 36, 30, 11], ["limo", 28, 38, 12], ["cogumelo", 9, 20, 11], ["cogumelo", 27, 14, 10], ["cogumelo", 52, 25, 12], ["cogumelo", 38, 42, 12], ["cogumelo", 6, 41, 12], ["fogo-fatuo", 20, 42, 12], ["fogo-fatuo", 52, 38, 13], ["fogo-fatuo", 50, 10, 12], ["bruxa", 18, 21.6, 14]],
  },
  {
    id: "labirinto", nome: "Labirinto de Creta", bioma: "areia", x: 60, y: 106, largura: 42, altura: 46, niveis: [14, 18],
    chegada: "Guarde de que lado veio. É sério.",
    arvores: ["palmeira", "cipreste", "arvore-escura"], miudezas: ["pedrinha", "pedra-pequena", "anfora", "capim", "coluna-quebrada"], mata: 0.12,
    terra: [], agua: [], trilhas: [[[20, 0], [20, 7]], [[20, 7], [22, 7], [22, 10]]],
    coisas: [
      ...muros(5, 10), ["altar-do-touro", 21, 22.4], ...em("braseiro", [18, 9.4], [26, 9.4], [16, 21.6], [26, 21.6]), ...em("arco-grego", [22, 9]), ...em("ossada", [19, 24.4], sala(1, 6), sala(8, 2)), ...em("bau", sala(0, 0, -0.4), sala(9, 7, 0.4), sala(0, 7, -0.4), sala(9, 0, 0.4)), ...em("anfora", sala(2, 1, 0.5), sala(7, 6, 0.5), sala(1, 4, -0.5), sala(8, 4, 0.5), [16.4, 24.6], [26, 24.6]), ["placa-de-caminho", 17, 7],
      ...em("coluna-caida", [8, 39], [30, 41]), ...em("coluna", [12, 38], [16, 38], [26, 38], [30, 38]), ...em("cacto", [4, 38], [38, 38], [36, 43]),
    ],
    bichos: [["hoplita", ...sala(2, 2), 14], ["hoplita", ...sala(7, 5), 15], ["hoplita", ...sala(4, 7), 16], ["esqueleto", ...sala(1, 1), 14], ["esqueleto", ...sala(8, 1), 14], ["esqueleto", ...sala(0, 5), 15], ["esqueleto", ...sala(9, 4), 15], ["esqueleto", 10, 42, 14], ["hoplita", 24, 42, 15], ["minotauro", 21, 24, 19]],
    limpo: [4, 9, 33, 27],
    recantos: [["Coração do Labirinto", 15, 20, 12, 5]],
  },
  {
    id: "bambuzal", nome: "Bambuzal dos Mil Portais", bioma: "primavera", x: 130, y: 60, largura: 54, altura: 46, niveis: [14, 18],
    chegada: "Conte os portais. O número muda na volta.",
    arvores: ["bambu", "bambu", "bambu", "cerejeira", "cerejeira-grossa"], miudezas: ["capim-verde", "florzinha-rosadas", "flores-rosadas", "samambaia-verde", "pedra-pequena", "moita-viva"], mata: 0.6,
    terra: [[28, 16, 9, 4.4]], agua: [[43, 30, 5, 3.6]], trilhas: [[[28, 16], [28, 45]], [[28, 32], [12, 32]], [[12, 32], [12, 20]]],
    coisas: [
      ["pagode", 28.5, 14], ...fila("torii", 29, 22, 8, 0, 3), ...fila("torii", 13, 30, 3, 0, -3.4), ...em("lanterna-de-pedra", [25, 16.4], [32.4, 16.4], [26, 27], [32, 27], [26, 36], [32, 36], [15.6, 31], [10, 24]), ["sino", 38, 17.6], ["estatua-raposa", 24.4, 18.4], ["estatua-raposa", 33, 18.4], ["estatua-raposa", 10.6, 19.4], ["estatua-raposa", 15, 19.4], ["jardim-zen", 12.6, 17], ["jardim-zen", 40, 38],
      ...em("cerejeira", [21, 14], [36.4, 13], [40, 26], [47, 27], [8, 29]), ...em("vitoria-regia", [42, 29], [45, 31]), ["banco", 38, 32],
    ],
    bichos: [["kitsune", 28, 30, 14], ["kitsune", 27, 40, 14], ["kitsune", 14, 26, 15], ["kitsune", 9, 34, 15], ["kitsune", 38, 24, 15], ["tengu", 20, 24, 15], ["tengu", 35, 34, 15], ["tengu", 46, 20, 16], ["tengu", 20, 40, 15], ["oni", 24, 21, 16], ["oni", 33, 21, 17], ["oni", 44, 40, 16], ["oni", 8, 12, 17], ["shuten", 28.5, 17.6, 19]],
    recantos: [["Pagode do Riso", 19, 8, 20, 12]],
  },
  {
    id: "costa", nome: "Costa dos Naufrágios", bioma: "areia", x: 0, y: 152, largura: 90, altura: 48, niveis: [15, 19],
    chegada: "O farol acende sozinho. Os navios vêm mesmo assim.",
    arvores: ["palmeira", "palmeira", "palmeira"], miudezas: ["pedrinha", "pedra-pequena", "capim", "capim", "pedrinha", "concha", "coral"], mata: 0.14,
    terra: [[60, 12, 7, 3.4]], agua: [[72, 10, 4, 3]], trilhas: [[[31, 0], [31, 16]], [[31, 8], [60, 8]], [[60, 8], [60, 12]]],
    coisas: [
      ["naufragio", 20, 26.4], ["naufragio", 56, 29.4], ["farol", 80, 26], ...em("ancora", [12, 28], [30, 24], [48, 27], [66, 28]), ...em("canhao", [26, 27.6], [15, 21], [50, 24.4], [62, 25.6]), ...em("bau", [22, 28.4], [59, 31], [9, 20]), ...em("barris", [28, 20], [46, 20], [64, 14]), ...em("barril", [33, 22], [54, 23]), ...em("caixote", [35, 19], [44, 24], [62, 11]), ["fogueira", 60, 12.6], ["tenda-escura", 56, 10.6], ["tenda-roxa", 64, 10.4], ...em("coral", [6, 29], [36, 29.6], [42, 30], [72, 29]), ["ossada", 40, 16], ["ossada", 10, 12], ["jaula", 53.6, 13], ["estandarte-rubro", 57.4, 13.6],
    ],
    bichos: [["pirata", 26, 22, 15], ["pirata", 17, 18, 15], ["pirata", 34, 26, 16], ["pirata", 58, 15, 16], ["pirata", 63, 13, 16], ["pirata", 50, 20, 17], ["pirata", 70, 22, 17], ["caranguejo", 9, 25, 15], ["caranguejo", 38, 22, 16], ["caranguejo", 44, 28, 16], ["caranguejo", 66, 20, 17], ["caranguejo", 76, 28, 18], ["caranguejo", 13, 8, 15], ["pirata", 82, 16, 18], ["holandes", 55, 26, 20]],
    recantos: [["Casco do Holandês", 44, 19, 22, 12], ["Farol sem Dono", 72, 14, 16, 14]],
  },
  {
    id: "deserto", nome: "Deserto do Escaravelho", bioma: "areia", x: 102, y: 106, largura: 48, altura: 46, niveis: [17, 21],
    chegada: "A areia apaga as pegadas antes de você terminar o passo.",
    arvores: ["cacto", "palmeira", "cacto"], miudezas: ["pedrinha", "pedra-pequena", "capim", "capim-baixo", "pedrinha", "vaso-egipcio", "rocha-baixa"], mata: 0.1,
    terra: [[24, 17, 7, 3]], agua: [[40, 34, 4.4, 3]], trilhas: [[[28, 0], [28, 17]], [[24, 17], [24, 45]]],
    coisas: [
      ["piramide", 24.5, 15.4], ["piramide", 8.4, 26], ["esfinge", 38, 22], ...em("obelisco", [19.6, 19], [29.6, 19], [19.6, 26], [29.6, 26], [19.6, 33], [29.6, 33]), ...em("sarcofago", [16, 18], [33, 17.6], [6, 28.4], [11, 28.4]), ...em("vaso-egipcio", [21.6, 16.8], [27.6, 16.8], [15, 20], [34, 19], [8.4, 28]), ...em("palmeira", [36, 32], [44, 33], [38.6, 38.4], [43, 37.4]), ...em("braseiro", [22, 18.6], [27, 18.6]), ["ossada", 14, 38], ["ossada", 34, 41], ["mosaico", 24.6, 29.4], ...em("coluna-quebrada", [12, 34], [17, 41]), ...em("disco-solar", [43, 14]),
    ],
    bichos: [["mumia", 20, 22, 17], ["mumia", 29, 23, 17], ["mumia", 9, 30, 18], ["mumia", 13, 31, 18], ["mumia", 34, 27, 18], ["escaravelho", 16, 36, 17], ["escaravelho", 32, 37, 18], ["escaravelho", 42, 27, 19], ["escaravelho", 26, 41, 18], ["escaravelho", 6, 40, 18], ["anubita", 22, 27, 19], ["anubita", 27, 31, 19], ["anubita", 40, 17, 20], ["anubita", 36, 10, 20], ["farao", 24.5, 19.6, 22]],
    recantos: [["Portal do Faraó", 16, 8, 18, 14]],
  },
  {
    id: "observatorio", nome: "Observatório Partido", bioma: "lunar", x: 90, y: 152, largura: 60, altura: 48, niveis: [18, 22],
    chegada: "Falta uma estrela no céu. Caiu aqui.",
    arvores: ["arvore-roxa", "arvore-roxa-grossa", "arvore-retorcida", "cristal-roxo"], miudezas: ["cristal-roxo", "florzinha-azuis", "flores-roxas", "pedrinha", "capim-nevado", "pedra-pequena"], mata: 0.34,
    terra: [[30, 20, 8, 4.4]], agua: [[14, 32, 5, 3.6], [48, 34, 4.6, 3]], trilhas: [[[41, 0], [41, 20]], [[30, 20], [41, 20]], [[30, 20], [30, 40]]],
    coisas: [
      ["observatorio", 30.5, 18], ["circulo-de-estrelas", 30.6, 28], ["circulo-de-estrelas", 14, 20], ["circulo-de-estrelas", 47, 24], ...em("telescopio", [24.6, 20.4], [36.8, 20.4], [46, 17], [14, 14]), ...em("astrolabio", [30.6, 36], [9, 26], [52, 28]), ...roda("coluna", 30.6, 26.6, 7.6, 4.6, 8, 0.4), ...em("coluna-caida", [22, 34], [40, 33]), ...em("cristal-roxo", [20, 24], [42, 27], [24, 40], [38, 41], [8, 38], [53, 40], [50, 12]), ...em("obelisco", [27, 21], [34.4, 21]),
    ],
    bichos: [["estrela", 24, 24, 18], ["estrela", 37, 25, 18], ["estrela", 14, 24, 19], ["estrela", 46, 27, 20], ["estrela", 32, 41, 20], ["alma", 18, 28, 19], ["alma", 42, 31, 19], ["estrela", 52, 20, 20], ["alma", 8, 16, 20], ["automato", 26, 32, 20], ["automato", 35, 33, 20], ["automato", 48, 41, 21], ["automato", 12, 42, 21], ["automato", 40, 12, 20], ["estrela", 20, 12, 20], ["urania", 30.6, 26, 23]],
  },
  {
    id: "avalon", nome: "Bosque de Avalon", bioma: "verao", x: 150, y: 106, largura: 44, altura: 46, niveis: [20, 23],
    chegada: "Não aceite nada para comer.",
    arvores: ["arvore-verde", "arvore-verde-grossa", "arvore-escura-grossa", "arvore-clara", "cogumelo-gigante"], miudezas: ["capim-verde", "samambaia-verde", "florzinha-roxas", "flores-azuis", "cogumelo-vermelho", "cogumelo-azul", "florzinha-amarelas", "moita-viva"], mata: 0.5,
    terra: [[22, 20, 6, 3.4]], agua: [[35, 34, 6, 4], [9, 14, 4, 3]], trilhas: [[[22, 0], [22, 45]], [[22, 32], [12, 32]], [[22, 26], [44, 26]]],
    coisas: [
      ["arvore-do-mundo", 22.5, 16.4], ["espada-na-pedra", 34.6, 27.4], ["circulo-de-fadas", 12, 30.4], ["circulo-de-fadas", 34, 14], ["casa-cogumelo", 7, 33], ["casa-cogumelo", 14.6, 36.4], ["casa-cogumelo", 38, 20], ...roda("menir", 12, 30.2, 4.4, 2.8, 7, 0.3), ...em("cristal-verde", [17, 19], [28, 19], [30, 38], [40, 29], [6, 20], [16, 41]), ...em("vitoria-regia", [33, 33], [36, 35], [9, 13]), ...em("lampiao", [20, 26], [25, 33], [20, 41]), ["arco-grego", 23, 41], ["anjo", 31, 28],
    ],
    bichos: [["driade", 20, 24, 20], ["driade", 26, 26, 20], ["driade", 12, 26, 20], ["driade", 34, 17, 21], ["driade", 38, 24, 21], ["driade", 27, 39, 21], ["driade", 9, 38, 22], ["cogumelo", 16, 30, 20], ["cogumelo", 31, 22, 20], ["cogumelo", 24, 35, 21], ["cogumelo", 38, 40, 21], ["lobo", 12, 8, 21], ["lobo", 30, 9, 21], ["cavaleiro-verde", 22.5, 20.6, 25]],
    recantos: [["Raízes de Avalon", 14, 8, 17, 15]],
  },
  {
    id: "selva", nome: "Selva da Serpente", bioma: "selva", x: 194, y: 106, largura: 46, altura: 46, niveis: [21, 24],
    chegada: "Os degraus são muitos. Os sacerdotes contavam subindo.",
    arvores: ["bananeira", "arvore-escura-grossa", "palmeira", "arvore-escura", "bananeira"], miudezas: ["samambaia-verde", "samambaia-verde-grande", "capim-verde-alto", "flores-alaranjadas", "florzinha-vermelhas", "pedra-pequena", "moita-viva-2"], mata: 0.58,
    terra: [[22, 19, 9, 4]], agua: [[38, 30, 4, 5], [7, 34, 4, 3]], trilhas: [[[22, 19], [22, 45]], [[0, 26], [22, 26]]],
    coisas: [
      ["templo-asteca", 22.5, 16.8], ["cabeca-olmeca", 11.6, 21], ["cabeca-olmeca", 33.6, 21], ["cabeca-olmeca", 14, 38], ["disco-solar", 22.6, 31], ["disco-solar", 36, 14], ...em("totem-serpente", [16.4, 22], [28.6, 22], [19, 29], [26.4, 29], [19, 37], [26.4, 37]), ...em("braseiro", [18, 19.4], [27, 19.4], [20.6, 31.6], [24.8, 31.6]), ...em("jaula", [30, 26], [13, 27]), ["ossada", 30, 38], ["bau", 33, 38], ...em("bananeira", [9, 25], [36, 25], [31, 33], [12, 33]),
    ],
    bichos: [["jaguar", 19, 26, 21], ["jaguar", 26, 27, 21], ["jaguar", 12, 24, 22], ["jaguar", 34, 24, 22], ["jaguar", 28, 40, 21], ["jaguar", 12, 41, 22], ["serpente", 20, 34, 21], ["serpente", 26, 34, 22], ["serpente", 36, 37, 23], ["serpente", 8, 28, 22], ["serpente", 33, 10, 23], ["morcego", 10, 12, 22], ["morcego", 38, 18, 23], ["camazotz", 22.5, 21.4, 25]],
    recantos: [["Degraus de Camazotz", 11, 8, 23, 15]],
  },
  {
    id: "gigantes", nome: "Picos do Gigante", bioma: "neve", x: 184, y: 60, largura: 56, altura: 46, niveis: [23, 26],
    chegada: "Aquilo não é uma montanha. Está respirando.",
    arvores: ["pinheiro-nevado", "pinheiro-nevado", "cristal-de-gelo", "arvore-nevada"], miudezas: ["cristal-de-gelo", "capim-nevado", "pedrinha", "rocha-baixa", "lanca-cravada"], mata: 0.4,
    terra: [[28, 15, 9, 4.6]], agua: [[12, 28, 6, 4], [45, 32, 5, 4]], trilhas: [[[28, 15], [28, 45]], [[28, 30], [40, 30]]],
    coisas: [
      ["trono-de-gelo", 28.5, 12.6], ["portal-de-gelo", 29, 24], ["portal-de-gelo", 29, 40], ["cranio-gigante", 17, 16], ["cranio-gigante", 40, 16], ["ossos-gigantes", 14, 22], ["ossos-gigantes", 42, 24], ["ossos-gigantes", 20, 38], ...em("lanca-cravada", [23, 18], [34, 18], [20, 30], [36, 35], [8, 18], [49, 20]), ...em("pedra-runica", [24, 14.6], [33.4, 14.6], [25, 34], [32.4, 34]), ...em("cristal-de-gelo", [20, 11], [37, 11], [16, 32], [39, 38], [48, 14], [8, 38]), ["menir", 6, 12], ["salao-nordico", 47, 41],
    ],
    bichos: [["yeti", 23, 24, 23], ["yeti", 34, 26, 23], ["yeti", 14, 36, 23], ["yeti", 40, 34, 24], ["yeti", 48, 22, 25], ["yeti", 8, 20, 24], ["valquiria", 28, 28, 24], ["valquiria", 22, 34, 24], ["valquiria", 35, 40, 24], ["valquiria", 42, 12, 25], ["valquiria", 14, 12, 25], ["valquiria", 48, 38, 25], ["lobo", 28, 42, 23], ["lobo", 18, 42, 23], ["gigante", 28.5, 17.4, 28]],
    recantos: [["Trono de Thrymr", 18, 7, 21, 13]],
  },
  {
    id: "vulcao", nome: "Boca do Vulcão", bioma: "cinza", x: 150, y: 152, largura: 90, altura: 48, niveis: [26, 30],
    chegada: "O chão é quente. O dono da casa está em casa.",
    arvores: ["arvore-pelada", "obsidiana", "arvore-retorcida", "obsidiana"], miudezas: ["obsidiana", "pedrinha", "pedra-pequena", "rocha-quente-baixa", "pedrinha", "pedra-pequena", "capim-baixo", "rocha-quente-baixa"], mata: 0.26,
    terra: [[56, 22, 12, 6], [22, 14, 5, 3]], agua: [[16, 30, 8, 4], [36, 38, 7, 4], [74, 14, 5, 5], [78, 36, 6, 4], [40, 12, 4, 2.6]], trilhas: [[[22, 0], [22, 14]], [[22, 14], [22, 22]], [[22, 22], [56, 22]], [[56, 22], [56, 42]]],
    coisas: [
      ["portao-negro", 40, 23.6], ["esqueleto-de-dragao", 64, 15.4], ["esqueleto-de-dragao", 28, 20], ...em("tesouro", [52, 17.4], [61, 18.4], [67, 25], [50, 27]), ...em("ovos-de-dragao", [47, 19], [66, 29.6], [58, 30.6]), ...em("fumarola", [12, 20], [26, 26], [44, 30], [70, 22], [33, 30], [60, 38], [82, 24], [10, 40]), ...em("obsidiana", [18, 18], [27, 12], [36, 18], [48, 34], [72, 30], [30, 42], [64, 42]), ...em("braseiro", [37, 24.4], [43.4, 24.4], [19.6, 12], [25, 12]), ...em("cranio-gigante", [32, 14], [80, 44]), ...em("ossada", [20, 38], [52, 40], [84, 30]), ["portao-negro", 57, 36], ...em("estandarte-rubro", [53, 37], [61, 37]),
    ],
    bichos: [["salamandra", 20, 20, 26], ["salamandra", 30, 25, 26], ["salamandra", 46, 26, 27], ["salamandra", 28, 36, 26], ["salamandra", 68, 34, 28], ["salamandra", 82, 28, 28], ["diabrete", 14, 16, 26], ["diabrete", 34, 21, 27], ["diabrete", 44, 38, 27], ["diabrete", 56, 40, 28], ["diabrete", 66, 40, 28], ["diabrete", 76, 26, 29], ["diabrete", 10, 44, 27], ["salamandra", 50, 10, 29], ["diabrete", 60, 9, 29], ["fafnir", 57, 23, 30]],
    recantos: [["Ninho de Fafnir", 44, 12, 28, 18]],
  },
];
