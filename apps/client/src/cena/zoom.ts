export interface Enquadramento {
  largura: number;
  altura: number;
  /** Quantos pixels de CSS cada pixel de arte ocupa. */
  zoom: number;
}

export interface Medida {
  /** Quantos pixels de arte cabem na altura da tela, mais ou menos. */
  altura: number;
  /** Largura mínima que precisa caber em telas estreitas. */
  larguraMinima: number;
}

export const NO_TITULO: Medida = { altura: 270, larguraMinima: 236 };
/** No mundo a câmera fica mais longe: cerca de onze blocos de altura. */
export const NO_MUNDO: Medida = { altura: 360, larguraMinima: 270 };

/** Espaço que a placa e o rodapé ocupam no pé da tela, em pixels de CSS. */
const INTERFACE_NO_PE = 190;

/**
 * Cada pixel de arte vira um número inteiro de pixels da tela, senão a imagem
 * fica borrada ou com colunas de larguras diferentes.
 */
export function enquadrar(larguraCss: number, alturaCss: number, densidade: number, medida = NO_TITULO): Enquadramento {
  const largura = Math.max(1, larguraCss * densidade);
  const altura = Math.max(1, alturaCss * densidade);
  const inteiro = Math.max(1, Math.min(Math.round(altura / medida.altura), Math.floor(largura / medida.larguraMinima)));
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
