/** Altura de projeto: a cena é pensada para algo perto de 480x270 pixels de arte. */
const ALTURA_BASE = 270;
const LARGURA_MINIMA = 236;
/** Espaço que a placa e o rodapé ocupam no pé da tela, em pixels de CSS. */
const INTERFACE_NO_PE = 140;

export interface Enquadramento {
  largura: number;
  altura: number;
  /** Quantos pixels de CSS cada pixel de arte ocupa. */
  zoom: number;
}

/**
 * Cada pixel de arte vira um número inteiro de pixels da tela, senão a imagem
 * fica borrada ou com colunas de larguras diferentes.
 */
export function enquadrar(larguraCss: number, alturaCss: number, densidade: number): Enquadramento {
  const largura = Math.max(1, larguraCss * densidade);
  const altura = Math.max(1, alturaCss * densidade);
  const inteiro = Math.max(1, Math.min(Math.round(altura / ALTURA_BASE), Math.floor(largura / LARGURA_MINIMA)));
  return {
    largura: Math.ceil(largura / inteiro),
    altura: Math.ceil(altura / inteiro),
    zoom: inteiro / densidade,
  };
}

/** O chão sobe em telas pequenas para a interface não cobrir os personagens. */
export function alturaDoChao(zoom: number): number {
  return Math.max(58, Math.ceil(INTERFACE_NO_PE / zoom) + 12);
}
