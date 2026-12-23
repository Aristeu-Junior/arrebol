import { CELULA, celulaBloqueada, type Mapa } from "./mapa.ts";

export interface Ponto {
  x: number;
  y: number;
}

/** Quatro blocos por segundo. */
export const VELOCIDADE = 128;
/** O corpo que colide é só a base dos pés, para dar para passar rente às coisas. */
export const PE = { largura: 14, altura: 10 } as const;
/** Um quadro atrasado nunca pode fazer alguém atravessar uma parede. */
export const PASSO_MAXIMO = 0.05;

export type Direcao = "cima" | "esquerda" | "baixo" | "direita";
export const RUMO_DA_DIRECAO: Readonly<Record<Direcao, Ponto>> = {
  cima: { x: 0, y: -1 }, baixo: { x: 0, y: 1 }, esquerda: { x: -1, y: 0 }, direita: { x: 1, y: 0 },
};

export function cabe(mapa: Mapa, x: number, y: number): boolean {
  const esquerda = Math.floor((x - PE.largura / 2) / CELULA);
  const direita = Math.floor((x + PE.largura / 2 - 0.001) / CELULA);
  const cima = Math.floor((y - PE.altura) / CELULA);
  const baixo = Math.floor((y - 0.001) / CELULA);
  for (let cy = cima; cy <= baixo; cy++) {
    for (let cx = esquerda; cx <= direita; cx++) if (celulaBloqueada(mapa, cx, cy)) return false;
  }
  return true;
}

/** Até quantos pixels o personagem se desvia sozinho para contornar uma quina. */
const DESVIO = 14;

/** Andando reto contra uma quina, para que lado fica a passagem mais curta: -1, 1, ou 0 se não houver. */
function ladoLivre(mapa: Mapa, x: number, y: number, aoLongoDeX: boolean): -1 | 0 | 1 {
  for (let d = 2; d <= DESVIO; d += 2) {
    for (const lado of [-1, 1] as const) {
      if (aoLongoDeX ? cabe(mapa, x + d * lado, y) : cabe(mapa, x, y + d * lado)) return lado;
    }
  }
  return 0;
}

/**
 * Anda um passo. Os eixos são testados separados, então quem encosta numa parede
 * em diagonal desliza por ela em vez de travar.
 */
export function andar(mapa: Mapa, posicao: Ponto, intencao: Ponto, segundos: number, velocidade = VELOCIDADE): Ponto {
  // Raiz simples em vez de Math.hypot: o resultado é idêntico em todo navegador e no servidor.
  const tamanho = Math.sqrt(intencao.x * intencao.x + intencao.y * intencao.y);
  if (!Number.isFinite(tamanho) || tamanho === 0 || !(segundos > 0)) return posicao;
  // Direção tem força máxima 1: mandar um vetor gigante não faz ninguém correr mais.
  const forca = Math.min(1, tamanho) / tamanho;
  const distancia = velocidade * Math.min(segundos, PASSO_MAXIMO);
  const x = posicao.x + intencao.x * forca * distancia;
  const y = posicao.y + intencao.y * forca * distancia;
  if (cabe(mapa, x, y)) return { x, y };
  const soX = cabe(mapa, x, posicao.y) ? x : posicao.x;
  const soY = cabe(mapa, soX, y) ? y : posicao.y;
  if (soX !== posicao.x || soY !== posicao.y) return { x: soX, y: soY };

  // Travou andando reto: escorrega em volta da quina, sem passar da velocidade.
  if (intencao.y === 0) {
    const desviado = posicao.y + ladoLivre(mapa, x, posicao.y, false) * distancia;
    if (cabe(mapa, posicao.x, desviado)) return { x: posicao.x, y: desviado };
  } else if (intencao.x === 0) {
    const desviado = posicao.x + ladoLivre(mapa, posicao.x, y, true) * distancia;
    if (cabe(mapa, desviado, posicao.y)) return { x: desviado, y: posicao.y };
  }
  return posicao;
}

/** Para onde o personagem olha. Na diagonal, mantém o lado que já estava virado se ainda fizer sentido. */
export function olhar(intencao: Ponto, atual: Direcao): Direcao {
  const { x, y } = intencao;
  if (x === 0 && y === 0) return atual;
  const horizontal: Direcao = x < 0 ? "esquerda" : "direita";
  const vertical: Direcao = y < 0 ? "cima" : "baixo";
  if (Math.abs(Math.abs(x) - Math.abs(y)) < 0.25) return atual === vertical ? vertical : horizontal;
  return Math.abs(x) > Math.abs(y) ? horizontal : vertical;
}
