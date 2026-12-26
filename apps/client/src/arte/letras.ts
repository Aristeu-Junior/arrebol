import { Pincel } from "./pincel.ts";

/**
 * A Jersey 10 desenha cada ponto da letra com 75 das 1400 unidades da fonte.
 * Neste tamanho, e só nele, cada ponto cai exatamente num pixel.
 */
const FONTE = `${1400 / 75}px "Jersey 10"`;
/** Do topo de um "Ã" até a linha de apoio, e dela até o pé de um "ç". */
const SUBIDA = 15;
const DESCIDA = 4;
const LINHA = 14;

const TINTA = "#2a1c3f";
const PAPEL = "#ffeccf";
const LARGURA_DO_BALAO = 176;

/** As letras precisam estar carregadas antes de desenhar em canvas. */
export const carregarLetras = () => document.fonts.load(FONTE, "Aãç").catch(() => []);

let regua: CanvasRenderingContext2D | null = null;
function medir(texto: string): number {
  regua ??= document.createElement("canvas").getContext("2d");
  if (!regua) return texto.length * 6;
  regua.font = FONTE;
  return Math.ceil(regua.measureText(texto).width);
}

/** Quebra em linhas que cabem na largura; palavra maior que a linha é partida. */
export function quebrar(texto: string, largura: number, medida: (t: string) => number = medir): string[] {
  const linhas: string[] = [];
  let linha = "";
  for (const palavra of texto.split(" ")) {
    const junta = linha ? `${linha} ${palavra}` : palavra;
    if (medida(junta) <= largura) {
      linha = junta;
      continue;
    }
    if (linha) linhas.push(linha);
    linha = "";
    for (const letra of palavra) {
      if (linha && medida(linha + letra) > largura) {
        linhas.push(linha);
        linha = "";
      }
      linha += letra;
    }
  }
  if (linha) linhas.push(linha);
  return linhas;
}

export function desenharNome(nome: string, cor: string): HTMLCanvasElement {
  const p = new Pincel(medir(nome) + 2, SUBIDA + DESCIDA + 2);
  p.escrever(nome, 1, SUBIDA + 1, cor, FONTE);
  p.contorno("#17112b");
  return p.canvas;
}

export function desenharBalao(texto: string): HTMLCanvasElement {
  const linhas = quebrar(texto, LARGURA_DO_BALAO);
  const largura = Math.max(18, ...linhas.map((l) => medir(l))) + 12;
  const altura = linhas.length * LINHA + 8;
  const p = new Pincel(largura + 2, altura + 7);
  const meio = Math.floor(largura / 2) + 1;
  p.ret(3, 1, largura - 4, altura, PAPEL);
  p.ret(1, 3, largura, altura - 4, PAPEL);
  p.ret(2, 2, largura - 2, altura - 2, PAPEL);
  for (let i = 0; i < 4; i++) p.ret(meio - 3 + i, altura + 1 + i, 7 - i * 2, 1, PAPEL);
  p.contorno(TINTA);
  linhas.forEach((linha, i) => p.escrever(linha, Math.round((largura + 2 - medir(linha)) / 2), 16 + i * LINHA, TINTA, FONTE));
  return p.canvas;
}
