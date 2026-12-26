import type * as Phaser from "phaser";

/**
 * Figurinhas de poucos pixels que os golpes espalham pelo ar. "#" é a cor pedida, "o" é claro e "." é vazio.
 * São desenhadas direto no `Graphics` do quadro, sem criar imagem nenhuma.
 */
const DESENHOS = {
  estrela: ["...#...", "...#...", ".#####.", "..#o#..", ".##.##.", ".#...#."],
  brilho: ["...#...", "...#...", "..#o#..", "##ooo##", "..#o#..", "...#...", "...#..."],
  gota: ["..#..", "..#..", ".###.", "#o###", "#o###", ".###."],
  cruz: ["..##..", "..##..", "##oo##", "##oo##", "..##..", "..##.."],
  nota: ["...##", "...#.", "...#.", "...#.", ".###.", "####.", ".##.."],
  notas: [".######", ".#....#", ".#....#", ".#....#", "##...##", "##...##"],
  lua: ["..###.", ".##...", "##....", "##....", "##....", ".##..#", "..###."],
  sono: ["#####", "...#.", "..#..", ".#...", "#####"],
  floco: ["#..#..#", ".#.#.#.", "..#o#..", "###o###", "..#o#..", ".#.#.#.", "#..#..#"],
  folha: ["...##", ".###o", "##o#.", "#o##.", "##..."],
  chama: ["...#..", "..##..", ".###..", ".##o#.", "##oo##", "##oo##", ".####."],
  caveira: [".#####.", "#######", "#..#..#", "#..#..#", "###.###", ".#####.", ".#.#.#."],
  escudo: ["#######", "#ooo###", "#oo####", "#o#####", ".#####.", "..###..", "...#..."],
  olho: ["..#####..", ".#ooooo#.", "#oo###oo#", "#oo###oo#", ".#ooooo#.", "..#####.."],
  sobe: ["...#...", "..###..", ".#####.", "...#...", "...#..."],
  desce: ["..##..", "..##..", "######", ".####.", "..##.."],
  mira: ["..###..", ".#...#.", "#..#..#", "#.###.#", "#..#..#", ".#...#.", "..###.."],
  fumaca: [".##..", "####.", "#####", ".####", "..##."],
  tijolo: ["#######", "#ooooo#", "#ooooo#", "#######"],
  osso: ["##...##", "#######", "##...##"],
  petala: [".##.", "####", "###.", ".#.."],
  coracao: [".##.##.", "#o#####", "#o#####", ".#####.", "..###..", "...#..."],
  pena: ["....##", "..###.", ".###..", "###...", "##....", "#....."],
  dente: ["####", "####", ".###", ".##.", "..#."],
  morcego: ["#.....#", "##.#.##", "#######", ".##.##.", "..#.#.."],
  aranha: ["#.#.#.#", ".#####.", "#.###.#", "..#.#.."],
  cristal: ["..#..", ".o##.", ".o##.", "#o###", "#o###", "#o###", ".###."],
  raiozinho: ["...##", "..##.", ".##..", "#####", "..##.", ".##..", "##..."],
  moeda: [".###.", "#oo##", "#o###", "#####", ".###."],
  // Os quatro avisos: corte, investida, área e tiro.
  corte: ["....##.", "...##..", "..##..#", ".##..##", "##..##.", "...##..", "..##..."],
  investida: ["#..#...", "##.##..", ".##.##.", "..##.##", ".##.##.", "##.##..", "#..#..."],
  area: ["..###..", ".#...#.", "#..#..#", "#.#o#.#", "#..#..#", ".#...#.", "..###.."],
  tiro: ["....###", ".....##", "....#.#", "...#...", "##.#...", "###....", ".##...."],
} as const satisfies Record<string, readonly string[]>;

export type NomeDeCarimbo = keyof typeof DESENHOS;

interface Tira {
  x: number;
  y: number;
  l: number;
  claro: boolean;
}

/** Junta pixels vizinhos numa tira só: bem menos retângulos por quadro. */
const TIRAS = Object.fromEntries(
  Object.entries(DESENHOS).map(([nome, linhas]) => {
    const tiras: Tira[] = [];
    linhas.forEach((linha, y) => {
      for (const { 0: trecho, index: x } of linha.matchAll(/#+|o+/g)) tiras.push({ x, y, l: trecho.length, claro: trecho[0] === "o" });
    });
    return [nome, { tiras, largura: Math.max(...linhas.map((l) => l.length)), altura: linhas.length }];
  }),
) as Record<NomeDeCarimbo, { tiras: Tira[]; largura: number; altura: number }>;
export { TIRAS as FIGURAS_DE_CARIMBO };

/** Põe a figurinha com o centro em (x, y). `escala` é sempre inteira, para o pixel não quebrar. */
export function carimbar(g: Phaser.GameObjects.Graphics, nome: NomeDeCarimbo, x: number, y: number, cor: number, alfa = 1, escala = 1, claro = 0xffffff) {
  if (alfa <= 0.02) return;
  const { tiras, largura, altura } = TIRAS[nome];
  const [cx, cy] = [Math.round(x - (largura * escala) / 2), Math.round(y - (altura * escala) / 2)];
  for (const t of tiras) g.fillStyle(t.claro ? claro : cor, alfa).fillRect(cx + t.x * escala, cy + t.y * escala, t.l * escala, escala);
}

/** A mesma figurinha com contorno escuro, para se ler em cima de qualquer chão. */
export function carimbarComBorda(g: Phaser.GameObjects.Graphics, nome: NomeDeCarimbo, x: number, y: number, cor: number, alfa = 1, escala = 1, claro = 0xffffff) {
  const { tiras, largura, altura } = TIRAS[nome];
  const [cx, cy] = [Math.round(x - (largura * escala) / 2), Math.round(y - (altura * escala) / 2)];
  g.fillStyle(0x17112b, alfa);
  for (const t of tiras) g.fillRect(cx + t.x * escala - 1, cy + t.y * escala - 1, t.l * escala + 2, escala + 2);
  carimbar(g, nome, x, y, cor, alfa, escala, claro);
}
