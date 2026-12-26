import { VISTA } from "@arrebol/shared";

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
/** No mundo a câmera fica mais longe: cerca de quinze blocos de altura. */
export const NO_MUNDO: Medida = { altura: 480, larguraMinima: 350 };

export type Distancia = "perto" | "normal" | "longe";
export const DISTANCIAS = ["perto", "normal", "longe"] as const satisfies readonly Distancia[];
const PASSO_DA_DISTANCIA: Record<Distancia, number> = { perto: 1, normal: 0, longe: -1 };

/** Espaço que o nome, a placa e o rodapé ocupam no pé da tela, em pixels de CSS. */
const INTERFACE_NO_PE = 205;
/** Em tela estreita o campo do nome sobe para cima do botão. */
const INTERFACE_EMPILHADA = 282;
const LARGURA_PARA_EMPILHAR = 480;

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

/**
 * O mundo na distância que a pessoa escolheu. Cada distância é um zoom inteiro a mais ou a menos,
 * e a tela nunca mostra além do que o servidor conta: lá fora os inimigos surgiriam do nada.
 */
export function enquadrarMundo(larguraCss: number, alturaCss: number, densidade: number, distancia: Distancia = "normal"): Enquadramento {
  const normal = enquadrar(larguraCss, alturaCss, densidade, NO_MUNDO);
  const [largura, altura] = [Math.max(1, larguraCss * densidade), Math.max(1, alturaCss * densidade)];
  const menor = Math.max(1, Math.ceil(largura / (VISTA.x * 2)), Math.ceil(altura / (VISTA.y * 2)));
  const inteiro = Math.max(menor, Math.round(normal.zoom * densidade) + PASSO_DA_DISTANCIA[distancia]);
  return { largura: Math.ceil(largura / inteiro), altura: Math.ceil(altura / inteiro), zoom: inteiro / densidade };
}

/** O chão sobe em telas pequenas para a interface não cobrir os personagens. */
export function alturaDoChao(zoom: number, larguraCss: number): number {
  const interfaceNoPe = larguraCss < LARGURA_PARA_EMPILHAR ? INTERFACE_EMPILHADA : INTERFACE_NO_PE;
  return Math.max(58, Math.ceil(interfaceNoPe / zoom) + 12);
}
