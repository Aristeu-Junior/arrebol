import type { Ponto } from "@arrebol/shared";

/** Lado do canvas do minimapa, em pixels. */
export const TAMANHO = 132;
/** Centro do minimapa e raio do círculo visível. */
export const RAIO = TAMANHO / 2;
/** Quantos blocos cabem de lado a lado no minimapa. */
export const BLOCOS_VISIVEIS = 44;
/** Quantos pixels do minimapa cada bloco ocupa. */
export const PIXELS_POR_BLOCO = TAMANHO / BLOCOS_VISIVEIS;
/** Distância do centro até a seta na borda, com folga para caber inteira no círculo. */
export const RAIO_DA_SETA = RAIO - 9;

export interface Seta {
  x: number;
  y: number;
  /** Direção em radianos, com 0 apontando para leste e Math.PI / 2 para sul. */
  angulo: number;
}

export interface Recorte {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

/** Posição no minimapa de um ponto do mundo em blocos, mantendo a pessoa no centro. */
export function posicaoNoMinimapa(bloco: Ponto, pontoEmBlocos: Ponto): Ponto {
  return {
    x: RAIO + (pontoEmBlocos.x - (bloco.x + 0.5)) * PIXELS_POR_BLOCO,
    y: RAIO + (pontoEmBlocos.y - (bloco.y + 0.5)) * PIXELS_POR_BLOCO,
  };
}

/** Diz se um ponto do minimapa está dentro do círculo visível. */
export function dentroDoCirculo(ponto: Ponto, margem = 0): boolean {
  return Math.hypot(ponto.x - RAIO, ponto.y - RAIO) <= RAIO - margem;
}

/** Lugar e ângulo da seta na borda apontando para um ponto fora do círculo. */
export function setaNaBorda(ponto: Ponto, raio = RAIO_DA_SETA): Seta {
  const angulo = Math.atan2(ponto.y - RAIO, ponto.x - RAIO);
  return {
    x: RAIO + Math.cos(angulo) * raio,
    y: RAIO + Math.sin(angulo) * raio,
    angulo,
  };
}

/** Recorte de origem e destino para drawImage, sem sair do desenho e com a pessoa sempre no centro. */
export function recorteDoMundo(bloco: Ponto, desenho: { largura: number; altura: number }, escala: number): Recorte {
  const metade = (BLOCOS_VISIVEIS / 2) * escala;
  const x0 = (bloco.x + 0.5) * escala - metade;
  const y0 = (bloco.y + 0.5) * escala - metade;
  const x1 = x0 + BLOCOS_VISIVEIS * escala;
  const y1 = y0 + BLOCOS_VISIVEIS * escala;

  const sx = Math.max(0, Math.min(desenho.largura, x0));
  const sy = Math.max(0, Math.min(desenho.altura, y0));
  const sxFim = Math.max(0, Math.min(desenho.largura, x1));
  const syFim = Math.max(0, Math.min(desenho.altura, y1));
  const sw = sxFim - sx;
  const sh = syFim - sy;

  return {
    sx,
    sy,
    sw,
    sh,
    dx: ((sx - x0) * PIXELS_POR_BLOCO) / escala,
    dy: ((sy - y0) * PIXELS_POR_BLOCO) / escala,
    dw: (sw * PIXELS_POR_BLOCO) / escala,
    dh: (sh * PIXELS_POR_BLOCO) / escala,
  };
}
